import { chaveDoEsporte } from "./esportes";
import { canonizarPorChave, chavesPorChave, opcoesPorChave } from "./filtroPorChave";
import { normalizarTexto } from "./texto";

/**
 * Uma opção por esporte no filtro de `/bets`, e não uma por grafia (#426).
 *
 * A coluna `ESPORTE` da planilha escreve o mesmo esporte de maneiras
 * diferentes, e `src/lib/esportes.ts` já manda todas para a mesma chave. Medido
 * na API ao vivo em 13/12/2026, aba Dezembro26, 1499 apostas: `MMA` (4) e
 * `Boxe` (1) caem os dois na regra `luta` e saem na tela como
 * "MMA / Fighting" — e o filtro listava **duas** linhas com esse mesmo texto,
 * uma com 4 e outra com 1.
 *
 * O que se via era a linha repetida. O que não se via é que marcar uma
 * escondia a outra: pedir "MMA / Fighting" devolvia quatro das cinco lutas,
 * com o selo da que faltava escrevendo exatamente o nome do filtro aplicado.
 *
 * É o mesmo defeito, e o mesmo conserto, da #290/#420 nas casas de apostas. O
 * algoritmo mora em `filtroPorChave.ts`; aqui fica só a chave.
 *
 * ## Por que a chave não é `chaveDoEsporte` direto
 *
 * Porque ela devolve `undefined` para valor sem regra, e isso é de propósito:
 * `rotuloDoEsporte` escreve esse valor **cru** na tela, porque é dado e não
 * rótulo. A planilha tem casos — `Outros` aparece 23 vezes na aba Abril26.
 *
 * Valor sem regra, então, é unido só com quem tem o mesmo texto normalizado:
 * `Outros` e `outros` viram uma opção, `Outros` e `Cricket` continuam duas.
 *
 * O prefixo `cru:` existe para um valor sem regra nunca colidir com uma chave
 * do catálogo. Hoje nenhum colidiria — todo valor cujo texto normalizado seja
 * igual a uma chave contém essa chave, e toda chave está entre os padrões da
 * própria regra, então ele casaria com a regra antes de chegar aqui. O prefixo
 * é para essa coincidência não precisar continuar verdadeira quando alguém
 * mexer nos padrões.
 */
function chaveDeEsporte(nome: string): string {
  return chaveDoEsporte(nome) ?? `cru:${normalizarTexto(nome)}`;
}

/**
 * As opções do filtro e a contagem de cada uma, a partir dos esportes das
 * apostas.
 *
 * A contagem é a soma de **todas** as grafias daquele esporte: montada à parte,
 * pelo texto cru, ela diria 4 ao lado de uma opção que recorta 5.
 *
 * As opções saem em ordem alfabética do texto cru. Quem chama **reordena pelo
 * rótulo**, que é o que a pessoa lê: `Basquete` se lê "Basketball" e `Futebol`
 * se lê "Football", e ordenar pelo cru punha Football antes de Basketball
 * (#225). A ordem daqui é só para o resultado ser determinístico — o rótulo
 * mora em `src/texto/`, e `src/lib/` não importa de lá.
 */
export function esportesParaFiltro(esportesDasApostas: Iterable<string | undefined>): {
  opcoes: string[];
  contagem: Map<string, number>;
} {
  return opcoesPorChave(esportesDasApostas, chaveDeEsporte);
}

/**
 * As chaves dos esportes marcados, para a aposta ser comparada por chave e não
 * por texto. É o que faz a aposta escrita na outra grafia entrar no recorte.
 *
 * Lista vazia devolve conjunto vazio, e não "tudo": quem chama decide que
 * vazio quer dizer "sem filtro".
 */
export function esportesMarcados(selecionados: string[]): Set<string> {
  return chavesPorChave(selecionados, chaveDeEsporte);
}

/** A chave de uma aposta, para comparar com o que `esportesMarcados` devolveu. */
export function chaveDoEsporteDaAposta(nome: string | undefined): string {
  return chaveDeEsporte((nome ?? "").trim());
}

/**
 * A seleção reescrita na grafia das opções, para a caixa aparecer marcada.
 *
 * Um link compartilhado antes da #426 pode trazer `esporte=Boxe` enquanto a
 * lista agora oferece `MMA`. O recorte já sai certo, porque a comparação é por
 * chave — mas `SeletorMultiplo` marca a caixa com `selecionadas.includes(op)`,
 * e a tela mostraria o filtro aplicado sem caixa nenhuma marcada.
 */
export function canonizarEsportes(selecionados: string[], opcoes: string[]): string[] {
  return canonizarPorChave(selecionados, opcoes, chaveDeEsporte);
}
