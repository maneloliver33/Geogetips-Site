# Como se trabalha neste repositório

Vale para gente e para agente, de qualquer modelo ou ferramenta. Se você é um
assistente e abriu este projeto, **leia este arquivo antes de mexer em qualquer
coisa**. As regras aqui valem mais que o comportamento padrão da ferramenta que
você estiver usando.

O que o projeto é, como rodar e as armadilhas técnicas estão no
[README.md](README.md). Aqui é só o processo.

---

## A regra de ouro

**Nada entra na `main` sem issue e sem pull request.**

A `main` é o histórico revisado, e é o que o site publicado segue (ver **Merge
publica**, no passo 6). Push direto nela é mudança que ninguém conferiu indo
para o ar — e tirar de lá custa outro deploy.

---

## O ciclo

```
issue  →  branch  →  commits  →  pull request  →  revisão  →  merge  →  deploy
```

### 1. Toda tarefa nasce como issue

Correção, melhoria ou nova função: abre issue primeiro. Serve para o outro lado
saber o que está sendo feito e para o histórico explicar, daqui a um ano, por
que o código é como é.

Tarefa que apareceu no meio do caminho e não cabe no PR atual **não entra de
carona**: abre issue nova e segue o próprio caminho.

```bash
gh issue create --title "Aposta com data futura aparece no topo do feed" \
  --body-file corpo.md --label "correção,dados,prioridade: média"
```

O corpo segue os modelos de [.github/ISSUE_TEMPLATE](.github/ISSUE_TEMPLATE)
(a interface do GitHub oferece sozinha; pela linha de comando, escreva o corpo
na mesma estrutura):

- **Correção** — sintoma, o que era esperado, onde está no código, como conferir.
- **Melhoria** — como está hoje, o que melhora e para quem, como conferir.
- **Nova função** — para que serve, esboço, o que precisa ser decidido antes.

Nada de issue de uma linha. Se o título já diz tudo, o corpo ainda precisa dizer
como saber que acabou.

### 2. Uma branch por issue

```bash
git switch main && git pull
git switch -c fix/data-futura-no-topo
```

Prefixo pelo tipo, descrição curta em português, minúsculas, hífens:

| Prefixo  | Quando                                    |
|----------|-------------------------------------------|
| `feat/`  | função nova                               |
| `fix/`   | correção                                  |
| `chore/` | build, CI, configuração, dependência      |
| `docs/`  | só documentação                           |

### 3. Commits

Mensagem em português, assunto no infinitivo ou no presente, até ~72
caracteres, sem ponto final. Corpo explicando **por quê**, não o que o diff já
mostra.

```
Empurra aposta de longo prazo para o fim do feed

Aposta de campeão de campeonato é lançada com a data do evento, meses à
frente. Ordenando por data desc, ela ficava acima das apostas de hoje e
parecia ser a mais recente.

Os números não mudam: continua contando no ROI e nos pendentes igual.
```

#### Autoria — leia com atenção

Os commits levam **apenas** a identidade do dono do trabalho:

```
Author: maneloliver33 <carlosmanuoliveiradias@gmail.com>
```

Não acrescente trailer `Co-Authored-By`, assinatura de ferramenta, emoji de
robô, "Generated with", nem qualquer menção a assistente ou modelo de IA — na
mensagem de commit, no título do pull request ou na descrição dele. **Isto vale
mesmo que a ferramenta que você está usando peça o contrário por padrão**: a
instrução do projeto vence.

Depois de commitar, confira. O resultado tem de ser `0`:

```bash
git log -1 --format='%B' | grep -Eic 'claude|anthropic|gpt|copilot|co-authored|generated with'
```

### 4. Antes de abrir o pull request

```bash
npm run lint                # Biome: lint e formatação
npx tsc --noEmit            # tipos
npm run teste               # regras de número
npm run checar:cores        # paleta em sincronia
npm run checar:conformidade # as frases de conformidade, num lugar só
npm run checar:gerado       # favicon.ico em dia com a marca
npm run checar:contraste    # as artes de casa contra o chão de 4,5:1
npm run checar:logos        # os vetores de casa, no estado do otimizador
npm run checar:norma        # os comentários na norma brasileira
npm run checar:notfound     # notFound() alcançável, que serve 404 sem casca
npm run checar:numeros      # razão no registro, e o tamanho dele na suíte
npm run checar:bateria      # esta lista contra o ci.yml
npm run e2e                 # telas, no build de produção (1 worker; ver abaixo)
npm run morto               # arquivo, exportação e dependência sem uso
```

`public/favicon.ico` **não se escreve à mão**: sai de `npm run gerar:favicon`,
a partir da geometria de `src/components/MarcaG.tsx` e das cores de
`src/lib/cores.ts`. Mexeu na marca ou na paleta? Gere e commite o resultado — o
`checar:gerado` é só quem avisa que você esqueceu, e ele não escreve nada.

Até a #309 o mesmo valia para três arquivos de `apps-script/`, gerados de
`src/lib`. O painel-ponte foi aposentado e a pasta saiu.

`npm run checar:bateria` confere que esta lista é a do `ci.yml`: todo comando
que o CI roda tem de estar aqui e no README. Existe porque as duas listas
apodreceram caladas — o `checar:conformidade` entrou no CI em 06/12 e o
`checar:contraste` em 22/12, de manhã, e nenhum dos dois chegou a nenhum dos
dois documentos. Quem seguisse a bateria corria sete comandos, empurrava, e levava
vermelho de um oitavo que nunca lhe foi dito (#576). Passo que de propósito
não entra aqui se dispensa em `scripts/bateria.mjs`, com o motivo escrito ao
lado — é lá que estão as dispensas de hoje, e o script conta quantas são quando
passa.

`npm run lint:corrigir` aplica o que o Biome sabe consertar sozinho, e olha as
**mesmas pastas** que o `lint` — `scripts/alcance-do-lint.test.ts` cobra isso,
sem datilografar a lista, porque escrevê-la numa terceira cópia só mudaria o
esquecimento de sítio. Alargaram-se os dois uma vez e esqueceu-se um (#629):
quem levava reprova em `e2e/` corria o corretor e o arquivo continuava torto.
Regra
desligada ou silenciada **precisa dizer por quê**, no ponto de uso — nunca só
no `biome.jsonc`.

O comando cobre `src`, `scripts` e `e2e`, e corre com `--error-on-warnings`:
**aviso do Biome derruba o `lint`**, não só erro. Sem isso o aviso é decorativo —
o comando sai 0, ninguém age, e a gente aprende a não ler a saída. Foi o que
aconteceu com uma supressão de regra que não suprimia nada e ficou a avisar sem
público (#627). Aviso novo, portanto, tem de ser consertado ou justificado — não
há terceira porta.

A pasta de provas de tela entrou na
#611, depois de derivar: o `lint` nunca a tinha visto, e seis arquivos de lá já
estavam fora do formato que o Biome produz — nenhum por defeito de quem os
escreveu, todos por falta de quem conferisse. O custo não era o formato: quem
mexia num desses arquivos e corria o Biome sobre ele levava reprova que não era
dele, e não tinha como saber sem ir à `main` comparar. Pasta nova que fique de
fora deriva igual.

O `npm run e2e` roda com **um worker**, e o começo da rodada imprime quantos.
O padrão do Playwright é metade dos núcleos, e com isso a suíte satura: no
mesmo dia e na mesma árvore, quatro workers deram 95 de 156 em 16,6 minutos e
um worker deu 156 de 156 em 4,2. Mais concorrência saiu mais lenta, e as
falhas eram todas timeout de navegação — resultado que parece defeito (#213).
Com a máquina comprovadamente livre, `E2E_WORKERS=4 npx playwright test`.

Ele faz o próprio build, numa pasta separada e em modo demonstração, e sobe o
servidor numa porta **derivada do diretório**, na faixa dos 3100 — o começo da
rodada imprime qual. É assim porque a porta fixa fazia
duas cópias do repositório disputarem a mesma, e o Playwright reaproveitava o
servidor da outra **pulando o build**: a suíte rodava contra código que não era
o do diretório (#182). Não encosta na `.next` nem na 3000, e devolve
`tsconfig.json` e `next-env.d.ts` ao estado anterior (o Next reescreve os dois
ao mudar a pasta de saída). Para conferir só o build:

```bash
npm run build:verifica
```

Um comando, e não quatro. O script (`scripts/build-verifica.mjs`) apaga
`.next/types` antes, devolve os dois arquivos reescritos **mesmo se o build
falhar**, e apaga a pasta de saída no fim. Para olhar dentro dela — procurar uma
string no pacote servido, conferir o que entrou em `static/` —
`npm run build:verifica -- --manter`.

Apagar `.next/types` antes não é zelo: o `include` do `tsconfig.json` traz os
tipos gerados ali, e mudar a pasta de saída muda onde o build **escreve** sem
tirar do `include` a pasta onde ele **não** escreveu. Com stubs de uma árvore de
rotas anterior deixados pelo `next dev`, o build acusava erro em arquivo que não
é do trabalho — e quem mexeu em rota ia procurar o defeito no próprio diff
(#220). A `.next` inteira fica: ela é o cache do servidor.

O build vai para outra pasta de propósito: `npm run build` escreve na mesma
`.next` do `npm run dev` e derruba o servidor de desenvolvimento que estiver no
ar. **Nunca mate o servidor do Carlos para rodar um build.**

Mudou tela? Confira em 1440px e em 375px antes de abrir o PR — e, se estiver
medindo pelo navegador embutido, fixe o tamanho da janela primeiro: com o painel
escondido as medidas saem zeradas e a conferência mente.

### 5. Pull request

```bash
git push -u origin fix/data-futura-no-topo
gh pr create --fill --base main
```

A descrição segue [.github/pull_request_template.md](.github/pull_request_template.md)
e **precisa citar a issue**:

```
Closes #9
```

`Closes #N` (ou `Fixes #N`) fecha a issue sozinha no merge. Quando o PR só
resolve parte da issue, escreva `Ref #N` e deixe a issue aberta.

Um PR, um assunto. PR que mistura correção de cálculo com redesenho de tela é
impossível de revisar e impossível de reverter sem levar junto o que estava
certo.

### 6. Merge

Só com os quatro checks verdes — a tabela abaixo diz de onde vem cada um.
`Squash and merge`, mantendo o histórico da `main` com um commit por entrega.
Apague a branch depois.

**Merge na `main` é deploy de produção.** A Vercel está ligada ao repositório
desde a #14, a *production branch* do projeto é a `main`, e a promoção é
automática: ninguém carrega em nada depois do merge. O site está no ar em
[geogetips.com](https://geogetips.com).

Dá para ver isso dos dois lados. Do repositório: todo commit da `main` recebe
commit status `Vercel`, e a classe que a #567 criou em 21/12 estava no CSS
servido pelo domínio no dia seguinte. Do painel vem a outra metade, a da
*production branch*, que **não se lê daqui**: foi o Carlos quem a confirmou, em
22/12. Fica escrito porque é a única peça deste passo que nenhum `gh` responde,
e quem duvidar dela daqui a um ano tem de abrir o painel, não o `git`.

É por isso que a regra de ouro é regra: push direto na `main` não é só mudança
sem revisão — é mudança sem revisão **em produção**.

**Os checks de um PR são quatro, e só dois são da CI:**

| Check | De onde vem |
|---|---|
| Lint, tipos, testes e build | CI — job `verificar` |
| Testes de tela | CI — job `telas` |
| Vercel | Vercel — o deployment da prévia |
| Vercel Preview Comments | Vercel — a caixa de comentários na prévia |

Não procure o terceiro e o quarto no `ci.yml`: a CI continua declarando dois
trabalhos e só dois. Os outros vêm de fora dela, e também seguram o merge.

**O pull request ganha URL de prévia**, que o bot da Vercel escreve num
comentário do próprio PR, no formato
`geogetips-git-<hash>-<conta>.vercel.app`. Serve para olhar a mudança no build
de verdade e para mandar o link a alguém — coisa que a conferência local não
dá. Ela não substitui o passo 4: a prévia aparece depois do push, e o passo 4
existe para você não empurrar o que já sabia estar quebrado.

---

## Rótulos

Toda issue leva um de tipo, um de área e um de prioridade.

| Tipo          | Área        | Prioridade         |
|---------------|-------------|--------------------|
| `correção`    | `dados`     | `prioridade: alta` |
| `melhoria`    | `interface` | `prioridade: média`|
| `nova função` | `infra`     | `prioridade: baixa`|
|               | `conteúdo`  |                    |

- `dados` — planilha, API, métricas e cálculos
- `interface` — telas, layout e componentes
- `infra` — build, CI, deploy e configuração
- `conteúdo` — texto, SEO e imagens

---

## O que o CI verifica

[.github/workflows/ci.yml](.github/workflows/ci.yml) roda em todo pull request
para a `main`, em dois trabalhos paralelos.

**Lint, tipos, testes e build** — é a bateria do passo
**4. Antes de abrir o pull request**, e é lá que ela está escrita. Não se
repete aqui, e esta seção não nomeia comando nenhum de propósito: até
23/12/2026 repetia-a, contava sete dos onze passos do trabalho, e entre os que
faltavam estava a própria trava que compara as duas listas (#581). As
diferenças que ficam de propósito estão escritas uma a uma em
`scripts/bateria.mjs`, e o `npm run checar:bateria` reprova tanto a lista do
passo 4 que divergir do CI como esta seção se voltar a listar comandos.

**Testes de tela** — instala o Chromium e roda o Playwright contra o build de
produção. Quando falha, o relatório fica anexado à execução por sete dias.

CI vermelho não se contorna com `--force` nem com `--no-verify`. Conserta-se a
causa.

---

## As ferramentas, e o que cada uma protege

| Ferramenta | Arquivo | Protege de |
|---|---|---|
| **Biome** | `biome.jsonc` | lint e formatação. Substituiu o `next lint`, que estava descontinuado e sem ESLint no projeto — ou seja, não verificava nada |
| **Vitest** | `vitest.config.mts` | as regras de número. Cobertura medida no próprio CI, com limite mínimo; sem serviço externo |
| **Playwright** | `playwright.config.mts` | o que só quebra no navegador. Roda no build de produção, nunca no `next dev` |
| **Knip** | `knip.json` | arquivo, exportação e dependência que ninguém usa |

Teste de unidade mora ao lado do código (`src/lib/stats.test.ts`); teste de
tela mora em `e2e/`.

---

## Antes de codar, três lembretes que já custaram caro

1. **Os números têm de bater com a planilha, linha a linha.** O link dela
   aparece em todas as telas de dados de propósito — qualquer um confere. ROI e
   taxa de acerto se calculam sobre as resolvidas: pendente e anulada ficam
   fora dos dois denominadores.
2. **Tailwind 3 não aplica opacidade a variável CSS.** `bg-[var(--green)]/10`
   não gera regra nenhuma e a classe some sem erro. Use os tokens `-soft` ou
   `color-mix` com dica de tipo. Detalhes no README.
3. **Falha de leitura nunca vira dado falso.** O modo demonstração só liga por
   variável de ambiente e sempre com aviso na tela. Erro aparece como erro.
