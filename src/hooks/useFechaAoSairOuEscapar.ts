"use client";

import { type RefObject, useEffect, useRef } from "react";

/**
 * Fecha uma camada ao clicar fora dela ou ao apertar Esc (#459).
 *
 * O mesmo par de ouvintes estava escrito duas vezes, em `SeletorMultiplo` e em
 * `SeletorIdioma`. Os dois componentes não se substituem — um é lista de filtro
 * com caixas de marcar, o outro é lista de navegação com links —, e o que se
 * repetia era só o fecho.
 *
 * ## Por que `mousedown`, e não `click`
 *
 * Porque `click` dispara depois do `mouseup`, e então um arrasto que **começa
 * dentro** da caixa e termina fora contaria como clique fora: a camada fecharia
 * no meio de uma seleção de texto, levando consigo o que a pessoa estava a ler.
 * Com `mousedown` a pergunta é onde o botão desceu, que é onde a intenção está.
 *
 * Isto estava implícito nos dois arquivos desde sempre e não estava escrito em
 * lugar nenhum. Fica aqui.
 *
 * ## Por que o que fazer ao fechar entra por referência
 *
 * O efeito depende de `aberto`, e **só** de `aberto` — era assim nos dois
 * componentes. Se `fechar` entrasse na lista de dependências, quem chamasse com
 * uma função escrita no lugar (`() => setAberto(false)`, que é o natural) teria o
 * efeito a desmontar e remontar os dois ouvintes a cada render.
 *
 * Guardar a função numa referência mantém o comportamento exacto de antes e
 * deixa o chamador escrever o que quiser, sem ter de saber disto. O que se lê no
 * momento do evento é sempre a última função recebida.
 */
export function useFechaAoSairOuEscapar(
  aberto: boolean,
  caixa: RefObject<HTMLElement | null>,
  fechar: () => void
) {
  const ultimoFechar = useRef(fechar);
  ultimoFechar.current = fechar;

  useEffect(() => {
    if (!aberto) return;

    function foraDaCaixa(ev: MouseEvent) {
      if (caixa.current && !caixa.current.contains(ev.target as Node)) {
        ultimoFechar.current();
      }
    }
    function escapou(ev: KeyboardEvent) {
      if (ev.key === "Escape") ultimoFechar.current();
    }

    document.addEventListener("mousedown", foraDaCaixa);
    document.addEventListener("keydown", escapou);
    return () => {
      document.removeEventListener("mousedown", foraDaCaixa);
      document.removeEventListener("keydown", escapou);
    };
  }, [aberto, caixa]);
}
