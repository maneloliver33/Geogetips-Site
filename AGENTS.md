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

A `main` é o histórico revisado, e é o que a publicação vai seguir no dia em
que existir — hoje ela não é publicada em lugar nenhum (ver **Não há deploy**,
no passo 6). Push direto nela é mudança que ninguém conferiu, e quando a
publicação ligar passa a ser deploy sem revisão.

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
npm run lint           # Biome: lint e formatação
npx tsc --noEmit       # tipos
npm run teste          # regras de número
npm run checar:cores   # paleta em sincronia
npm run checar:gerado  # favicon.ico gerado depois da última mudança na marca
npm run e2e            # telas, no build de produção (1 worker; ver abaixo)
npm run morto          # arquivo, exportação e dependência sem uso
```

`public/favicon.ico` **não se escreve à mão**: sai de `npm run gerar:favicon`,
a partir da geometria de `src/components/MarcaG.tsx` e das cores de
`src/lib/cores.ts`. Mexeu na marca ou na paleta? Gere e commite o resultado — o
`checar:gerado` é só quem avisa que você esqueceu, e ele não escreve nada.

Até a #309 o mesmo valia para três arquivos de `apps-script/`, gerados de
`src/lib`. O painel-ponte foi aposentado e a pasta saiu.

`npm run lint:corrigir` aplica o que o Biome sabe consertar sozinho. Regra
desligada ou silenciada **precisa dizer por quê**, no ponto de uso — nunca só
no `biome.jsonc`.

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

Só com o CI verde. `Squash and merge`, mantendo o histórico da `main` com um
commit por entrega. Apague a branch depois.

**Não há deploy.** O site ainda não está no ar: a Vercel não está ligada ao
repositório, merge não publica nada e pull request não ganha URL de *preview*.
Os checks de um PR são dois, e são os dois trabalhos da CI — não há um terceiro
esperando por você.

Então a mudança se confere **na sua máquina**, antes do PR: `npm run dev` para
olhar, e o build de verificação do passo 4 para garantir que ela compila. Não
existe URL de preview para abrir nem para mandar para alguém.

Ligar a publicação é a #14, que depende de trabalho e não de decisão. Quando
ela entrar, este passo muda — e aí volta a valer que merge na `main` é deploy
de produção.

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

**Lint, tipos, testes e build** — `npm ci`, lint e formatação, `tsc --noEmit`,
paleta, testes com cobertura, build de produção e varredura de código morto.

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
