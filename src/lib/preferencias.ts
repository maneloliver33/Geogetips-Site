/**
 * O que um evento `storage` de outra aba quer dizer para uma chave (#244).
 *
 * Os dois ouvintes do site — o da unidade e o do tema — abriam com
 * `if (e.key !== CHAVE) return;`, e isso descarta um caso que importa:
 * **`localStorage.clear()` vem com `e.key === null`**. O navegador não diz qual
 * chave sumiu porque sumiram todas, e a comparação por desigualdade manda o
 * evento embora.
 *
 * O efeito era a pessoa limpar os dados do site numa aba e a outra seguir com a
 * preferência antiga na tela e nada guardado atrás dela — no caso da unidade,
 * com `personalizada: true` e o aviso de simulação aceso sem nada na chave.
 *
 * Devolve `null` quando o evento não é desta chave, e `{ valor }` quando é —
 * com `valor: null` para chave removida **e** para tudo limpo, que é o mesmo
 * estado do ponto de vista de quem lê: não há valor guardado. Quem chama já
 * sabe o que fazer com isso, porque é o mesmo que faz na leitura inicial
 * quando `getItem` devolve `null`.
 */
export function valorDaChave(
  chave: string,
  e: Pick<StorageEvent, "key" | "newValue">
): { valor: string | null } | null {
  // `clear()`: fala por todas as chaves, inclusive esta.
  if (e.key === null) return { valor: null };
  if (e.key !== chave) return null;
  return { valor: e.newValue };
}
