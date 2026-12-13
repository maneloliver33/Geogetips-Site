import { normalizarTexto } from "./texto";

/**
 * O catálogo que liga o valor da coluna `ESPORTE` a uma chave do site.
 *
 * ## Por que isto mora em `src/lib/`
 *
 * Porque é **comparação**, e comparação é o que esta pasta guarda. É a mesma
 * fronteira que `padroes.ts` descreve dos dois lados: `src/texto/` é o que a
 * pessoa lê, aqui é o que o código compara. Os padrões abaixo não se traduzem
 * — o rótulo que sai deles se traduziu na #218, e eles não.
 *
 * Até a #274 o catálogo morava em `src/components/SportBadge.tsx`, e por isso
 * **não tinha teste de unidade nenhum**: o `vitest` inclui `src/**` em
 * `*.test.ts` e o `tsconfig.json` tem `"jsx": "preserve"`, então importar o
 * `.tsx` morria no analisador antes de qualquer asserção. O que forçou a
 * mudança foi a #225: duas telas passaram a depender deste casamento — o selo
 * da linha e o filtro de esporte do feed —, e a suíte de tela alcança três dos
 * doze rótulos, porque o mock escreve três esportes.
 *
 * ## O que ficou de fora, de propósito
 *
 * - as **cores** de cada esporte continuam em `SportBadge.tsx`, indexadas por
 *   `chave`: são aparência, e `Record<ChaveDeEsporte, …>` não deixa uma regra
 *   ficar sem par;
 * - o **rótulo** fica em `src/texto/selos.ts`, com os outros textos, e é de lá
 *   que sai `rotuloDoEsporte`.
 *
 * Três lugares, três naturezas. Quem precisa do nome que a tela escreve chama
 * `rotuloDoEsporte`; quem precisa decidir cor chama `chaveDoEsporte`.
 */

/** A chave de cada regra do catálogo. O rótulo dela mora em `texto/selos.ts`. */
export type ChaveDeEsporte =
  | "turfe"
  | "ncaaf"
  | "nfl"
  | "futebol"
  | "basquete"
  | "tenis"
  | "esports"
  | "luta"
  | "volei"
  | "nhl"
  | "mlb"
  | "formula1";

interface RegraDeEsporte {
  /** Pedaços de palavra procurados no valor da planilha, sem acento e em minúsculas. */
  padroes: string[];
  chave: ChaveDeEsporte;
}

/**
 * As doze regras, **em ordem**: padrão específico antes de genérico.
 *
 * A ordem é parte da regra, e não arrumação: "corrida de cavalo" precisa vir
 * antes de "corrida", que identifica a Fórmula 1, e "futebol americano" antes
 * de "futebol". Invertida, a tela continua desenhando um selo bonito com o
 * esporte errado — sem erro, sem tipo errado e sem nada reclamando.
 *
 * `ncaaf` é a segunda porque precisa passar na frente de **duas** regras, e não
 * de uma. Medido antes de a regra existir, valor por valor:
 *
 * | valor da planilha | caía em | por causa do padrão |
 * | --- | --- | --- |
 * | `NCAAF` | `basquete` | `ncaa` |
 * | `NCAA Football` | `futebol` | `football` |
 * | `College Football` | `futebol` | `football` |
 * | `Futebol Americano Universitário` | `nfl` | `futebol americano` |
 *
 * Quem lesse só a #247 poria a regra antes do basquete e consertaria um dos
 * quatro. E `NCAA` sozinho **continua** no basquete, de propósito: é o torneio
 * universitário de basquete, e nenhum padrão novo casa com ele.
 */
const REGRAS: RegraDeEsporte[] = [
  { padroes: ["corrida de cavalo", "turfe", "jockey", "galope"], chave: "turfe" },
  {
    padroes: [
      "ncaaf",
      "ncaa football",
      "college football",
      "cfb",
      "futebol americano universitario",
    ],
    chave: "ncaaf",
  },
  { padroes: ["futebol americano", "nfl"], chave: "nfl" },
  { padroes: ["futebol", "soccer", "football"], chave: "futebol" },
  { padroes: ["nba", "basquete", "basket", "ncaa"], chave: "basquete" },
  { padroes: ["tenis", "tennis", "atp", "wta"], chave: "tenis" },
  {
    padroes: [
      "esports",
      "e-sports",
      "cs2",
      "csgo",
      "counter",
      "lol",
      "league of legends",
      "valorant",
      "dota",
    ],
    chave: "esports",
  },
  { padroes: ["mma", "ufc", "boxe", "boxing", "luta"], chave: "luta" },
  { padroes: ["volei", "volleyball"], chave: "volei" },
  { padroes: ["hoquei", "hockey", "nhl"], chave: "nhl" },
  { padroes: ["beisebol", "baseball", "mlb"], chave: "mlb" },
  { padroes: ["f1", "formula", "nascar", "automobilismo", "corrida"], chave: "formula1" },
];

/**
 * A chave do catálogo para um valor de `ESPORTE`, ou `undefined` se nenhuma casar.
 *
 * `undefined` é resposta legítima, e não falha: o valor da planilha vai cru
 * para a tela, sem cor. É dado, e não rótulo — a #248 decidiu que liga
 * desconhecida entra crua e é registrada, e que silêncio é o único resultado
 * proibido.
 */
export function chaveDoEsporte(nome: string): ChaveDeEsporte | undefined {
  const alvo = normalizarTexto((nome || "").trim());
  if (!alvo) return undefined;
  return REGRAS.find((r) => r.padroes.some((p) => alvo.includes(p)))?.chave;
}
