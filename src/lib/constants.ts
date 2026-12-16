/**
 * Valor em reais de 1 unidade (1u) na planilha do grupo.
 * Toda conversão de R$ para unidades passa por aqui.
 */
export const VALOR_UNIDADE = 100.0;

/**
 * Os doze meses **capitalizados**, que formam o nome da aba da planilha
 * ("Agosto26") e que `ordemDaAba` lê de volta.
 *
 * Não são os doze de `src/texto/forma.ts`, que vão à tela. Eram as mesmas doze
 * palavras em dois papéis sem relação; depois da #218 aqueles estão em inglês
 * ("January") e nem as palavras coincidem mais. Estes são vocabulário da
 * planilha e **não se traduzem** — traduzidos, o site pede "August26" a uma
 * planilha que só tem "Agosto26", a ordenação zera e nada fica vermelho. O
 * porquê completo está no mapa de `forma.ts` e em `padroes.ts`.
 */
const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

/** Fuso em que o grupo opera e em que as abas da planilha são nomeadas. */
const FUSO_DO_GRUPO = "America/Sao_Paulo";

/**
 * Mês (0-11) e ano no fuso do grupo.
 *
 * `getMonth()` usa o fuso da máquina. No Vercel ela roda em UTC, então entre
 * 21h e meia-noite do último dia do mês o servidor já achava que era o mês
 * seguinte enquanto o navegador, no Brasil, ainda não — a API pedia a aba
 * errada e a tela hidratava com um mês diferente do que o servidor desenhou.
 */
function mesEAnoDoGrupo(ref: Date): { mes: number; ano: number } {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO_DO_GRUPO,
    year: "numeric",
    month: "numeric",
  }).formatToParts(ref);
  return {
    mes: Number(partes.find((p) => p.type === "month")?.value) - 1,
    ano: Number(partes.find((p) => p.type === "year")?.value),
  };
}

/** Nome da aba do mês corrente, no padrão da planilha: "Agosto26". */
export function abaDoMesAtual(ref: Date = new Date()): string {
  const { mes, ano } = mesEAnoDoGrupo(ref);
  return `${MESES[mes]}${String(ano).slice(-2)}`;
}

/** Últimos N meses em ordem decrescente — fallback quando o Sheets não responde. */
export function abasRecentes(quantidade = 5, ref: Date = new Date()): string[] {
  const { mes, ano } = mesEAnoDoGrupo(ref);
  return Array.from({ length: quantidade }, (_, i) => {
    // Só aritmética de mês: dia 1 não cruza fuso nenhum.
    const d = new Date(ano, mes - i, 1);
    return `${MESES[d.getMonth()]}${String(d.getFullYear()).slice(-2)}`;
  });
}

/**
 * Canal gratuito no Telegram — hoje é o único caminho de entrada no grupo.
 * Quando existir VIP, isto vira uma lista de destinos.
 */
export const TELEGRAM_URL = "https://t.me/vemproGeogeTips";

/** Perfil no X. */
export const X_URL = "https://x.com/GeogeTips";

/**
 * O único endereço de contato do site.
 *
 * Caixa do próprio domínio, e não o e-mail pessoal de quem mantém o site: a
 * política de privacidade promete que alguém responde, e responder de um
 * endereço pessoal entregaria o endereço pessoal a quem só pediu um dado.
 *
 * Decidido e criado em 11/12/2026, com o recebimento conferido antes de o
 * endereço entrar na tela — endereço publicado que não recebe é pior que
 * endereço nenhum.
 */
export const CONTATO_EMAIL = "contact@geogetips.com";

/**
 * O canal de dano por jogo do Reino Unido.
 *
 * Mora aqui desde que as páginas jurídicas passaram a citá-lo: era
 * datilografado em `Footer.tsx` e em `src/lib/perguntas.ts`, e a #307 teve de
 * trocar os dois à mão. Uma terceira cópia seria a repetição do defeito que a
 * #297 consertou nas frases de conformidade.
 *
 * O **rótulo** continua no dicionário, do outro lado da fronteira: aqui está
 * só o endereço, que é identificador e não se traduz.
 */
export const BEGAMBLEAWARE_URL = "https://www.begambleaware.org";

/**
 * O serviço de apoio que atende quem lê em português (#493).
 *
 * É o par do `BEGAMBLEAWARE_URL` acima, e o mesmo serviço que o rodapé em
 * português nomeia desde a #474. Não substitui nenhum dos dois: cada idioma
 * aponta para quem de facto atende quem o lê — o `116 123` do Samaritans não
 * disca do Brasil, e o 188 do CVV não disca de Londres.
 *
 * Conferido por `curl` em 14/12/2026: responde 200, como os outros dois.
 */
export const JOGADORES_ANONIMOS_URL = "https://jogadoresanonimos.com.br";

/**
 * O ID da planilha do grupo — **em um lugar só dentro de `src/`**.
 *
 * Era datilografado em quatro arquivos, e a #320 mostrou o que isso custava: o
 * site podia somar uma planilha e publicar o link de **outra**, sem sinal
 * nenhum. Quem clicasse para conferir linha a linha compararia números que não
 * vinham dali — e a frase que convida a conferir está nos **termos de uso**,
 * onde é promessa jurídica, não enfeite.
 *
 * O ID não é segredo: ele vai no link publicado, e a planilha é pública em
 * modo somente-leitura. Está datilografado aqui de propósito, e **não** sai de
 * variável de ambiente, por dois motivos:
 *
 * - este módulo entra no pacote do navegador — catorze módulos de cliente o
 *   importam — e variável sem `NEXT_PUBLIC_` ali vira `undefined`;
 * - um `NEXT_PUBLIC_PLANILHA_ID` seria um **terceiro** nome para a mesma coisa,
 *   ao lado do `GOOGLE_SPREADSHEET_ID` que a leitura usa. Convidaria de volta
 *   exatamente a divergência que a #320 fechou.
 *
 * Quem troca a planilha por variável de ambiente continua podendo: `sheets.ts`
 * respeita `GOOGLE_SPREADSHEET_ID`, e agora **avisa no log** quando ela aponta
 * para outro lugar que não este.
 *
 * Até a #309 sobravam duas cópias datilografadas em `apps-script/`, de outro
 * runtime, que não podiam importar daqui — e o que as prendia era
 * `constants.test.ts`. Saíram com o painel-ponte: hoje esta linha é a única, e
 * o que `constants.test.ts` ainda faz é varrer o repositório atrás da próxima
 * cópia antes de ela existir.
 */
export const ID_DA_PLANILHA = "1wIUWUDb4EjV2BfXZgIpYqOwxtjUEpkS46glw0nwdFEc";

/**
 * Planilha pública de resultados, em modo somente-leitura.
 * É a prova de que o painel não maquia número: dá para conferir linha a linha.
 *
 * Derivada, nunca datilografada: é o que garante que o link publicado seja o da
 * planilha que o site leu.
 */
export const PLANILHA_URL = `https://docs.google.com/spreadsheets/d/${ID_DA_PLANILHA}/edit?usp=sharing`;

/** Valor especial que agrega todas as abas. */
export const ABA_TODOS = "TODOS";

/**
 * Converte "Agosto26" em um número ordenável (202608).
 * Devolve 0 para abas que não seguem o padrão mês+ano, que assim
 * caem para o fim da ordenação em vez de quebrá-la.
 */
export function ordemDaAba(nome: string): number {
  const m = nome.trim().match(/^([A-Za-zÀ-ÿ]+)(\d{2})$/);
  if (!m) return 0;
  const idx = MESES.findIndex((mes) => mes.toLowerCase() === m[1].toLowerCase());
  if (idx < 0) return 0;
  return (2000 + parseInt(m[2], 10)) * 100 + idx + 1;
}

/**
 * A aba é um mês da planilha, e não outra coisa que mora no mesmo arquivo.
 *
 * ## Por que reconhecer, em vez de excluir
 *
 * Até a #520 o site decidia isto por lista de exclusão — descartava o nome que
 * contivesse "resumo" ou "config" e aceitava **todo** o resto. Lista de
 * exclusão só conhece o que já aconteceu: a primeira aba nova com outro nome
 * entrava como mês, e entrava em três sítios de uma vez (seletor, "All Months"
 * e `/api/resumo`), com as linhas dela lidas como apostas.
 *
 * `ordemDaAba` já sabia a resposta desde sempre — devolve 0 para o que não é
 * mês —, e estava a ser usada só para ordenar. Aqui ela passa a decidir.
 *
 * ## O que isto recusa de propósito
 *
 * `"Dezembro2026"` e `"dezembro 26"` não são mês para esta função: o padrão é
 * nome do mês em português mais **dois** dígitos, colados, que é o que o
 * planilhador escreve. Recusar um mês por erro de digitação no nome seria
 * sumiço calado, pior do que o problema que isto conserta — por isso quem
 * chama **avisa** o que descartou, em vez de descartar em silêncio.
 */
export function ehAbaDeMes(nome: string): boolean {
  return ordemDaAba(nome) > 0;
}

export function reaisParaUnidades(valor: number): number {
  return parseFloat((valor / VALOR_UNIDADE).toFixed(2));
}

/**
 * O endereço usado quando `NEXT_PUBLIC_SITE_URL` não é definida.
 *
 * É o domínio do site. Era `https://geogetips.vercel.app`, que **não é** o
 * projeto deste repositório — ele é `geogetips-site.vercel.app` — e responde
 * 404. O docblock antigo dizia que trocar só faria sentido quando o domínio
 * existisse, porque até lá seria declarar um canônico que não resolve. Ele
 * existe, e quem não resolvia era o padrão (#12, #281).
 *
 * ## Por que o padrão importa, com a variável definida em produção
 *
 * Em produção não importa: a variável vence. O padrão vale em três lugares, e
 * nos três o build passava **em silêncio** escrevendo metadados que apontam
 * para um 404 — o canônico de cada página, o `og:image`, o `Host:` do robots
 * e as nove URLs do sitemap:
 *
 * - deploy de preview que não herde a variável;
 * - clone do repositório, seguindo o `.env.example`;
 * - build de produção local sem `.env.local`.
 *
 * Nada no build busca o que ele declara, e por isso nenhum dos três ficava
 * vermelho.
 *
 * ## Por que o padrão não é um host da Vercel
 *
 * Porque host da Vercel é **por projeto**: muda se o projeto for renomeado ou
 * recriado, e o nome curto que sobra (`geogetips`) pode pertencer a outra
 * conta — foi o que aconteceu aqui. O domínio é nosso, resolve, e é o mesmo
 * que o site publica como canônico. `constants.test.ts` prende a regra, e não
 * só o valor.
 */
const SITE_URL_PADRAO = "https://geogetips.com";

/**
 * Lê, confere e normaliza o endereço público do site.
 *
 * ## Os dois erros que cabem numa caixa de texto de painel (#210)
 *
 * **Barra final.** `https://geogetips.com/` fazia o sitemap listar
 * `https://geogetips.com//en/dashboard` e o robots apontar `//sitemap.xml`, porque
 * quem consome concatena caminho. Calado: o build passa, as URLs saem erradas.
 *
 * **Esquema ausente.** `geogetips.com` fazia `new URL(SITE_URL)` lançar
 * `Invalid URL` no layout raiz — e, por ser o layout raiz, **o build de
 * produção morria na prerenderização de todas as páginas**, com uma mensagem
 * que não dizia qual variável estava errada.
 *
 * Aqui ele continua morrendo, e é o certo: endereço errado vira canônico
 * errado indexado, que é pior do que não publicar. O que muda é a mensagem
 * nomear a variável e mostrar o valor que veio.
 */
export function enderecoDoSite(bruto: string | undefined): string {
  const valor = (bruto ?? "").trim();
  if (!valor) return SITE_URL_PADRAO;

  if (!/^https?:\/\//i.test(valor)) {
    throw new Error(
      `NEXT_PUBLIC_SITE_URL precisa começar com https:// — veio "${valor}". ` +
        "Sem esquema, o layout raiz lança `Invalid URL` e o build de produção " +
        "não termina."
    );
  }

  try {
    new URL(valor);
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL não é um endereço válido — veio "${valor}".`);
  }

  // A barra final é removida aqui, e não em cada consumidor: são quatro, e o
  // que esquecesse produziria barra dupla em silêncio.
  return valor.replace(/\/+$/, "");
}

/** URL pública do site — base de canonical, sitemap, robots e og:image. */
export const SITE_URL = enderecoDoSite(process.env.NEXT_PUBLIC_SITE_URL);

/** Aba aceita pela API: o agregado ou um mês no padrão da planilha. */
export function abaValida(nome: string): boolean {
  return nome === ABA_TODOS || ordemDaAba(nome) > 0;
}

/**
 * Qual aba a tela está olhando: o agregado, ou um mês da planilha.
 *
 * Era `trechoDaAba`, e devolvia `{ prefixo: "de", nome: "todos os meses" }` —
 * duas palavras de tela escritas dentro da biblioteca. Agora devolve só qual
 * dos dois casos é, e quem escreve as palavras é `periodoDaAba`, em
 * `src/texto/forma.ts` (#151). O agregado não é um mês: sem a distinção, a
 * tela dizia "atividades de TODOS".
 *
 * ## O nome do mês atravessa cru, e isso é requisito — até a camada de texto
 *
 * "Agosto26" é o nome da aba **na planilha**, montado pelos doze capitalizados
 * deste arquivo, e `ordemDaAba` o lê de volta. Aqui ele não se traduz: entra no
 * `nome` e sai no `nome`, e é ele que o site usa para pedir a aba. É a mesma
 * fronteira que o docblock de `MESES` registra.
 *
 * O que ele não é é rótulo. Quem escreve o mês para uma pessoa ler é
 * `mesDaAbaPorExtenso`, em `src/texto/forma.ts`, e desde a #292 as três telas
 * que mostravam "Agosto26" mostram "August 2026" — sem que este campo mude.
 *
 * A palavra "aba" fica de fora da frase de propósito: é vocabulário da
 * planilha, e quem visita escolhe um mês.
 */
export type Aba = { tipo: "todas" } | { tipo: "mes"; nome: string };

export function classificarAba(nome: string): Aba {
  return nome === ABA_TODOS ? { tipo: "todas" } : { tipo: "mes", nome };
}
