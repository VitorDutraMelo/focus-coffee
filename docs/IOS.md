# iOS — análise e preparação (não pronto)

**Situação:** o app iOS **não existe ainda**. Nada foi publicado nem testado em iPhone. O projeto
Xcode (`ios/`) não foi gerado: exige a CLI do Capacitor com Node 24 e, para compilar, um Mac com
Xcode (os runners macOS do GitHub consomem minutos 10× mais rápido). O Android não é afetado.

## O que já está isolado por plataforma
| Área | Android | iOS (o que falta) |
|---|---|---|
| Notificações locais | `@capacitor/local-notifications` + planejador puro `planNotifications` | O mesmo plugin funciona no iOS. Limite do iOS: **64 notificações pendentes** (o app agenda no máximo ~30). Sem canais; sons do sistema. |
| Modo silencioso, vibração, abrir ajustes, abrir link | Plugin próprio `FocusDevice` (Java) | Escrever `FocusDevice` em Swift com os mesmos 5 métodos (`getStatus`, `vibrate`, `openNotificationSettings`, `openAppSettings`, `openUrl`). O iOS **não informa** o modo silencioso: `ringer` deve voltar `unknown`. Vibração via `UIImpactFeedbackGenerator` (padrões limitados). |
| Compras | Plugin `Billing` (Play Billing) + verificação no Worker | StoreKit 2 (plugin próprio) + rota de verificação App Store Server API no Worker; política `commercial` já aplicada ao canal `appstore`. |
| Anúncios | AdMob + UMP | `@capacitor-community/admob` suporta iOS; exige **App Tracking Transparency** se usar IDFA, `SKAdNetworkItems` no Info.plist e outro app id do AdMob. |
| Atualizações | Canal `play`/`github-beta` | Canal `appstore`: só a App Store (sem APK, sem instalação externa). Já implementado em `distribution.ts`. |
| Armazenamento | IndexedDB no WebView | WKWebView: IndexedDB persiste no app, mas o iOS pode limpar dados de sites; no app nativo é estável. Manter o backup exportável. |
| Áudio | Web Audio | WKWebView exige gesto do usuário para iniciar áudio (o app já chama `unlockAudio` no toque). O áudio para com o app em segundo plano. |
| Áreas seguras | `env(safe-area-inset-*)` já usado no layout | Conferir notch/Dynamic Island e a barra inicial. |
| Privacidade Apple | — | *Privacy Nutrition Label*, `PrivacyInfo.xcprivacy` (APIs de motivo obrigatório: UserDefaults, horário do sistema), política já pública. |
| Distribuição de teste | APK | TestFlight (exige conta Apple Developer paga). |

## Passos quando houver Mac/conta
1. `npm i @capacitor/ios@9` → `npx cap add ios` → `npx cap sync ios`.
2. Plugins Swift `FocusDevice` e de compras; Info.plist (permissão de notificações, ATT, SKAdNetwork).
3. Ícones e splash a partir de `assets/brand`.
4. TestFlight interno → testes no aparelho → App Store.
