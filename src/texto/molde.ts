/**
 * O molde de um dicionário: as mesmas chaves, sem prender o texto de um idioma.
 *
 * ## O defeito que isto conserta (#465)
 *
 * Os dicionários são `as const`, e as tabelas por idioma do #444 nasceram
 * assim:
 *
 *     const ERRO_POR_IDIOMA = { en: ERRO } satisfies Record<Idioma, typeof ERRO>;
 *
 * `as const` faz `typeof ERRO` carregar os **literais ingleses**, não a forma.
 * Então a tabela exigia que todo idioma tivesse exatamente o texto inglês:
 *
 *     Type '"Algo deu errado"' is not assignable to type '"Something went wrong"'.
 *
 * A trava parecia de pé — na #446 um idioma de mentira produziu 83 erros de
 * tipo —, mas o que a fazia ficar verde era preencher a tabela com o próprio
 * objeto inglês, que era o único valor que ela aceitava. Ela travava a
 * existência da chave, e não a existência da tradução.
 *
 * ## O que o molde faz, e o que ele continua cobrando
 *
 * `Alargado` troca literal por tipo — `"Try again"` vira `string`, `3` vira
 * `number`, `true` vira `boolean` — e atravessa função, lista e objeto
 * aninhado sem perder a assinatura. A travessia importa: há dicionário cujo
 * valor é um montador (`(n) => \`${n} bets\``), e trocar o corpo dele sem
 * trocar os argumentos tem de continuar sendo erro.
 *
 * O que **não** afrouxa: chave faltando continua `TS2741`, chave a mais
 * continua erro de propriedade desconhecida, e função com outra assinatura
 * continua reprovando. A trava do #444 segue inteira; ela só deixou de
 * confundir *a forma do dicionário* com *o texto inglês*.
 *
 * ## O que o tipo não alcança
 *
 * Que a frase tenha sido de fato traduzida. `{ selo: "Something went wrong" }`
 * passa no molde português sem reclamar. Isso é trabalho de
 * `preparo.test.ts`, que lê os dicionários em preparo e cobra o que o
 * compilador não tem como ver.
 *
 * A convenção inteira — o que `*_PT` quer dizer, o que aquela bateria cobra,
 * como as listas de exceção funcionam e como se acrescenta o próximo — está em
 * `GLOSSARIO.md`, na seção "O irmão em preparo". Aqui fica só o tipo; lá fica a
 * decisão, que é onde este projeto a põe (#471).
 */

/**
 * ## O retorno do montador também se alarga (#476)
 *
 * A primeira versão parava na assinatura: `(...args: A) => R`, com `R` intacto.
 * Para `(data: string) => string` dá no mesmo, e foi por isso que passou — os
 * quatro dicionários traduzidos até então só tinham montadores assim.
 *
 * O primeiro montador com **ramo** denunciou o buraco. `numeros.dias` é
 * `(dias: number) => (dias === 1 ? "betting day" : "betting days")`, e debaixo
 * de `as const` o retorno é a união dos dois literais. Com `R` intacto, o
 * português não compilava:
 *
 * ```
 * error TS2322: Type '"dia de aposta" | "dias de aposta"' is not assignable to
 * type '"betting day" | "betting days"'.
 * ```
 *
 * É exatamente o defeito que a #466 saiu para matar, um nível mais fundo: lá
 * era o literal do campo, aqui é o literal que o montador devolve. A trava que
 * importa continua onde estava — o `as const satisfies` da tabela inglesa cobra
 * as chaves e as formas; o que `Molde` faz é dizer que a **palavra** pode ser
 * outra, e palavra devolvida por função é palavra na mesma.
 */
/**
 * ## Nem todo literal é palavra (#486)
 *
 * Até aqui o molde alargava **tudo**, e isso abria um furo em `Trecho`:
 *
 *     export type Trecho =
 *       | string
 *       | { forte: string; papel?: "recorte" | "valor" | "perda" | "aviso" };
 *
 * `papel` não é texto de ninguém: é o discriminador que o componente lê para
 * escolher como desenha o destaque. Alargado para `string`, um dicionário
 * traduzido podia escrever `{ forte: "…", papel: "banana" }` e compilar — e o
 * `switch` do componente cairia em ramo nenhum, sem erro em lado algum.
 *
 * **A distinção não é a aridade da união.** Alargar o retorno de `numeros.dias`
 * é certo: `"betting day" | "betting days"` são duas palavras que alguém
 * digitou em dois ramos, e o português precisa de poder trocá-las — foi por
 * isso que a #476 passou a atravessar o retorno do montador. A união de `papel`
 * é um conjunto fechado do qual o código escolhe. Mesma forma de tipo, naturezas
 * opostas: uma é texto, a outra é código.
 *
 * O ramo abaixo trata a **única forma que o projeto de facto tem** — o objeto
 * com `forte` —, alargando só essa chave e deixando o resto intacto. Não é uma
 * regra geral sobre uniões, de propósito: no dia em que houver outra chave de
 * código dentro de um objeto de texto, que ela prove o seu caso.
 *
 * E é estrutural, e não `V extends Trecho`, porque `molde.ts` não pode importar
 * de `forma.ts`: a seta já aponta ao contrário.
 */
/** Troca o literal pelo tipo, atravessando função, lista e objeto aninhado. */
type Alargado<V> = V extends string
  ? string
  : V extends number
    ? number
    : V extends boolean
      ? boolean
      : V extends (...args: infer A) => infer R
        ? (...args: A) => Alargado<R>
        : V extends readonly (infer E)[]
          ? readonly Alargado<E>[]
          : V extends { forte: string }
            ? { [K in keyof V]: K extends "forte" ? string : V[K] }
            : V extends object
              ? Molde<V>
              : V;

/**
 * A forma de um dicionário, para a tabela por idioma e para o irmão traduzido.
 *
 *     const ERRO_POR_IDIOMA = { en: ERRO } satisfies Record<Idioma, Molde<typeof ERRO>>;
 *     const ERRO_PT: Molde<typeof ERRO> = { … };
 */
export type Molde<T> = { [K in keyof T]: Alargado<T[K]> };
