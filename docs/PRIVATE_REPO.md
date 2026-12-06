# Tornar o repositório principal privado

O repositório `focus-coffee` (código) pode virar **Privado**. Para o público ficam o site
(Cloudflare) e o repositório **`focus-coffee-downloads`** (README promocional, imagens, guia do
testador, APKs de teste, issues de suporte/feedback).

## O que continua funcionando e por quê
| Sistema | Depende do repositório ser público? | Conferir |
|---|---|---|
| Site e deploy automático (Cloudflare Workers Builds) | Não, desde que o app **Cloudflare Workers and Pages** do GitHub tenha acesso ao repositório | GitHub → Settings → Applications → Installed GitHub Apps → Cloudflare → *Repository access* inclui `focus-coffee` |
| Política de privacidade e termos | Não (servidos pelo Worker) | `…/legal/privacy.html` abre |
| Servidor de verificação de compras | Não (Worker + secret da Cloudflare) | — |
| GitHub Actions (CI, build Android, emulador) | Não. Muda a cota: repositórios privados no plano Free têm **2.000 min/mês** e 500 MB de armazenamento de artefatos | Settings → Billing → Usage |
| Releases e APKs do repositório principal | **Sim**: em repositório privado os downloads exigem login. Por isso o app procura atualizações **só** no repositório de downloads | O link antigo da 1.2.0 deixa de funcionar para o público |
| Verificação de atualizações no app | Não (lê `focus-coffee-downloads`) | Configurações → Sobre → Verificar |
| Integração com o Claude (GitHub app) | Não, desde que o app do Claude tenha acesso ao repositório | Installed GitHub Apps → Claude → *Repository access* |
| Badges do README principal | Deixam de aparecer para quem não tem acesso (o README promocional público está no repositório de downloads) | — |

## Minutos do Actions (estimativa)
- CI (lint, tipos, testes, build, audit): ~2–3 min por push.
- Android (APK + AAB): ~8–10 min por push que muda código.
- Emulador: ~10 min, só em execução manual, release ou commit com `[emulator]`.
- Pushes só de documentação não rodam nada; um push novo cancela o anterior.
≈ 12 min por push de código → ~150 pushes/mês cabem na cota gratuita. Acima disso o GitHub
**bloqueia** novos jobs até o mês seguinte (não cobra sem um limite de gastos configurado).

## Quando é seguro trocar para Privado
Só depois de **todos** os itens abaixo:
1. `focus-coffee-downloads` está **Público** (Settings → General → Danger Zone → Change visibility).
2. Secret `DOWNLOADS_PUBLISH_TOKEN` criado no repositório principal (token *fine-grained* com acesso **apenas** a `focus-coffee-downloads`, permissão *Contents: Read and write*).
3. Secret `FC_TEST_KEY_SEED` criado (chave de teste persistente).
4. Release **v1.2.1** publicada no repositório principal e o workflow a copiou para `focus-coffee-downloads` (o resumo do job mostra "Public download (200)").
5. Cloudflare e Claude com acesso ao repositório (tabela acima).

Depois de trocar: faça um push qualquer e confira que o CI roda e que a Cloudflare publica o build.

Observações do GitHub ao tornar privado: estrelas e "watchers" do repositório são removidos, forks
públicos existentes continuam públicos e independentes. A troca pode ser desfeita (Privado → Público),
mas estrelas perdidas não voltam. Nada disso afeta o código, as releases ou os secrets.
