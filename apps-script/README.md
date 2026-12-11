# Painel-ponte (Google Apps Script)

Vitrine pública dos números do grupo enquanto o site não tem onde morar
(issue #177). É **ponte**: sai de cena quando a Vercel entrar, e por isso não
tenta ser o site inteiro — sem logos de casa, sem as outras telas, e com um
recorte do que o site filtra.

## O que é cada arquivo

| Arquivo | Origem |
|---|---|
| `Painel.gs` | escrito à mão — lê a planilha, monta o payload |
| `pagina.html` | escrito à mão — o esqueleto da tela |
| `cliente.html` | escrito à mão — filtros, KPIs, curva e feed |
| `appsscript.json` | escrito à mão — manifesto |
| **`Contas.gs`** | **gerado** de `src/lib/{stats,dias,linhas,constants,date}.ts` |
| **`contas-cliente.html`** | **gerado** — o mesmo bundle, para o navegador |
| **`estilo.html`** | **gerado** dos blocos de token do `src/app/globals.css` |

Os três gerados saem de `npm run gerar:contas`. **Não edite nenhum deles à
mão** — a próxima geração apaga a mudança, e, pior, o painel passa a mostrar
número ou cor diferente do site. Mexa no TypeScript e gere de novo.

## Onde cada conta acontece

O servidor manda as apostas do mês inteiro e o mesmo `Contas` para o
navegador. Filtrar por esporte ou adm **recalcula no cliente**, com
`Contas.computeStatsFromBets` — a mesma função que o site usa.

Isso é o que faz o total filtrado fechar com o total do mês: é o mesmo código
somando, não uma segunda conta escrita para a tela. E é instantâneo, porque
não há ida ao servidor por clique.

Trocar de **mês** é a única ação que volta ao Google, por
`google.script.run.apostasDaAba`.

## Por que as contas vêm compiladas

ROI inclui anuladas e pendentes no investido, taxa de acerto só olha
finalizadas, VOID zera o lucro. Reescrever essas regras aqui faria os dois
painéis divergirem em algum mês — e o site se apresenta como "os números batem
com a planilha".

Escrever o número vem pelo mesmo caminho, e por um motivo que a tela mostrou:
depois da #186 a planilha guarda `UNIDADES`, não reais, e o painel continuava
escrevendo um valor em reais que a fonte não tem — derivado de 1u = R$ 100 só
para ser mostrado. Hoje separador, sufixo e sinal saem de `format.ts`.

Conferido contra a planilha real em 02/12/2026, pelas mesmas funções que o
painel chama:

| aba | apostas | lucro | ROI | taxa |
|---|---|---|---|---|
| Abril26 | 2.452 | +150,63u | +7,50% | 33,4% |
| Maio26 | 1.208 | +10,43u | +1,41% | 26,4% |
| Junho26 | 1.025 | +92,35u | +11,39% | 30,1% |
| Julho26 | 933 | -17,49u | -2,27% | 30,8% |
| Agosto26 | 1.141 | +164,28u | +19,42% | 30,8% |
| Setembro26 | 1.304 | +111,42u | +10,67% | 32,7% |

Setembro26 era a conferência de 01/12/2026, em reais: R$ 11.141,50, que é o
mesmo lucro — `11141,50 / 100 = 111,415`, e as duas casas da unidade fecham em
`+111,42u`. A célula LUCRO/PERDA NO MÊS que a conferência antiga citava não
existe mais: a faxina da planilha deixou só a tabela.

## Nada escreve, e isso é estrutural

O web app é publicado como "qualquer pessoa" e executa como o dono. Nessa
configuração o script **não sabe quem está do outro lado** —
`Session.getActiveUser().getEmail()` volta vazio para visitante anônimo — e
qualquer função exposta roda com os poderes do dono, chamável do console do
navegador por qualquer visitante.

Por isso o manifesto pede só `spreadsheets.readonly`. Uma escrita escrita por
engano não teria permissão de acontecer. Quem edita, edita na planilha, e o
controle disso continua sendo o compartilhamento do Google.

**A leitura usa o serviço avançado `Sheets`, e não o `SpreadsheetApp`.** O
`SpreadsheetApp` exige o escopo completo de planilhas — leitura *e* escrita —
mesmo para só ler:

```
Specified permissions are not sufficient to call SpreadsheetApp.openById.
Required permissions: https://www.googleapis.com/auth/spreadsheets
```

Trocar o escopo para calar esse erro desfaria a garantia acima. O serviço
avançado respeita o `readonly`, então ele é a forma de ler aqui. Se alguém
voltar a escrever `SpreadsheetApp` neste projeto, o painel para de funcionar —
e é melhor assim do que ganhar permissão de escrita sem perceber.

## Armadilhas do template

Duas coisas que **não** podem aparecer em `pagina.html`, nem dentro de
comentário de JavaScript:

- **Ponto e vírgula dentro de um scriptlet.** `<?!= include('estilo'); ?>`
  vira `output.append(include('estilo');)` e não compila. Sem o `;`, funciona.
- **Os delimitadores de scriptlet escritos em texto.** O motor de template não
  lê comentário de JavaScript: ele vê os símbolos e tenta compilar o que
  estiver entre eles.

As duas já derrubaram a página, cada uma num comentário que avisava de um
perigo diferente. O erro aparece como `SyntaxError: Unexpected token`
apontando para a linha do `.evaluate()` no `Painel.gs` — que é onde o template
é compilado, e não onde está o defeito.

## Como publicar

Uma vez, na máquina de quem publica:

```bash
npm install -g @google/clasp
clasp login
```

Criar o projeto (só na primeira vez), a partir da raiz do repositório:

```bash
clasp create --type webapp --title "GeogeTips — painel" --rootDir apps-script
```

Isso escreve um `.clasp.json` na raiz, com o `scriptId`. Ele está no
`.gitignore`: é o endereço do projeto de quem publicou, não configuração do
repositório.

A cada versão:

```bash
npm run gerar:contas
clasp push
clasp deploy --description "painel-ponte"
```

Na primeira execução o Google pede autorização para ler planilhas. É uma
conta só — a de quem publica.

### A configuração que faz ser público

No editor (`clasp open`), em **Implantar → Nova implantação → App da Web**:

- **Executar como:** Eu
- **Quem pode acessar:** **Qualquer pessoa**

"Qualquer pessoa com Conta do Google" **não** serve: pede login e derruba o
propósito. O `appsscript.json` já declara isso, mas a interface pede
confirmação na primeira implantação.

## O que medir quando subir

Quatro coisas que só a publicação responde:

1. **Tempo de carga real**, com cache frio e quente.
2. **O cartão de link no Telegram.** A página roda dentro de um iframe do
   Google. `addMetaTag` existe, mas não está confirmado que os robôs de
   preview leem as tags através do wrapper. Teste colando a URL num chat.
3. **O tema escuro**, que aqui só pinta o iframe — o wrapper externo é do
   Google e continua claro.
4. **Acesso anônimo**, em aba anônima, sem nenhuma conta logada.

## Cache

Todo mês passa dos 100KB que o `CacheService` aceita por chave — medidos em
01/12/2026, vão de 251KB (Julho26) a 623KB (Abril26, com 2452 apostas). Por
isso o JSON é **fatiado** em pedaços de 80KB, com uma chave extra guardando em
quantos ele ficou. Pedaço que falte invalida o conjunto e manda reler: meio
JSON é pior que nenhum cache.

## Conformidade

O painel mostra lucro, ROI, taxa de acerto, curva e feed de apostas a quem
abrir o link — e até a #209 não tinha aviso nenhum. Agora tem, em três peças:

| Peça | Onde, no `pagina.html` |
|---|---|
| Selo `18+` e o aviso de risco | **antes** do `<? if (dados.erro) ?>` |
| "Não somos casa de apostas…" | no rodapé, **fora** do `if` |
| BeGambleAware · Samaritans 116 123 | no rodapé, **fora** do `if` |

As duas posições são exigência, não arrumação, e `npm run checar:conformidade`
cobra as duas:

- **antes do `if`** é a única posição que cumpre "visível sem rolar" no
  celular. Medido numa prévia estática a 375x812: o aviso ocupa de 24 a 117px
  e empurra os cartões de KPI de 530 para 642 — e no painel de verdade sobra
  menos, porque ele mora dentro do iframe do Apps Script. É também a posição
  que aparece **na tela de erro**, que é onde cai quem abre o link quando a
  planilha falha: ali a página inteira tem 561px de altura, e aviso, rodapé e
  canal de apoio cabem sem rolar;
- **fora do `if`** porque enquadramento legal e canal de apoio que só
  aparecem quando os números carregam não são conformidade: são enfeite do
  caso bom.

### Por que o texto é daqui, e não gerado de `src/texto/`

Porque `src/texto/` é **inglês**, e o painel é português de ponta a ponta por
decisão (#224, #226 — ver "Idioma", abaixo). Gerar o aviso legal de lá poria
inglês jurídico num painel brasileiro: o mesmo defeito que essas duas issues
existem para desfazer, espelhado.

A redação daqui não é tradução nova: é a original do rodapé do site, de antes
de ele virar inglês (`0183f25`). O que mantém as duas em pé juntas é a
conferência, que cobra **o par** — cada assunto nas duas superfícies, no
idioma de cada uma. No dia em que a #130 decidir a jurisdição e alguém trocar
o canal de apoio só no site, ela fica vermelha nomeando o painel que ficou
atrás.

## O que ficou fora, de propósito

- **Logos das casas e selos de esporte** — casa e esporte saem como texto.
- **A visão "todos os meses"**, que o site tem em `/historico`. Exigiria ler as
  seis abas numa tacada; um mês por vez já cobre o uso.
- **A faixa de odd**, que o site tem no feed. O resto do conjunto do site está
  aqui: resultado, esporte, adm, casa, intervalo de datas, janela do gráfico e
  busca por texto (#205).
- **Estatísticas e ranking de adms** como telas próprias.
- **Idioma.** O painel fica em português, e é decisão, não pendência (#224).
  O site virou inglês e escreve `1,234.56`; o painel é a vitrine do grupo
  brasileiro no Telegram e escreve `1.234,56`. Quem fixa isso é o gerador,
  com guarda de contagem — ver `scripts/gerar-apps-script.mjs`.
- **O grupo Sigma.** Se um dia vier para cá, os 3 dias de atraso precisam ser
  aplicados **no servidor**, dentro de `apostasDaAba`, como já acontece em
  `/api/bets` e `/api/resumo`. Sem isso o painel público entrega entrada paga
  de graça — e `apostasDaAba` é chamável do console de qualquer visitante.
