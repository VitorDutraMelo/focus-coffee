# Google Play — Segurança dos dados (Data safety)

Respostas para o formulário **Play Console → Conteúdo do app → Segurança dos dados**, com base no que o código faz de fato (versão 1.1.0).

| Pergunta | Resposta | Por quê |
|---|---|---|
| O app coleta ou compartilha algum dos tipos de dados do usuário exigidos? | **Não** | Nenhum dado sai do aparelho. Não há servidor, conta, analytics, anúncios nem SDK de terceiros. |
| Todos os dados do usuário são criptografados em trânsito? | Não se aplica (nada é transmitido) | O app não faz requisições de rede. |
| Você oferece uma forma de os usuários pedirem a exclusão dos dados? | Não se aplica / os dados ficam no aparelho | O usuário apaga tudo em Configurações → Reiniciar progresso ou desinstalando o app. |

Notas para conferência:
- "Coletar" no Play significa **transmitir para fora do aparelho**. Dados processados só localmente (tarefas, sessões, nome/apelido digitado) **não** contam como coleta.
- O backup é um arquivo que o próprio usuário exporta e decide para onde enviar (folha de compartilhamento do Android). Isso é ação iniciada pelo usuário, não coleta.
- Notificações são locais (`@capacitor/local-notifications`); não usam Firebase/FCM.
- A permissão `INTERNET` vem do Capacitor, mas o app carrega tudo de dentro do APK.
- Se um dia for adicionado analytics, anúncios, login ou sincronização na nuvem, **este formulário precisa ser refeito antes** da atualização.

URL da política de privacidade: `https://<seu-endereço-público>/legal/privacy.html`
