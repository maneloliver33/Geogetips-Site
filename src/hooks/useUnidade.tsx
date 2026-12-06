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
import { type Moeda, moedaGuardada } from "@/lib/moeda";

const CHAVE = "geogetips:unidade";
const CHAVE_MODO = "geogetips:modo-valor";
const CHAVE_MOEDA = "geogetips:moeda";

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
  /**
   * true quando a escala de quem lê não é a do grupo — por unidade, por moeda,
   * ou pelas duas.
   *
   * A moeda conta, e isso é decisão, não detalhe: escolher euro sem digitar 1u
   * deixa o fator em 1, então o histórico do grupo apareceria 1:1 em euro. O
   * remédio não é câmbio — o site não tem cotação nenhuma e não deve ter, e uma
   * cotação de hoje aplicada a uma aposta de agosto mentiria de outro jeito. O
   * remédio é esta linha: trocar a moeda acende o aviso de simulação, que já
   * existe e que já põe as duas escalas lado a lado.
   */
  personalizada: boolean;

  /**
   * A moeda em que o modo dinheiro escreve, e o que se deriva dela.
   *
   * O número já era neutro de moeda antes de haver escolha: `converter` é um
   * fator, e quem digita 20 está dizendo "1u vale 20 **para mim**". O que
   * estava pinado era só o símbolo, e ele afirmava real a quem lê de Lisboa ou
   * de Miami. A #239 levou a moeda do contexto até tudo que imprime; esta é a
   * metade que a deixa variar.
   *
   * O tipo é `Moeda`, e não `string`, e é a diferença que faz o `tsc` recusar
   * um código que o seletor não oferece. A conversão de fora para dentro é
   * `moedaGuardada`, e ela é a **única** porta: ver `lib/moeda.ts`.
   *
   * `simbolo` e `casas` saem do `Intl`, nunca de tabela. Quem precisa deles são
   * os dois lugares que **desenham** sem formatar — o adorno do campo de 1u e
   * o eixo do gráfico, que escreve "R$1.3k" — e o campo, que arredonda o que se
   * digita à casa que a moeda tem.
   */
  moeda: Moeda;
  /**
   * Recebe `string`, e não `Moeda`, porque quem chama é um `<select>`: o
   * `onChange` entrega o `value` do navegador, e é `moedaGuardada` que o vira
   * em moeda. Sem isto a tela precisaria de `as Moeda`, que é afirmação e não
   * conferência — e seria a mesma afirmação para o que vem do `localStorage`.
   */
  definirMoeda: (bruto: string) => void;
  simbolo: string;
  casas: number;
  /**
   * Converte um valor da planilha (base R$ 100,00) para a banca de quem está
   * lendo. ROI e taxa de acerto são razões e NÃO passam por aqui.
   *
   * O parâmetro se chamava `valorEmReais`, e a metade de real era a verdadeira:
   * o que ENTRA é real, porque é a escala da planilha do grupo; o que SAI é da
   * moeda de quem lê, e é a mesma conta desde antes de haver escolha.
   *
   * **Só para proporção** (#259): altura de barra, domínio de eixo, posição de
   * ponto. O que vai ser IMPRESSO passa por `naEscalaDaTela` ou por um dos
   * impressores, e passa **uma vez**, no fim.
   *
   * Converter cedo e guardar o convertido não se desfaz: o arredondamento é à
   * casa da MOEDA, e com 1u = R$ 0,01 um total de R$ 461 vira R$ 0,05 e volta
   * como R$ 500 — a tela escrevia "+5.00u" onde o mesmo dado em 1u = R$ 100
   * escreve "+4.61u". Somando aposta por aposta é pior: cada lucro de R$ 33,20
   * vale 0,00332 e arredonda para zero, e o selo do gráfico saía "+3.00u".
   * Havia um `desconverter` para desfazer a ida; ele não existe mais porque
   * ninguém mais vai.
   */
  converter: (valorDaPlanilha: number) => number;

  /** Unidade ou dinheiro. */
  modo: ModoDeValor;
  definirModo: (modo: ModoDeValor) => void;

  /**
   * O **número que a tela imprime** para um valor da planilha.
   *
   * Em unidade é a unidade, em dinheiro é a moeda de quem lê. Os três
   * impressores abaixo o derivam, e por isso ele existe: a escala é uma só, e
   * tem de ter um dono.
   *
   * Nasceu da #252. Quem precisava do número impresso **fora** destes três
   * recebia `converter`, que é só a metade de dinheiro — e aí o calendário
   * decidia o "k" do resumido e a cor da célula numa escala cem vezes maior
   * que a que a célula escrevia. A home fez o mesmo lendo o cru (#253).
   *
   * É este o valor que vai para `ehZero` e `corDoValor`, e o docblock de
   * `ehZero` diz por quê: a pergunta que decide a cor é "quantas casas vão ser
   * impressas", e a régua de zero da unidade é cem vezes mais larga que a do
   * real. Para proporção — altura de barra, domínio de eixo — continua valendo
   * `converter`: lá não há teste de zero.
   *
   * E ele recebe o valor **da planilha**, nunca um já convertido: as somas das
   * telas são cruas desde a #259, e é isso que faz o número em unidade não
   * depender de quanto vale 1u. O docblock de `converter` tem os números.
   */
  naEscalaDaTela: (valorDaPlanilha: number) => number;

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
  const [moeda, setMoeda] = useState<Moeda>(MOEDA_PADRAO);

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(CHAVE);
      if (salvo) {
        const n = parseFloat(salvo);
        if (valido(n)) setUnidade(n);
      }
      const modoSalvo = window.localStorage.getItem(CHAVE_MODO);
      if (modoSalvo === "unidade" || modoSalvo === "dinheiro") setModo(modoSalvo);
      // Sem peneira aqui: `moedaGuardada` já devolve a do grupo para o que não
      // está na lista, e é por isso que ela recebe `string | null`.
      setMoeda(moedaGuardada(window.localStorage.getItem(CHAVE_MOEDA)));
    } catch {
      // localStorage indisponível (aba privada, storage bloqueado)
    }
  }, []);

  // Escolha feita em outra aba do site vale aqui também, como a do tema. Sem
  // isto, duas abas abertas mostravam o mesmo número em escalas diferentes.
  useEffect(() => {
    function deOutraAba(e: StorageEvent) {
      if (e.key === CHAVE) {
        const n = e.newValue === null ? VALOR_UNIDADE : parseFloat(e.newValue);
        setUnidade(valido(n) ? n : VALOR_UNIDADE);
        return;
      }
      // A moeda atravessa pelo mesmo motivo que a unidade: duas abas abertas
      // mostrariam o mesmo número em moedas diferentes.
      //
      // E não se escreve na chave daqui, em nenhum dos dois casos: aba que
      // escreve ao RECEBER acorda a outra, que escreve de volta, e o
      // ping-pong não tem fim.
      if (e.key === CHAVE_MOEDA) setMoeda(moedaGuardada(e.newValue));
      // O modo ainda não atravessa, e é defeito conhecido: #244. Ficou de fora
      // daqui porque é outro assunto, e não porque passou batido.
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

  /**
   * Volta à escala do grupo: a unidade **e** a moeda.
   *
   * As duas juntas porque é `personalizada` que decide se o botão aparece, e
   * ela conta as duas. Voltando só a unidade, quem tivesse escolhido euro
   * clicaria no botão e ele continuaria lá, com o aviso de simulação aceso —
   * um controle que não resolve o que diz resolver.
   */
  const restaurarPadrao = useCallback(() => {
    setUnidade(VALOR_UNIDADE);
    setMoeda(MOEDA_PADRAO);
    try {
      window.localStorage.removeItem(CHAVE);
      window.localStorage.removeItem(CHAVE_MOEDA);
    } catch {
      // nada a fazer
    }
  }, []);

  const definirMoeda = useCallback((bruto: string) => {
    const nova = moedaGuardada(bruto);
    setMoeda(nova);
    try {
      window.localStorage.setItem(CHAVE_MOEDA, nova);
    } catch {
      // segue funcionando na sessão mesmo sem conseguir persistir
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
    const fator = unidade / VALOR_UNIDADE;
    // As casas vêm da moeda, e não do centavo. Em iene o arredondamento é ao
    // inteiro, e em real continua ao centavo — o mesmo `toFixed(2)` de sempre,
    // só que agora derivado. Ver `arredondarPara` e `casasDaMoeda`.
    const casas = casasDaMoeda(moeda);
    const converter = (v: number) => arredondarPara(v * fator, casas);
    const naEscalaDaTela = (v: number) =>
      modo === "unidade" ? reaisParaUnidades(v) : converter(v);

    return {
      unidade,
      definirUnidade,
      restaurarPadrao,
      personalizada: unidade !== VALOR_UNIDADE || moeda !== MOEDA_PADRAO,
      moeda,
      definirMoeda,
      simbolo: simboloDa(moeda),
      casas,
      converter,
      modo,
      definirModo,
      naEscalaDaTela,
      // Os três impressores: o número vem do primitivo e o que varia é só a
      // FORMA. Antes cada um repetia `modo === "unidade" ? reaisParaUnidades(v)
      // : converter(v)`, e era essa repetição que não tinha dono — quem
      // precisava do número por fora não tinha o que chamar.
      formatarValor: (v: number) =>
        modo === "unidade"
          ? formatarUnidadesSimples(naEscalaDaTela(v))
          : formatarReais(naEscalaDaTela(v), moeda),
      formatarValorComSinal: (v: number) =>
        modo === "unidade"
          ? formatarUnidades(naEscalaDaTela(v))
          : formatarReaisComSinal(naEscalaDaTela(v), moeda),
      numeroAnimado: (v: number) =>
        modo === "unidade"
          ? {
              value: naEscalaDaTela(v),
              format: FORMATO_UNIDADE_COM_SINAL,
              suffix: "u",
            }
          : {
              value: naEscalaDaTela(v),
              format: formatoReaisComSinal(moeda),
              suffix: "",
            },
    };
  }, [unidade, modo, moeda, definirUnidade, restaurarPadrao, definirModo, definirMoeda]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useUnidade(): UnidadeContexto {
  const ctx = useContext(Ctx);
  if (!ctx) {
    throw new Error("useUnidade precisa estar dentro de <UnidadeProvider>");
  }
  return ctx;
}
