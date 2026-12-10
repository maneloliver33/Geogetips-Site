"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { causaDaResposta, type CausaDeFalha } from "@/lib/falhaDeLeitura";
import type { ResumoMes } from "@/app/api/resumo/route";
import { useReleituraAutomatica } from "@/hooks/useReleituraAutomatica";
import { GRUPO_PADRAO, GRUPOS, type Grupo, type IdGrupo } from "@/lib/grupos";

export interface UseResumoMensal {
  meses: ResumoMes[];
  consolidado: ResumoMes | null;
  /** Há requisição em curso — serve à barra de progresso. */
  loading: boolean;
  /** true quando a tela deve mostrar esqueleto. Ver a nota em `useBets`. */
  mostrarEsqueleto: boolean;
  falha: CausaDeFalha | null;
  isMock: boolean;
  recarregar: () => void;
  /** O grupo na tela e os que o servidor oferece. Ver `useBets`. */
  grupo: IdGrupo;
  trocarGrupo: (grupo: IdGrupo) => void;
  grupos: Grupo[];
}

export function useResumoMensal(): UseResumoMensal {
  const [meses, setMeses] = useState<ResumoMes[]>([]);
  const [consolidado, setConsolidado] = useState<ResumoMes | null>(null);
  const [loading, setLoading] = useState(true);
  const [primeiraCarga, setPrimeiraCarga] = useState(true);
  // Estrutura, e não frase (#176): quem escreve a frase é o dicionário, a
  // partir desta causa. Enquanto era `string`, português entrava por fora —
  // pelo campo `error` da resposta, que `sheets.ts` preenchia.
  const [falha, setFalha] = useState<CausaDeFalha | null>(null);
  const [isMock, setIsMock] = useState(false);
  const [nonce, setNonce] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const [grupo, setGrupo] = useState<IdGrupo>(GRUPO_PADRAO);
  const [grupos, setGrupos] = useState<Grupo[]>([GRUPOS[0]]);
  // Outro grupo é outro histórico: o esqueleto volta até ele chegar, como na
  // primeira carga, em vez de mostrar os meses do grupo anterior.
  const trocarGrupo = useCallback((novo: IdGrupo) => {
    setGrupo(novo);
    setPrimeiraCarga(true);
  }, []);

  const recarregar = useCallback(() => setNonce((n) => n + 1), []);

  // Mesma releitura de fundo do useBets: silenciosa, e sem apagar a tela se
  // falhar.
  const silenciosaRef = useRef(false);
  const releituraSilenciosa = useCallback(() => {
    silenciosaRef.current = true;
    setNonce((n) => n + 1);
  }, []);
  useReleituraAutomatica(releituraSilenciosa);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const silenciosa = silenciosaRef.current;
    silenciosaRef.current = false;
    // Voltou ao gratuito: sem isto, a leitura seguinte saía sem esqueleto e a
    // tela dizia "No month found in the spreadsheet." até ela chegar.
    let trocouDeGrupo = false;

    async function carregar() {
      if (!silenciosa) {
        setLoading(true);
        setFalha(null);
      }
      try {
        const endereco =
          grupo === GRUPO_PADRAO ? "/api/resumo" : `/api/resumo?grupo=${grupo}`;
        const res = await fetch(endereco, {
          signal: controller.signal,
          // O servidor já revalida por conta própria; sem isto o navegador
          // pode segurar números velhos por minutos num painel de resultados.
          cache: "no-store",
        });
        // Corpo que não é JSON — HTML de proxy, página de erro de borda —
        // **não** é falha de rede: o servidor respondeu. Deixar o `throw` do
        // parser subir fazia a tela dizer "confira sua conexão" para quem tem
        // conexão, e esconder que a resposta chegou ilegível. Medido na tela,
        // em `e2e/falha-de-leitura.spec.ts`.
        const json = await res.json().catch(() => null);
        if (controller.signal.aborted) return;

        if (!res.ok || !json?.success) {
          // Link do Sigma antes de o grupo existir: volta ao gratuito.
          if (json?.grupoIndisponivel && grupo !== GRUPO_PADRAO) {
            trocouDeGrupo = true;
            setGrupo(GRUPO_PADRAO);
            return;
          }
          if (silenciosa) return;
          // O status HTTP é recado de investigação, não texto de tela: vai
          // para o log, pelo mesmo critério que deixou a linha do `digest`
          // fora de `src/texto/erro.ts`.
          console.error("Leitura falhou, HTTP", res.status);
          setFalha(causaDaResposta(json));
          setMeses([]);
          setConsolidado(null);
          return;
        }

        setIsMock(Boolean(json.isMock));
        if (Array.isArray(json.grupos) && json.grupos.length > 0) setGrupos(json.grupos);
        setMeses(Array.isArray(json.meses) ? json.meses : []);
        setConsolidado(json.consolidado ?? null);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        if (silenciosa) return;
        setFalha({ causa: "semServidor" });
        setMeses([]);
        setConsolidado(null);
      } finally {
        if (!controller.signal.aborted && !trocouDeGrupo) {
          setLoading(false);
          setPrimeiraCarga(false);
        }
      }
    }

    carregar();
    return () => controller.abort();
  }, [nonce, grupo]);

  return {
    meses,
    consolidado,
    loading,
    mostrarEsqueleto: loading && primeiraCarga,
    falha,
    isMock,
    recarregar,
    grupo,
    trocarGrupo,
    grupos,
  };
}
