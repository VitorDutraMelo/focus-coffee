# Android (Capacitor) — build, assinatura e publicação

- **App ID:** `com.focuscoffee.app` (debug: `com.focuscoffee.app.debug`, pode ficar instalado junto)
- **Versão:** 1.2.1 · versionCode **10201** (`major*10000 + minor*100 + patch`)
- **SDK:** minSdk 26 · targetSdk **36** · compileSdk 37 (exigido pelo Capacitor 9)
- **Stack:** Capacitor 9.1 · Gradle 9.8 · Android Gradle Plugin 9.4 · JDK 21

O app Android usa **o mesmo código web** (`dist/`), empacotado dentro do APK: funciona offline, sem service worker e sem nenhuma requisição de rede.

## Builds automáticos (GitHub Actions)

Todo push na `main` roda `.github/workflows/android.yml`, que:
1. roda os testes e o build web, faz `npx cap sync android`;
2. gera **APK de teste (debug)**, **AAB de release** e **APK de release**;
3. verifica com `aapt2 dump badging` (targetSdk 36, versionCode, permissões), `apksigner` e a estrutura do AAB;
4. publica tudo como artefato **focus-coffee-android-1.2.1** (com `SHA256SUMS.txt`), guardado por 30 dias;
5. quando você publica uma **Release** com a tag `v1.2.1`, anexa o APK de teste a ela (download direto, sem login).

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

Em seguida rode de novo o workflow (**Actions → Android → Run workflow**). O artefato passa a ter `focus-coffee-1.2.1-release.aab` assinado e verificado (`jarsigner -verify`).

Build local alternativo: crie `android/keystore.properties` (ignorado pelo git) com `storeFile`, `storePassword`, `keyAlias`, `keyPassword`.

No Play Console, mantenha **Assinatura de apps do Google Play** ativada (padrão): o Google guarda a chave final e você só usa a de upload.

## Chave de teste persistente (APK de teste que atualiza sem desinstalar)

Até a V1.2.0, cada APK de teste era assinado com uma chave descartável do servidor do GitHub. O Android só instala uma atualização por cima se a assinatura for **a mesma**, então era preciso desinstalar — e desinstalar **apaga o progresso** do aparelho.

A partir da V1.2.1 o workflow reconstrói sempre **a mesma chave de teste** a partir de um único segredo, `FC_TEST_KEY_SEED` (`scripts/ci/derive-test-key.py`: RSA-2048 e certificado gerados de forma determinística; o arquivo da chave só existe na pasta temporária do runner). Nada fica no repositório.

**O que você faz (uma vez):**
1. Gere um valor aleatório longo **no seu computador** e guarde uma cópia no seu gerenciador de senhas (esse valor *é* a chave de teste: quem o tiver pode assinar APKs de teste que atualizam o seu). No Windows (PowerShell):
   ```powershell
   $b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
   ```
   No macOS/Linux: `openssl rand -base64 48`
2. **GitHub → repositório → Settings → Secrets and variables → Actions → New repository secret**: nome `FC_TEST_KEY_SEED`, valor = o texto gerado. Não cole esse valor no chat, em issues nem em arquivos.
3. Rode o workflow (**Actions → Android → Run workflow**) ou publique a Release. O resumo da execução mostra a impressão digital (SHA-256) do certificado de teste; ela deve ser **igual em todas as versões**.

Sem o segredo, o workflow avisa (`FC_TEST_KEY_SEED is not set`) e usa a chave descartável, como antes.

**Passagem da V1.2.0 para a primeira versão com a chave persistente:** a V1.2.0 instalada foi assinada com uma chave que não existe mais, então esta única atualização ainda exige desinstalar. Antes de desinstalar, em **Configurações → Exportar backup**, salve o arquivo (Drive/Arquivos); depois de instalar a nova versão, use **Importar backup**. Compras de teste não vão no backup (o APK de teste tem outro ID e não usa a Google Play). Daí em diante, as próximas versões de teste instalam por cima e mantêm os dados.

A chave de teste é separada da chave de upload da Play Store (acima) e nunca deve ser usada para publicar na loja.

## Repositório público de downloads e teste em emulador
- **Publicação**: ao publicar a release `vX.Y.Z` no repositório principal, o workflow também publica o APK de teste em `VitorDutraMelo/focus-coffee-downloads` se o secret `DOWNLOADS_PUBLISH_TOKEN` existir. Crie-o assim: GitHub → foto do perfil → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token** → *Repository access: Only select repositories* → `focus-coffee-downloads` → *Permissions → Contents: Read and write* → gerar → copie e cole em **focus-coffee → Settings → Secrets and variables → Actions → New repository secret**, nome `DOWNLOADS_PUBLISH_TOKEN`. O token só consegue escrever no repositório de downloads e nunca vai para o app.
- **Emulador**: o job `emulator` (Android 14) roda em execução manual (Actions → Android → Run workflow), em releases e em commits com `[emulator]` na mensagem. Ele **não substitui** o teste em aparelho real abaixo.
- **Google Play App Signing**: no Play Console o Google guarda a chave do app; você envia o AAB assinado com a **chave de upload** (secrets `FC_KEYSTORE_*`). A chave de teste (`FC_TEST_KEY_SEED`, app `.debug`) é separada e nunca deve ser usada na Play.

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
| Notificações locais | fim da sessão, fim da pausa (inclusive a pausa automática seguinte), lembrete diário, lembrete de meta às 20h só se a meta não foi cumprida e lembretes de tarefas com horário; horário silencioso para lembretes não essenciais; botão *Testar notificação*. Cada uma pode ser ligada/desligada. Permissão pedida **apenas** ao ativar notificações. Detalhes e limites: `docs/NOTIFICATIONS.md`. |
| Alarmes exatos | Android 12+: se não permitidos, Configurações mostra um aviso com botão para a tela do sistema |
| Modo silencioso, vibração | plugin próprio `FocusDevice` (`DevicePlugin.java`): lê o modo da campainha, Não perturbe, se as notificações estão ativas e se a bateria está restrita; vibra (permissão comum `VIBRATE`, sem pergunta) |
| Backup | exportar grava o arquivo e abre a folha de compartilhamento (Drive, Arquivos, e-mail…); importar usa o seletor de arquivos |
| Dados | IndexedDB dentro do WebView do app; atualizações do app **não** apagam dados (migrações aditivas + cópias de segurança) |

## Teste em aparelho real (obrigatório antes de publicar)

Instale `focus-coffee-1.2.1-debug.apk` (permitir "instalar apps desconhecidos") e confira:

- [ ] Ícone na tela inicial e ícone temático (Android 13+, papel de parede com "ícones temáticos")
- [ ] Splash azul ao abrir; status bar e barra de navegação sem cobrir conteúdo (retrato e paisagem)
- [ ] Botão voltar: fecha diálogo, volta tela, minimiza na Início
- [ ] Ativar notificações pede permissão uma única vez
- [ ] **Testar notificação** (Configurações) chega em ~5 s, com o app aberto e com o app em segundo plano
- [ ] Iniciar foco de 5 min, **bloquear a tela** e aguardar: notificação chega na hora
- [ ] Iniciar foco, **trocar de app**: notificação chega; ao voltar, pop-up de recompensa uma única vez e sem som atrasado
- [ ] Com o app **aberto** até o fim: sem notificação do sistema; pop-up + som + vibração
- [ ] Pausar e esperar passar o horário original: **nenhuma** notificação; retomar: chega no novo horário
- [ ] Cancelar a sessão em andamento e sair do app: **nenhuma** notificação
- [ ] Pausa automática: notificação do fim da pausa também chega
- [ ] Tarefa com data e horário daqui a 2 min: lembrete chega com o app fechado; marcar como feita antes: não chega
- [ ] Lembrete diário em um horário daqui a 2 min chega com o app fechado; dentro do horário silencioso: não chega
- [ ] Fechar o app pelos recentes com um foco rodando: notificação chega mesmo assim
- [ ] Reiniciar o celular com lembrete diário ativo: continua agendado
- [ ] Modo avião durante um foco: notificação chega
- [ ] Negar a permissão de notificação: Configurações mostra o aviso e o botão abre a tela do sistema
- [ ] Modo silencioso: sem som nem vibração do app; modo vibrar: só vibração; vibração desligada no app: sem vibração
- [ ] Forçar parada com um foco rodando: **não** chega notificação (limite do Android, documentado); ao abrir o app, tudo volta
- [ ] Exportar backup → salvar no Drive/Arquivos; importar de volta
- [ ] Modo avião: tudo funciona
- [ ] Atualizar o APK por cima (mesma chave de teste persistente) mantém o progresso
