/** Normaliza para comparar sem acento, caixa ou espaço extra. */
export function normalizarTexto(valor: string): string {
  return (
    Array.from(valor.toLowerCase().normalize("NFD"))
      // descarta marcas de acentuação combinantes (U+0300 a U+036F)
      .filter((c) => {
        const cp = c.codePointAt(0) ?? 0;
        return cp < 0x0300 || cp > 0x036f;
      })
      .join("")
      .trim()
  );
}

/**
 * Chave de comparação de casa de apostas: ignora caixa, acento e espaço.
 *
 * A coluna `CASA` da planilha é texto livre que o parser do OddLoggerBot
 * adivinha, então a mesma casa chega grafada de várias formas — `Br365` e
 * `BR365` na mesma aba. Quem **mostra** a casa já usava esta chave para achá-la
 * no registro, e por isso as duas grafias saíam com a mesma pílula; quem
 * **agrupava** usava o texto cru, e por isso o ranking listava a mesma casa
 * duas vezes (#289). Uma definição só, aqui, para os dois lados não voltarem a
 * discordar.
 */
export function chaveDeCasa(nome: string): string {
  return normalizarTexto(nome).replace(/\s+/g, "");
}

/**
 * Palavras que o monograma de casa ignora ao tirar as iniciais.
 *
 * Gramática portuguesa aplicada a nomes de marca brasileiros: é o que faz
 * "Rei do Pitaco" virar "RP" e "Bingo em Casa" virar "BC". Não é dicionário de
 * tradução — nome de marca se escreve igual em qualquer idioma, e por isso esta
 * lista não vive em `src/texto/`; `src/texto/selos.ts` explica a separação.
 *
 * "em" entrou em 21/12/2026, com a "Bingo em Casa": era a primeira casa do
 * registro com essa palavra solta, e sem ela as iniciais saíam **"BE"**, que
 * não é inicial de nada. Os 103 nomes anteriores não tinham "em", então o
 * buraco atravessou o registro inteiro sem nunca aparecer na tela.
 */
const PALAVRAS_SEM_INICIAL = ["de", "da", "do", "em", "na", "e"];

/**
 * Iniciais para o monograma: "Rei do Pitaco" -> "RP", "Betano" -> "B".
 *
 * Mora aqui, ao lado de `chaveDeCasa`, porque é a outra metade do mesmo
 * trabalho — ler o nome que a planilha trouxe — e porque `BookieBadge.tsx` é
 * `.tsx` com `jsx: "preserve"`, que o vitest recusa importar: função que vive
 * lá dentro não tem como ser medida. O docblock de `BookieBadge.test.ts` conta
 * essa parede por extenso.
 *
 * Nome de uma palavra só devolve uma letra, de propósito: a saída de duas
 * iniciais existe para separar palavras, e "Betano" não tem o que separar. Na
 * pílula o círculo das iniciais é `aria-hidden` e o nome vem escrito por
 * extenso ao lado, então uma letra é decoração, não informação perdida.
 */
export function monograma(nome: string): string {
  const palavras = nome
    .split(/[\s/]+/)
    .filter((p) => p && !PALAVRAS_SEM_INICIAL.includes(p.toLowerCase()));
  if (palavras.length >= 2) {
    return (palavras[0][0] + palavras[1][0]).toUpperCase();
  }
  return nome.slice(0, 1).toUpperCase();
}
