import { inicioDeHoje, MS_POR_DIA, parseDateTimestamp } from "./date";
import type { BetItem } from "./types";

/**
 * Os grupos do GeogeTips: o canal gratuito e o GeogeTips - Sigma, o pago (#72).
 *
 * Cada grupo tem a própria planilha, e os resultados nunca se misturam: o
 * site mostra um de cada vez, com um seletor. O endereço da planilha do Sigma
 * é configuração do servidor (`GOOGLE_SPREADSHEET_ID_SIGMA`, em sheets.ts):
 * enquanto ela não existir, o grupo fica desligado e o site é o de sempre.
 *
 * Este arquivo não lê variável de servidor, de propósito: as telas também o
 * importam.
 *
 * ## O nome dos grupos não mora aqui (#171)
 *
 * Até a #171 cada entrada tinha `nome` e `curto` — "Canal gratuito", "Grátis",
 * "GeogeTips - Sigma", "Sigma" —, e as quatro atravessavam a fronteira da API:
 * `sheets.ts` importa este catálogo, as duas rotas serializam os objetos
 * inteiros em `json.grupos`, e os hooks sobrescrevem a lista do cliente com
 * eles. Texto de tela viajando numa resposta de dados, quando o cliente já tem
 * o `id` e pode montar o rótulo sozinho.
 *
 * Os rótulos estão em `src/texto/grupos.ts`, indexados pelo `id`, com a trava
 * de exaustividade que um `Record<IdGrupo, …>` dá. Aqui ficou o que o código
 * **compara e calcula**: o `id`, que é contrato de endereço, e o atraso.
 *
 * ## Este arquivo é consumidor de sentinela, e isso não é óbvio
 *
 * `aplicarAtraso`, abaixo, filtra por `parseDateTimestamp(b.data)`, e
 * `lib/date.ts` compara essa data contra o `SEM_DATA` de `lib/padroes.ts`. A
 * consequência aqui é mais grave que rótulo errado: é **aposta que desaparece**
 * do recorte do grupo pago. Por isso este arquivo entrou na cerca de
 * `padroes.test.ts` na #226 — ele não pode importar `@/texto`, nem datilografar
 * sentinela.
 */

export type IdGrupo = "gratis" | "sigma";

export interface Grupo {
  id: IdGrupo;
  /**
   * Quantos dias a aposta leva para aparecer no site.
   *
   * É o que protege quem paga: sem atraso, as entradas do grupo pago estariam
   * de graça no site no mesmo dia. Aplicado no servidor, na API — um atraso
   * só visual deixaria as apostas recentes legíveis no JSON.
   */
  atrasoDias: number;
}

export const GRUPO_PADRAO: IdGrupo = "gratis";

export const GRUPOS: readonly Grupo[] = [
  { id: "gratis", atrasoDias: 0 },
  { id: "sigma", atrasoDias: 3 },
];

/**
 * Lê, confere e normaliza um endereço externo que vai direto para um `href`.
 *
 * ## Por que peneira, e por que esta e não a do `enderecoDoSite` (#331)
 *
 * O valor vem da caixa de texto do painel da Vercel, o mesmo canal cujos dois
 * erros típicos a #210 documentou. Sem esquema, `prop.ag/sigma` num `href` é
 * endereço **relativo**: o botão público da lista de espera passava a levar a
 * `/en/prop.ag/sigma` e caía no 404 do próprio site. Aparecia normalmente, e
 * nada reclamava.
 *
 * `enderecoDoSite` **estoura** nesse caso, e está certo lá: endereço de site
 * errado vira canônico errado indexado. Aqui estourar seria pior do que o
 * defeito: a variável é **opcional** — vazia significa "a página ainda não
 * existe" — e um erro de digitação nela derrubaria o deploy do site inteiro por
 * causa de um botão que nem precisa estar lá.
 *
 * Então: normaliza o que dá, recusa o que não dá, e **reclama no log** nos dois
 * casos. Recusar devolve string vazia, que é o valor que o consumidor já trata
 * — `Telegram.tsx` guarda o botão atrás de `URL_LISTA_DE_ESPERA &&`.
 *
 * Esquema ausente é **completado**, e não recusado, porque a intenção é
 * inequívoca e perder o botão em silêncio seria outra falha calada. Valor que
 * nem assim vira URL é recusado: aí não há intenção para adivinhar.
 */
export function urlExterna(bruto: string | undefined, variavel: string): string {
  const valor = (bruto ?? "").trim();
  if (!valor) return "";

  // Ter ALGUM esquema e ter um que serve são perguntas diferentes, e separá-las
  // é o que impede o buraco que o teste desta função achou na primeira rodada:
  // `ftp://prop.ag` não casa `^https?://`, então a versão anterior completava e
  // saía `https://ftp://prop.ag` — que o `URL` aceita como host `ftp`. Esquema
  // errado virava endereço válido e errado, que é pior que recusado.
  const temEsquema = /^[a-z][a-z0-9+.-]*:/i.test(valor);
  const serve = /^https?:\/\//i.test(valor);

  if (temEsquema && !serve) {
    // `javascript:` e `data:` são vetor de injeção num `href`; o resto não abre
    // navegador nenhum. Nos dois casos, recusar é a resposta.
    console.warn(
      `${variavel} tem esquema que não serve a href público — "${valor}". Ignorando.`
    );
    return "";
  }

  const comEsquema = serve ? valor : `https://${valor}`;

  if (!serve) {
    console.warn(
      `${variavel} veio sem esquema — "${valor}". Num href isso é endereço ` +
        `relativo, e o link cairia no 404 do próprio site. Usando "${comEsquema}".`
    );
  }

  try {
    const url = new URL(comEsquema);
    // Host vazio passa pelo construtor em alguns casos, e `https://` sozinho é
    // o que sobra de uma caixa de texto apagada pela metade.
    if (!url.hostname) {
      console.warn(`${variavel} ficou sem domínio — "${valor}". Ignorando.`);
      return "";
    }
    return url.toString().replace(/\/+$/, "");
  } catch {
    console.warn(`${variavel} não é um endereço válido — "${valor}". Ignorando.`);
    return "";
  }
}

/**
 * Onde a lista de espera do Sigma leva: a página dele na prop.ag, que é onde o
 * grupo vai ser vendido. Vazio enquanto a página não existe, e aí o botão não
 * aparece — e vazio também quando o valor vem torto, por `urlExterna`.
 */
export const URL_LISTA_DE_ESPERA = urlExterna(
  process.env.NEXT_PUBLIC_SIGMA_URL,
  "NEXT_PUBLIC_SIGMA_URL"
);

export function ehGrupo(valor: unknown): valor is IdGrupo {
  return GRUPOS.some((g) => g.id === valor);
}

export function grupoDoId(id: IdGrupo): Grupo {
  return GRUPOS.find((g) => g.id === id) ?? GRUPOS[0];
}

/**
 * O último dia que já pode aparecer, para um atraso de `dias`.
 *
 * Com 3 dias, no dia 21 aparecem as apostas até o dia 18. A data é a da
 * planilha, que é a do jogo: aposta de amanhã lançada hoje também espera três
 * dias depois do jogo.
 */
export function ultimoDiaVisivel(dias: number, ref: Date = new Date()): number {
  return inicioDeHoje(ref) - dias * MS_POR_DIA;
}

/**
 * Tira do recorte as apostas que ainda estão dentro do atraso do grupo.
 *
 * Sem atraso, devolve a lista como veio. Com atraso, sai também a aposta de
 * data ilegível: sem saber o dia, não dá para garantir que ela não é de hoje.
 */
export function aplicarAtraso(
  bets: readonly BetItem[],
  dias: number,
  ref: Date = new Date()
): BetItem[] {
  if (dias <= 0) return [...bets];
  const limite = ultimoDiaVisivel(dias, ref);
  return bets.filter((b) => {
    const ts = parseDateTimestamp(b.data);
    return ts > 0 && ts <= limite;
  });
}

/** O grupo no endereço: vazio no padrão, para o link de quem não escolheu nada seguir limpo. */
export function grupoParaEndereco(id: IdGrupo): string {
  return id === GRUPO_PADRAO ? "" : id;
}
