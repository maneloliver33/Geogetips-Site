/**
 * Paleta em hexadecimal literal.
 *
 * O site inteiro lê cor de `--token` no globals.css. Este arquivo existe só
 * para os três lugares que NÃO conseguem resolver CSS variable:
 *
 *   - `icon.tsx` e `opengraph-image.tsx` renderizam no Satori (next/og), que
 *     não tem cascata de CSS e ignora `var()`;
 *   - o `themeColor` do metadata vira uma meta tag, e o navegador espera um
 *     valor literal ali.
 *
 * Os valores precisam bater com o globals.css — `CORES` com o bloco `:root`, e
 * `CORES_ESCURO` com o do tema escuro. Rode `npm run checar:cores` depois de
 * mexer em qualquer um dos dois.
 *
 * ## Só o que tem leitor entra aqui (#144)
 *
 * Cada chave custa três cópias do nome: a declaração no `globals.css`, a
 * entrada aqui e o nome na lista de espelhados de `scripts/checar-cores.mjs`.
 * Duas chaves não tinham leitor nenhum e saíram:
 *
 * - `bgCard`: a imagem de compartilhamento pinta o fundo com `bg` e não
 *   desenha cartão;
 * - `amber`: é a cor da aposta **pendente**, que é estado de uma linha. A
 *   imagem mostra três agregados — apostas, taxa de acerto e resultado em
 *   unidades —, e nenhum deles tem estado pendente: resultado zerado sai em
 *   `text`, não em âmbar. Não é uso que falta; é chave que sobra.
 *
 * `src/lib/cores.test.ts` cobra isso, porque nem o Knip nem o `tsc` veem
 * propriedade de objeto sem leitor.
 */
export const CORES = {
  bg: "#F6F4F8",
  text: "#16131F",
  text2: "#5D5670",
  text3: "#6C667A",
  accent: "#6B3FE4",
  green: "#0E7A50",
  red: "#C41E3A",
} as const;

/**
 * Só o que precisa de literal no escuro: a cor da barra do navegador. Ícone e
 * imagem de compartilhamento são arquivos gerados uma vez, e ficam claros.
 */
export const CORES_ESCURO = {
  bg: "#0E0C14",
} as const;
