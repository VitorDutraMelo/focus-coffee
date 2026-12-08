# Responsividade (V1.2.2)

O que foi corrigido, como é verificado e o que foi efetivamente testado.

## Evidência do iPhone

Capturas de um iPhone real (Safari / app na tela inicial) com a versão 1.2.1 mostraram a interface mais larga que a tela, com cabeçalho, avatar e cards cortados, rolagem lateral e a barra inferior sobre o conteúdo. A mesma falha foi **reproduzida no WebKit** (motor do Safari) com o build 1.2.1: a tela Início ficava com **433 px de largura num iPhone de 390 px**. A causa é estrutural: grades de uma coluna com trilhas `auto` crescem até o texto longo (nome da cafeteria, tarefa) caber. No build 1.2.2 a página tem exatamente a largura da tela, no WebKit e no Chromium. O excesso não foi escondido (`overflow: hidden`) nem a interface foi reduzida.

Antes × depois no WebKit, 390×844 (Início e Perfil, 1.2.1 → 1.2.2): `docs/assets/responsive/webkit-before-after.jpg`.

Outras regras do iOS verificadas: campos de texto com fonte de pelo menos 16 px (o Safari amplia a página ao focar um campo menor e ela fica ampliada); `viewport-fit=cover` com as áreas seguras (`env(safe-area-inset-*)`) no topo, embaixo e nas laterais, necessárias porque o app na tela inicial usa a barra de status translúcida.

## Problemas encontrados e corrigidos

| Problema | Onde | Causa | Correção |
|---|---|---|---|
| Página mais larga que a tela (rolagem lateral, 453 px numa tela de 320 px) com nomes longos | Início (e potencialmente Loja, Metas, Personalizar) | grades de uma coluna sem colunas explícitas usam trilhas `auto`, que crescem até o texto `truncate` caber | `grid-cols-1` (= `minmax(0,1fr)`) em ~30 grades; modelos `lg:` com `minmax(0,…)` |
| Cabeçalho do calendário saía da tela | Metas, 320 px | linha sem quebra | cabeçalho com `flex-wrap` |
| Conteúdo final escondido atrás da barra de navegação do Android | todas as telas com a barra inferior | o espaço reservado (`pb-32`) não somava a barra do sistema (edge-to-edge) | `pb-nav` = 8rem + `env(safe-area-inset-bottom)`; avisos (toasts) também acima dela |
| Conteúdo sob a câmera/barra lateral em paisagem | todas | sem recuo lateral | `pl-safe`/`pr-safe` no conteúdo e na barra inferior |
| Botões dos pop-ups encostados na borda inferior | todos os pop-ups | `pb-safe` substituía o `p-6` do pop-up | recuo inferior = 1,5rem + barra do sistema; altura máxima ajustada a telas baixas |
| Barra inferior ocupava ~25% da tela em paisagem | celular na horizontal | altura fixa de 64 px | barra compacta (ícone + texto lado a lado) em telas com até 500 px de altura |
| Boas-vindas e escolha de barista não cabiam em paisagem | Onboarding | ilustrações grandes | ilustrações ocultas/menores em telas baixas, baristas em 4 colunas |
| Botão "Iniciar" fora da tela em celulares baixos | Foco | ilustração com largura fixa | ilustração limitada pela altura da tela (`min(280px, 36svh)`) |
| Título "Nova Tarefa" quebrando, título da tarefa espremido | Tarefas, 320 px | tamanhos fixos | tamanhos menores só abaixo de 360 px, ilustração do cartão menor |
| **Tarefas ilegíveis no modo escuro** (contraste 1,03:1) | Tarefas | cartões claros com texto claro | cartões com degradê escuro próprio no modo escuro |
| Contraste baixo | logo do onboarding e da barra lateral (escuro), etiquetas, prioridades, moedas da recompensa, "min" do botão ativo, título do Foco, texto do onboarding (escuro) | cores fixas pensadas só para o tema claro | cores por tema, fundo do onboarding mais escuro no modo escuro |
| Áreas de toque pequenas (< 24 px) | "Ver todos", "Testar" (som), links legais do Premium | link de texto sem preenchimento | área de toque ≥ 44 px sem mudar o visual |

Nada foi resolvido com zoom ou redução global: cada correção atua só onde o problema existia.

## Verificação automática no navegador (Playwright, `npm run test:responsive`) — Chromium e WebKit

`e2e/responsive.spec.ts` grava um estado com **nomes longos** (nome de 30 e cafeteria de 40 caracteres, tarefa com título muito longo, saldo de 98 765) no IndexedDB e abre o build de produção.

- **Telas** (12): Onboarding, Início, Tarefas, Foco, Loja (com Inventário), Personalizar, Missões, Metas/Conquistas, Perfil, Estatísticas, Premium, Configurações.
- **Pop-ups** (8): recompensa com subida de nível, conquista, evolução da cafeteria, Premium encerrado, cancelar sessão, editor de tarefa, compra na loja, redefinir progresso.
- **Teclado**: editor de tarefa com o teclado aberto (altura útil reduzida a 55%), em 320×568, 360×640, 390×844 e 412×915.

| Tamanhos (retrato) | Paisagem | Temas e idiomas |
|---|---|---|
| 320×568, 360×640, 360×800, 375×667, 390×844, 393×873, 412×915, 430×932, 768×1024, 1920×1080 | 568×320, 640×360, 844×390, 915×412 | pt-BR claro e en-GB escuro em todos os tamanhos |

Tudo roda em **dois motores**: Chromium (WebView do Android, Chrome) e **WebKit** (Safari, app do iPhone na tela inicial). Cada combinação falha se houver: rolagem horizontal; elemento fora da tela; texto cortado (exceto reticências intencionais); controle coberto por outro; área de toque menor que 24 px; contraste abaixo de 3:1 (2,5:1 para texto grande); conteúdo final escondido pela barra inferior; pop-up que não cabe nem rola; campo de texto com fonte menor que 16 px (zoom do iOS).

**Resultado (2026-12-07): 92 de 92 combinações aprovadas** (46 no Chromium + 46 no WebKit), além de lint, verificação de tipos e os 227 testes unitários. O CI (`ci.yml`, job `responsive`) roda a mesma suíte a cada push e guarda as capturas.

Capturas (folhas de contato): `docs/assets/responsive/` — WebKit/Safari 390×844 pt-BR claro (`webkit-390x844-pt-light.jpg`), 320×568 pt-BR claro, 390×844 en-GB escuro, pop-ups e teclado em 412×915/320×568, paisagem 844×390, tablet 768×1024 e desktop 1920×1080.

## Verificação dentro do app Android (emulador)

`scripts/ci/emulator-layout.py` roda no job `emulator` (`android.yml`) depois do teste básico, no **APK compilado com Capacitor**. Ele usa o app de verdade, com toques e com o **teclado real** do Android: onboarding completo, todas as abas, Configurações, editor de tarefa, **paisagem** e **modo escuro** do sistema. A posição de cada elemento vem da árvore de acessibilidade do WebView, então a depuração do WebView continua **desligada** em todas as versões.

Falha se houver: conteúdo saindo pela lateral; texto sob a barra de status ou sob a barra de navegação do sistema; barra inferior do app cortada; último controle escondido pela barra inferior; campo de texto coberto pelo teclado.

| Aparelho emulado | Android | Tela | Resultado |
|---|---|---|---|
| Pixel 6 | 14 (API 34) | 1080×2400, ~412×915 dp | ✅ aprovado (commit d106a5c) |
| Nexus 5 | 15 (API 35, edge-to-edge obrigatório) | 1080×1920, 360×640 dp | ✅ aprovado (commit d106a5c) |

Resultado final (2026-12-08, commit `d106a5c`), nos dois aparelhos: instalação, abertura, reinício, atualização por cima **mantendo o IndexedDB** (52 → 60 KB), sem crash; onboarding completo com o teclado real (campo e botão visíveis acima do teclado), as 5 abas, Configurações, editor de tarefa com teclado, paisagem (tela girada confirmada pelo tamanho real) e modo escuro do sistema — sem conteúdo saindo pela lateral, sem texto sob as barras do sistema, barra inferior inteira e acima da barra de navegação, fim de cada tela acima da barra inferior. 26 capturas por aparelho no log do job; seleção em `docs/assets/responsive/emulator-*.jpg`.

Problemas reais encontrados pelo emulador e corrigidos no app: no Android 15 em tela pequena (360×592 úteis) o botão principal da tela de boas-vindas ficava abaixo da dobra (agora a tela se compacta em alturas até 700 px); a 320 px o cartão do logotipo era mais largo que a coluna (logotipo menor abaixo de 360 px).

### Os 6 checks do commit final (`d106a5c`)

| Check | Resultado |
|---|---|
| Android — build (APK de teste 1.2.2, versionCode 10202) | ✅ |
| Android 14 — emulador (smoke + layout) | ✅ |
| Android 15 — emulador (smoke + layout) | ✅ |
| CI — check (lint, tipos, 227 testes, build, auditoria de dependências) | ✅ |
| CI — responsive (92 casos: Chromium + WebKit) | ✅ |
| Cloudflare Workers Builds (deploy) | ✅ |

Falhas que apareceram no caminho e suas causas: medições do WebKit no meio de animações no runner lento (a auditoria agora espera as animações chegarem ao repouso); instalação do navegador travada no runner (tempo-limite e novas tentativas); diálogo "Pixel Launcher isn't responding" do emulador (fechado automaticamente e registrado); rolagem insuficiente em telas longas, rotação não confirmada e botão sem limites na árvore de acessibilidade (scripts do emulador corrigidos).


## O que **não** foi testado

- **Aparelho físico**: nenhum. Emulador não substitui o teste em celular real (gestos de borda, recortes de câmera reais, teclados de fabricantes, fontes do sistema ampliadas). Checklist em docs/ANDROID.md.
- **iOS**: verificado no WebKit (mesmo motor do Safari), não num iPhone real; o Playwright não simula o recorte da câmera nem a barra de status do iPhone, então os recuos das áreas seguras no iPhone ainda precisam ser conferidos no aparelho. No app já instalado na tela inicial ou no Safari, a nova versão é baixada em segundo plano e o app mostra um aviso de atualização; tocar nele recarrega com a versão nova (os dados ficam no aparelho e são mantidos).
- Tamanho de fonte do sistema aumentado (acessibilidade do Android) não foi testado.
