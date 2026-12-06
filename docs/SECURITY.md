# Segurança (auditoria V1.2.1)

_Auditoria feita em 2026-12-06 sobre `main`. Nenhum valor secreto aparece neste documento._

## Resultado
| Item | Situação |
|---|---|
| Credenciais no repositório e no **histórico completo** (41 commits, todas as branches): chaves privadas, tokens GitHub/Cloudflare/Google, JSON de conta de serviço, senhas de keystore, `.env` | **Nada encontrado.** Nenhuma credencial precisa ser revogada. |
| Arquivos de assinatura (`.jks`, `.keystore`, `.p12`, `.pem`) | Nunca versionados. A chave de teste é derivada no runner a partir do secret `FC_TEST_KEY_SEED` e apagada com ele; a chave de upload vem de secrets. |
| `focus-coffee-v1.0-source.zip` na raiz | Só existe na pasta local; está no `.gitignore` (`*.zip`) e **nunca** foi enviado ao GitHub nem entra no build. |
| Dependências (`npm audit`) | 0 vulnerabilidades em produção. 1 alta em desenvolvimento (`tar`, usado pela CLI do Capacitor só para extrair modelos próprios) corrigida com `overrides` → `tar@8.1.3`. O CI agora roda `npm audit --audit-level=high`. |
| Source maps / arquivos internos no build web | `sourcemap: false`; o CI falha se `dist/` tiver `.map`, `.md`, `.zip`, `.env`, `.ts` ou chave privada. `dist/` contém só o app, ícones, manifesto, service worker e as páginas legais. |
| Android | Permissões declaradas: INTERNET, ACCESS_NETWORK_STATE, VIBRATE, POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, RECEIVE_BOOT_COMPLETED, WAKE_LOCK (app e plugins); BILLING (Google Play Billing Library) e AD_ID (Google Mobile Ads SDK) entram pelas bibliotecas do Google. Nenhuma permissão de localização, câmera, contatos ou armazenamento. Depuração do WebView desligada; release com R8 (`minifyEnabled`, `shrinkResources`). `allowBackup=true` mantém o backup automático do Android (ajuda a não perder progresso); compras restauradas do backup são revalidadas com a Google Play na abertura. |
| Abertura de links | Só `https` para `github.com`, o endereço oficial e `play.google.com` (mesma lista no TypeScript e no plugin Java, verificada por teste). |
| Atualizações (APK de teste) | Lê a API pública do GitHub sem credenciais; só aceita o arquivo `focus-coffee-X.Y.Z-debug.apk` da release do repositório oficial, versão maior que a instalada, tamanho plausível; o Android pede a confirmação da instalação e só aceita a mesma assinatura. |
| Worker Cloudflare | Conta de serviço como secret da Cloudflare (nunca no repositório); aceita só os 5 produtos, tokens bem formados e origens do app; não armazena nada. |

## Compras, moedas e Premium
- **Builds comerciais** (Google Play / App Store, detectadas pelo id do app): nada é liberado sem resposta válida do servidor; sem servidor configurado as compras ficam indisponíveis; acknowledge só do que o servidor confirmou (o Google reembolsa sozinho o que nunca for confirmado).
- **APK de teste**: libera por até 3 dias **contados do horário da compra no Google** (não renova reiniciando, bloqueando a rede ou reinstalando). Na prática o APK de teste (`.debug`) nem consegue comprar, porque a Google Play só vende para o id comercial.
- **Backups nunca transferem compras** (entitlements zerados ao exportar e ao importar; teste automatizado).
- Recompensas, conquistas e compras são aplicadas pelo reducer uma única vez (ids de sessão, `pendingReward`, filas de pop-up com id); reabrir um pop-up não paga de novo.

## Limites (honestos)
- Os dados ficam no aparelho (IndexedDB). Quem tem acesso root ou às ferramentas de desenvolvedor pode editar o próprio saldo de moedas; isso afeta só o próprio aparelho e não libera conteúdo pago em builds comerciais (Premium e pacotes vêm da Google Play + servidor).
- O código web e o APK podem ser inspecionados (engenharia reversa). R8 dificulta, mas **não existe proteção absoluta**; por isso nenhum segredo fica no app.
- O timer confia no relógio do aparelho.

## Se algum dia uma credencial vazar
Revogue/troque no painel do serviço (GitHub → Settings → Developer settings; Cloudflare → API Tokens; Google Cloud → contas de serviço → chaves), atualize o secret correspondente e só então avalie reescrever o histórico (exige autorização do dono).
