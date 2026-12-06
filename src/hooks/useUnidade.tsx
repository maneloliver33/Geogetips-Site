"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { reaisParaUnidades, VALOR_UNIDADE } from "@/lib/constants";
import {
  FORMATO_UNIDADE_COM_SINAL,
  arredondarPara,
  casasDaMoeda,
  formatarReais,
  formatarReaisComSinal,
  formatoReaisComSinal,
  formatarUnidades,
  formatarUnidadesSimples,
  MOEDA_PADRAO,
  simboloDa,
} from "@/lib/format";

const CHAVE = "geogetips:unidade";
const CHAVE_MODO = "geogetips:modo-valor";

/**
 * Em que linguagem a tela fala de valor.
 *
 * O padrão é **unidade**, e não dinheiro. A planilha passou a guardar unidade
 * (#186), o canal publica as tips em unidade, e o público do site está fora do
 * Brasil: "R$ 11.141,50" não diz nada a quem lê de Lisboa ou de Miami, e a
 * conversão para a banca de quem lê continuava entregando reais, só com outra
 * escala. Unidade é a linguagem nativa de tip em qualquer país.
 *
 * Dinheiro continua a um clique, para quem quiser traduzir para a própria
 * banca — e é aí que o valor de 1u escolhido no seletor entra.
 */
export type ModoDeValor = "unidade" | "dinheiro";

const MODO_PADRAO: ModoDeValor = "unidade";

interface UnidadeContexto {
  /** Valor de 1u, na moeda de quem está lendo. */
  unidade: number;
  definirUnidade: (valor: number) => void;
  restaurarPadrao: () => void;
  /** true quando o visitante escolheu uma unidade diferente da do grupo. */
  personalizada: boolean;

  /**
   * A moeda em que o modo dinheiro escreve, e o que se deriva dela.
   *
   * Hoje é uma só, `MOEDA_PADRAO`, e é de propósito que este passo não a deixe
   * variar: o que ele faz é levá-la **do contexto até tudo que imprime**, para
   * o seletor da #228 ter um lugar só onde mudá-la. Enquanto o valor não muda,
   * nada na tela muda — e é isso que torna este passo conferível.
   *
   * O número já era neutro de moeda antes de haver escolha: `converter` é um
   * fator, e quem digita 20 está dizendo "1u vale 20 **para mim**". O que está
   * pinado é só o símbolo, e ele afirma real a quem lê de Lisboa ou de Miami.
   *
   * `simbolo` e `casas` saem do `Intl`, nunca de tabela. Quem precisa deles são
   * os dois lugares que **desenham** sem formatar — o adorno do campo de 1u e
   * o eixo do gráfico, que escreve "R$1.3k" — e o campo, que arredonda o que se
   * digita à casa que a moeda tem.
   */
  moeda: string;
  simbolo: string;
  casas: number;
  /**
   * Converte um valor da planilha (base R$ 100,00) para a banca de quem está
   * lendo. ROI e taxa de acerto são razões e NÃO passam por aqui.
   *
   * O parâmetro se chamava `valorEmReais`, e a metade de real era a verdadeira:
   * o que ENTRA é real, porque é a escala da planilha do grupo; o que SAI é da
   * moeda de quem lê, e é a mesma conta desde antes de haver escolha.
   */
  converter: (valorDaPlanilha: number) => number;

  /**
   * O caminho de volta: do valor na escala de quem lê para o da planilha.
   *
   * Existe porque várias telas convertem **cedo** — somam `converter(b.lucro)`
   * e guardam o total já na escala do leitor, porque dele saem a cor, o
   * gráfico e a maior queda. Passar esse total para `formatarValor` ou
   * `numeroAnimado` o converteria uma segunda vez, e com unidade
   * personalizada o número sairia errado (com a unidade do grupo o fator é 1
   * e o defeito fica invisível, que é o pior jeito de ele existir).
   */
  desconverter: (valorConvertido: number) => number;

  /** Unidade ou dinheiro. */
  modo: ModoDeValor;
  definirModo: (modo: ModoDeValor) => void;

  /**
   * Um valor da planilha, pronto para a tela, no modo de quem lê.
   *
   * As telas chamam só isto: quem decide entre "1.24u" e "R$124.00" é o
   * contexto, num lugar só. Antes cada tela fazia
   * `formatarReais(converter(x))`, e virar a chave teria exigido mexer em
   * todas elas — e deixar uma de fora passaria sem erro nenhum.
   */
  formatarValor: (valorDaPlanilha: number) => string;
  /** O mesmo, com "+" no positivo: para lucro, onde o ganho precisa saltar. */
  formatarValorComSinal: (valorDaPlanilha: number) => string;

  /**
   * As props do `NumeroAnimado` para um valor da planilha, no modo de quem lê.
   *
   * O número grande do cartão não passa pelas funções de formatar: ele rola
   * até o valor e recebe um `Intl.NumberFormatOptions`. Sem isto, os KPIs
   * continuariam em reais com a tela inteira em unidade — que foi exatamente
   * o que aconteceu na primeira versão desta mudança.
   */
  numeroAnimado: (valorDaPlanilha: number) => {
    value: number;
    // Os dois formatos literais, e não `Intl.NumberFormatOptions`: o
    // NumeroAnimado aceita um recorte mais estreito, e o tipo largo não
    // encaixa nele.
    format: ReturnType<typeof formatoReaisComSinal> | typeof FORMATO_UNIDADE_COM_SINAL;
    suffix: string;
  };
}

const Ctx = createContext<UnidadeContexto | null>(null);

function valido(n: number): boolean {
  return Number.isFinite(n) && n > 0;
}

export function UnidadeProvider({ children }: { children: React.ReactNode }) {
  // Começa sempre na unidade do grupo para que servidor e cliente rendam igual;
  // a preferência salva entra depois da hidratação. Vale igual para o modo.
  const [unidade, setUnidade] = useState<number>(VALOR_UNIDADE);
  const [modo, setModo] = useState<ModoDeValor>(MODO_PADRAO);

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(CHAVE);
      if (salvo) {
        const n = parseFloat(salvo);
        if (valido(n)) setUnidade(n);
      }
      const modoSalvo = window.localStorage.getItem(CHAVE_MODO);
      if (modoSalvo === "unidade" || modoSalvo === "dinheiro") setModo(modoSalvo);
    } catch {
      // localStorage indisponível (aba privada, storage bloqueado)
    }
  }, []);

  // Escolha feita em outra aba do site vale aqui também, como a do tema. Sem
  // isto, duas abas abertas mostravam o mesmo número em escalas diferentes.
  useEffect(() => {
    function deOutraAba(e: StorageEvent) {
      if (e.key !== CHAVE) return;
      const n = e.newValue === null ? VALOR_UNIDADE : parseFloat(e.newValue);
      setUnidade(valido(n) ? n : VALOR_UNIDADE);
    }
    window.addEventListener("storage", deOutraAba);
    return () => window.removeEventListener("storage", deOutraAba);
  }, []);

  const definirUnidade = useCallback((valor: number) => {
    if (!valido(valor)) return;
    setUnidade(valor);
    try {
      window.localStorage.setItem(CHAVE, String(valor));
    } catch {
      // segue funcionando na sessão mesmo sem conseguir persistir
    }
  }, []);

  const restaurarPadrao = useCallback(() => {
    setUnidade(VALOR_UNIDADE);
    try {
      window.localStorage.removeItem(CHAVE);
    } catch {
      // nada a fazer
    }
  }, []);

  const definirModo = useCallback((novo: ModoDeValor) => {
    setModo(novo);
    try {
      window.localStorage.setItem(CHAVE_MODO, novo);
    } catch {
      // segue funcionando na sessão mesmo sem conseguir persistir
    }
  }, []);

  const valor = useMemo<UnidadeContexto>(() => {
    // A moeda ainda não varia: ver o docblock de `moeda` no contexto. É daqui
    // que o seletor da #228 passa a tirá-la, e é o único lugar que muda.
    const moeda: string = MOEDA_PADRAO;
    const fator = unidade / VALOR_UNIDADE;
    // As casas vêm da moeda, e não do centavo. Em iene o arredondamento é ao
    // inteiro, e em real continua ao centavo — o mesmo `toFixed(2)` de sempre,
    // só que agora derivado. Ver `arredondarPara` e `casasDaMoeda`.
    const casas = casasDaMoeda(moeda);
    const converter = (v: number) => arredondarPara(v * fator, casas);

    return {
      unidade,
      definirUnidade,
      restaurarPadrao,
      personalizada: unidade !== VALOR_UNIDADE,
      moeda,
      simbolo: simboloDa(moeda),
      casas,
      converter,
      desconverter: (v: number) => arredondarPara(v / fator, casas),
      modo,
      definirModo,
      formatarValor: (v: number) =>
        modo === "unidade"
          ? formatarUnidadesSimples(reaisParaUnidades(v))
          : formatarReais(converter(v), moeda),
      formatarValorComSinal: (v: number) =>
        modo === "unidade"
          ? formatarUnidades(reaisParaUnidades(v))
          : formatarReaisComSinal(converter(v), moeda),
      numeroAnimado: (v: number) =>
        modo === "unidade"
          ? {
              value: reaisParaUnidades(v),
              format: FORMATO_UNIDADE_COM_SINAL,
              suffix: "u",
            }
          : {
              value: converter(v),
              format: formatoReaisComSinal(moeda),
              suffix: "",
            },
    };
  }, [unidade, modo, definirUnidade, restaurarPadrao, definirModo]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useUnidade(): UnidadeContexto {
  const ctx = useContext(Ctx);
  if (!ctx) {
    throw new Error("useUnidade precisa estar dentro de <UnidadeProvider>");
  }
  return ctx;
}
