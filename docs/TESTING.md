# O que foi testado e onde (V1.2.2)

| Tipo | Ferramenta | O que cobre | Situação |
|---|---|---|---|
| **Automatizado** | Vitest (jsdom), `npm test` | reducer, recompensas sem duplicar, migrações 1.0→4, backups (inclusive inválidos, sem compras), planejamento de notificações (pausa, retomada, cancelamento, horário silencioso, tarefas), decisão de som/vibração, fila de pop-ups (ordem, adiar durante o foco, sem repetir), comparação de versões, escolha da atualização, falhas de rede/limite/arquivo inválido, separação teste × comercial, política de compras (sem desbloqueio provisório em build comercial, janela de 3 dias não renovável), expiração de assinatura, anúncios com recompensa (limite diário, nunca no foco, nunca para Premium), endereços oficiais | ✅ todos passando |
| **Navegador** | Chromium (Playwright) sobre o build de produção | telas em celular (390 px) e desktop (1280 px), claro e escuro, seção "Sobre", pop-up de Premium encerrado, funcionamento **offline** (service worker), fontes offline, páginas legais | ✅ conferido nesta versão |
| **Responsividade** | Playwright em Chromium e WebKit (Safari/iOS), `npm run test:responsive` (CI: job `responsive`) | 12 telas, 8 pop-ups e teclado em 10 tamanhos (320×568 a 1920×1080) + 4 em paisagem, claro/escuro, pt-BR/en-GB: rolagem lateral, texto cortado, controles cobertos ou fora da tela, toque < 24 px, contraste, barra inferior, pop-ups | ✅ 92/92 (docs/RESPONSIVE.md) |
| **Emulador** | Android 14 (Pixel 6) e Android 15 (Nexus 5, edge-to-edge obrigatório) no GitHub Actions (job `emulator`) | instalar, abrir, reabrir, atualizar por cima mantendo o IndexedDB, sem crash; layout dentro do app compilado: barras do sistema, barra inferior, teclado real, paisagem, modo escuro (scripts/ci/emulator-layout.py) | ✅ passou nos dois (commit d106a5c, 2026-12-08) |
| **Aparelho físico** | celular real | notificação com tela bloqueada, reinício do aparelho, Não perturbe, economia de bateria do fabricante, sons e vibração reais, instalação de uma versão de teste sobre a anterior | ⏳ **não feito** — checklist em docs/ANDROID.md e TESTERS.md |
| **Compra oficial** | Google Play (faixa de teste, testadores de licença) | assinatura, pacotes, pendente, reembolso, restauração, acknowledge | ⏳ depende da conta Google Play e dos produtos |

Resultados de emulador **não** contam como aprovação em aparelho real.

Rodar localmente: `npm run lint && npm run typecheck && npm test && npm run build && npm run test:responsive`.
