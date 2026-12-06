# Notificações, pop-ups, sons e vibração (V1.2.1)

Tudo é **local**: nenhuma notificação passa por servidor de push, e nada precisa de internet.
Código: `src/native/notifications.ts` (agendamento no Android), `src/lib/notify.ts` (web),
`src/lib/popups.ts` + `src/components/PopupHost.tsx` (fila de pop-ups), `src/lib/feedback.ts`
(som e vibração), `src/lib/device.ts` + `android/.../device/DevicePlugin.java` (modo silencioso,
Não perturbe, vibração, atalhos para as configurações do sistema).

## O que é agendado (app Android)

| Aviso | Quando | Canal Android | Respeita horário silencioso? |
|---|---|---|---|
| Fim da sessão de foco | no horário exato do fim, só se o app estiver em segundo plano | `timer` (ou `timer-silent` com vibração desligada) | Não (é o aviso que o usuário pediu) |
| Fim da pausa | idem; com **pausa automática**, o fim da pausa seguinte também é agendado | idem | Não |
| Lembrete diário | todo dia no horário escolhido | `reminders` | **Sim** (se o horário cair no período, o lembrete fica desligado e Configurações avisa) |
| Lembrete de meta | 20h de hoje (se a meta não foi cumprida) e 20h de amanhã | `reminders` | **Sim** |
| Lembrete de tarefa | data + horário da tarefa (só tarefas abertas, próximos 30 dias, no máximo 24) | `reminders` | Não (horário definido pelo usuário) |
| Testar notificação | 5 s depois de tocar no botão | `timer` / `timer-silent` | — |

Regras que evitam avisos errados ou repetidos:
- Cada sincronização **cancela tudo o que o app tem pendente** e agenda o plano atual. Pausar, retomar, cancelar, concluir, apagar ou marcar uma tarefa como feita refaz o plano na hora.
- IDs fixos por tipo (timer 1, pausa seguinte 2, diário 100, meta 200/201) e um ID estável por tarefa: reagendar substitui, nunca duplica.
- As sincronizações rodam **em fila**: um plano antigo nunca é agendado depois de um cancelamento mais novo.
- Com o app aberto não há notificação do sistema: o app mostra o pop-up e toca o som. No navegador, o aviso usa uma única *tag* (um novo substitui o anterior).
- A próxima sessão de **foco** nunca começa sozinha sem o usuário (regra anti-moedas sem foco), por isso nada é prometido depois da pausa automática.

## Comportamento por situação

Legenda da coluna "Verificado": **auto** = coberto por testes automatizados (Vitest) · **navegador** = conferido no Chromium (Playwright) · **aparelho** = precisa de teste em celular real (ainda não feito).

| Situação | O que acontece | Verificado |
|---|---|---|
| App aberto | Sem notificação do sistema. Pop-up + som/vibração no fim (respeitando as preferências e o modo do aparelho). | auto + navegador |
| App em segundo plano / trocou de app | Ao sair do app, o fim do timer é agendado no Android (AlarmManager via plugin). Ao voltar, o agendamento do timer é cancelado e o estado é reconciliado pelos horários. | auto (plano) · aparelho |
| Tela bloqueada | O alarme é exato e "permitido em repouso" quando *Alarmes e lembretes* está liberado; sem essa permissão (Android 14+ pode vir negada) o Android pode atrasar alguns minutos — Configurações mostra o aviso e o botão para liberar. | aparelho |
| Sem internet | Funciona igual: tudo é local. | auto (sem rede no código) · aparelho |
| App fechado normalmente (deslizado dos recentes) | Os alarmes já agendados continuam valendo. Ao reabrir, o timer é reconciliado pelos horários e a recompensa é paga **uma única vez**; o som não toca atrasado. | auto (recompensa/reconciliação) · aparelho |
| Pausar / retomar / cancelar | Pausar remove o aviso; retomar agenda de novo no novo horário de fim; cancelar remove e não paga nada. | auto |
| Celular reiniciado | O plugin de notificações restaura os avisos pendentes no boot (`RECEIVE_BOOT_COMPLETED`). | aparelho |
| Forçar parada | **Limite do Android:** forçar parada cancela todos os alarmes do app até ele ser aberto de novo; ao abrir, tudo é reagendado. Não há como contornar e o app não promete isso. | documentado |
| Permissão de notificação negada | Nada é agendado; Configurações mostra que as notificações estão desligadas e um botão para a tela do sistema; "Testar notificação" informa a recusa. | auto (negada) · aparelho |
| Uso de bateria restrito / economia agressiva de alguns fabricantes | Configurações avisa quando o Android marca o app como restrito; alguns fabricantes atrasam ou bloqueiam alarmes mesmo assim. O app não pede isenção de otimização de bateria (política da Play). | aparelho |
| Modo silencioso / vibrar / Não perturbe | Silencioso ou Não perturbe: nenhum som nem vibração do app. Modo vibrar: só vibração (se ligada). As notificações do sistema seguem as regras do próprio Android. | auto (decisão) · aparelho |
| Navegador (PWA) | O aviso do fim do timer só aparece com a página aberta (pode estar em segundo plano) e pode atrasar até 1 minuto; lembretes diário, de meta e de tarefas só existem no app Android. Configurações explica isso. Não dá para detectar o modo silencioso no navegador. | navegador |

## Pop-ups (fila única)

Um pop-up por vez, em ordem fixa: **compra concluída → recompensa da sessão (com novo nível) → conquista → meta/etapa da cafeteria → novo nível ganho fora de sessão (missões) → fim da pausa → Premium terminou → nova versão disponível**. Novo nível fora de sessão, Premium terminou e nova versão **esperam o fim da sessão de foco** (nunca interrompem o foco). O próximo só aparece depois que o anterior saiu da tela. Pop-ups automáticos esperam se o usuário estiver com um diálogo aberto (editar tarefa, confirmar cancelamento etc.).

| Evento | Forma |
|---|---|
| Sessão concluída, recompensa, novo nível na sessão | Pop-up com moedas animadas (já existia) |
| Fim da pausa | Pop-up com o mascote (agora global, em qualquer tela) |
| Nova conquista, meta diária/semanal, nova etapa | Pop-up com medalha e confete |
| Novo nível por missão | Pop-up com o avatar (novo) |
| Missão concluída (pronta para resgatar) | Toast discreto (novo) |
| Item comprado, saldo insuficiente, recompensa de missão/vídeo | Toast |
| Confirmar cancelamento de sessão | Diálogo de confirmação |
| Premium assinado / pacote liberado | Pop-up (novo; antes era só um toast na tela Premium) |
| Compras restauradas, erro de pagamento, pagamento pendente | Toast (agora em qualquer tela) |
| Atualização disponível (web) | Faixa com botão "Recarregar" (escondida durante o foco) |
| Nova versão do APK de teste | Pop-up com versão atual, nova, notas, "Atualizar agora" / "Mais tarde" (novo) |
| Premium terminou (assinatura expirada ou cancelada) | Pop-up com a coroa, uma vez por período (novo) |
| Item novo liberado na loja (nível, etapa, conquista) | Toast com o item (novo) |
| Pagamento recebido mas ainda não confirmado (Google Play) | Toast (novo) |
| Backup exportado / importado | Toast |

Toasts aparecem **um por vez** (fila, sem repetir a mesma mensagem) e esperam enquanto um pop-up está na tela. O app não usa `alert()`, `confirm()` nem `prompt()`.

## Sons e vibração

| Evento | Som | Vibração |
|---|---|---|
| Fim do foco | o sinal escolhido (sino, suave ou brilhante) | 2 pulsos |
| Fim da pausa | sinal próprio, descendente | 3 pulsos curtos |
| Recompensa | moedas | 1 pulso |
| Conquista / meta / nível / compra | fanfarra curta | padrão de comemoração |
| Início da sessão | dois toques curtos | 1 pulso curto |
| Nova etapa da cafeteria | arpejo ascendente | padrão longo |

Todos os sons são sintetizados no aparelho (sem arquivos de áudio). Respeitam **Sons** e **Vibração** em Configurações e o modo do aparelho (acima). Um fim de timer percebido mais de 10 s depois (app fechado/em segundo plano) não toca nada: a notificação já avisou.

## Central de configurações

Configurações → Preferências: Sons (com teste), Vibração, Notificações. Com notificações ligadas: fim do foco, fim da pausa, lembretes de tarefas, lembrete diário (horário), lembrete de meta, horário silencioso (início/fim), **Testar notificação**, avisos de permissão/bateria/alarmes exatos e a explicação dos limites. A permissão de notificação só é pedida ao ligar as notificações (ou ao testar). `VIBRATE` é uma permissão comum, nunca perguntada.

## iOS (futuro)

O código de plataforma fica atrás de adaptadores: `src/lib/device.ts` (plugin `FocusDevice`: `getStatus`, `vibrate`, `openNotificationSettings`, `openAppSettings`) e o `@capacitor/local-notifications`, que também existe no iOS. Um app iOS precisa apenas de um plugin `FocusDevice` em Swift com os mesmos métodos; o planejamento (`planNotifications`) é puro e independe da plataforma.
