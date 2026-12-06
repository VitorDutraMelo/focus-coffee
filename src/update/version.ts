// Semantic version comparison for app updates (MAJOR.MINOR.PATCH[-pre]).
export interface Semver {
  major: number;
  minor: number;
  patch: number;
  /** Pre-release tag (e.g. 'beta.2'); empty for a stable version. */
  pre: string;
}

export function parseVersion(input: string): Semver | null {
  const m = /^v?(\d{1,4})\.(\d{1,4})\.(\d{1,4})(?:-([0-9A-Za-z.-]{1,40}))?(?:\+[0-9A-Za-z.-]+)?$/.exec(input.trim());
  if (!m) return null;
  return { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] ?? '' };
}

function comparePre(a: string, b: string): number {
  if (a === b) return 0;
  if (!a) return 1; // stable > pre-release of the same version
  if (!b) return -1;
  const pa = a.split('.');
  const pb = b.split('.');
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if (pa[i] === undefined) return -1;
    if (pb[i] === undefined) return 1;
    const na = /^\d+$/.test(pa[i]) ? Number(pa[i]) : NaN;
    const nb = /^\d+$/.test(pb[i]) ? Number(pb[i]) : NaN;
    if (!Number.isNaN(na) && !Number.isNaN(nb)) {
      if (na !== nb) return na < nb ? -1 : 1;
    } else if (pa[i] !== pb[i]) {
      if (!Number.isNaN(na)) return -1;
      if (!Number.isNaN(nb)) return 1;
      return pa[i] < pb[i] ? -1 : 1;
    }
  }
  return 0;
}

/** <0 when a is older than b, 0 when equal, >0 when newer. */
export function compareVersions(a: Semver, b: Semver): number {
  return a.major - b.major || a.minor - b.minor || a.patch - b.patch || comparePre(a.pre, b.pre);
}

export const formatVersion = (v: Semver) => `${v.major}.${v.minor}.${v.patch}${v.pre ? `-${v.pre}` : ''}`;
