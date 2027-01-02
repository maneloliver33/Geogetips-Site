# Glossário do texto de tela

O que cada termo do domínio vira em inglês, e por quê. Vale para os dicionários
desta pasta, para `src/lib/perguntas.ts`, para as `keywords` do layout raiz e
para qualquer texto novo.

**Por que existe:** o risco da #218 nunca foi traduzir — foi traduzir o mesmo
termo de dois jeitos em arquivos diferentes. Medido antes de começar, nas 570
strings de tela: `apostas` aparece em 12 dos 18 dicionários, `casa` em 11,
`ROI` em 11, `lucro` em 10. Divergir em qualquer um deles deixa o site falando
duas línguas sobre a mesma coisa, e nenhum teste pega isso, porque cada
dicionário tem o seu teste e todos ficam verdes.

**A chave não se traduz.** Mesma regra que a #128 fixou em `caminhos.ts`:
chave é identificador, valor é nome. `apostas: "Bets"`, nunca `bets: "Bets"`.
Traduzir chave quebra em silêncio; não traduzir valor deixa o site pela metade.

**O docblock não se traduz.** É documentação de quem mantém, e o repositório
é em português — `AGENTS.md`, `CLAUDE.md`, as mensagens de commit. Só o valor
das strings é texto de tela. Mas docblock que **cita** uma string traduzida
tem de citar o texto novo: docblock que descreve o código errado é defeito
neste projeto.

## O alcance desta tabela como prova (#480, #499)

Desde a #480 a tabela **executa**: `preparo.test.ts` lê as linhas daqui, vira
pares, e reprova a tradução que contraria um deles. Ela não é só convenção
escrita — mas também não cobra tudo, e o que ela não cobra tem de estar escrito,
senão quem traduz confia numa cerca que não existe.

**O que ela cobra.** Campo cujo valor inglês é, **por inteiro**, um termo da
tabela. `Avg. odd` é termo e tem de virar `Odd méd.`; se alguém escrever o campo
inteiro como o termo, a palavra é a decidida aqui.

**O que ela não cobra: termo dentro de frase.** "On the stake of settled bets" é
frase, não termo — aí a tabela não manda na redação, manda só na palavra quando
ela é o campo todo. Então as dezessete perguntas e as vinte e sete respostas do
FAQ, que falam de profit, ROI, win rate, stake e bookmaker **em prosa**,
continuam por conta de quem escreve. Isto é desenho, não lacuna por fazer:
varrer prosa acenderia uso legítimo em massa, e cada aceso viraria linha nova de
glossário a decidir.

**Até onde ela enxerga.** Medido em 17/12/2026, nos 21 dicionários de
`EM_PREPARO`: **763 campos**, dos quais **58** têm valor inglês que é um termo da
tabela e portanto são comparados. Até a #499 eram **470 campos e 50 comparações** —
a prova desistia em silêncio diante de montador, e os quatro dicionários com mais
prosa eram os mais cegos. Hoje a prova e a sonda de contagem são a **mesma**
travessia, então a cobertura das duas é igual por construção.

**O que fica fora por não ser legível.** Montador que nenhum molde de argumento
consegue chamar sai da conferência — mas não em silêncio: ele aparece por nome
numa lista, e a prova `não tem montador que a sonda não consiga ler` fica
vermelha até alguém escrever como se confere a frase dele. Hoje a lista está
vazia.

---

## As duas decisões do Carlos (04/12/2026)

| português | inglês | por que, e não a alternativa |
| --- | --- | --- |
| casa (de apostas) | **bookmaker** | entendido no Reino Unido, Europa, Austrália, Índia e África — a maior parte do público de apostas fora dos EUA. `sportsbook` é americano e soa técnico para o resto |
| taxa de acerto | **win rate** | transparente na primeira leitura, sem jargão, e é o termo de planilha e painel de registro em inglês. `hit rate` faz pensar em cache; `strike rate` é turfe britânico |

### E uma terceira, de 05/12/2026: `og:locale` fica `en_US`

A grafia deste glossário é **britânica** — "Maths", "Analysed odd", "colour" —
e `src/lib/caminhos.ts` declara `og: "en_US"`. A discordância é decidida, não
esquecida: o `og:locale` é dica de região para quem monta a prévia do link, e o
mercado maior é o americano; a grafia é da voz do site. O motivo está no
docblock de `TEXTO_EM`, para ninguém "consertar" a tabela depois.

---

## O que já estava em inglês, e fica

O vocabulário do domínio já era meio inglês antes desta issue. **Não mexer:**

`green` · `red` · `void` · `odd` / `odds` · `ROI` · `tip` / `tips` · `stake` ·
`hold` · `surebet` · `Kelly` · `feed` · `Telegram` · `MMA`

`Green`, `Red` e `Void` aparecem com inicial maiúscula quando são rótulo de
coluna ou de contagem, e minúsculas dentro de frase. É como já estão.

---

## Os números e as medidas

| português | inglês |
| --- | --- |
| banca | bankroll |
| unidade / unidades | unit / units |
| lucro | profit |
| prejuízo | loss |
| lucro / perda | profit / loss |
| valor apostado, total apostado | total staked |
| retorno | return |
| valor esperado | expected value |
| odd justa | fair odds |
| maior queda | max drawdown |
| média | average (`Odd méd.` → `Avg. odd`) |
| contagem | count |
| resultado | result |
| resultado consolidado | overall result |
| finalizadas | settled |
| pendente / pendentes | pending |
| anulada | void |
| em andamento | in progress |

**`maior queda` → `max drawdown`** e não "biggest drop": é o termo que quem
acompanha banca já conhece, e a #218 não é hora de inventar vocabulário.

**`total apostado` → `total staked`** e não "total bet": `staked` é o verbo do
domínio, e evita a ambiguidade de `bet` como substantivo e verbo na mesma
frase.

## As pessoas e as coisas

| português | inglês |
| --- | --- |
| aposta / apostas | bet / bets |
| adm / adms | tipster / tipsters |
| entrada (a tip enviada no canal) | tip |
| grupo | group |
| canal | channel |
| planilha | spreadsheet |
| planilha pública | public spreadsheet |
| partida | match |
| mercado | market |
| esporte | sport |
| mês / meses | month / months |
| período | period |
| intervalo (de datas) | date range |

**`adm` → `tipster`** já estava decidido: a rota `/adms` virou `/tipsters` na
#128, e o nome tem de concordar com o endereço.

> **Esta linha não volta atrás (#478).** A tabela acima é o caminho de ida: o
> que o site dizia em português na #218 e o que passou a dizer em inglês. Na
> volta ao português, `tipster` **fica**. "adm" era gíria do canal, dita para
> quem já estava lá dentro; "tipster" é a palavra que quem procura aposta usa, e
> a rota `/tipsters` já concorda com ela nos dois idiomas. Quem traduzir
> `adms.ts` escreve "tipster", e `preparo.test.ts` tem a exceção com este
> mesmo motivo em `FORA_DO_GLOSSARIO`.

**`entrada` → `tip`.** No corpus, "entrada" é sempre a tip publicada no canal
("Toda entrada é registrada na hora", "Cada entrada enviada no canal vira uma
linha"). Não é stake, não é entry.

## As telas

| rota | título em inglês |
| --- | --- |
| `/en` | GeogeTips — Maths that wins |
| `/en/dashboard` | Performance Dashboard |
| `/en/bets` | Bet Feed |
| `/en/history` | Month-by-Month History |
| `/en/tipsters` | Tipster Performance |
| `/en/stats` | Stats & Patterns |
| `/en/faq` | Frequently Asked Questions |
| `/en/calculator` | Expected Value Calculator |

## Os documentos

Não são tela de dado, e por isso ficam fora da tabela acima: o título deles é o
nome de um documento, não o nome de uma tela. Só o rodapé os lista.

| rota | título em inglês |
| --- | --- |
| `/en/terms` | Terms of Use |
| `/en/privacy` | Privacy Policy |

## A tela atrás de bandeira

Não mostra dado e não é documento, e por isso fica fora das duas tabelas
acima. É a primeira tela do site que responde ou não conforme uma variável de
ambiente: com `NEXT_PUBLIC_SHOW_PRODUCTS` desligada — que é o estado em
produção — a rota redireciona para a home (307) e nenhum link para ela é
desenhado.

Pede para não ser indexada e fica fora do sitemap, como a calculadora.

| rota | título em inglês |
| --- | --- |
| `/en/products` | Products & Services |
| `/en/oddlogger` | OddLogger manual |

## O slogan

`Matemática para ganhar` → **`Maths that wins`**
`Feito com dados, não achismo` → **`Built on data, not hunches`**

`Maths` e não `Math`: o público é majoritariamente de inglês britânico pela
mesma razão que escolheu `bookmaker`. É a linha mais brand-sensitive do
glossário — se o Carlos preferir outra, é a única troca que não tem argumento
técnico contra.

## O plural, e por que não mudou nada

`contagem(n, uma, varias, idioma)` em `forma.ts` usa `n === 1 ? uma : varias`, e isso
**já é a regra do inglês**: `1 bet`, `0 bets`, `2 bets`. O docblock dela
previa que a virada mudaria a saída no caso zero; não muda, porque a função
congelou a semântica que o inglês também tem. Em português o site escrevia
"0 apostas" contra o CLDR, que manda singular — era essa a divergência, e ela
desaparece sozinha.

---

## O que a conferência mudou depois de traduzido

Quatro varreduras conferiram os dicionários uns contra os outros, e não
cada um contra si — que é justamente o que teste de dicionário não faz. O que
elas acharam, e o que foi decidido:

| decisão | onde |
| --- | --- |
| **recorte** (a janela de aba + intervalo) → `view` | `painel.ts` |
| **seleção** (a perna de uma múltipla) → `selection` | `calculadora.ts` |
| rótulo de **cartão de indicador** vai em caixa de título | as cinco telas |
| nome curto de **termo** e **coluna de tabela** ficam em caixa de frase | `perguntas.ts`, `historico.ts` |

As duas primeiras são a mesma palavra em português e **não podem** ser a mesma
em inglês: num site de apostas, "selection" é a aposta que se escolheu. A
tradução tinha colapsado as duas, e nenhuma tela mostra as duas ao mesmo tempo
— por isso nenhum teste reclamaria.

As duas últimas são a regra de caixa. O Histórico tinha capitalizado dois
cartões e deixado dois em caixa de frase, com os dois lados presos por teste
verde; os quatro cartões agora seguem o português ("Resultado Consolidado" →
"Overall Result") e os cinco do Painel.

### A segunda conferência, por lente adversária

Depois das varreduras, uma revisão leu o diff inteiro em seis eixos — fatos,
consistência, código morto, documentação, idioma e regressão —, e cada achado
passou por uma lente cética encarregada de **derrubá-lo**. Trinta e cinco
sobreviveram. Quatro mexem no que o visitante lê, e por isso são decisão:

| decisão | onde |
| --- | --- |
| a fração vem **antes**: `1/4 Kelly`, `full Kelly` | `calculadora.ts` |
| o exemplo de milhar segue `LOCALE_DE_ENTRADA`, e não o idioma | `controles.ts`, `calculadora.ts` |
| a preposição da aba é da frase, escrita nos dois casos | `painel.ts` |
| palavra-chave de metadado não afirma o que o site nega | `layout.tsx` |

**`Kelly full` não é inglês.** O cabeçalho do cartão escrevia "Kelly full" e o
rodapé do mesmo cartão escrevia "full Kelly" — e a ordem certa é a do rodapé.
As duas formas estavam presas por teste verde, uma de cada lado.

**O exemplo de milhar não acompanha o idioma do texto, e sim o locale que lê o
número.** A tradução pôs "a comma can separate thousands, as in 1,000", que é a
regra do inglês — mas `LOCALE_DE_ENTRADA` ainda era `pt-BR`, e
`lerNumeroDigitado("1,000")` devolvia **1**. Quem seguisse a instrução punha um
real de banca sem ver recusa nenhuma. O exemplo voltou ao ponto, e o docblock
passou a dizer de onde ele sai.

A #224 fechou o caso dos dois lados: virou a constante **e** tirou o exemplo da
prosa. Ele agora entra escrito por `escreverUnidade`, no mesmo locale que
`lerNumeroDigitado` consulta, e o teste amarra escritor a leitor
(`lerNumeroDigitado(exemplo) === EXEMPLO_DE_MILHAR`). A frase também deixou de
**nomear** o separador: dizer "a comma" exigiria um mapa de símbolo para
palavra inglesa que não fecha — `fr-FR` e `sv-SE` agrupam com espaço estreito
sem quebra, que não tem nome em frase, e `de-CH` usa apóstrofo. O exemplo
mostrado carrega a informação inteira sem vocabulário por locale.

**A preposição é da frase, não do período.** Esta entrada dizia o contrário
até a #172, e a história importa porque as duas metades estavam certas em
momentos diferentes.

O defeito original (#218) era real: três frases do Painel traziam o "in"
datilografado e escreviam **"in all months"** na vista mais usada do site, ao
lado de um cabeçalho que escrevia "over all months". O conserto foi pôr a
preposição num campo, `prefixo`, e fazer as três lerem de lá. A aba agregada
passou a ter asserção — não tinha, e é por isso que ninguém viu.

O que aquele conserto não resolvia é que preposição **não acompanha o
período**: acompanha o verbo da frase em que o período entra. "Profitability by
sport over all months" é, em português, "no conjunto dos meses" — e aí a
preposição e o nome deixam de ser duas peças encaixáveis. Um campo com uma
palavra de gramática inglesa dentro é dado que não atravessa para outro idioma,
e ainda trava a ordem: idioma que ponha o período antes da preposição não cabe.

Desde a #172, `periodoDaAba` devolve `{ agregado, nome }` — qual dos dois casos
é, e o nome dele. Cada frase é escrita por extenso nos dois casos. É mais
caractere, e é o ponto: a frase inteira é o que se traduz. O que prende o "in
all months" de voltar são as asserções do ramo de mês em `adms.test.ts`,
`estatisticas.test.ts`, `apostas.test.ts` e `painel.test.ts`.

**Palavra-chave não é lugar de afirmar.** "verified betting record" apareceu na
tradução sem existir no português, e o site diz o contrário três vezes: o
registro é automático, não verificado, e o rodapé promete explicitamente que
não há garantia. Virou "public betting record", que é o que `rotas.ts` já
promete.

Os outros trinta e um achados são documentação: docblock ou comentário que
citava uma string que a virada trocou. Pela regra deste arquivo, isso é defeito
— quem grepa a palavra da tela tem de chegar ao código que a escreve.

### A família de frases de falha de leitura foi somada na #176

Com o site em inglês, o aviso de erro de leitura saía bilíngue: título em inglês
("Could not read the spreadsheet") sobre um corpo em português, porque
`lib/sheets.ts`, as duas rotas de API e os dois hooks escreviam as frases de
falha à mão, fora do dicionário. O docblock de `avisos.ts` dizia que esse texto
vinha do Google e por isso não se traduzia; não vinha — era nosso.

Ficou para a #176, e lá a contagem desta seção mudou duas vezes. **Não eram
onze**: eram catorze. Faltavam a frase do cabeçalho em `sheets.ts`, que o
próprio comentário dela dizia chegar à tela, e quatro das rotas — grupo
indisponível, aba inválida, aba ausente e o corpo do `catch` do resumo.

E **não era metade inalcançável**: era quase tudo. O que as tornava invisíveis
não era o caminho do código, e sim que nenhuma conferência pintava a tela da
falha — o build da suíte roda com `NEXT_PUBLIC_USE_MOCK=1`, que nunca falha. O
que destravou foi perceber que a falha não precisa vir da planilha:
`e2e/falha-de-leitura.spec.ts` a fabrica com `page.route`, e as sete frases que
ficaram são medidas na tela pintada.

As catorze viraram sete códigos de causa (`src/lib/falhaDeLeitura.ts`). A
resposta da API carrega causa, nunca frase — e isso **tinha** de ser assim, não
por elegância: as duas rotas respondem com `revalidate = 60`, então uma frase
traduzida no corpo serviria um idioma a quem pediu outro.

### Um vazamento que a extração tinha deixado passar

`src/components/Navigation.tsx` escrevia "Entrar no grupo grátis" à mão, no
botão do menu de celular, em vez de ler `telegram.botao`. Era a última cópia
datilografada da extração da #127, e nenhum teste de dicionário a alcançava —
apareceu numa varredura de português em `src/components` e `src/app`, que fora
dela só achou nome de marca de casa de apostas.

### A camada de dados escrevia texto de tela, e a #226 desfez isso

A #218 saiu com cinco palavras portuguesas ainda chegando à tela pela camada de
dados: `SEM_CASA = "Sem Casa"` e `ADM_GERAL = "Geral"` (`lib/padroes.ts`),
`"Aposta Registrada"` e `"Aposta"` (`lib/linhas.ts`), e os rótulos do catálogo
de grupos (`lib/grupos.ts`). Ficaram fora dela, com issue própria, porque duas
eram **comparadas** por outro código e trocar o valor sem mexer na comparação
muda comportamento em silêncio — o pior defeito pequeno que a #151 mapeou.

A #226 as resolveu, e **não traduzindo**: a célula vazia passou a chegar vazia,
as duas sentinelas foram apagadas, e quem nomeia o campo é `CAMPO_VAZIO`, em
`forma.ts`. O catálogo de grupos foi para `texto/grupos.ts` (#171). O porquê de
apagar ser melhor que traduzir está no docblock de `lib/padroes.ts`: a
comparação do selo do adm vive num componente de cliente, então traduzir tinha
janela de defasagem de deploy, e esvaziar não tem.

A sentinela que **fica** é `ESPORTE_PADRAO = "Futebol"`: aquela é vocabulário da
planilha de verdade, e `chaveDoEsporte`, em `lib/esportes.ts`, a casa por
substring.

**Nomear a ausência não é "sempre que o campo estiver vazio".** A régua, que o
docblock do `CAMPO_VAZIO` detalha, é a de quem anuncia o campo: onde há rótulo
ao lado (`Bookmaker:`) ou cabeçalho de coluna em cima, a palavra entra — rótulo
com nada depois se lê como tela quebrada, não como "não informado". Onde é
pílula solta num cartão, a ausência da pílula já diz, e nada entra. E o CSV
continua exportando o campo cru: célula vazia numa planilha quer dizer "sem
dado", e frase de tela num arquivo de dados seria a mesma inversão, do lado de
fora.

### E o mercado de cada aposta continua em português, por decisão (#229)

A #226 tirou da camada de dados o texto que o **código inventava**. O mercado
("Over 2.5 Gols", "Tari Eason -6.5 Rebotes") não é disso: é **célula da
planilha**, como o nome da casa de apostas, e chega à tela crua porque a coluna
`TIP` da produção está em português.

Decidido pelo dono em **02/01/2027**, das três saídas da issue: **fica assim** —
o mercado segue em português, na planilha e na tela, e nenhuma linha de `src/`
muda por causa disso. Esta decisão **substitui a de 19/12/2026**, que escolhia
consertar na origem.

**Traduzir na exibição** caiu em 19/12/2026, por medição na API ao vivo sobre
1340 apostas: precisaria de um mapa de vocabulário aberto. São 1213 textos
distintos, e a mesma aposta chega escrita de várias formas — 328 linhas com
vírgula decimal contra 241 com ponto, `assistências` com acento em 116 e sem
acento em 42, e "ambos os times marcarem" em onze grafias. O que não casasse
sairia cru, e o site ficaria bilíngue de um jeito imprevisível.

**O OddLogger escrever o mercado em inglês** caiu em 02/01/2027, por duas
razões que a medição acima já continha e que não se tinham lido assim:

- o texto que o bot escreveria sai de `bets.description`, que é prosa digitada à
  mão pelos adms no canal. As onze grafias de "ambos os times marcarem" nascem
  ali. Pedir ao bot que traduza é pedir-lhe o mesmo mapa de vocabulário aberto
  que derrubou a saída anterior — só que do outro lado da fronteira do
  repositório, onde nenhuma trava daqui alcança. A única versão desta saída que
  funcionaria é operacional, e não de código: os adms passarem a escrever em
  inglês;
- e o erro passaria a ficar **na planilha**, que é o registro. Tradução errada
  na exibição é defeito de tela, e conserta-se sem tocar no dado; tradução
  errada na origem é dado errado.

**Fica como está** custa o visitante inglês ler português numa coluna. É uma
coluna só: `CASA` e `ADM` são nome próprio, `PARTIDA` é nome de time,
`RESULTADO` é vocabulário fechado da planilha, e `ESPORTE` **já é traduzido pelo
site** — `chaveDoEsporte` leva a célula a uma chave e `rotuloDoEsporte` escreve
o rótulo, então "Futebol" na planilha sai "Football" na tela. Sobra a `TIP`, e
nela a maior parte do texto já é jargão inglês: `Over`, `Under`, `ML`, `BTTS`,
`Sets`, mais nome de jogador e número.

O que **não** sustenta esta decisão é o tradutor do navegador. A página declara
`lang="en"` (`src/app/layout.tsx`), e é pela língua declarada que o navegador
decide oferecer a tradução — numa página que se diz inglesa a oferta
provavelmente nem aparece, e quem chega pelo canal abre o link no navegador
interno do Telegram, do YouTube ou do Instagram, onde ela aparece menos ainda.
A decisão é "o mercado fica em português e visível", não "o navegador resolve".

Como a planilha não vira, **o mock continua português**: espelhar a planilha
é o trabalho dele, e um mock mais inglês do que a produção seria uma
demonstração que mente. Por isso esta decisão não alarga a marca portuguesa da
varredura de língua da suíte: alargá-la agora deixaria vermelha a tela que está
certa.

O que o mock deixou de fazer foi **inventar**. As duas apostas que o atraso do
grupo pago esconde traziam quatro rótulos escritos à mão, em português, que
nunca espelharam célula nenhuma — e sobreviveram à virada de idioma inteira
justamente porque o atraso as esconde: a varredura lê o `main` de cada rota, e
elas nunca chegam lá. Agora o rótulo delas sai do próprio `id`, e
`demonstracao.test.ts` cobra a regra que as teria barrado, que não fala de
idioma: **todo campo de texto da demonstração é ou um valor que o espelho
também escreve, ou um rótulo montado a partir do `id`**.

A issue fecha aqui. O critério dela era o que o visitante lê, e o que ele lê
está decidido: português na `TIP`, inglês em todo o resto da linha.

Os números acima são de **19/12/2026** e refazem-se com `npm run checar:mercados`
(#671), que lê a planilha no ar como o `checar:casas` faz com as casas. Ele
conta também o que aquela medição não contou: **termos**, e não linhas. Linha
distinta conta nome de jogador e número, que nenhum mapa de tradução traduziria
— a conta que diria se o mapa é viável é a de termos, e ela nunca tinha sido
feita. Se um dia ela mudar muito, esta decisão merece ser relida.

---

## A virada dos números (#224)

A #218 traduziu as **palavras**; a #224 virou os **números**. São duas linhas
de decisão, em `src/lib/format.ts`, e três consequências que não se adivinham
a partir delas.

### A data vai por nome do mês, e a palavra é da camada de texto

`08/09/2026` é 8 de setembro para um britânico e 9 de agosto para um
americano, e o site é lido pelos dois: a leitura errada é **silenciosa**. O
formato decidido é `24 Aug 2026`.

Quem escreve é `dataPorExtenso`, em `forma.ts`, e **não** `src/lib/date.ts`.
Dois motivos, e o segundo é o que decide:

1. "Aug" é palavra, e a régua da #151 manda palavra para esta camada. `date.ts`
   está na cerca de `padroes.test.ts`, que o proíbe de importar `@/texto`.
2. `doISO` tem três chamadores, e um **não é tela**: `src/lib/data.ts` monta
   com ele as datas da demonstração do grupo pago. Um `doISO` que devolvesse
   `24 Aug 2026` não daria erro — `parseDateTimestamp` devolve 0 para o que
   não sabe ler, `aplicarAtraso` filtra por timestamp, e as apostas sumiriam
   caladas, com o teste de atraso passando em vazio.

Então `doISO` continua devolvendo `24/08/2026`, que é formato **do meio**.

Os doze meses vão à mão porque `Intl` não escreve este formato: `en-US` com
`month: "short"` devolve `Aug 24, 2026`, e `en-GB` devolve `24 Aug 2026` em
agosto mas `01 Sept 2026` em setembro, porque o CLDR britânico abrevia
setembro com quatro letras. Certo no mês da conferência, errado no seguinte.

### O "R$" perdeu o espaço, e isso é do `Intl`

Em `pt-BR` o `Intl` punha um espaço **inquebrável** (U+00A0) entre símbolo e
valor: `R$ 11.771,29`. Em `en-US` não põe nada: `R$11,771.29`. Não é
descuido de quem escreveu as asserções — é o CLDR de cada locale.

Onde o símbolo era desenhado à mão, o espaço saiu junto — e na #228 o símbolo
saiu inteiro, de todos eles. Nenhum dicionário escreve mais sinal de moeda, e
`forma.test.ts` tem a varredura que impede isso de voltar por uma porta nova:

| onde era | o que escreve agora |
| --- | --- |
| o adorno do campo de 1u (`controles.ts`) | `simboloDa(idioma, moeda)` |
| os três rótulos do eixo (`painel.ts`) | o prefixo de `prefixoDeMoeda(idioma, moeda)` |
| os botões `R$ 1` e `R$ 5` (`calculadora.ts`) | o mesmo prefixo, e por isso `R$1`, sem o espaço |
| o `(R$)` do campo de investimento | o **código** da moeda: `(BRL)`, `(USD)` |

Os botões continuam sendo **rótulo**, e não dinheiro formatado: `formatarReais(1, idioma)`
devolveria `R$1.00`, que é outra coisa na tela. O que mudou é de onde vem o
sinal — e o espaço, que o `Intl` põe quando o símbolo é o próprio código
(`CHF 1`, `SEK 1`) e não põe em real nem em euro. Datilografar um espaço
próprio acertava o real e errava 22 das 37 moedas medidas.

O rótulo do campo de investimento leva código, e não símbolo, porque `$` é
quatro moedas da lista ao mesmo tempo (USD, CAD, AUD, MXN) e o rótulo existe
justamente para dizer qual é.

A palavra "reais" sobrou num lugar só, de propósito: a resposta do FAQ que
fala da unidade **do grupo**. A planilha é em real, e aquela frase é sobre ela.

### O painel-ponte do Telegram ficava em pt-BR, e foi aposentado

Enquanto existiu, o painel era a vitrine do grupo brasileiro e a interface dele
era portuguesa de ponta a ponta — inclusive as palavras de campo vazio que a
#226 pôs no `cliente.html` dele. Um painel em português escrevendo `1.24u` e
`+9.69%` seria o mesmo defeito que estas issues desfazem, espelhado. A troca
ficava no gerador, com guarda de contagem, para `format.ts` não mudar o nome da
constante e o painel sair em inglês sem ninguém notar.

A #309 aposentou o painel: a Vercel saiu, e ele existia "enquanto a Vercel não
sai". Com ele foi embora a única superfície que formatava número noutro locale.

O que **não** mudou: o locale dos números nunca foi o único caminho. Três dos
quatro rótulos de faixa de odd de `apostas.ts` escrevem o ponto decimal dentro
da string, de propósito, e continuam assim — o quarto é `"All"`, sem número.

Fica registrado porque a pergunta "por que havia uma exceção ao locale do site?"
tem resposta, e quem a fizer daqui a um ano merece achá-la.

### O separador segue o idioma da tela, decidido em 18/12/2026

A constante fixa saiu na #468. Antes, `LOCALE_DOS_NUMEROS` era `en-US` para toda
tela, e a escolha estava tomada por omissão em vez de escrita: ninguém decidira
que o número ficaria inglês num parágrafo português, só nunca ninguém tinha
precisado de decidir.

As duas saídas eram defensáveis, e vale dizer qual se rejeitou. **Formato fixo**
mantém o mesmo número copiável entre idiomas, e há sites de dados que o fazem de
propósito — o custo é `11,771.29` no meio de uma frase em português. Ficou a
outra: o separador sai de `localeDosNumeros(idioma)`, e o idioma vem da rota.

O parâmetro é **obrigatório**, sem valor por omissão, e isso foi decisão e não
descuido: com omissão, uma chamada que esquecesse o idioma compilaria e
escreveria no idioma padrão, calada.

Dava para fechar esse buraco por varredura — é o que `caminhos.test.ts` já faz
com `caminho()`, com uma prova a medir **aridade** e outra a apanhar quem
escreve `IDIOMA_PADRAO` para se calar. Funciona, e custa uma prova por função:
aqui seriam vinte e seis, cada uma a contar argumentos de uma assinatura
diferente, e nenhuma a dizer se o idioma passado é o certo. Obrigatório, o
compilador dá a mesma garantia de graça e para todas de uma vez: a mudança
atravessou 45 arquivos, e cada chamada que faltava foi ele a apontar.

Três coisas foram medidas antes de virar código, porque nenhuma é óbvia a ler o
nome de um locale:

- **as casas decimais não dependem do locale.** BRL dá 2 em `en-US`, `pt-BR` e
  `es-419`; JPY dá 0 nos três. Vêm do ISO 4217. Por isso `casasDaMoeda` não pede
  idioma — pedir seria espalhar um parâmetro que não muda resposta nenhuma;
- **o símbolo depende, e mais do que se supunha.** O aviso antigo falava só do
  espaço (`R$ 11.771,29` contra `R$11,771.29`). Em espanhol latino-americano o
  `Intl` troca o símbolo pelo **código**: `BRL 11,771.29`, `USD 11,771.29`. No dia
  em que o espanhol entrar, os cartões dizem "BRL" e não "R$";
- **o espanhol latino-americano usa ponto decimal**, como o inglês. A suposição
  natural — "português e espanhol usam vírgula" — vale para `pt-BR` e falha para
  `es-419`.

Os rótulos de faixa de odd continuam datilografados, e a prova que os amarra ao
formatador continua a derivar **um** separador — o do idioma padrão — e a cobrar
os dois dicionários contra ele. Isso é o certo enquanto houver um idioma só, e
passa a ser errado no instante em que houver dois: o dicionário português
escreveria vírgula e a prova exigiria ponto.

O que entrou na #468 não foi a conferência por idioma; foi a **cerca** que a
torna obrigatória antes de ser precisa. `expect(IDIOMAS.length).toBe(1)` fica
vermelha no commit que acrescenta um idioma, com a frase a dizer o que fazer.
Vale a distinção porque a primeira versão desta entrada dava o trabalho como
feito, e quem a lesse nesse dia procuraria uma conferência que não existe.

### A mesma dívida, noutros seis arquivos, e como ela se cobra (#650)

Seis dicionários escrevem número **dentro da frase** e por isso declaram o idioma
dos próprios números, em duas linhas:

```ts
const NUMEROS_EN = "en" satisfies Idioma;
const NUMEROS_PT = NUMEROS_EN;
```

A primeira linha está certa, e é a mesma razão de sempre: um dicionário escreve um
idioma só, então o idioma dos números dele é constante, e não vem da tela como vem
nos cartões. A segunda é a dívida — o dicionário português manda formatar em
inglês, e no dia em que `"pt"` entrar em `IDIOMAS` as frases portuguesas escrevem
`11,771.29` onde a tela à volta escreve `11.771,29`.

O docblock de cada um desses arquivos dizia que o `Record<Idioma, …>` do mapa
"obriga a voltar aqui". **Medido, e não é garantia suficiente:** plantar `"pt"` em
`IDIOMAS` dá 103 erros de tipo, e nenhum nomeia estas constantes. O `Record`
obriga a visitar o arquivo, para ligar o dicionário — e ligá-lo compila com a
constante como está.

Até a #650 a única cerca que apanhava isto era a dos rótulos de faixa de odd, em
`apostas.test.ts`, e a mensagem dela dizia "cada dicionário **aqui**": "aqui" era
um arquivo de seis. Agora a lista é **varrida** do diretório, e a mensagem nomeia
cada arquivo com a contagem de usos. Varrida, e não datilografada, pela razão que
a #646 pagou noutra cerca: lista escrita à mão não vê o sétimo dicionário a entrar.

---

## O que esta tradução não resolvia, e o que resolveu depois

Esta seção dizia que o bloco de conformidade de `moldura.ts` estava traduzido
**ao pé da letra** e que isso não o tornava correto: ele continuava escrito para
a lei brasileira, com dois canais de apoio brasileiros, e trocá-los dependia de
uma decisão de jurisdição que ninguém podia tomar sozinho.

Estava certo, e durou enquanto a decisão não veio. **Veio em 07/12/2026, na
#130: Reino Unido.** O que ela decidiu, e o que a #307 executou:

| assunto | antes | hoje |
| --- | --- | --- |
| selo de idade | `18+` | `18+` — mantido por decisão |
| proibição para menores | `Prohibited for anyone under 18.` | mantida |
| canal de apoio | `Jogadores Anônimos` → `jogadoresanonimos.com.br` | `BeGambleAware` → `begambleaware.org` |
| linha de apoio em crise | `CVV 188` | `Samaritans 116 123` |

A idade ficou porque o Reino Unido é justamente onde a ausência chamaria
atenção, e porque custava zero — já estava na tela. Os canais saíram porque o
188 é a linha brasileira de prevenção ao suicídio e **não disca de fora do
Brasil**: a frase oferecia, em inglês, ajuda que não atendia quem a lia.

> **E a volta ao português desanda a troca (#474, 14/12/2026).** O argumento é o
> mesmo, virado ao contrário: o `116 123` do Samaritans não atende do Brasil, e
> mandar quem está em apuros ligar para um número que não toca é pior do que não
> dizer nada. O rodapé em português escreve **"Jogadores Anônimos · CVV 188"**,
> que é o par que o site já dizia antes da #218 — não é palpite novo, é a decisão
> antiga a valer outra vez no público para quem ela foi tomada.
>
> O **188** foi conferido contra os relatórios do próprio CVV, e não de memória:
> nacional, 24 horas, sem custo de ligação, por acordo com o Ministério da Saúde
> em vigor desde 2015.
>
> **O par rótulo→endereço não se traduz aqui.** No rodapé o nome é negrito, sem
> destino. Quem liga o par é `src/lib/perguntas.ts`, cujo docblock já avisa que
> "o par `ajuda` não se traduz sozinho" — quem traduzir aquela área troca rótulo
> e endereço ao mesmo tempo, ou o rodapé nomeia um serviço brasileiro enquanto o
> FAQ aponta para Londres. `juridico.ts` fica em inglês pela #451, e por isso
> continua a citar os serviços britânicos.

O que esta tradução continua não resolvendo é o **texto jurídico** — e não as
páginas, que já existem. Até a #455 este parágrafo dizia que `/en/terms` e
`/en/privacy` davam 404, o que era verdade em 11/12/2026 e deixou de ser quando a
#130 fechou. Conferido em 17/12/2026, direto no site no ar: as duas devolvem
**200**.

O que sobrou é outra coisa. `juridico.ts` tem só a chave `en`, como todo
dicionário desta pasta, e ao contrário de vinte e um deles **não tem irmão
`_PT`** — nem em preparo. Não é esquecimento: traduzir aquele texto exige decidir
**qual lei ele afirma**, que é a #451, e essa decisão é do dono. Por isso as duas
páginas citam os serviços britânicos em qualquer idioma que o site venha a servir,
até a #451 responder.

Traduzir sem avisar isto seria pior do que deixar em português: em português
pelo menos fica evidente para quem lê que o aviso é de outro país.

---

## O dicionário pede o idioma (#444)

Até a #443, cada acessador desta pasta era sem argumento — `textoDoPainel()` —
e devolvia o único dicionário que existia. O idioma era implícito: havia um só.

Desde a #444, **todos os acessadores desta pasta pedem o idioma**:

```ts
const PAINEL_POR_IDIOMA = { en: PAINEL } satisfies Record<Idioma, Molde<typeof PAINEL>>;

export function textoDoPainel(idioma: Idioma) {
  return PAINEL_POR_IDIOMA[idioma];
}
```

**Por que `satisfies Record<Idioma, ...>` e não um objeto solto.** É a trava. No
dia em que `IDIOMAS` de `src/lib/caminhos.ts` ganhar o segundo idioma, o tipo
`Idioma` cresce e estes vinte objetos passam a faltar uma chave — `npx tsc`
reprova os vinte, um por um, com o nome do dicionário que falta. Sem o
`satisfies`, o segundo idioma entraria devolvendo `undefined` em tempo de
execução, e a tela quebraria no navegador do visitante em vez de na bateria.

**Por que `Molde<…>` e não `typeof` direto (#465).** Porque era `typeof`, e
assim a trava não valia o que parecia valer. Os dicionários são `as const`,
então `typeof PAINEL` carrega os **literais ingleses** — e a tabela passava a
exigir que todo idioma tivesse exatamente o texto inglês:

```
Type '"Algo deu errado"' is not assignable to type '"Something went wrong"'.
```

Ela travava a existência da chave, e não a existência da tradução. `Molde` troca
literal por tipo sem soltar o resto: chave faltando continua `TS2741`, chave a
mais continua erro, função com outra assinatura continua reprovando. Ver
`src/texto/molde.ts`.

**Por que a tabela e não um `if`.** Mesma forma que a #128 já tinha fixado em
`caminhos.ts` para `textoEm(idioma)` → `TEXTO_EM[idioma]`: uma tabela por
idioma, indexada pelo tipo. Repetir o padrão poupa decidir de novo em cada
dicionário, e deixa o diff do segundo idioma ser só uma chave por tabela.

### De onde vem o idioma, em cada camada

| camada | como pede | por quê |
| --- | --- | --- |
| página de servidor | `await idiomaDaRota(params)` | `src/lib/metadados.ts`; dá `notFound()` se o segmento não é idioma publicado |
| `generateMetadata` | o `locale` que ela já estreita | o estreitamento já estava lá, para o canônico |
| componente de cliente | `useIdioma()` | `src/hooks/useIdioma.ts`, que lê `useParams()` |
| componente sem idioma à mão | propriedade `idioma: Idioma` | `SportBadge`, `LinkPlanilha`, `PaginaJuridica` |
| casca da raiz | `IDIOMA_PADRAO`, escrito | ver abaixo |

**Por que `useParams` e não contexto.** Contexto pede provedor, e provedor no
layout do idioma não alcança `/_not-found`, que é desenhado pela raiz. O
segmento `[locale]` já é a fonte da verdade, e `useParams` o lê sem encanamento
novo. O porquê longo está no docblock de `useIdioma.ts`.

**Por que propriedade em alguns componentes.** Três casos, cada um com motivo
próprio escrito no arquivo: `SportBadge` lê o rótulo **depois** de um
`return null` de nome vazio, e hook não pode ficar atrás de saída antecipada;
`PaginaJuridica` e `LinkPlanilha` são desenhados por tela de servidor, e
propriedade evita que virem cliente só para ler uma string.

### O irmão em preparo (#465, #471)

Ao lado de cada dicionário inglês pode haver um `*_PT` — `PAINEL_PT`,
`APOSTAS_PT` —, conferido pela bateria e **ainda não ligado**. `pt` não está em
`IDIOMAS`, então nenhuma rota o serve e nenhum visitante o vê; ele existe para a
tradução da #449 poder entrar por área, uma tela de cada vez, sem que meia
tradução chegue ao ar.

O irmão não é rascunho. `Molde<typeof X>` cobra-lhe a forma inteira — chave que
falta é `TS2741`, chave a mais é erro, montador com outra assinatura reprova —,
e `preparo.test.ts` cobra-lhe o texto.

#### O que `preparo.test.ts` cobra

As provas, por dicionário — e esta tabela não traz contagem de propósito, porque
`preparo.test.ts` cobra que **cada uma** delas esteja listada aqui, e um número
escrito ao lado apodreceria na próxima que entrasse:

| prova | o que reprova |
| --- | --- |
| não deixou frase em inglês | palavra de marca inglesa (`the`, `your`, `with`…) no texto português |
| não deixou frase idêntica à inglesa sem motivo escrito | texto igual nos dois, sem entrada em `IGUAIS_DE_PROPOSITO` |
| tem exatamente as frases do inglês, nem mais nem menos | tradução que emendou duas frases numa, ou deixou item de lista para trás |
| não contraria o glossário em termo nenhum | campo cujo inglês é por inteiro um termo desta tabela, traduzido fora dela |
| não copia o corpo do montador inglês, aponta para ele | função sem palavra nenhuma escrita duas vezes em vez de apontar (#489) |
| lê dentro de montador, e não só os literais | a travessia voltar a desistir diante de função (#499) |
| a travessia ganha frases em pelo menos um terço dos dicionários | a anterior ficar verde por desistir em **todos** ao mesmo tempo |
| não tem montador que a sonda não consiga ler | montador que nenhum molde de argumento chama, e ninguém declarou |
| não declara coberto um montador que a sonda já lê | declaração que deixou de ser precisa |
| não guarda desculpa que já não desculpa nada | entrada de exceção a justificar frase que o site já não escreve |
| a lista datilografada bate com o que existe no diretório | `*_PT` exportado e esquecido fora de `EM_PREPARO` |
| o GLOSSARIO lista todas as provas que esta bateria corre | prova nova que ninguém acrescentou a esta tabela (#471) |

A última é a que fecha o círculo: exportar um dicionário novo e esquecê-lo na
lista deixa a bateria vermelha, em vez de o deixar passar sem conferência nenhuma.

#### `IGUAIS_DE_PROPOSITO`, e por que cada linha traz o motivo

Nem toda igualdade é falha. "Total" é a mesma palavra nos dois idiomas, e
"tipster" fica em inglês pela decisão escrita debaixo da linha de `adm` nesta
tabela. A lista guarda essas igualdades — e **cada entrada é um par**, texto mais
motivo, porque o motivo é a única coisa que separa *"não se traduz"* de *"não
traduzi"*.

Sem ele a lista vira amnistia: quem a lê daqui a seis meses não sabe se a linha
foi decidida ou esquecida. Por isso a prova de desculpa obsoleta existe — e já
apanhou duas entradas a justificar frase que o site tinha deixado de escrever, com
a bateria inteira verde à volta delas.

Há mais três listas, menores e com o mesmo contrato: `NAO_SAO_FRASE` (texto que
não é palavra), `SONDADOS_POR_OUTRA_PROVA` (montador conferido noutro lugar) e
`FORA_DO_GLOSSARIO` (campo onde a tabela acima não manda). As quatro são cobradas
dos dois lados: entrada que não acusa nada reprova tanto quanto falta de entrada.

#### Como se acrescenta o próximo

1. Escreva o `*_PT` ao lado do inglês, no mesmo arquivo, e **exporte-o**.
2. Ponha-o em `EM_PREPARO`, em `preparo.test.ts`.
3. Rode `npx vitest run src/texto/preparo.test.ts` e leia o que ela cobra: cada
   falha diz o caminho do campo.
4. Igualdade que for decisão, e não esquecimento, entra em `IGUAIS_DE_PROPOSITO`
   **com o motivo**.
5. Termo novo que a tradução precise de fixar entra na tabela no topo deste
   arquivo, e aí passa a valer para todos.

Se esquecer o passo 2, a última prova da tabela acima reprova com o nome do
dicionário. Se esquecer o passo 4, a segunda reprova com a frase.

### A que saiu por último, e como (#454)

`src/components/CalculadoraEV.tsx` esteve nesta lista até a #454. O bloqueio
estava escrito: as seções deste arquivo dividiam um `T` de módulo, e uma delas o
lia num **parâmetro padrão**, onde hook não entra.

O que destravou foi medir. Das 114 leituras, **71 estavam dentro do próprio
componente** e saíram de graça; as outras 43 estavam em doze seções, e **cada uma
lê exatamente uma raiz** do dicionário. Então cada seção recebe a sua fatia,
tipada com `Texto["<raiz>"]`, em vez do `T` inteiro — o tipo diz o que aquela
seção lê, e passar a fatia errada não compila.

O parâmetro padrão deixou de ser problema sem deixar de existir: em
desestruturação um padrão pode referir nome ligado antes no mesmo molde, e
`{ resultado, texto = resultado.espera }` lê da prop.

### O que ficou no padrão, e está preso

A casca da raiz continua a escolher pelo `IDIOMA_PADRAO`, agora **escrito** em
vez de implícito: `src/app/layout.tsx`, `src/app/not-found.tsx` e
`src/app/opengraph-image.tsx`. Um layout de raiz não vê parâmetro de segmento, e
`headers()` ali tornaria todas as páginas dinâmicas.

Esta entrada previa que mover a moldura para dentro de `[locale]` tiraria
cabeçalho e rodapé do `/_not-found`. A #511 moveu-a e **isso não aconteceu**: o
`not-found.tsx` passou a desenhar a sua própria moldura, que é barato porque o
`Navigation` não recebe propriedade nenhuma e o rodapé aceita `IDIOMA_PADRAO` —
ali é a resposta certa, não uma dívida, porque aquela rota não tem segmento de
idioma para ler.

A lista era maior e encolheu por conserto, não por desistência, nesta ordem: a
#454 tirou a calculadora, a #507 tirou `AvisoDados.tsx` e `Telegram.tsx`, que
passaram a receber o idioma por propriedade, e a #511 tirou o rodapé. Esta seção
continuou a nomear os dois da #507 — e a contar os arquivos de duas maneiras
diferentes, uma no começo e outra no fim — até a #646.

Escrever `IDIOMA_PADRAO` não é desistir: é o que faz a varredura de
`src/lib/caminhos.test.ts` enxergá-los. Desde a #646 ela casa o **símbolo**, e já
não a forma da escrita: arquivo de produção que nomeie `IDIOMA_PADRAO` no código
entra na conta, seja por chamada, por variável intermediária, por valor padrão de
parâmetro ou por alias de importação. Junta-lhes quem chama `caminho()` de um
argumento — que não nomeia símbolo nenhum — e compara com a lista `PENDENTES`. A
lista fica vermelha no dia do segundo idioma, com o nome de cada arquivo que
falta converter, e é por isso que a conversão não pode ser esquecida em silêncio.

Quem lê o padrão **sem o nomear** é quem chama uma função que o tem por omissão.
Esse arquivo não aparece na varredura do símbolo — o símbolo mora na função, e a
vítima é a chamada —, e foi assim que o seletor de unidade pediu o nome da moeda
sem idioma tendo-o à mão trinta linhas acima. A cerca disso é outra, no mesmo
arquivo: descobre pela assinatura quais funções deixam o idioma omitir-se e conta
os argumentos de cada chamada. A objeção escrita acima a fechar isto por
varredura — *"uma prova por função"* — vale contra uma prova por assinatura, e
não contra uma só que descubra a família.
