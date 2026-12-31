# GeogeTips - Plataforma Web de Análise e Monitoramento de Apostas

Dashboard moderno e analítico desenvolvido em **Next.js 15**, **React 19**, **Tailwind CSS** e **Lucide Icons** para acompanhar as apostas do grupo, métricas de assertividade, evolução da banca e o ranking dos adms, lidos diretamente da planilha do **Google Sheets**.

---

## Fluxo de trabalho

Toda tarefa vira issue, todo código entra por pull request, e a descrição do PR
cita a issue que ela fecha. O padrão completo — nome de branch, formato da
mensagem de commit, o que conferir antes de abrir o PR e o que o CI cobra —
está em **[AGENTS.md](AGENTS.md)**, e vale igual para gente e para assistente de
qualquer modelo.

O site está no ar em **[geogetips.com](https://geogetips.com)**, servido pela
Vercel a partir da `main`: o que entra lá é publicado. O passo 6 do
[AGENTS.md](AGENTS.md) explica o que isso implica para quem faz merge.

[Issues abertas](https://github.com/maneloliver33/Geogetips-Site/issues) ·
[Pull requests](https://github.com/maneloliver33/Geogetips-Site/pulls)

---

## Principais Funcionalidades

- **Painel de Performance**:
  - 5 KPIs: Lucro, ROI, Total de Apostas, Taxa de Acerto e Pendentes.
  - Gráfico de **Evolução da Banca** com a curva verde acima do zero e vermelha abaixo, inspeção dia a dia e maior queda do período.
  - Janelas de calendário (`7D`, `30D`, `90D`, `Tudo`; `120D` na visão de todos os meses).
  - Seletor de dia para recalcular os indicadores.
- **Feed de Apostas**:
  - Visualização em **Cards** ou **Tabela**, com detalhe da aposta em modal (Esc ou clique fora fecha).
  - Filtros por resultado, busca por texto, **intervalo de datas (de/até)**, **vários esportes e várias casas ao mesmo tempo** e faixa de odd.
  - Mais recente primeiro, inclusive dentro do mesmo dia.
- **Visão "Todos os Meses"**: agrega todas as abas mensais da planilha.
- **Histórico Mês a Mês**: resultado, ROI e taxa de acerto de cada mês lado a lado, com consolidado recalculado sobre a soma.
- **Estatísticas**: distribuição de resultados, médias de odd (green, red e geral), lucro e ROI por esporte e por casa.
- **Performance dos Adms**: acerto, volume, ROI, lucro em unidades e a composição das tips por resultado.
- **Unidade do visitante**: todos os valores em reais podem ser vistos na unidade de quem lê (ROI e taxa não mudam).
- **Logos das casas**: toda casa do registro tem logo, em vetor ou em bitmap, com o fundo de cada pílula medido para a logo ficar legível. Quantas são, diz `npm run checar:contraste`, que as mede todas e imprime a conta — aqui não fica número, porque entra casa nova toda a semana e o número escrito apodrece calado (#597). Casa fora do registro sai com o nome como veio da planilha, numa pílula neutra que não inventa cor de marca.
- **Selos por esporte** (Futebol, Basquete, Tênis, F1, eSports, MMA, Vôlei, MLB, NHL, NFL, Turfe).

---

## Tecnologias Utilizadas

- **Framework**: [Next.js 15 (App Router)](https://nextjs.org/)
- **Linguagem**: [TypeScript](https://www.typescriptlang.org/)
- **Estilização**: [Tailwind CSS](https://tailwindcss.com/)
- **Ícones**: [Lucide React](https://lucide.dev/)
- **Integração de Dados**: [Google Sheets API v4](https://developers.google.com/sheets/api) via `googleapis`

---

## Como Executar Localmente

### 1. Clonar o Repositório e Instalar Dependências
```bash
git clone https://github.com/maneloliver33/Geogetips-Site.git
cd Geogetips-Site
npm install
```

### 2. Variáveis de ambiente (opcionais)
**Não é preciso configurar nada para rodar.** A planilha do grupo está
compartilhada publicamente, e o site a lê por acesso anônimo — sem service
account, sem JSON, sem segredo para vazar no deploy.

Se um dia a planilha deixar de ser pública, aí sim configure uma service
account em `GOOGLE_SERVICE_ACCOUNT_JSON` (o JSON inteiro em uma linha). O
código detecta a credencial sozinho e passa a usar a API do Sheets no lugar da
leitura pública.

Para desenvolver sem tocar na planilha real, use o modo demonstração — que
serve dados fictícios **com aviso visível em todas as telas**:

```env
NEXT_PUBLIC_USE_MOCK=1
```

Falha de leitura nunca cai em dados falsos silenciosamente: erro aparece como erro.

### Como a leitura pública funciona
`src/lib/planilhaPublica.ts` busca o CSV de cada aba pelo endpoint `gviz` do
Google. Uma armadilha justifica o cuidado ali: **quando a aba não existe, o
gviz não retorna erro — ele devolve a primeira aba da planilha**. Sem
validação, um mês inexistente entraria no site com os dados de outro. Por isso
cada aba lida é conferida contra o mês que ela deveria conter, comparando a
coluna DATA com o nome da aba.

### Os cabeçalhos da planilha
A leitura acha cada campo **pelo nome da coluna**, nunca pela posição
(`src/lib/linhas.ts`). Antes era posicional, e inserir uma coluna no meio da
planilha fazia o site publicar odd no lugar de valor — sem erro nenhum, com
cara de número certo.

Os nomes canônicos, na ordem em que a planilha os escreve:

| coluna | o que é |
|---|---|
| `DATA` | `DD/MM/YYYY`. Aposta de longo prazo guarda a data do evento |
| `ESPORTE` | |
| `ADM` | quem enviou a entrada no canal |
| `PARTIDA` | |
| `TIP` | o mercado escolhido |
| `CASA` | |
| `STAKE_U` | a stake, em unidade |
| `ODD` | |
| `RESULTADO` | `GREEN`, `RED`, `VOID` ou vazio para pendente |
| `LUCRO_U` | o lucro, em unidade. Vazio: a leitura calcula pela odd |
| `MSG_ID` | a mensagem do canal que originou a linha |
| `LINK` | a URL do mercado na casa. Só `https:` é aceito |
| `ADM_ID` | o ID de quem enviou. É o que agrupa o ranking de adms |

Obrigatórias: `DATA`, `ESPORTE`, `ADM`, `PARTIDA`, `TIP`, `CASA`, `ODD` e
`RESULTADO`, mais uma de stake — `STAKE_U` ou o antigo `VALOR`, que valem uma
pela outra e é o que deixou a migração para unidade acontecer aba por aba. Sem
uma delas a aba não é aba de apostas, e a leitura recusa em vez de ler pela
metade. **As demais são opcionais: coluna ausente é campo vazio, nunca falha.**
É isso que deixa o nome entrar no código antes de existir na planilha, sem
apagar da tela os meses que ainda não a têm.

`LINK` e `ADM_ID` são as duas que a planilha ainda não escreve (#187). Elas
entram no fim, depois de `MSG_ID`: a leitura acha tudo pelo cabeçalho, então a
posição não importa para o site — mas acrescentar no fim não desloca nada do
que já está lá.

Batizando coluna nova: `MAIÚSCULAS_COM_UNDERSCORE`, no singular, com `_U` para
*em unidade* e `_ID` para *identificador*.

**O `LINK` vem de fora.** É texto de mensagem do Telegram que um dia aterrissa
num atributo de HTML, então a peneira (`linkSeguro`) é na leitura e não na
tela: o que não é `https://` nunca chega a existir como link. Peneirar no
`href` seria tarde — basta um lugar novo esquecer.

**O nome do adm rotula; o `ADM_ID` agrupa.** O nome é digitado e muda: quem
troca de @ no Telegram se partia em dois adms com metade do histórico cada.
Com o ID, as apostas antigas sem ID herdam o ID do nome delas quando aquele
nome pertence a um só, e dois homônimos de IDs diferentes continuam separados
(`identidadeDosAdms`, em `stats.ts`).

**A ordem de uma troca de nome importa.** O sinônimo entra primeiro em `NOMES`,
depois na planilha, depois no planilhador. Na ordem inversa a aba fica
ilegível entre um passo e o outro, e aba ilegível é mês que some da tela. Os
nomes antigos continuam valendo como sinônimo — é isso que deixa renomear aba
por aba com o site no ar.

### Grupo e transparência
Duas constantes em `src/lib/constants.ts`, usadas em todos os pontos do site:

- `TELEGRAM_URL` — canal gratuito (`@vemproGeogeTips`). Quando o canal pago
  entrar, isto vira uma lista de destinos e o site ganha página de planos.
- `PLANILHA_URL` — planilha pública de resultados, em modo somente leitura.
  Aparece junto dos números em todas as telas de dados: é a prova de que o
  painel não maquia nada.

Nunca escreva esses links direto no JSX.

### Os dois grupos: gratuito e GeogeTips - Sigma
O site mostra os resultados de um grupo por vez (`src/lib/grupos.ts`). O
gratuito é o padrão. O **GeogeTips - Sigma**, o grupo pago, tem planilha
própria, no mesmo formato da atual, e fica **desligado até ela existir**:

```env
# Planilha do Sigma. Sem ela, o site oferece só o grupo gratuito.
GOOGLE_SPREADSHEET_ID_SIGMA=
# Página do Sigma na prop.ag. Sem ela, o link da lista de espera não aparece.
NEXT_PUBLIC_SIGMA_URL=
```

Com a planilha configurada, as telas de dados ganham o seletor "Grátis |
Sigma", e o grupo escolhido vai para o endereço (`?grupo=sigma`).

Os resultados do Sigma aparecem com **3 dias de atraso** (`atrasoDias` em
`grupos.ts`), para as entradas pagas não circularem de graça. O atraso é
aplicado **no servidor**, em `/api/bets` e `/api/resumo`, antes de qualquer
conta: um atraso só na tela deixaria as apostas recentes legíveis no JSON da
API. A home e a imagem de compartilhamento seguem falando do grupo gratuito.

### Histórico mês a mês
`/historico` compara todos os meses da planilha lado a lado, via
`/api/resumo` — que devolve **só agregados por aba**, sem o array de apostas.

O consolidado é recalculado sobre a **soma** do período, nunca sobre a média
dos meses: ROI é razão, e média de razões não é a razão das somas. No exemplo
de demonstração o ROI real do período é 7,00% enquanto a média ingênua dos
ROIs mensais daria 13,47%.

### Métricas
- **ROI** = lucro ÷ investido das apostas **resolvidas**: anulada e pendente
  ficam fora do denominador. É a conta do `/relatorio` do OddLoggerBot, e desde
  a #283 é a única do site — os dois publicam o mesmo mês com o mesmo número.
  Não é intercambiável com taxa de acerto: 32% de acerto em odds 5 rende mais
  que 63% em odds 1,5.
- **Taxa de acerto** = greens ÷ (greens + reds). Pendente e void ficam de fora.
- **VOID** (anulada) é um quarto resultado, com stake devolvida e lucro zero.
  Fica fora dos dois denominadores, o da taxa e o do ROI. O parser reconhece "void",
  "anulada", "cancelado", "reembolsada" e "devolvido".

### 3. Rodar em Modo de Desenvolvimento
```bash
npm run dev
```
Acesse [http://localhost:3000](http://localhost:3000) no seu navegador.

### Cores
A paleta mora no `:root` de `src/app/globals.css`, e o código usa `-[var(--token)]`.
**Não escreva `bg-[var(--green)]/10`**: o Tailwind 3 não aplica opacidade a CSS
variable e a classe simplesmente não é gerada. Para tons suaves use os tokens
`--green-soft`, `--red-soft`, `--amber-soft`, `--accent-soft`, `--text-soft` e
`--text-2-soft`; para outra transparência, `color-mix` com a dica de tipo:
`border-[color:color-mix(in_srgb,var(--accent)_60%,transparent)]`.

`src/lib/cores.ts` repete os hexadecimais para o Satori, que não lê CSS variable.
Depois de mexer em qualquer um dos dois, rode `npm run checar:cores`.

### Verificações

```bash
npm run lint                # Biome: lint e formatação
npx tsc --noEmit            # tipos
npm run teste               # regras de número (Vitest)
npm run checar:cores        # paleta em sincronia
npm run checar:conformidade # as frases de conformidade, num lugar só
npm run checar:gerado       # favicon.ico gerado depois da última mudança na marca
npm run checar:contraste    # as artes de casa contra o chão de 4,5:1
npm run checar:logos        # os vetores de casa, no estado do otimizador
npm run checar:norma        # os comentários na norma brasileira
npm run checar:notfound     # notFound() alcançável, que serve 404 sem casca
npm run checar:numeros      # razão no registro, e o tamanho dele na suíte
npm run checar:bateria      # esta lista contra o ci.yml
npm run morto               # código sem uso (Knip)
npm run e2e                 # telas, contra o build de produção (Playwright, 1 worker)
```

**Esta lista é a do CI, e há uma trava a cobrar isso.** Todo comando que o
`ci.yml` roda aparece aqui — `npm run checar:bateria` compara as duas coisas e
reprova se divergirem, no CI e na sua máquina. Antes dela a lista tinha cinco
comandos e o CI rodava dez, e quem seguia o README levava vermelho de
`checar:gerado` ou `checar:contraste` sem saber de onde vinha (#576).

Algumas diferenças ficam de propósito, e a trava sabe delas uma a uma: o CI
roda `npm run teste:cobertura`, que é o mesmo `teste` com o medidor de
cobertura por cima, e `npm run build`, que aqui se confere com
`npm run build:verifica` para não derrubar o `npm run dev` (ver **4. Build de
Produção**). Os passos de instalação do CI — dependências e o Chromium do
Playwright — também ficam de fora, porque na sua máquina eles se fazem uma vez
e não a cada PR. O motivo de cada uma está em `scripts/bateria.mjs`.

O porquê de cada escolha está em [AGENTS.md](AGENTS.md).

Quatro notas que economizam tempo:

- `npm run e2e` roda com **um worker** de propósito: com o padrão do
  Playwright, metade dos núcleos, a suíte satura e falha em massa por timeout
  de navegação — mais lenta **e** menos confiável (#213). Com a máquina livre,
  `E2E_WORKERS=4 npx playwright test`.
- `npm run e2e` faz o **próprio** build, numa pasta separada e em modo
  demonstração, e sobe numa porta derivada do diretório, na faixa dos 3100 — o
  começo da rodada imprime qual. Duas cópias do repositório não disputam a
  mesma porta, o que fazia a suíte testar o código da outra (#182). Não encosta
  na `.next` nem derruba o `npm run dev`.
- O teste de tela roda contra o build de produção de propósito. O `next dev`
  se comporta diferente no Suspense e na divisão dos pedaços de JavaScript, e
  já escondeu defeito que só aparecia em produção.
- **Não há `loading.tsx`, de propósito** (#17). As telas são estáticas e o
  esqueleto já vem no HTML; com `loading.tsx`, o React 19.2 segura a troca do
  fallback pelo conteúdo até 300 ms depois da primeira pintura, e a primeira
  visita fica ~250 ms mais lenta. Essa troca também depende de
  `requestAnimationFrame`: numa aba escondida, que não pinta quadro nenhum, o
  fallback parece travado — não está, entra assim que a aba aparece. O retorno
  ao clique em rede lenta vem do `useLinkStatus` no menu.

### 4. Build de Produção
O build escreve na mesma pasta `.next` que o `npm run dev` usa, e derruba o
servidor de desenvolvimento que estiver no ar. Para só conferir se o build
passa, sem parar o dev:

```bash
npm run build:verifica
```

Ele manda a saída para `.next-verifica` e faz as três limpezas que a conferência
precisa — as três porque cada uma já custou tempo a alguém:

1. **Apaga `.next/types` antes.** O `include` do `tsconfig.json` traz os tipos
   gerados ali, e mudar a pasta de saída muda onde o build **escreve** sem tirar
   do `include` a pasta onde ele **não** escreveu. Com stubs de uma árvore de
   rotas anterior, o build acusa `Cannot find module` ou
   `Type '"/"' is not assignable` em arquivo que não é do seu trabalho (#220).
   A `.next` inteira fica: ela é o cache do servidor, e o `next dev` reescreve
   `types` na primeira compilação.
2. **Devolve `tsconfig.json` e `next-env.d.ts`**, que o Next reescreve para
   apontar para a pasta nova — byte a byte, do conteúdo lido antes, e não por
   `git checkout --`, que descartaria alteração sua em andamento nesses dois
   arquivos. Devolve **mesmo se o build falhar**, que é quando mais importa.
3. **Apaga a pasta de saída** no fim. Para inspecionar o pacote servido,
   `npm run build:verifica -- --manter`.

```bash
npm run build
npm run start
```
