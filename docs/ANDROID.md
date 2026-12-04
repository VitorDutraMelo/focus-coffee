# Android (Capacitor) — build, assinatura e publicação

- **App ID:** `com.focuscoffee.app` (debug: `com.focuscoffee.app.debug`, pode ficar instalado junto)
- **Versão:** 1.1.0 · versionCode **10100** (`major*10000 + minor*100 + patch`)
- **SDK:** minSdk 26 · targetSdk **36** · compileSdk 37 (exigido pelo Capacitor 9)
- **Stack:** Capacitor 9.1 · Gradle 9.8 · Android Gradle Plugin 9.4 · JDK 21

O app Android usa **o mesmo código web** (`dist/`), empacotado dentro do APK: funciona offline, sem service worker e sem nenhuma requisição de rede.

## Builds automáticos (GitHub Actions)

Todo push na `main` roda `.github/workflows/android.yml`, que:
1. roda os testes e o build web, faz `npx cap sync android`;
2. gera **APK de teste (debug)**, **AAB de release** e **APK de release**;
3. verifica com `aapt2 dump badging` (targetSdk 36, versionCode, permissões), `apksigner` e a estrutura do AAB;
4. publica tudo como artefato **focus-coffee-android-1.1.0** (com `SHA256SUMS.txt`), guardado por 30 dias.

Para baixar: GitHub → **Actions** → execução mais recente de **Android** → seção **Artifacts**.

Sem segredos de assinatura configurados, o AAB/APK de release sai **sem assinatura** (`-unsigned`). Para a Play Store ele precisa ser assinado com a chave de upload (abaixo).

## Criar a chave de upload (uma vez, no SEU computador)

> Nunca envie o arquivo `.jks` ou as senhas para o GitHub ou para o chat. Guarde uma cópia segura (gerenciador de senhas + backup); perder a chave de upload exige pedido de redefinição ao Google.

```bash
keytool -genkeypair -v -storetype JKS -keystore focus-coffee-upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
```

Depois, em **GitHub → repositório → Settings → Secrets and variables → Actions → New repository secret**, crie:

| Secret | Valor |
|---|---|
| `FC_KEYSTORE_BASE64` | saída de `base64 -w0 focus-coffee-upload.jks` (macOS: `base64 -i focus-coffee-upload.jks`) |
| `FC_KEYSTORE_PASSWORD` | senha do keystore |
| `FC_KEY_ALIAS` | `upload` |
| `FC_KEY_PASSWORD` | senha da chave |

Em seguida rode de novo o workflow (**Actions → Android → Run workflow**). O artefato passa a ter `focus-coffee-1.1.0-release.aab` assinado e verificado (`jarsigner -verify`).

Build local alternativo: crie `android/keystore.properties` (ignorado pelo git) com `storeFile`, `storePassword`, `keyAlias`, `keyPassword`.

No Play Console, mantenha **Assinatura de apps do Google Play** ativada (padrão): o Google guarda a chave final e você só usa a de upload.

## Build local (opcional)

Requer Node 24+, JDK 21 e Android SDK (Platform 37, Build-Tools).

```bash
npm ci && npm run android:sync
```

```bash
cd android && ./gradlew assembleDebug bundleRelease
```

Ícones, ícone adaptativo/monocromático, ícone de notificação e splash são gerados a partir de `assets/brand/` com `npm run android:assets`.

## Recursos nativos

| Recurso | Implementação |
|---|---|
| Botão voltar | fecha o diálogo aberto → volta a tela → na Início, minimiza o app (`src/native/index.ts`, `src/lib/backStack.ts`) |
| Barras do sistema / edge-to-edge | SystemBars do Capacitor (insets nativos + `env(safe-area-inset-*)`), ícones claros/escuros conforme tema e tela |
| Splash | API SplashScreen do Android 12+ (ícone + azul da marca), escondida quando os dados carregam |
| Notificações locais | fim da sessão, fim da pausa (inclusive a pausa automática seguinte), lembrete diário e lembrete de meta às 20h só se a meta não foi cumprida. Cada uma pode ser ligada/desligada. Permissão pedida **apenas** ao ativar notificações. |
| Alarmes exatos | Android 12+: se não permitidos, Configurações mostra um aviso com botão para a tela do sistema |
| Backup | exportar grava o arquivo e abre a folha de compartilhamento (Drive, Arquivos, e-mail…); importar usa o seletor de arquivos |
| Dados | IndexedDB dentro do WebView do app; atualizações do app **não** apagam dados (migrações aditivas + cópias de segurança) |

## Teste em aparelho real (obrigatório antes de publicar)

Instale `focus-coffee-1.1.0-debug.apk` (permitir "instalar apps desconhecidos") e confira:

- [ ] Ícone na tela inicial e ícone temático (Android 13+, papel de parede com "ícones temáticos")
- [ ] Splash azul ao abrir; status bar e barra de navegação sem cobrir conteúdo (retrato e paisagem)
- [ ] Botão voltar: fecha diálogo, volta tela, minimiza na Início
- [ ] Ativar notificações pede permissão uma única vez
- [ ] Iniciar foco de 5 min, **bloquear a tela** e aguardar: notificação chega na hora
- [ ] Pausa automática: notificação do fim da pausa também chega
- [ ] Lembrete diário em um horário daqui a 2 min chega com o app fechado
- [ ] Reiniciar o celular com lembrete diário ativo: continua agendado
- [ ] Exportar backup → salvar no Drive/Arquivos; importar de volta
- [ ] Modo avião: tudo funciona
- [ ] Atualizar o APK por cima (mesma assinatura) mantém o progresso
