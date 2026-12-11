/**
 * Apaga os stubs de tipo que um build anterior deixou em `.next/types`.
 *
 * ## O acoplamento que obriga isto a existir
 *
 * O `include` do `tsconfig.json` traz os tipos gerados em `.next/types`,
 * com a pasta **fixa** no caminho. Mudar o `NEXT_DIST_DIR` muda onde o build **escreve**,
 * e não tira do `include` a pasta onde ele **não** escreveu. Então os dois
 * scripts que buildam fora da `.next` — este repositório tem dois — leem, ao
 * mesmo tempo, os stubs novos da pasta deles e os velhos da `.next/types`,
 * deixados pelo `next dev` ou por um `npm run build` de outra árvore de rotas.
 *
 * O erro que sai disso não tem nada a ver com a mudança em curso:
 *
 * ```
 * Type error: Cannot find module '../../../../src/app/rota-que-saiu/page.js'
 * ```
 *
 * E o arquivo citado não aparece no `git status`, porque `/.next/` é ignorada.
 * Quem topa com isso procura o defeito no próprio diff. Aconteceu duas vezes
 * seguidas na #128, no build de conferência, e de novo na #306, no da suíte de
 * tela — o mesmo defeito, no outro script, porque a limpeza vivia dentro de um
 * deles em vez de num lugar que os dois pudessem usar.
 *
 * ## Por que apagar é seguro, e por que só esta pasta
 *
 * `.next/types` é saída gerada: o git a ignora e o `next dev` a reescreve na
 * primeira compilação. O que estas funções **nunca** apagam é a `.next`
 * inteira, que é o cache do servidor de quem está trabalhando — apagá-la
 * derrubaria a sessão dele, que é exatamente o que a pasta separada existe
 * para evitar.
 */
import { existsSync, rmSync } from "node:fs";

/**
 * A pasta de tipos gerados que o `include` do `tsconfig.json` traz pelo nome
 * fixo. Não é exportada de propósito: quem precisa dela é a função abaixo, e
 * export que ninguém usa é o que o `npm run morto` existe para pegar.
 */
const TIPOS_GERADOS = ".next/types";

/**
 * Apaga `.next/types`, se existir, e diz que apagou.
 *
 * A etiqueta é a do script que chamou, para que a linha no terminal diga de
 * onde veio — quem roda `npm run e2e` não precisa saber que existe um módulo
 * comum aqui no meio.
 *
 * @param {string} etiqueta Nome do script, como aparece no prefixo do log.
 * @returns {boolean} `true` se havia resto para apagar.
 */
export function apagarTiposDaArvoreAnterior(etiqueta) {
  if (!existsSync(TIPOS_GERADOS)) return false;
  rmSync(TIPOS_GERADOS, { recursive: true, force: true });
  console.log(`[${etiqueta}] ${TIPOS_GERADOS} apagado: stubs da árvore anterior`);
  return true;
}
