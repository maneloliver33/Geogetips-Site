/**
 * A causa de uma falha de leitura da planilha, em código, para atravessar as
 * três camadas sem virar frase no caminho.
 *
 * ## Por que este arquivo existe (#176)
 *
 * A frase de erro nascia em `sheets.ts`, em português, e viajava inteira: o
 * `throw` punha o texto no `Error.message`, a rota copiava o `message` para o
 * campo `error` do JSON, o hook lia `json.error` e mandava para a tela. Catorze
 * literais em seis arquivos, todos capazes de chegar à caixa vermelha de um
 * site que fala inglês — exatamente no momento em que quem está lendo mais
 * precisa entender o que leu.
 *
 * Agora viaja o **código**, e a frase nasce no fim, no dicionário. É a forma
 * que a #151 decidiu e que `Intervalo`, `TempoDecorrido` e `Aba` já seguem: o
 * valor fica no `lib`, o rótulo no `texto`, e a seta é sempre `texto` → `lib`.
 *
 * ## Por que casa nova, e não `planilhaPublica.ts`
 *
 * Lá mora `MotivoDeFalha`, que é o vocabulário de **uma requisição ao gviz** —
 * e o docblock dele define os três valores por mecanismo ("o gviz devolveu
 * HTML", "veio a aba-fallback"). Pendurar ali grupo sem planilha e cabeçalho
 * ilegível tornaria aquele docblock falso. `MotivoDeFalha` não muda uma letra;
 * `causaDaLeitura` traduz um no outro, num ponto só.
 *
 * ## Por que sem dependência de runtime
 *
 * Nada de `node:fs`, nada de `googleapis`, nada de `@/texto`. É o que permite
 * ao mesmo módulo ser importado pelo servidor (`sheets.ts`), pelas duas rotas e
 * pelos dois hooks, que são `"use client"`. Mesmo motivo pelo qual `linhas.ts`
 * existe separado de `sheets.ts`.
 *
 * ## Sete códigos para catorze literais, e o colapso é escolhido
 *
 * "Não compartilhada por link", "sem nenhuma aba de mês" e "cabeçalho
 * ilegível" pedem de quem está lendo exatamente a mesma coisa: nada. Quem
 * visita não tem a planilha, não tem a credencial e não tem o que consertar.
 * Distinguir as três na tela seria precisão sem uso.
 *
 * Se um dia uma delas pedir ação diferente, acrescentar membro à união custa um
 * `tsc` vermelho dentro do dicionário — que é onde o conserto mora.
 */

import type { MotivoDeFalha } from "./planilhaPublica";

/**
 * Por que falhou, no vocabulário de quem vai ler.
 *
 * - `instavel`: não deu para ler agora, e repetir pode resolver. É também onde
 *   cai **todo erro que não é nosso** — rede, DNS, certificado, resposta do
 *   Google, `TypeError` de código nosso. Padrão deliberado: em 01/10/2026 um
 *   erro de certificado foi acusado como problema de compartilhamento, e
 *   mandar a pessoa reconferir permissão que está correta é pior que dizer
 *   "tente de novo".
 * - `indisponivel`: a planilha existe mas não abre para o site — não está
 *   compartilhada, ou não tem aba de mês nenhuma. Repetir não resolve.
 * - `cabecalho`: a aba abriu, e o cabeçalho dela não dá para entender. A lista
 *   de colunas esperadas vai para o log, não para a tela: quem vê o erro não é
 *   quem edita a planilha.
 * - `mes-ausente`: a aba pedida não existe na planilha. Leva a aba no payload
 *   porque a tela escreve o mês por extenso, e em inglês — `Janeiro25` vira
 *   "January 2025" pelo dicionário, não pelo nome cru.
 * - `mes-desconhecido`: o que foi pedido não é nome de aba de mês. Não leva
 *   payload **de propósito**: o valor veio do endereço, e devolvê-lo à tela
 *   seria refletir texto arbitrário na caixa vermelha. Vai para o log.
 * - `configuracao`: a configuração do servidor está quebrada. Não leva payload,
 *   e divide a frase de `instavel` — ver `avisos.ts`. O nome da variável de
 *   ambiente nunca sai do servidor.
 * - `semServidor`: a busca não chegou a responder. É o **único** código que
 *   `src/lib` nunca emite: quem o produz são os dois hooks, no `catch` da
 *   rede. Por isso `causaDaResposta` o exclui.
 */
export type CausaDeFalha =
  | { causa: "instavel" }
  | { causa: "indisponivel" }
  | { causa: "cabecalho" }
  | { causa: "mes-ausente"; aba: string }
  | { causa: "mes-desconhecido" }
  | { causa: "configuracao" }
  | { causa: "semServidor" };

/** Os sete, para quem precisa percorrer ou conferir a união. */
export const CAUSAS_DE_FALHA = [
  "instavel",
  "indisponivel",
  "cabecalho",
  "mes-ausente",
  "mes-desconhecido",
  "configuracao",
  "semServidor",
] as const satisfies readonly CausaDeFalha["causa"][];

/**
 * A falha de leitura, com a causa num campo e o detalhe no `message`.
 *
 * A inversão está no `super(detalhe)`: o `Error.message` **deixa de ser texto
 * de tela** e passa a ser a linha do `console.error`. É lá que cabem o nome da
 * variável de ambiente, o detalhe do gviz e a lista de colunas esperadas —
 * tudo que serve a quem investiga e não a quem visita. E o `message` nunca é
 * serializado para a resposta: `corpoDeFalha` monta o corpo só com a causa.
 *
 * Classe, e não valor de retorno em toda a cadeia, porque a cadeia hoje é feita
 * de `throw`: `sondarAba` lança de dentro de um `Promise.all`, `getBetsFromTab`
 * lança de quatro pontos, e a home e a imagem de prévia dependem do `catch {}`
 * para não afirmar número nenhum. Trocar isso por retorno seria mudar o fluxo
 * de controle do caminho que serve a home — outra issue.
 */
export class FalhaDeLeitura extends Error {
  constructor(
    readonly causa: CausaDeFalha,
    detalhe: string
  ) {
    super(detalhe);
    this.name = "FalhaDeLeitura";
  }
}

/** A causa de um erro qualquer. O que não é nosso é `instavel`. */
export function causaDoErro(erro: unknown): CausaDeFalha {
  return erro instanceof FalhaDeLeitura ? erro.causa : { causa: "instavel" };
}

/**
 * O corpo da resposta de falha, e a linha de log que vai com ela.
 *
 * Uma função só porque as duas rotas faziam exatamente a mesma coisa, e porque
 * é o ponto onde se garante que nenhuma prosa atravessa: o corpo sai com a
 * causa e mais nada.
 *
 * O `console.error` leva a causa **e o erro inteiro**, com a pilha. Hoje o
 * único lugar onde a mensagem do Google — "The caller does not have
 * permission" — chega ao log é justamente o `console.error` da rota. Perder
 * isso para ganhar um log mais limpo seria regressão de operação, não
 * simplificação.
 */
export function corpoDeFalha(erro: unknown): { causa: CausaDeFalha } {
  const causa = causaDoErro(erro);
  console.error("Falha de leitura:", causa.causa, erro);
  return { causa };
}

/**
 * As duas causas que o fio **não** aceita, cada uma com o motivo escrito.
 *
 * `satisfies` e não anotação de tipo, de propósito: anotar trocaria o tipo
 * literal pelo da anotação, e aí `keyof typeof` lá embaixo deixaria de ver
 * estes dois nomes. Com `satisfies`, um nome **errado** aqui reprova no `tsc`
 * na hora, e os literais continuam visíveis.
 */
const FORA_DO_FIO = {
  "mes-ausente": "leva payload (a aba), e é tratada acima, com o campo",
  semServidor: "`src/lib` nunca o emite — quem o produz são os hooks, no catch da rede",
} as const satisfies Partial<Record<CausaDeFalha["causa"], string>>;

/** Causa sem payload que o servidor pode ter mandado. */
type CausaDoFio = Exclude<CausaDeFalha["causa"], keyof typeof FORA_DO_FIO>;

/**
 * Cada causa do fio, já na forma que `causaDaResposta` devolve.
 *
 * `Record<CausaDoFio, ...>` é o ponto inteiro desta declaração: o `tsc`
 * **exige** uma entrada por causa. Causa nova na união reprova **aqui**,
 * nomeando a chave que falta, no mesmo commit que a acrescenta.
 *
 * Antes da #335 isto era uma lista `readonly string[]` datilografada, e o
 * retorno levava um `as CausaDeFalha` que desligava a última conferência que
 * sobrava. Causa nova entrava na união, ganhava frase em `avisos.ts`, a rota
 * passava a emiti-la — e `causaDaResposta` devolvia `instavel`, então a frase
 * recém-escrita nunca chegava à tela. Era a #176 voltando pela porta nova.
 *
 * Dois vermelhos existiam, mas nenhum dos dois **nomeava esta lista**: o
 * `switch` total de `texto/avisos.ts` e o `toHaveLength(7)` de
 * `falhaDeLeitura.test.ts`. Quem consertasse os dois entregaria achando que
 * acabou.
 */
const DO_FIO: Readonly<Record<CausaDoFio, CausaDeFalha>> = {
  instavel: { causa: "instavel" },
  indisponivel: { causa: "indisponivel" },
  cabecalho: { causa: "cabecalho" },
  "mes-desconhecido": { causa: "mes-desconhecido" },
  configuracao: { causa: "configuracao" },
};

/**
 * O mesmo mapa por código bruto, montado uma vez.
 *
 * `Object.entries` entrega `[string, CausaDeFalha][]`, então o `Map` aceita
 * `string` na busca **sem nenhum cast** — que é o outro ganho desta forma
 * sobre `aceitos.includes(codigo)`, onde o cast era obrigatório.
 */
const CAUSA_PELO_CODIGO = new Map<string, CausaDeFalha>(Object.entries(DO_FIO));

/**
 * A causa que veio pelo fio, estreitada de `unknown`.
 *
 * Estreita por **campo**, e não por `instanceof`: do outro lado do fio não há
 * classe nenhuma, só JSON. E cai em `instavel` para tudo que não reconhece —
 * corpo sem `causa`, código inventado, 502 da borda com JSON, 500 de
 * plataforma em HTML, cliente novo contra servidor antigo. Confiar no código
 * recebido deixaria um deploy pela metade pintar qualquer coisa na tela.
 *
 * `semServidor` é excluído de propósito: `src/lib` nunca o emite, então um
 * corpo que o alegue não é resposta nossa.
 */
export function causaDaResposta(corpo: unknown): CausaDeFalha {
  if (!corpo || typeof corpo !== "object") return { causa: "instavel" };

  const bruta = (corpo as { causa?: unknown }).causa;
  if (!bruta || typeof bruta !== "object") return { causa: "instavel" };

  const codigo = (bruta as { causa?: unknown }).causa;
  if (typeof codigo !== "string") return { causa: "instavel" };

  if (codigo === "mes-ausente") {
    const aba = (bruta as { aba?: unknown }).aba;
    return typeof aba === "string" && aba.length > 0
      ? { causa: "mes-ausente", aba }
      : { causa: "instavel" };
  }

  return CAUSA_PELO_CODIGO.get(codigo) ?? { causa: "instavel" };
}

/**
 * O motivo do leitor público, traduzido na causa de quem vai ler.
 *
 * `switch` **total** sobre os quatro motivos, e é de propósito: motivo novo em
 * `planilhaPublica.ts` deixa esta função sem retorno em todos os caminhos, e o
 * `tsc` reprova aqui — que é onde a decisão de como contá-lo à tela pertence. A
 * #328 veio por este caminho, e funcionou: o motivo novo não teve como entrar
 * sem alguém decidir a frase.
 *
 * `outro-mes` é a única resposta definitiva sobre a aba, e por isso a única que
 * vira `mes-ausente`; as outras não dizem nada sobre a aba existir.
 *
 * ## `data-trocada` divide a frase de `cabecalho`, por decisão
 *
 * "Its columns are not in a shape the site can read" é **exata** para coluna
 * DATA em `MM/DD/YYYY`: a coluna existe e não está na forma que o site lê. É a
 * mesma economia que `instavel` e `configuracao` já fazem, e pelo mesmo motivo —
 * não há nada que quem visita possa apurar sobre o locale do documento, e o
 * nome dele não sai de lá.
 *
 * O diagnóstico específico vai para o **log**, onde o Carlos o lê: quem o
 * escreve é `lerAbaPublica`, nomeando o locale. A tela diz o que a pessoa pode
 * fazer; o log diz o que está errado.
 *
 * O que isto **não** pode virar é `mes-ausente`. Era o defeito da #328: a aba
 * existia, foi lida, e o site a dava por inexistente — acusando a planilha de
 * não ter o mês quando o problema é o locale.
 */
export function causaDaLeitura(motivo: MotivoDeFalha, aba: string): CausaDeFalha {
  switch (motivo) {
    case "nao-publica":
      return { causa: "indisponivel" };
    case "outro-mes":
      return { causa: "mes-ausente", aba };
    case "falhou":
      return { causa: "instavel" };
    case "data-trocada":
      return { causa: "cabecalho" };
  }
}
