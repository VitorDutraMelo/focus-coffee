# Atualizações (V1.2.1)

| Onde o app foi instalado | Canal | Como atualiza |
|---|---|---|
| APK de teste (`com.focuscoffee.app.debug`) | `github-beta` | O app consulta as releases **públicas** de `VitorDutraMelo/focus-coffee-downloads` (8 s após abrir e ao voltar ao app, no máximo a cada 12 h; também em Configurações → Sobre). Mostra o pop-up "Nova versão disponível" (versão atual, nova, notas, **Atualizar agora** / **Mais tarde**). "Atualizar agora" abre o download no navegador; o instalador do Android pede confirmação. |
| Google Play (`com.focuscoffee.app`) | `play` | Somente pela Play Store. O app nunca oferece APK externo. "Verificar atualizações" abre a página da loja. |
| App Store (futuro) | `appstore` | Somente pela App Store. |
| Navegador / PWA | `web` | Service worker: baixa a versão nova em segundo plano e mostra "Recarregar" (nunca durante o foco). Atualizar não apaga IndexedDB. |

Regras: nunca força, nunca instala sozinho, nunca oferece versão igual ou mais antiga, não repete a versão adiada com "Mais tarde" (uma mais nova volta a aparecer), não aparece durante uma sessão de foco, falha em silêncio sem internet ou com o GitHub fora do ar (limite de requisições incluído), só aceita endereços oficiais e o arquivo com o nome esperado. Betas (`prerelease` ou versão `-beta.N`) são oferecidas ao APK de teste.

Os dados ficam intactos porque o Android só instala por cima um APK com o **mesmo id e a mesma assinatura** (chave de teste persistente, `FC_TEST_KEY_SEED`). Exportar um backup antes continua recomendado.

## Publicar uma versão de teste
1. Atualize a versão (`package.json`, `src/lib/version.ts`, `android/app/build.gradle` versionCode/versionName, `APP_VERSION` no workflow) e o CHANGELOG.
2. No repositório principal: **Releases → Draft a new release → tag `vX.Y.Z`** → notas com seções `## pt-BR` e `## en-GB` (o app mostra a do idioma do usuário) → marque *pre-release* se for beta → **Publish**.
3. O workflow Android compila, assina com a chave de teste, anexa o APK à release e — com o secret `DOWNLOADS_PUBLISH_TOKEN` — cria a mesma release no repositório de downloads e confere que o download responde 200.

Código: `src/update/` (versões, checker, endereços oficiais, notas), `src/lib/distribution.ts` (canal), `src/components/AboutSection.tsx`, `PopupHost.tsx` (`UpdatePopup`, `AutoUpdateCheck`).
