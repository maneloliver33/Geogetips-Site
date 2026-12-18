"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useIdioma } from "@/hooks/useIdioma";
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
  unidadeNaFaixa,
} from "@/lib/format";
import { type Moeda, moedaGuardada } from "@/lib/moeda";
import { MODO_PADRAO, type ModoDeValor, modoGuardado } from "@/lib/modoDeValor";
import { valorDaChave } from "@/lib/preferencias";

const CHAVE = "geogetips:unidade";
const CHAVE_MODO = "geogetips:modo-valor";
const CHAVE_MOEDA = "geogetips:moeda";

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

/**
 * Escreve a unidade na chave, ou apaga a chave (#243).
 *
 * Apagar e guardar `VALOR_UNIDADE` não são a mesma coisa: sem chave, quem
 * mudar a unidade do grupo um dia leva junto quem nunca escolheu nada. É a
 * mesma razão por que `restaurarPadrao` apaga em vez de escrever.
 */
function guardarUnidade(valor: number | null) {
  try {
    if (valor === null) window.localStorage.removeItem(CHAVE);
    else window.localStorage.setItem(CHAVE, String(valor));
  } catch {
    // segue funcionando na sessão mesmo sem conseguir persistir
  }
}

export function UnidadeProvider({ children }: { children: React.ReactNode }) {
  const idioma = useIdioma();
  // Começa sempre na unidade do grupo para que servidor e cliente rendam igual;
  // a preferência salva entra depois da hidratação. Vale igual para o modo.
  const [unidade, setUnidade] = useState<number>(VALOR_UNIDADE);
  const [modo, setModo] = useState<ModoDeValor>(MODO_PADRAO);
  const [moeda, setMoeda] = useState<Moeda>(MOEDA_PADRAO);

  useEffect(() => {
    try {
      // A moeda primeiro, porque a faixa da unidade depende dela: o piso é o
      // menor valor que a moeda escreve. Ler a unidade antes mediria contra a
      // moeda do grupo, e não contra a escolhida.
      //
      // Sem peneira aqui: `moedaGuardada` já devolve a do grupo para o que não
      // está na lista, e é por isso que ela recebe `string | null`.
      const moedaSalva = moedaGuardada(window.localStorage.getItem(CHAVE_MOEDA));
      setMoeda(moedaSalva);
      setModo(modoGuardado(window.localStorage.getItem(CHAVE_MODO)));

      const salvo = window.localStorage.getItem(CHAVE);
      if (salvo !== null) {
        const naFaixa = unidadeNaFaixa(parseFloat(salvo), moedaSalva);
        // Chave fora da faixa some aqui, e **só** aqui. Corrigir dentro do
        // ouvinte de `storage` poria duas abas a escrever uma para a outra, e
        // o ping-pong não tem fim.
        if (naFaixa === null) guardarUnidade(null);
        else {
          setUnidade(naFaixa);
          // Guardado `20.5` em iene, o que vale é `21`: a chave passa a dizer
          // o mesmo que o estado e o campo.
          if (String(naFaixa) !== salvo) guardarUnidade(naFaixa);
        }
      }
    } catch {
      // localStorage indisponível (aba privada, storage bloqueado)
    }
  }, []);

  /**
   * Trocar de moeda remede a unidade, porque a faixa é da moeda (#243).
   *
   * É a decisão que a issue pedia por escrito, e ela não é polimento: 0,5 é
   * unidade legítima em real e está abaixo do piso do iene. Sem remedir, o
   * estado ficaria em 0,5 enquanto o campo — que redesenha com as casas da
   * moeda nova — escreveria "1". Dois números para a mesma unidade, que é o
   * defeito que a #239 consertou do outro lado.
   *
   * A alternativa era deixar fora da faixa até a pessoa mexer no campo. Fica
   * recusada aqui: o seletor de moeda e o campo estão no mesmo painel, e a
   * divergência apareceria na mesma tela, no mesmo instante.
   *
   * `unidade` entra nas dependências de propósito. O efeito converge na
   * primeira passada — corrigido, `novo === unidade` e ele sai na linha de
   * cima.
   */
  useEffect(() => {
    const novo = unidadeNaFaixa(unidade, moeda) ?? VALOR_UNIDADE;
    if (novo === unidade) return;
    setUnidade(novo);
    guardarUnidade(novo === VALOR_UNIDADE ? null : novo);
  }, [unidade, moeda]);

  // Escolha feita em outra aba do site vale aqui também, como a do tema. Sem
  // isto, duas abas abertas mostravam o mesmo número em escalas diferentes.
  useEffect(() => {
    function deOutraAba(e: StorageEvent) {
      // As três preferências atravessam, e pelo mesmo motivo: duas abas
      // abertas mostrariam o mesmo número em escalas, moedas ou linguagens
      // diferentes. O modo era o que faltava — era a #244.
      //
      // Sem `return` entre elas, de propósito: `localStorage.clear()` fala
      // pelas três de uma vez, e `valorDaChave` devolve acerto para cada uma.
      //
      // E não se escreve na chave daqui, em nenhum dos casos: aba que escreve
      // ao RECEBER acorda a outra, que escreve de volta, e o ping-pong não
      // tem fim.
      const daUnidade = valorDaChave(CHAVE, e);
      if (daUnidade) {
        const naFaixa =
          daUnidade.valor === null
            ? null
            : unidadeNaFaixa(parseFloat(daUnidade.valor), moeda);
        setUnidade(naFaixa ?? VALOR_UNIDADE);
      }

      const daMoeda = valorDaChave(CHAVE_MOEDA, e);
      if (daMoeda) setMoeda(moedaGuardada(daMoeda.valor));

      const doModo = valorDaChave(CHAVE_MODO, e);
      if (doModo) setModo(modoGuardado(doModo.valor));
    }
    window.addEventListener("storage", deOutraAba);
    return () => window.removeEventListener("storage", deOutraAba);
    // `moeda` entra porque a faixa da unidade sai dela: o ouvinte precisa medir
    // contra a moeda que vale agora, não contra a do primeiro render. Trocar de
    // moeda é raro, e reinscrever o ouvinte custa um par de chamadas.
  }, [moeda]);

  const definirUnidade = useCallback(
    (valor: number) => {
      // A mesma faixa do campo e da chave guardada, porque é a mesma função.
      const naFaixa = unidadeNaFaixa(valor, moeda);
      if (naFaixa === null) return;
      setUnidade(naFaixa);
      guardarUnidade(naFaixa);
    },
    [moeda]
  );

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
    guardarUnidade(null);
    try {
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
      simbolo: simboloDa(idioma, moeda),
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
          ? formatarUnidadesSimples(naEscalaDaTela(v), idioma)
          : formatarReais(naEscalaDaTela(v), idioma, moeda),
      formatarValorComSinal: (v: number) =>
        modo === "unidade"
          ? formatarUnidades(naEscalaDaTela(v), idioma)
          : formatarReaisComSinal(naEscalaDaTela(v), idioma, moeda),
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
  }, [
    unidade,
    modo,
    moeda,
    idioma,
    definirUnidade,
    restaurarPadrao,
    definirModo,
    definirMoeda,
  ]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useUnidade(): UnidadeContexto {
  const ctx = useContext(Ctx);
  if (!ctx) {
    throw new Error("useUnidade precisa estar dentro de <UnidadeProvider>");
  }
  return ctx;
}
