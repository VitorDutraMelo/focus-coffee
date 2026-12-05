# Google Play — Segurança dos dados (Data safety)

Respostas para **Play Console → Conteúdo do app → Segurança dos dados**, com base no que o código faz (versão 1.2.0). A partir da 1.2 o app Android usa **Google AdMob** (anúncios, com consentimento UMP) e **Google Play Billing** (compras), então o formulário da 1.1 ("não coleta nada") **precisa ser refeito antes de publicar a 1.2**.

## Visão geral

| Pergunta | Resposta |
|---|---|
| O app coleta ou compartilha algum dos tipos de dados exigidos? | **Sim** |
| Todos os dados coletados são criptografados em trânsito? | **Sim** (HTTPS: AdMob, Google Play e o servidor de verificação) |
| Há uma forma de pedir a exclusão dos dados? | Os dados de jogo ficam só no aparelho (Configurações → Reiniciar progresso ou desinstalar). O servidor de verificação não guarda nada. Dados de anúncios: redefinir/excluir o ID de publicidade no Android. |

## Tipos de dados (marque estes)

| Categoria → tipo | Coletado | Compartilhado | Por quem / para quê | Obrigatório? |
|---|---|---|---|---|
| **IDs do dispositivo ou outros IDs** → ID do dispositivo ou outros IDs (ID de publicidade) | Sim | Sim (Google, AdMob) | SDK AdMob: **Publicidade ou marketing**, **Análise** (medição de anúncios), **Prevenção de fraudes, segurança e conformidade** | Sim para usuários não Premium no Android (o usuário pode redefinir/excluir o ID no sistema) |
| **Atividade no app** → Interações no app (interações com anúncios) | Sim | Sim (Google, AdMob) | SDK AdMob: **Publicidade ou marketing**, **Análise** | Sim (para quem vê anúncios) |
| **Informações e desempenho do app** → Diagnóstico | Sim | Sim (Google, AdMob) | SDK AdMob: **Análise**, **Prevenção de fraudes** | Sim |
| **Local** → Local aproximado (derivado do IP) | Sim | Sim (Google, AdMob) | SDK AdMob: **Publicidade**, **Prevenção de fraudes** | Sim |
| **Informações financeiras** → Histórico de compras | Sim | Não | App/servidor próprio: **Funcionalidade do app** (verificar e liberar compras). Só o ID do produto e o token da compra são enviados; o servidor não armazena. | Não (só quando o usuário compra) |

Marque **"Os dados são processados de forma temporária"** (processamento efêmero) para o histórico de compras: o servidor de verificação só consulta a Google Play e responde, sem gravar.

**Não** marque: nome, e-mail, contatos, localização precisa, fotos, arquivos, mensagens, saúde. O nome/apelido, tarefas e sessões **não saem do aparelho** e por isso não contam como coleta.

## Notas para conferência
- Os dados do pagamento (cartão, conta Google) ficam com a Google Play; o app nunca os recebe. Pagamentos pela Google Play não precisam ser declarados como "Informações financeiras → Informações de pagamento".
- O identificador anônimo enviado à Google Play no `obfuscatedAccountId` é um SHA-256 de um número aleatório da instalação; não é ligado a uma pessoa.
- A versão **web** não tem anúncios nem compras (o formulário vale só para o app Android).
- Declaração de **Anúncios** (Conteúdo do app → Anúncios): **Sim, meu app contém anúncios**.
- Declaração do **ID de publicidade** (Conteúdo do app → ID de publicidade): **Sim**, usado para **Publicidade ou marketing** e **Análise**. O manifesto final inclui `com.google.android.gms.permission.AD_ID` (vem do SDK de anúncios).
- Se um dia for adicionado analytics, login ou sincronização, este formulário precisa ser refeito antes da atualização.

URL da política de privacidade: `https://<seu-endereço-público>/legal/privacy.html`
