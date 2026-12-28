import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import type { IdGrupo } from "@/lib/grupos";

/**
 * O nome de cada grupo na tela (#171).
 *
 * Quatro strings que moravam em `src/lib/grupos.ts`, ao lado do `id` e do
 * atraso em dias. Duas são **descrição** — "Free channel", "Free" — e duas são
 * **marca** — "GeogeTips - Sigma", "Sigma". Pela régua da #127, descrição é
 * texto de interface e sai da camada de dados; marca não se traduz.
 *
 * ## Por que as quatro vieram, e não só as duas que se traduzem
 *
 * É a decisão (b) da #171, e o motivo é medição, não simetria:
 *
 * - **as quatro viajavam pela API.** `sheets.ts` importava `GRUPOS`, as duas
 *   rotas serializavam os objetos inteiros em `json.grupos`, e `useBets`
 *   sobrescrevia a lista do cliente com eles — texto de tela atravessando a
 *   fronteira da API quando o cliente já tinha o `id` e podia montar o rótulo
 *   sozinho. Hoje `Grupo` é `{ id, atrasoDias }`, e a resposta não carrega
 *   palavra nenhuma;
 * - **a exaustividade compila.** O `satisfies Record<IdGrupo, …>` abaixo cobra
 *   os dois grupos: grupo novo sem rótulo **não compila**. Partir o catálogo
 *   deixaria `nome`/`curto` preenchidos para um grupo e vazios para o outro, e
 *   aí um grupo novo entraria sem rótulo em silêncio — que é a classe de
 *   defeito que este projeto mais evita.
 *
 * ## O risco que `selos.ts` avisa, e como ele é administrado aqui
 *
 * O docblock de `src/texto/selos.ts` decidiu o caso dos 99 nomes de casa de
 * apostas e decidiu **contra** trazê-los: "uma marca se escreve igual em
 * qualquer idioma. Trazê-los para um dicionário de tradução seria convidar a
 * traduzir o que não pode mudar."
 *
 * O aviso vale, e é por isso que está escrito aqui em vez de ignorado:
 *
 * > **`sigma` é nome próprio de canal do Telegram. Não se traduz.** Nem o
 * > `nome` nem o `curto`. Quem traduzir qualquer um dos dois está renomeando o
 * > produto, e `grupos.test.ts` fica vermelho.
 *
 * É a mesma mitigação que `selos.ts` usa para o `"Futebol"` sentinela: docblock
 * que diz por que não, e teste que prende.
 *
 * ## O `id` não está aqui, e nunca estará
 *
 * `"gratis"` e `"sigma"` são contrato: vão ao endereço (`?grupo=sigma`), ao
 * parâmetro da API e ao nome do arquivo CSV. Chave é identificador, valor é
 * nome — a regra do `GLOSSARIO.md`. Nenhum código compara contra as quatro
 * strings desta tabela; toda decisão é pelo `id`.
 */
const GRUPOS = {
  gratis: { nome: "Free channel", curto: "Free" },
  sigma: { nome: "GeogeTips - Sigma", curto: "Sigma" },
} as const satisfies Record<IdGrupo, { nome: string; curto: string }>;

/**
 * Os nomes dos grupos em português — e metade deles não muda.
 *
 * O docblock acima já separou os dois papéis: `gratis` é **descrição** e sai de
 * interface; `sigma` é **marca**, nome próprio de canal do Telegram. Traduzir
 * "GeogeTips - Sigma" ou "Sigma" é renomear o produto, não traduzir texto.
 *
 * As duas ficam em `IGUAIS_DE_PROPOSITO`, com este motivo escrito, porque a
 * prova de preparo cobra que frase idêntica à inglesa tenha razão declarada —
 * e esta tem.
 */
export const GRUPOS_PT: Molde<typeof GRUPOS> = {
  gratis: { nome: "Canal gratuito", curto: "Grátis" },
  sigma: { nome: "GeogeTips - Sigma", curto: "Sigma" },
};

/** A tabela por idioma, como nos outros dicionários: ver `GLOSSARIO.md`. */
const GRUPOS_POR_IDIOMA = { en: GRUPOS, pt: GRUPOS_PT } satisfies Record<
  Idioma,
  Molde<typeof GRUPOS>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDosGrupos(idioma: Idioma) {
  return GRUPOS_POR_IDIOMA[idioma];
}
