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
 */

/** Troca o literal pelo tipo, atravessando função, lista e objeto aninhado. */
type Alargado<V> = V extends string
  ? string
  : V extends number
    ? number
    : V extends boolean
      ? boolean
      : V extends (...args: infer A) => infer R
        ? (...args: A) => R
        : V extends readonly (infer E)[]
          ? readonly Alargado<E>[]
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
