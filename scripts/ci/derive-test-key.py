#!/usr/bin/env python3
"""Rebuilds the same Android *test* signing key on every CI run from one secret.

Debug APKs signed with a runner's throw-away debug key cannot be installed over each other,
so testers had to uninstall (losing their progress) on every update. This script derives an
RSA-2048 key and a self-signed certificate deterministically from the repository secret
FC_TEST_KEY_SEED: the same secret always gives the same certificate, so every test APK can
update the previous one. Nothing is stored in the repository; the keystore only exists in the
runner's temporary folder. The seed IS the key: keep a copy in a password manager and use
at least 32 random characters. This is a test key only; the Play upload key is separate.

Usage: derive-test-key.py OUT.p12 STOREPASS   (seed read from $FC_TEST_KEY_SEED)
Prints the certificate SHA-256 fingerprint.
"""
import datetime
import hashlib
import hmac
import os
import sys

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.x509.oid import NameOID

E = 65537
BITS = 2048


class Drbg:
    """HMAC-SHA256 counter stream (deterministic, keyed by the seed)."""

    def __init__(self, seed: bytes, label: bytes):
        self.key = hmac.new(seed, b"focus-coffee-test-key/" + label, hashlib.sha256).digest()
        self.n = 0

    def bytes(self, k: int) -> bytes:
        out = b""
        while len(out) < k:
            self.n += 1
            out += hmac.new(self.key, self.n.to_bytes(8, "big"), hashlib.sha256).digest()
        return out[:k]

    def below(self, limit: int) -> int:
        size = (limit.bit_length() + 7) // 8 + 8
        return int.from_bytes(self.bytes(size), "big") % limit


SMALL_PRIMES = [p for p in range(3, 2000) if all(p % d for d in range(2, int(p**0.5) + 1))]


def is_probable_prime(n: int, rng: Drbg, rounds: int = 64) -> bool:
    if n < 2:
        return False
    for p in SMALL_PRIMES:
        if n % p == 0:
            return n == p
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2
        s += 1
    for _ in range(rounds):
        a = 2 + rng.below(n - 3)
        x = pow(a, d, n)
        if x in (1, n - 1):
            continue
        for _ in range(s - 1):
            x = pow(x, 2, n)
            if x == n - 1:
                break
        else:
            return False
    return True


def prime(rng: Drbg, bits: int) -> int:
    while True:
        c = int.from_bytes(rng.bytes(bits // 8), "big")
        c |= (3 << (bits - 2)) | 1  # top two bits set (full-size modulus), odd
        if (c - 1) % E != 0 and is_probable_prime(c, rng):
            return c


def derive(seed: bytes):
    rng = Drbg(seed, b"rsa")
    p = prime(rng, BITS // 2)
    q = prime(rng, BITS // 2)
    while q == p:
        q = prime(rng, BITS // 2)
    if p < q:
        p, q = q, p
    phi = (p - 1) * (q - 1)
    d = pow(E, -1, phi)
    pub = rsa.RSAPublicNumbers(E, p * q)
    priv = rsa.RSAPrivateNumbers(p, q, d, rsa.rsa_crt_dmp1(d, p), rsa.rsa_crt_dmq1(d, q), rsa.rsa_crt_iqmp(p, q), pub)
    key = priv.private_key()
    name = x509.Name([
        x509.NameAttribute(NameOID.COMMON_NAME, "Focus Coffee test builds"),
        x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Focus Coffee"),
    ])
    serial = int.from_bytes(Drbg(seed, b"serial").bytes(16), "big") >> 1 or 1
    # Fixed dates and an RSA PKCS#1 v1.5 signature (deterministic): identical certificate bytes every run.
    cert = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(serial)
        .not_valid_before(datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc))
        .not_valid_after(datetime.datetime(2076, 1, 1, tzinfo=datetime.timezone.utc))
        .sign(key, hashes.SHA256())  # RSA default: PKCS#1 v1.5
    )
    return key, cert


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 2
    seed = os.environ.get("FC_TEST_KEY_SEED", "").strip().encode()
    if len(seed) < 32:
        print("FC_TEST_KEY_SEED is missing or shorter than 32 characters.", file=sys.stderr)
        return 1
    key, cert = derive(seed)
    out, storepass = sys.argv[1], sys.argv[2].encode()
    data = pkcs12.serialize_key_and_certificates(b"focuscoffee-test", key, cert, None, serialization.BestAvailableEncryption(storepass))
    with open(out, "wb") as f:
        f.write(data)
    os.chmod(out, 0o600)
    print(cert.fingerprint(hashes.SHA256()).hex(":").upper())
    return 0


if __name__ == "__main__":
    sys.exit(main())
