# Monetização — Premium, pacotes temáticos e AdMob (V1.2)

Como a monetização funciona e **o que o dono do app precisa configurar** para vender de verdade. Nada disto exige mudar o código: só cadastros no Google Play Console, no AdMob, na Cloudflare e variáveis no GitHub. Nenhuma chave privada fica no repositório.

## Visão geral

| Peça | Onde está | Situação sem configuração |
|---|---|---|
| Plugin nativo de faturamento (Play Billing 9.1) | `android/app/src/main/java/com/focuscoffee/app/billing/BillingPlugin.java` | Funciona; os produtos só aparecem depois de criados no Play Console |
| Regras (acesso, bônus, anúncios) | `src/domain/monetization.ts` | — |
| Loja no app (comprar, restaurar, gerenciar) | `src/monetization/store.ts`, `src/screens/Premium.tsx` | — |
| Verificação de compras | Worker `focus-coffee`: `POST /api/verify` (`src/server/`) | Responde `503 not_configured`; o app libera a compra **provisoriamente** e confirma (acknowledge) no aparelho |
| Anúncios (AdMob + consentimento UMP) | `src/monetization/ads.ts` | Usa os **IDs de exemplo do Google** (só anúncios de teste, sem receita) |

A versão **web** continua gratuita, sem anúncios e sem compras (mostra um aviso de que o Premium está no app Android).

## 1. Produtos no Google Play Console

O app precisa estar publicado em pelo menos uma faixa de teste (interno) com o AAB 1.2.0 ou mais recente para que o Play Console libere a criação de produtos.

**Monetizar → Produtos → Assinaturas → Criar assinatura**
- ID do produto: `premium` (exatamente)
- Planos básicos (base plans):
  - `monthly` — renovação automática, 1 mês. Preço: **£2.99** (Reino Unido)
  - `yearly` — renovação automática, 1 ano. Preço: **£24.99** (o app mostra a economia em %, ≈30%)
  - Use "Definir preços → converter para outros países" no Play Console para gerar os preços locais (R$, €, US$…). O app **sempre** mostra o preço localizado que a Google Play devolve; enquanto os produtos não existirem, mostra £2.99 / £24.99 marcados como *preço de referência* e o botão de assinar fica desativado. Esses valores ficam em `REFERENCE_PRICES_GBP` (`src/domain/monetization.ts`) — mantenha igual ao Play Console.
- Opcional: uma oferta de teste grátis de 7 dias no plano anual (o app mostra "teste grátis" quando a oferta existe).
- Ative os planos.

**Monetizar → Produtos → Produtos no app → Criar produto** (três, todos "não consumível" — compra única)
| ID | Nome | Preço sugerido |
|---|---|---|
| `pack_japanese` | Japanese Coffee | £1.99 |
| `pack_london` | London Coffee | £1.99 |
| `pack_christmas` | Christmas Coffee | £1.99 |
| `pack_luxury` | Luxury Coffee | £2.99 |

Os IDs precisam ser exatamente esses: o app e o servidor só aceitam essa lista (um teste garante que as duas listas são iguais).

**Perfil de pagamentos**: o Play Console exige um perfil de pagamentos (dados bancários e fiscais) antes de vender. Isso é feito pelo dono da conta.

## 2. Servidor de verificação (Cloudflare Worker)

O mesmo Worker que serve o site (`focus-coffee`) agora atende `/api/verify` e `/api/health`. Ele consulta a **Google Play Developer API** com uma conta de serviço.

1. **Google Cloud Console** (qualquer projeto seu): APIs e serviços → ative a **Google Play Android Developer API**.
2. IAM → Contas de serviço → **Criar conta de serviço** (sem papéis no projeto). Abra-a → Chaves → **Adicionar chave → JSON**. O arquivo baixado é a credencial: **não envie para o GitHub nem por chat**.
3. **Play Console → Usuários e permissões → Convidar usuário**: o e-mail da conta de serviço (`…@….iam.gserviceaccount.com`), com acesso ao app Focus Coffee e as permissões **Ver informações financeiras** e **Gerenciar pedidos e assinaturas**.
4. **Cloudflare → Workers & Pages → focus-coffee → Configurações → Variáveis e segredos → Adicionar → tipo Secret**
   - Nome: `GOOGLE_SERVICE_ACCOUNT`
   - Valor: o conteúdo inteiro do arquivo JSON.
   - (Alternativa no terminal do seu computador: `npx wrangler secret put GOOGLE_SERVICE_ACCOUNT` e cole o JSON.)
5. Confira: abra `https://<endereço-do-worker>/api/health` → deve responder `{"ok":true,"verification":"configured"}`.

Pode levar até 24 h para a permissão da conta de serviço valer no Play Console.

**Segurança**: o servidor só aceita os 4 IDs de produto, tokens com formato válido e chamadas do próprio site ou do app Android (CORS). Ele não guarda nada: apenas pergunta à Google Play se a compra é válida, confirma (acknowledge) e responde.

## 3. AdMob

1. Crie uma conta em **admob.google.com**, adicione o app Android `com.focuscoffee.app` (depois de publicado, vincule à Play Store).
2. Crie **um** bloco de anúncios: **Premiado (Rewarded)** — recompensa 25 moedas. O app não usa intersticiais, banners nem anúncios de abertura.
3. **Privacidade e mensagens → GDPR**: crie e publique uma mensagem de consentimento (o app já mostra o formulário UMP quando necessário). Faça o mesmo para "Regulamentações estaduais dos EUA" se quiser.
4. Publique o arquivo **app-ads.txt** que o AdMob mostrar: coloque-o em `public/app-ads.txt` e informe o site do desenvolvedor na ficha da Play Store (o domínio precisa ser o mesmo).

## 4. Variáveis no GitHub (não são segredos)

**GitHub → Settings → Secrets and variables → Actions → aba Variables → New repository variable**

| Variável | Valor |
|---|---|
| `FC_ADMOB_APP_ID` | ID do app no AdMob (`ca-app-pub-XXXXXXXX~YYYYYYYY`) |
| `VITE_ADMOB_REWARDED_ID` | ID do bloco premiado (`ca-app-pub-XXXXXXXX/ZZZZZZZZ`) |
| `VITE_API_BASE` | Endereço público do Worker, ex.: `https://focus-coffee.<sua-conta>.workers.dev` (sem barra no fim) |

Depois rode o workflow **Android** de novo (Actions → Android → Run workflow). Sem essas variáveis o build usa os IDs de teste do Google e o app libera compras provisoriamente.

Esses IDs são públicos por natureza (ficam dentro do APK), por isso são *variables*. As chaves de assinatura continuam como *secrets* (`docs/ANDROID.md`).

## 5. Testar antes de publicar

1. **Play Console → Configuração → Teste de licença**: adicione as contas Google de teste. Elas compram sem cobrança, e as assinaturas renovam em minutos (mensal ≈ 5 min).
2. Publique o AAB na faixa **Teste interno** e instale pelo link de teste (compras não funcionam em APK instalado à mão com outro ID; use o app da Play Store, `com.focuscoffee.app`).
3. Confira: assinar mensal → o botão de vídeo some, a coleção Luz das Estrelas é liberada, +10% de moedas; cancelar → ao expirar, a cafeteria volta aos itens gratuitos; comprar um pacote → itens liberados; desinstalar e reinstalar → **Restaurar compras** devolve tudo; pagamento pendente (cartão de teste "lento") → nada é liberado até aprovar.
4. Anúncios: enquanto os IDs de teste estiverem em uso, os anúncios mostram o selo "Test Ad". Com os IDs reais, **não clique nos próprios anúncios**; adicione seu aparelho como dispositivo de teste no AdMob.

## Regras do produto (resumo)
- Nada que era gratuito ou comprável com moedas foi bloqueado.
- Premium (£2.99/mês, £24.99/ano de referência): sem anúncios, coleção exclusiva Luz das Estrelas (5 itens), +10% de moedas por sessão de foco concluída (arredondado para baixo; regra completa em GAME_RULES.md §3b). É a única regra que muda a quantidade de moedas.
- 4 pacotes temáticos de 5 itens: Japanese, London, Christmas e Luxury Coffee.
- Único anúncio: vídeo premiado opcional, +25 moedas, até 5 por dia, só quando o usuário toca no botão e nunca durante uma sessão de foco (em andamento ou pausada). Sem intersticiais, banners ou anúncios de abertura.
- Compras não vão no backup; são restauradas pela conta Google Play.
- Ao expirar/reembolsar, os itens pagos são trocados pelos gratuitos; moedas e progresso ficam.

## Segurança das compras
- **Validação**: com o servidor configurado, só libera o que a Google Play Developer API confirma (`/api/verify`); tokens falsos ou reembolsados não liberam nada.
- **Restauração**: a cada abertura do app (e a cada hora de uso) a lista de compras é relida da Google Play e as permissões são reconstruídas do zero; *Restaurar compras* faz o mesmo na hora.
- **Cancelamento**: a assinatura cancelada continua até o fim do período pago ("Não será renovado") e depois expira.
- **Expiração**: ao expirar (mesmo com o app aberto), os itens Premium são trocados pelos gratuitos; moedas e progresso ficam.
- **Antifraude**: compras pendentes nunca liberam; compras rejeitadas pelo servidor não são confirmadas; o backup não carrega compras; itens pagos não podem ser comprados com moedas nem marcados como "possuídos"; ID anônimo da instalação enviado à Google Play; o servidor só aceita os 5 produtos do app e chamadas do próprio app.
- **Sem servidor** (fase de testes, sem contas): a compra é liberada pela palavra da Google Play no aparelho por até 3 dias de cada vez, reconferida a cada abertura. **Com servidor mas sem rede**: só vale uma compra feita nos últimos 3 dias ou uma já verificada antes neste aparelho — bloquear a internet não libera nada novo.
- **Confirmação (acknowledge)**: feita pelo servidor e também pelo aparelho, para que uma falha do servidor nunca faça o Google reembolsar uma compra verdadeira após 3 dias.

## Limitações conhecidas
- Sem notificações em tempo real do Google (RTDN): o status da assinatura é revalidado ao abrir o app e a cada hora em uso. Um reembolso só é refletido na próxima verificação.
- Sem servidor configurado, uma compra fica "provisória" até o servidor responder; o Google Play continua sendo a fonte de verdade na restauração.
