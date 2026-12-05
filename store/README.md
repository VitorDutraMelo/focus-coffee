# Material para a Google Play

| Item | Arquivo |
|---|---|
| Ícone 512×512 | `graphics/icon-512.png` |
| Gráfico de destaque 1024×500 | `graphics/feature-graphic-pt-BR.png`, `graphics/feature-graphic-en-GB.png` |
| Capturas de tela do celular (8 por idioma, 1080×2160) | `screenshots/pt-BR/`, `screenshots/en-GB/` |
| Título, descrição curta e completa | `listing/pt-BR.md`, `listing/en-GB.md` (limites conferidos por `src/storeListing.test.ts`) |
| Política de privacidade (pública) | `public/legal/privacy.html` → `https://<endereço-público>/legal/privacy.html` |
| Termos de uso (públicos) | `public/legal/terms.html` → `https://<endereço-público>/legal/terms.html` |
| Segurança dos dados | `DATA_SAFETY.md` |
| Classificação de conteúdo e demais declarações | `CONTENT_RATING.md` |
| Build, assinatura e teste em aparelho | `../docs/ANDROID.md` |

As capturas são telas reais do app (build de produção), com dados de exemplo; o gráfico de destaque usa a cena da cafeteria recortada da captura da tela Início. Para regerar: `npm run build`, `npx vite preview --port 4173` e então `npm run store:screenshots` e `npm run store:graphics`.

Tablet: o app tem layout responsivo para telas grandes, mas não foram geradas capturas de tablet; elas são opcionais na Play Store.

**Categoria sugerida:** Produtividade · **Tags:** timer de foco, pomodoro, produtividade · **Preço:** Gratuito · **Contém anúncios:** Sim (só vídeos premiados opcionais do AdMob, no app Android) · **Compras no app:** Sim (Premium £2.99/mês ou £24.99/ano e 4 pacotes temáticos). Configuração dos produtos, AdMob e servidor: `../docs/MONETIZATION.md`
