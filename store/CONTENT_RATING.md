# Google Play — Classificação de conteúdo (questionário IARC)

**Play Console → Conteúdo do app → Classificação de conteúdo.** Categoria sugerida: **Utilitário, produtividade, comunicação ou outro** (não "Jogo": a parte de jogo é decorativa e o app é um timer de produtividade).

Respostas (todas baseadas no conteúdo real do app):

| Tema | Resposta |
|---|---|
| Violência, sangue, medo | Não |
| Sexualidade, nudez | Não |
| Linguagem imprópria | Não |
| Drogas, álcool, tabaco | Não (o app trata de café) |
| Jogos de azar / apostas simuladas | Não. Moedas são ganhas com tempo de foco (ou um vídeo recompensado opcional), não podem ser compradas com dinheiro e não há sorteios ou caixas surpresa. Os itens pagos são vendidos diretamente, sem aleatoriedade. |
| Interação entre usuários / chat / conteúdo gerado compartilhado | Não |
| Compartilha localização | Não |
| Compras digitais | **Sim** (assinatura Premium e pacotes temáticos pela Google Play) |
| Anúncios | **Sim** (Google AdMob; responda **Sim** também em *Conteúdo do app → Anúncios*) |

Resultado esperado: **Livre / Everyone / PEGI 3**, com os avisos "Contém anúncios" e "Compras no app" na ficha.

Outros itens de *Conteúdo do app*:
- **Público-alvo**: **13+** (mantenha; com anúncios, incluir faixas abaixo de 13 exige a Política para Famílias, SDKs de anúncios certificados para famílias e anúncios não personalizados). O app é adequado para todos, mas não é feito especificamente para crianças.
- **App de notícias**: Não. **App governamental**: Não. **Recursos financeiros**: Nenhum. **Saúde**: Não é app de saúde.
- **Permissão de alarme exato (SCHEDULE_EXACT_ALARM)**: não exige declaração (só `USE_EXACT_ALARM` exige). O usuário concede nas configurações do sistema, e o app explica isso em Configurações.
