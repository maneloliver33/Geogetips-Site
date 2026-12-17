"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { escreverConsulta, lerConsulta } from "@/lib/endereco";

/**
 * O nome do aviso de que o endereço mudou por escrita nossa.
 *
 * `replaceState` **não dispara evento nenhum** — nem `popstate`, que só sai no
 * voltar e avançar do navegador. Então quem escreve aqui avisa, e quem precisa
 * do endereço atual escuta. Sem isto, qualquer componente fora da página fica
 * com a busca que havia quando ele desenhou pela última vez.
 */
const AVISO_DE_ENDERECO = "geogetips:endereco";

function assinarEndereco(aoMudar: () => void) {
  window.addEventListener(AVISO_DE_ENDERECO, aoMudar);
  window.addEventListener("popstate", aoMudar);
  return () => {
    window.removeEventListener(AVISO_DE_ENDERECO, aoMudar);
    window.removeEventListener("popstate", aoMudar);
  };
}

/**
 * A busca do endereço, sempre a atual — com `?` na frente, como `location`.
 *
 * ## Por que não `useSearchParams` (#458)
 *
 * Duas razões, e a segunda só apareceu quando se mediu:
 *
 * 1. Ele exige uma fronteira de Suspense acima de quem o lê, e neste projeto
 *    fronteira adiada já congelou a rota no esqueleto uma vez (#17).
 * 2. **Ele não vê o que esta tela escreve.** `useSearchParams` lê o estado do
 *    roteador, e os filtros entram por `replaceState`, que o roteador não
 *    observa. Medido na #458, com o seletor de idioma destravado: a barra de
 *    endereço dizia `/en/bets?esporte=Football&casa=Bet365` e o `href` do
 *    seletor saía `/en/bets`. Travas de unidade não apanhariam isso — a função
 *    pura estava certa, e o componente é que recebia busca vazia.
 *
 * `useSyncExternalStore` é o que faz a diferença entre servidor e cliente ser
 * legítima em vez de divergência: o servidor vê `""`, o cliente vê o endereço,
 * e a troca acontece na hidratação, sem remontar nada.
 */
export function useBuscaDoEndereco(): string {
  return useSyncExternalStore(
    assinarEndereco,
    () => window.location.search,
    () => ""
  );
}

/**
 * Espelha o estado da tela no endereço — e o endereço no estado, ao abrir.
 *
 * Sem isto, filtrar por Green, ir ao Painel e voltar perdia o filtro, e não
 * havia como mandar para alguém "as greens de setembro". Com isto, cada
 * recorte tem endereço: voltar pelo navegador devolve a tela como estava,
 * recarregar não perde nada e o link compartilhado abre o mesmo recorte.
 *
 * Três decisões que não aparecem no código:
 *
 * - **`history.replaceState`, e não `pushState`.** Cada filtro trocado não vira
 *   um passo no "voltar" — senão, depois de mexer em cinco filtros, seriam
 *   cinco toques para sair da página. O endereço atual é que vai sendo
 *   atualizado, e é ele que o "voltar" devolve.
 * - **Nada de `useSearchParams`.** Ele exige uma fronteira de Suspense acima da
 *   página, e neste projeto fronteira de Suspense adiada congela a rota no
 *   esqueleto (#17). O endereço é lido direto de `window.location`, uma vez,
 *   depois da hidratação — antes disso servidor e cliente precisam desenhar
 *   igual.
 * - **Só escreve depois de ler.** Na montagem, o primeiro efeito de escrita
 *   ainda veria os valores padrão e apagaria do endereço o recorte que a
 *   pessoa acabou de abrir. `pronto` segura a escrita até o recorte lido estar
 *   aplicado.
 *
 * `valores` é o estado já em texto, com "" para o que está no padrão;
 * `aplicar` recebe o que o endereço trouxe, uma vez, e cabe a quem chama
 * validar cada campo.
 */
export function useEstadoNaUrl(
  valores: Record<string, string>,
  aplicar: (lidos: Record<string, string>) => void,
  /**
   * Quando a tela pode escrever no endereço. O Painel só sabe qual janela é a
   * padrão depois que os dados chegam; escrever antes sujava o endereço.
   */
  habilitado = true
) {
  const [pronto, setPronto] = useState(false);
  const aplicarRef = useRef(aplicar);
  aplicarRef.current = aplicar;

  useEffect(() => {
    const lidos = lerConsulta(window.location.search);
    if (Object.keys(lidos).length > 0) aplicarRef.current(lidos);
    setPronto(true);
  }, []);

  const consulta = escreverConsulta(valores);

  useEffect(() => {
    if (!pronto || !habilitado) return;
    const { pathname, search, hash } = window.location;
    if (search === consulta) return;
    window.history.replaceState(
      window.history.state,
      "",
      `${pathname}${consulta}${hash}`
    );
    // `replaceState` é mudo. Quem está fora da página — o seletor de idioma, no
    // cabeçalho e no rodapé — não tem outro jeito de saber que o recorte mudou.
    window.dispatchEvent(new Event(AVISO_DE_ENDERECO));
  }, [pronto, habilitado, consulta]);
}
