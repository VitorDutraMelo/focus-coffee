# Google Play — teste fechado (preparação)

> Requisitos da Google Play mudam com frequência. Os itens abaixo seguem as regras conhecidas até
> meados de 2026 e **não puderam ser reconferidos nesta sessão** (o site de suporte do Google não
> estava acessível). Confirme cada um no Play Console antes de enviar.

## Requisitos (a confirmar no Play Console)
| Requisito | Como o Focus Coffee está |
|---|---|
| Conta de desenvolvedor (taxa única) e verificação de identidade | Pendente (dono). Nenhuma conta paga foi criada. |
| **Android App Bundle** (AAB) para apps novos | Gerado pelo CI (`focus-coffee-X.Y.Z-release.aab`). |
| **Play App Signing** obrigatório para apps novos: você assina com a *chave de upload*, o Google assina com a chave do app | Pronto para isso: secrets `FC_KEYSTORE_BASE64`, `FC_KEYSTORE_PASSWORD`, `FC_KEY_ALIAS`, `FC_KEY_PASSWORD` (docs/ANDROID.md). A chave de upload é **separada** da chave de teste. |
| Target API recente (apps novos: nível exigido no ano corrente) | `targetSdk 36` (Android 16). |
| Contas pessoais novas: teste fechado com um número mínimo de testadores ativos por um período contínuo antes de pedir produção (era 12 testadores por 14 dias) | Material pronto abaixo. **Teste fechado ainda não realizado.** |
| Política de privacidade com URL pública | `https://focus-coffee.vitordutra1125.workers.dev/legal/privacy.html` |
| Segurança dos dados (Data safety) | Rascunho em `store/DATA_SAFETY.md` (inclui anúncios e compras). |
| Classificação de conteúdo (IARC) | Respostas em `store/CONTENT_RATING.md`. |
| Declaração de anúncios, público-alvo, acesso ao app | Contém anúncios (vídeos com recompensa opcionais); público 13+; sem login. |
| Produtos (assinatura `premium` + 4 pacotes) e conta de serviço | docs/MONETIZATION.md. |

## Material para os testadores
- Guia e roteiro: `TESTERS.md` no repositório público de downloads.
- Canal de suporte e feedback independente do repositório privado: issues de `focus-coffee-downloads` (modelos "Relatar um problema" e "Feedback").
- Identificação da versão instalada: Configurações → Sobre o Focus Coffee (versão, build, canal, "Copiar informações do app").
- Notas da versão: `release-notes/` no repositório de downloads e a seção "Novidades" no app.
- Ficha da loja, ícone, gráfico de destaque e capturas: `store/`.

## Passo a passo (quando a conta existir)
1. Criar o app `com.focuscoffee.app` e aceitar o Play App Signing.
2. Enviar o AAB assinado com a chave de upload para **Teste interno**; conferir instalação.
3. Criar os produtos e testar compras com testadores de licença (só funcionam em builds instaladas pela Play).
4. Abrir o **Teste fechado**, convidar os testadores (lista de e-mails ou Grupo Google) e acompanhar o período exigido.
5. Pedir acesso à produção quando o Console liberar.
