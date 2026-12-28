import { describe, expect, it } from "vitest";
import { textoDosAdms } from "./adms";
import { textoDasApostas } from "./apostas";
import { textoDosControles } from "./controles";
import { textoDasEstatisticas } from "./estatisticas";
import { textoDoHistorico } from "./historico";
import { textoDoPainel } from "./painel";

/**
 * ## O defeito que esta prova existe para apanhar
 *
 * Seis dicionários escrevem números **dentro** de frase de leitor de tela:
 * `contagem(n, "aposta", "apostas", NUMEROS_PT)`, `formatarInteiro(x, …)`,
 * `formatarUnidades(u, …)`. O idioma desses números é uma constante de módulo,
 * porque cada dicionário escreve uma língua só.
 *
 * Até a #449 essa constante era, nos seis, `const NUMEROS_PT = NUMEROS_EN`. O
 * docblock de cada um prometia que o `Record<Idioma, …>` do mapa por idioma
 * obrigaria a voltar lá no dia do segundo idioma.
 *
 * **Não obrigou.** Ligar o português compilou verde com as seis linhas
 * intactas: `"en"` e `"pt"` têm o mesmo tipo, e o `Record` cobra a entrada na
 * tabela, não o que vai dentro dela. O que isso punha no ar era toda frase de
 * leitor de tela portuguesa a dizer `1,234` onde o site escreve `1.234` —
 * invisível em revisão de tela, porque quem vê a tela não ouve o `aria-label`.
 *
 * ## Por que esta prova e não a sonda de `preparo.test.ts`
 *
 * Porque a sonda chama os montadores com **marcas de texto** no lugar dos
 * argumentos, de propósito: ela mede as palavras de ligação. Marca de texto
 * nunca passa por formatador de número, então a sonda não tinha como ver isto
 * — e, de fato, não viu: as 1572 provas passaram com o defeito dentro.
 *
 * ## A regra, e o controle que a impede de sair cega
 *
 * Em `pt-BR` o milhar separa-se por ponto; em `en-US`, por vírgula. A prova
 * chama cada montador com um número de cinco dígitos e cobra que **nenhuma**
 * saída portuguesa traga `12,345`.
 *
 * Sozinha, essa cobrança passaria também se a sonda não chegasse a montador
 * nenhum — zero saídas, zero faltas, verde. Por isso o controle: a **mesma**
 * varredura, no dicionário inglês, tem de encontrar o milhar com vírgula. Se
 * não encontrar, é a sonda que está partida, e é isso que a mensagem diz.
 */
const DICIONARIOS = {
  adms: textoDosAdms,
  apostas: textoDasApostas,
  controles: textoDosControles,
  estatisticas: textoDasEstatisticas,
  historico: textoDoHistorico,
  painel: textoDoPainel,
} as const;

/** Cinco dígitos: abaixo de mil nenhum locale separa, e a prova não mediria nada. */
const NUMERO = 12345;

const MILHAR_INGLES = /\d,\d{3}/;
const MILHAR_PORTUGUES = /\d\.\d{3}/;

/**
 * Chama tudo o que for função e devolve o que saiu texto.
 *
 * Montador que não aceita número lança ou devolve `undefined`, e vai fora sem
 * drama: quem interessa aqui são justamente os que aceitam. O que não pode é a
 * lista inteira sair vazia, e disso trata o controle.
 */
function saidasDe(valor: unknown, saidas: string[] = []): string[] {
  if (typeof valor === "string") return saidas;
  if (typeof valor === "function") {
    const fn = valor as (...args: unknown[]) => unknown;
    const argumentos = Array.from({ length: Math.max(fn.length, 1) }, () => NUMERO);
    try {
      const saiu = fn(...argumentos);
      // Chamada sem sentido deixa rasto: o montador que recebeu o número onde
      // esperava palavra — ou o idioma — devolve o `12345` cru ao lado do
      // formatado. Quem formata de verdade nunca imprime os cinco dígitos
      // seguidos, porque qualquer um dos dois locales lhes mete separador.
      if (typeof saiu === "string" && !saiu.includes(String(NUMERO))) saidas.push(saiu);
    } catch {
      // Espera objeto, data, lista — não é deste caso.
    }
    return saidas;
  }
  if (Array.isArray(valor)) {
    for (const item of valor) saidasDe(item, saidas);
    return saidas;
  }
  if (valor !== null && typeof valor === "object") {
    for (const item of Object.values(valor)) saidasDe(item, saidas);
  }
  return saidas;
}

/**
 * Os dicionários que esta sonda **não alcança**, com a razão.
 *
 * A sonda chama cada montador com números. Quem recebe objeto —
 * `(d) => contagem(d.dias, …)` — lê `undefined` e não chega a formatar nada,
 * e nenhum argumento genérico resolve isso sem a sonda passar a adivinhar a
 * forma de cada objeto, que é trabalho que ela não faz.
 *
 * Ficam escritos, e não ignorados em silêncio: a prova logo abaixo cobra que a
 * desculpa ainda desculpe. No dia em que `controles` ganhar montador de número
 * direto, o controle dele passa a achar milhar, esta lista reprova, e quem
 * mexeu tira-o daqui — que é o oposto de descobrir anos depois que a cerca
 * nunca o cobriu.
 */
const NAO_ALCANCADOS: Record<string, string> = {
  controles:
    "todos os montadores recebem objeto de domínio, e o número vem de dentro dele",
};

describe("o número dentro da frase segue o idioma do dicionário", () => {
  for (const [nome, razao] of Object.entries(NAO_ALCANCADOS)) {
    it(`${nome} continua fora do alcance da sonda, e por isso continua escrito`, () => {
      const acessador = DICIONARIOS[nome as keyof typeof DICIONARIOS];
      const comMilhar = saidasDe(acessador("en")).filter((t) => MILHAR_INGLES.test(t));

      expect(
        comMilhar,
        `a sonda passou a alcançar ${nome} (${razao}). Tire-o de NAO_ALCANCADOS: ` +
          "a cerca já o cobre, e desculpa que não desculpa nada esconde o próximo"
      ).toEqual([]);
    });
  }

  for (const [nome, acessador] of Object.entries(DICIONARIOS)) {
    if (nome in NAO_ALCANCADOS) continue;

    it(`${nome}: a varredura alcança montador que formata número (controle)`, () => {
      const inglesas = saidasDe(acessador("en"));
      const comMilhar = inglesas.filter((s) => MILHAR_INGLES.test(s));

      expect(
        comMilhar.length,
        `a varredura não achou um único milhar em ${nome} no inglês. Não é que ` +
          "o português esteja certo — é que esta prova deixou de medir: montador " +
          "que ela não alcança é defeito que ela não vê"
      ).toBeGreaterThan(0);
    });

    it(`${nome}: nenhuma frase portuguesa escreve o milhar à inglesa`, () => {
      const faltas = saidasDe(acessador("pt")).filter((s) => MILHAR_INGLES.test(s));

      expect(
        faltas,
        `estas frases de ${nome} saem em português com o milhar de en-US. O ` +
          "idioma dos números do dicionário está errado — procure a constante " +
          "que ele passa aos formatadores"
      ).toEqual([]);
    });

    it(`${nome}: e escreve-o à portuguesa`, () => {
      // O lado de cá da mesma moeda. Sem ele, um dicionário que deixasse de
      // formatar número nenhum passaria na prova acima sem ter nada certo.
      const certas = saidasDe(acessador("pt")).filter((s) => MILHAR_PORTUGUES.test(s));

      expect(
        certas.length,
        `nenhuma frase de ${nome} em português escreve milhar. O controle diz ` +
          "que o inglês escreve, então ou o dicionário português perdeu os " +
          "montadores, ou deixou de formatar o que o inglês formata"
      ).toBeGreaterThan(0);
    });
  }
});
