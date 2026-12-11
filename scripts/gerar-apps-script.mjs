/**
 * Gera os dois arquivos do painel-ponte que NÃO se escrevem à mão:
 * `apps-script/Contas.gs` (as contas) e `apps-script/estilo.html` (a paleta).
 *
 * **As contas.** O painel mostra os mesmos números que o site, e a única
 * forma de garantir isso é não reescrever as regras: ROI inclui anuladas e
 * pendentes no investido, taxa de acerto só olha finalizadas, VOID zera o
 * lucro. Reimplementar isso à mão faz os dois painéis divergirem em algum
 * mês — e o site se apresenta como "os números batem com a planilha".
 *
 * **A paleta.** Mesma história, e o projeto já tropeçou nela: o comentário do
 * tailwind.config.ts conta que uma segunda lista de cores ficou desatualizada
 * e virou armadilha, e o `checar:cores` existe por causa da terceira. Uma
 * quarta cópia, dentro do HTML do painel, nasceria com o mesmo destino. Então
 * os tokens são extraídos do globals.css na hora de gerar.
 *
 * **A escrita do número.** Terceiro motivo, e o que a #186 mostrou: o painel
 * escrevia reais com `Intl` próprio enquanto o site passou a escrever unidade.
 * Separador, sufixo e sinal saem de format.ts, que não importa nada e por isso
 * entra inteiro no bundle.
 *
 * **A cor do número.** Quinto motivo, da #255: o painel decidia a cor com
 * `v >= 0`, escrito à mão, e por isso pintava o zero de verde — o defeito que
 * o site corrigiu na #93. A regra é `ehZero`, e ela não vinha no bundle, então
 * quem escreveu o `cliente.html` não tinha o que chamar. Agora vem.
 *
 * **O recorte no tempo e a busca.** Quarto motivo, da #205: o painel ganhou
 * período, janela e busca, que o site já tinha. Comparar data é `date.ts` e
 * comparar texto sem acento é `texto.ts` — escrever qualquer um dos dois à mão
 * aqui faria o painel achar uma aposta que o site não acha, ou recortar uma
 * semana com um dia de diferença.
 *
 * Rode `npm run gerar:contas` depois de mexer em stats.ts, dias.ts, linhas.ts,
 * constants.ts, format.ts, texto.ts ou nos blocos de token do globals.css, e
 * commite o resultado: quem publica roda `clasp push`, não este script.
 *
 * O Apps Script não tem módulos — todo arquivo divide o mesmo escopo global.
 * Por isso a saída é um IIFE com nome: o resto do projeto chama
 * `Contas.computeStatsFromBets(...)`.
 */
import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const pasta = join(raiz, "apps-script");
await mkdir(pasta, { recursive: true });

/**
 * Com `--conferir`, gera na memória e compara com o disco em vez de escrever
 * (#208, #230).
 *
 * É o passo que faltava no CI. O bundle está commitado, e nada conferia se ele
 * era o `src/lib` do PR ou o de três semanas atrás — medido: ao gerar na #226
 * saíram duas mudanças que eram da #212 e da #215, que mexeram na entrada e
 * esqueceram de gerar. Defasagem não derruba o painel; ela o faz **divergir em
 * silêncio**, que é o que o gerador existe para impedir.
 *
 * Por que comparar em vez de gerar e olhar o `git diff`: conferência que
 * escreve no disco não pode rodar numa árvore suja sem destruir o que está lá,
 * e no CI deixaria a falha em forma de diff solto em vez de mensagem. Assim o
 * comando é seguro de rodar a qualquer momento, inclusive no meio de uma
 * edição.
 */
const CONFERIR = process.argv.includes("--conferir");

/** O que esta rodada produziu: nome do arquivo e conteúdo, na ordem de saída. */
const SAIDAS = [];

/** Guarda uma saída. Quem escreve (ou compara) é o `entregar`, no fim. */
function guardar(nome, conteudo) {
  SAIDAS.push([nome, conteudo]);
}

/**
 * Escreve as saídas, ou compara com o disco quando `--conferir`.
 *
 * Num só lugar, e no fim, porque a geração tem uma guarda que pode reprovar no
 * meio (ver `comLocaleDoPainel`): com os arquivos saindo um a um, uma reprova
 * deixaria `.gs` e `.html` publicados com locales diferentes.
 */
async function entregar() {
  if (!CONFERIR) {
    for (const [nome, conteudo] of SAIDAS) {
      await writeFile(join(pasta, nome), conteudo, "utf8");
    }
    return;
  }

  const atrasados = [];

  for (const [nome, conteudo] of SAIDAS) {
    const noDisco = await readFile(join(pasta, nome), "utf8").catch(() => null);
    if (noDisco === null) atrasados.push(`${nome} — não existe`);
    else if (noDisco !== conteudo) atrasados.push(`${nome} — diferente do que src/ gera`);
  }

  if (atrasados.length) {
    console.error(
      "O painel-ponte está atrasado em relação ao src/lib deste commit:\n" +
        atrasados.map((a) => `  - apps-script/${a}`).join("\n") +
        "\n\nRode `npm run gerar:contas` e commite o resultado. Os três são\n" +
        "retratos compilados — dois de src/lib, um do globals.css. Enquanto não\n" +
        "forem regerados, o painel soma com uma versão antiga das regras, ou\n" +
        "pinta com uma paleta antiga, e ninguém vê nada quebrar."
    );
    process.exit(1);
  }

  console.log(
    `Painel-ponte em dia: ${SAIDAS.length} arquivos gerados conferem com o disco.`
  );
}

/* ------------------------------------------------------------------ contas */

/**
 * O que o painel usa. Entrada enxuta de propósito: o esbuild só carrega o que
 * daqui for alcançável, e assim `sheets.ts` (que depende de googleapis) fica
 * de fora sem precisar de exclusão explícita.
 */
/**
 * O que o painel chama — e só isso.
 *
 * Até a #342 a lista tinha vinte e seis nomes e o painel chamava dezessete. Os
 * nove sobrando não aumentavam o bundle, porque o código deles entra de
 * qualquer jeito: `computeStatsFromBets` chama `calcularRoi`, `taxaDeAcerto` e
 * `mediaDeOdd`, e `linhasParaBets` chama os quatro `parse*` e
 * `mapaDeCabecalho`. O esbuild mantém o alcançável.
 *
 * O que eles aumentavam era a **superfície**: com eles aqui, o painel podia
 * passar a chamar `Contas.parseOdd` e ninguém saberia, porque a lista não
 * distinguia "o painel usa" de "alguém listou um dia".
 *
 * Agora distingue, e `painel-ponte.test.ts` prende os dois sentidos: nome que o
 * painel escreve tem de existir no bundle (#322), e export do bundle tem de ser
 * escrito pelo painel (#342). Crescer nesta lista passa a exigir um consumidor.
 *
 * Acrescentar aqui sem usar lá reprova. É de propósito.
 */
const ENTRADA = `
export { computeStatsFromBets } from "./src/lib/stats";
export { agruparPorDia } from "./src/lib/dias";
export { linhasParaBets, localizarCabecalho } from "./src/lib/linhas";
export { reaisParaUnidades, abaDoMesAtual, ordemDaAba } from "./src/lib/constants";
export { parseDateTimestamp, paraISO, timestampDoISO, inicioDeHoje } from "./src/lib/date";
export { formatarUnidades, formatarUnidadesSimples, formatarPorcentagem, formatarTaxa, ehZero } from "./src/lib/format";
export { normalizarTexto } from "./src/lib/texto";
`;

const AVISO = (origem) => `/**
 * ARQUIVO GERADO — não edite aqui.
 *
 * Sai de ${origem} via scripts/gerar-apps-script.mjs.
 * Rode \`npm run gerar:contas\` depois de mudar a origem. Editar este arquivo
 * faz o painel divergir do site, que é exatamente o que ele existe para
 * impedir.
 */
`;

const compilado = await build({
  stdin: { contents: ENTRADA, resolveDir: raiz, loader: "ts", sourcefile: "contas.ts" },
  bundle: true,
  format: "iife",
  globalName: "Contas",
  // O runtime V8 do Apps Script não é um navegador moderno; es2019 passa longe
  // da borda e não custa nada aqui.
  target: "es2019",
  // constants.ts lê NEXT_PUBLIC_SITE_URL para montar URL absoluta. No Apps
  // Script não existe `process`, e o painel não usa esse endereço — mas sem
  // o define o bundle quebraria na primeira linha executada.
  define: { "process.env.NEXT_PUBLIC_SITE_URL": '""' },
  banner: { js: AVISO("src/lib/{stats,dias,linhas,constants,date,format,texto}.ts") },
  legalComments: "none",
  outfile: join(pasta, "Contas.gs"),
  // Nada vai para o disco aqui. O bundle sai em `outputFiles` para a guarda
  // abaixo poder reprovar antes de existir arquivo nenhum — ver o docblock.
  write: false,
});

/**
 * O painel-ponte escreve número em português, e o site não (#224).
 *
 * Esta é a única divergência de propósito entre os dois, e ela é de público:
 * o site virou inglês e passou a escrever `1,234.56`, mas o painel é a vitrine
 * do grupo brasileiro no Telegram — a interface dele é portuguesa de ponta a
 * ponta, incluindo as palavras de campo vazio que a #226 pôs no `cliente.html`.
 * Um painel em português escrevendo `1.24u` e `+9.69%` seria o mesmo defeito
 * que essas issues existem para desfazer, só que espelhado.
 *
 * A troca é aqui, no gerador, e não em `format.ts`, porque a decisão é "qual
 * locale este BUNDLE usa", e não "qual locale o site usa". E é por substituição
 * guardada, e não por `define` do esbuild: `LOCALE_DOS_NUMEROS` é `const` de
 * módulo, não identificador livre, então o `define` não a alcança.
 *
 * A guarda de contagem é o que impede isto de envelhecer calado. Se `format.ts`
 * mudar o nome da constante, ou o esbuild mudar como a emite, a conta dá zero e
 * o gerador **para** — em vez de gerar um painel em inglês sem ninguém notar.
 *
 * Por isso o `build()` acima roda com `write: false`. Com o `outfile` gravando
 * direto, a guarda só rodaria depois de o painel em inglês já estar no disco:
 * ela interromperia o CONSERTO, não a geração, e pior — o `throw` acontece
 * antes de `contas-cliente.html` ser regerado, então o `.gs` e o `.html` que o
 * `clasp push` publica juntos sairiam com locales diferentes. Com o bundle na
 * memória, reprovar não deixa rastro: os dois arquivos ficam como estavam.
 */
const LOCALE_DO_PAINEL = 'var LOCALE_DOS_NUMEROS = "pt-BR";';

function comLocaleDoPainel(bundle) {
  const doSite = /var LOCALE_DOS_NUMEROS = "[^"]+";/g;
  const quantas = bundle.match(doSite)?.length ?? 0;
  if (quantas !== 1) {
    throw new Error(
      `Esperava 1 declaração de LOCALE_DOS_NUMEROS no bundle do painel, achei ${quantas}. ` +
        "Veja src/lib/format.ts: o painel-ponte fixa pt-BR de propósito (#224), e esta " +
        "substituição é o que faz isso valer."
    );
  }
  return bundle.replace(doSite, LOCALE_DO_PAINEL);
}

const contas = comLocaleDoPainel(compilado.outputFiles[0].text);

guardar("Contas.gs", contas);

/**
 * O MESMO bundle, embrulhado para o navegador.
 *
 * Filtrar por esporte ou por adm recalcula os KPIs, e recalcular no cliente
 * com uma conta escrita à mão criaria uma terceira definição de ROI — depois
 * da planilha e do site. Servindo este arquivo, o navegador usa exatamente as
 * funções de src/lib: o total filtrado fecha com o total do mês porque é o
 * mesmo código somando.
 *
 * O HtmlService só inclui arquivos .html, por isso a extensão.
 */
guardar(
  "contas-cliente.html",
  `<!-- gerado junto com Contas.gs — ver scripts/gerar-apps-script.mjs -->\n<script>\n${contas}\n</script>\n`
);

/* ------------------------------------------------------------------ paleta */

const css = await readFile(join(raiz, "src", "app", "globals.css"), "utf8");

/**
 * Um bloco de declarações do globals.css, pelo seletor.
 *
 * Mesmo recorte que o `checar:cores` faz, e pelo mesmo motivo: os dois temas
 * declaram os mesmos tokens com valores diferentes, então ler o arquivo
 * inteiro de uma vez não serve.
 */
function blocoCss(seletor) {
  const inicio = css.indexOf(`\n${seletor} {`);
  if (inicio === -1) return null;
  const fim = css.indexOf("\n}", inicio);
  return css.slice(inicio + 1, fim + 2);
}

const BLOCOS = [":root", ':root[data-tema="escuro"]'];
const paleta = BLOCOS.map((seletor) => {
  const bloco = blocoCss(seletor);
  if (!bloco) {
    console.error(
      `Bloco ${seletor} não existe no globals.css — o painel ficaria sem paleta.`
    );
    process.exit(1);
  }
  return bloco;
});

/**
 * O CSS do painel: os tokens dos dois temas, extraídos acima, mais o enxoval
 * mínimo de tipografia e cartão. O layout não sai do site (React não roda
 * aqui), mas cor, fonte e raio saem — é o que faz o painel parecer da mesma
 * casa.
 */
const ESTILO = `<style>
${paleta.join("\n")}

/* Daqui para baixo é do painel, não do site: o site monta isto com Tailwind,
   que não existe aqui. Os VALORES todos vêm dos tokens acima. */

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif;
  font-size: 15px;
  line-height: 1.6;
  background: var(--bg);
  color: var(--text);
  -webkit-font-smoothing: antialiased;
  padding: 24px 20px 64px;
}

.faixa { max-width: 1120px; margin: 0 auto; }

h1 {
  font-family: "DM Serif Display", Georgia, serif;
  font-weight: 400;
  font-size: 2rem;
  letter-spacing: -0.01em;
}

.sub { color: var(--text-2); font-size: 0.9rem; margin-top: 2px; }

/* 150px e não 190: com 190 os cinco KPIs quebravam 4+1 numa tela média, e o
   quinto cartão ficava sozinho numa linha inteira. */
.cartoes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  margin-top: 28px;
}

.cartao {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 18px 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  /* O número se mede pelo cartão, não pela janela — ver .valor. */
  container-type: inline-size;
}

.rotulo {
  color: var(--text-3);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 600;
}

/*
 * O tamanho sai da largura do CARTÃO, não da janela.
 *
 * "+R$ 11.141,50" são treze caracteres, e em mono cada um ocupa cerca de
 * 0,6em: o texto pede ~7,8em de largura. A 1,6rem fixos ele estourava o
 * cartão e saía cortado em "+R$ 11.141". Com 12cqi o número encolhe quando o
 * cartão aperta e volta ao tamanho cheio quando sobra espaço, sem degrau
 * escolhido no olho e sem medir nada em JavaScript.
 */
.valor {
  font-family: "JetBrains Mono", "SF Mono", monospace;
  font-size: clamp(0.95rem, 12cqi, 1.6rem);
  font-weight: 600;
  margin-top: 6px;
  letter-spacing: -0.02em;
}

.nota {
  color: var(--text-3);
  font-size: 0.74rem;
  margin-top: 4px;
}

.verde { color: var(--green); }
.vermelho { color: var(--red); }

/* O zero (#255). Nem ganho nem perda, e por isso a cor do texto comum — o
   mesmo que corDoValor devolve no site, onde o zero sai em text-[var(--text)].
   Sem esta classe o cliente.html nao teria o que escrever para o caso neutro,
   que foi como o zero acabou verde. */
.neutro { color: var(--text); }

.grafico {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 20px;
  margin-top: 12px;
}

/* ----------------------------------------------------- conformidade (#209) */

/*
 * O aviso de idade e risco, no alto de qualquer estado da página.
 *
 * Discreto de propósito — fundo levemente tingido, não vermelho: é aviso
 * permanente, e aviso permanente que grita vira ruído que o olho aprende a
 * pular. O vermelho fica só no disco da idade, que é o que precisa ser achado
 * num relance.
 *
 * O texto é --text-2 e não --text-3 por contraste: 5,77:1 sobre o --bg-tinted
 * claro e 7,45:1 sobre o escuro, contra os 4,17 que o comentário do
 * globals.css mediu para o tom que o rodapé usava. Aviso legal é o último
 * texto da página que pode ficar na borda do mínimo.
 *
 * (Nenhum comentário daqui para baixo leva crase: isto é um template literal
 * de JavaScript, e uma crase fecha a string. O módulo deixa de compilar e o
 * erro aponta para a primeira linha do ESTILO, não para o comentário.)
 */
/* O nome é "conformidade", e não "aviso", porque o cliente.html já chama de
   aviso outra coisa: a frase do intervalo invertido (ver .invertido, mais
   abaixo, e a variável homônima em pintarPeriodo). Duas coisas com o mesmo
   nome no mesmo painel confundem quem chegar depois. */
.conformidade {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin: 0 0 20px;
  padding: 10px 14px;
  background: var(--bg-tinted);
  border: 1px solid var(--border);
  border-radius: 12px;
  color: var(--text-2);
  font-size: 0.74rem;
  line-height: 1.5;
}

.conformidade strong { color: var(--text); }

/* O disco é TEXTO, e não desenho: quem usa leitor de tela ouve "18+" junto
   com a frase, e quem aumenta a fonte do navegador vê o selo crescer com
   ela. Por isso medido em em, e não em pixel. */
.selo-idade {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.6em;
  height: 2.6em;
  border: 2px solid var(--red);
  border-radius: 100px;
  color: var(--red);
  font-weight: 800;
  line-height: 1;
}

.rodape {
  margin-top: 28px;
  color: var(--text-3);
  font-size: 0.8rem;
  text-align: center;
}

.rodape a { color: var(--accent); }

/* Três parágrafos agora, e não um: a planilha, o enquadramento legal e o
   canal de apoio. Centrado como já era, mas com a linha curta — a 1120px de
   faixa, o aviso de risco sairia numa linha de 150 caracteres. */
.rodape p { max-width: 68ch; margin: 0 auto; }

.rodape p + p { margin-top: 8px; }

.erro {
  background: var(--red-soft);
  border: 1px solid var(--red);
  border-radius: 12px;
  padding: 16px 18px;
  color: var(--red);
}

/* ------------------------------------------------------ meses e filtros */

.controles { margin-top: 24px; display: grid; gap: 14px; }

.trilho {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.titulo-filtro {
  color: var(--text-3);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 600;
  min-width: 74px;
}

/* O trilho de meses tem fundo, como o seletor de abas do site; os filtros
   são pílulas soltas sobre o fundo da página. */
.trilho-meses {
  background: var(--bg-tinted);
  border-radius: 100px;
  padding: 4px;
  gap: 2px;
  display: inline-flex;
  flex-wrap: wrap;
}

.pilula {
  font: inherit;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text-2);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 100px;
  padding: 6px 14px;
  cursor: pointer;
  /* 24px é o mínimo de alvo de toque que a suíte do site cobra. */
  min-height: 32px;
  transition: background-color 0.15s, color 0.15s, border-color 0.15s;
}

.pilula:hover { color: var(--text); background: var(--text-soft); }

.trilho-meses .pilula[aria-pressed="true"] {
  background: var(--pilula);
  color: var(--text);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

.trilho-filtro .pilula { border-color: var(--border); }

.trilho-filtro .pilula[aria-pressed="true"] {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
}

.limpar {
  font: inherit;
  font-size: 0.78rem;
  color: var(--text-3);
  background: none;
  border: none;
  cursor: pointer;
  text-decoration: underline;
  padding: 6px 2px;
  min-height: 32px;
}

.limpar:hover { color: var(--text); }

/* ------------------------------------------------- período, janela e busca */

/* O atributo hidden vale por uma regra do navegador (display: none), e
   qualquer classe do autor que declare display ganha dela. A janela usa
   inline-flex: escondida, ela continuava desenhando o próprio fundo — um
   borrão de 8px ao lado das datas, que é só o padding. O !important aqui é
   para hidden significar escondido em qualquer controle, agora e depois. */
[hidden] { display: none !important; }

/* Campo de data e de busca: a mesma pílula dos filtros, mas digitável. O site
   usa input[type=date] por isso mesmo — o calendário nativo é o controle que
   o aparelho já sabe desenhar, e no celular ele vira a roda de data. */
.campo {
  font: inherit;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text);
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 100px;
  padding: 6px 12px;
  min-height: 32px;
  cursor: pointer;
}

.campo:hover { border-color: var(--accent); }

.campo:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

/* A busca cresce no espaço que sobra, mas nunca estoura o trilho no celular. */
.campo-busca {
  cursor: text;
  flex: 1 1 200px;
  min-width: 0;
  max-width: 340px;
}

.ate {
  color: var(--text-3);
  font-size: 0.72rem;
  font-weight: 500;
}

/* A janela é controle do gráfico, e fica visualmente ligada a ele: mesmo
   trilho do período, separada por um respiro em vez de um título próprio. */
.trilho-janela {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px;
  background: var(--bg-tinted);
  border-radius: 100px;
  padding: 4px;
  margin-left: auto;
}

.trilho-janela .pilula[aria-pressed="true"] {
  background: var(--pilula);
  color: var(--text);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

/* Em tela estreita estas duas linhas se dobram sozinhas, porque cada linha a
   mais aqui empurra os KPIs para fora da primeira tela do celular — é o
   mesmo motivo de o FILTROS_VISIVEIS existir.

   O min-width: 100% que o bloco de 640px dá a todo .titulo-filtro manda
   o título para uma linha só dele. Para estas duas vale o contrário: a
   janela ocupa o espaço que sobra ao lado de "Período", e o campo de busca
   fica ao lado de "Busca". As datas, que não cabem ao lado de mais nada,
   ganham a linha inteira por uma quebra forçada antes delas. */
@media (max-width: 640px) {
  .trilho-periodo .titulo-filtro,
  .trilho-busca .titulo-filtro { min-width: auto; }

  .trilho-periodo .titulo-filtro { order: -2; }
  .trilho-periodo .trilho-janela { order: -1; margin-left: auto; }
  .trilho-periodo::after { content: ""; order: 0; flex-basis: 100%; height: 0; }
  .trilho-periodo .campo,
  .trilho-periodo .ate,
  .trilho-periodo .limpar,
  .trilho-periodo .invertido { order: 1; }

  .campo-busca { max-width: none; flex-basis: 120px; }
  .campo { padding: 5px 10px; min-height: 30px; }

  /* São oito trilhos; 4px a menos em cada respiro devolve 28px aos KPIs.
     Não chega para trazê-los de volta à primeira tela — num 375x812 eles
     começam uns 12px abaixo da dobra, contra 688px antes da #205 —, mas é o
     que dá para apertar sem espremer o toque nas pílulas. */
  .controles { gap: 10px; }
}

/* O aviso de intervalo invertido. Dizer "nenhuma aposta" seria verdade e
   inútil: a tela diz o que houve e oferece trocar as pontas. */
.invertido {
  color: var(--text-2);
  font-size: 0.78rem;
}

/* ------------------------------------------------------------------ feed */

.feed { margin-top: 12px; }

.linha-aposta {
  display: grid;
  grid-template-columns: 76px 1fr auto auto;
  gap: 12px;
  align-items: center;
  padding: 11px 14px;
  border-bottom: 1px solid var(--border);
  font-size: 0.86rem;
}

.linha-aposta:last-child { border-bottom: none; }

/* Sem isto a coluna 1fr não encolhe: o conteúdo define o mínimo dela, a tip
   longa estica a linha e a PÁGINA passa a rolar de lado. É a mesma regra que
   o AGENTS.md cobra para filho de flex e de grid. */
.linha-aposta > * { min-width: 0; }

.quando { color: var(--text-3); font-size: 0.78rem; }

/* Partida, tip e procedência cortam com reticências em vez de empurrar. */
.partida, .oque, .onde {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.partida { font-weight: 500; }

.oque { color: var(--text-2); font-size: 0.78rem; }

.onde { color: var(--text-3); font-size: 0.75rem; }

/* "mais 23" dentro de um grupo de filtro: parece link, não pílula. */
.mais-filtro {
  font: inherit;
  font-size: 0.78rem;
  color: var(--accent);
  background: none;
  border: none;
  cursor: pointer;
  padding: 6px 8px;
  min-height: 32px;
}

.mais-filtro:hover { text-decoration: underline; }

.resultado-lucro {
  font-family: "JetBrains Mono", "SF Mono", monospace;
  font-size: 0.86rem;
  font-weight: 600;
  text-align: right;
  white-space: nowrap;
}

.selo {
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 3px 8px;
  border-radius: 100px;
  text-transform: uppercase;
}

.selo-green { background: var(--green-soft); color: var(--green); }
.selo-red { background: var(--red-soft); color: var(--red); }
.selo-void { background: var(--text-2-soft); color: var(--text-2); }
.selo-pendente { background: var(--amber-soft); color: var(--amber); }

.vazio { padding: 28px 14px; text-align: center; color: var(--text-3); }

.mais {
  font: inherit;
  font-size: 0.82rem;
  width: 100%;
  padding: 12px;
  margin-top: 4px;
  color: var(--accent);
  background: transparent;
  border: 1px solid var(--border);
  border-radius: 12px;
  cursor: pointer;
}

.mais:hover { background: var(--accent-soft); }

.carregando { opacity: 0.45; pointer-events: none; }

@media (max-width: 640px) {
  .linha-aposta { grid-template-columns: 1fr auto; row-gap: 3px; }
  .quando { grid-column: 1 / -1; }
  .oque, .onde { grid-column: 1 / -1; }
  .titulo-filtro { min-width: 100%; }
}
</style>
`;

guardar(
  "estilo.html",
  `<!-- ${AVISO("src/app/globals.css")
    .replace(/^\/\*\*\n \* | \*\/\n$/g, "")
    .replace(/^ \* ?/gm, "")} -->\n${ESTILO}`
);

await entregar();

if (!CONFERIR) {
  console.log(`apps-script/Contas.gs    — ${contas.split("\n").length} linhas`);
  console.log(
    `apps-script/estilo.html  — ${BLOCOS.length} blocos de token do globals.css`
  );
}
