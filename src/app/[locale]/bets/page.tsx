"use client";

import { useIdioma } from "@/hooks/useIdioma";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { NumeroAnimado } from "@/components/NumeroAnimado";
import {
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  LayoutGrid,
  List,
  Search,
} from "lucide-react";
import { type BetItem, type FiltroDeResultado, SEM_RECORTE } from "@/lib/types";
import { SportBadge } from "@/components/SportBadge";
import { rotuloDoEsporte } from "@/texto/selos";
import { BookieBadge } from "@/components/BookieBadge";
import { SeletorAba } from "@/components/SeletorAba";
import { AvisoErro, AvisoMock } from "@/components/AvisoDados";
import { SkeletonLinhas } from "@/components/Skeleton";
import { BarraDeProgresso } from "@/components/BarraDeProgresso";
import { useBets } from "@/hooks/useBets";
import { useEstadoNaUrl } from "@/hooks/useEstadoNaUrl";
import { AvisoAtraso, SeletorGrupo } from "@/components/SeletorGrupo";
import { ehGrupo, grupoDoId, grupoParaEndereco } from "@/lib/grupos";
import { SecaoTelegram } from "@/components/Telegram";
import { LinkPlanilha } from "@/components/LinkPlanilha";
import { useUnidade } from "@/hooks/useUnidade";
import { SeletorUnidade } from "@/components/SeletorUnidade";
import {
  intervaloDeDatas,
  paraISO,
  parseDateTimestamp,
  timestampDoISO,
} from "@/lib/date";
import { SeletorMultiplo } from "@/components/SeletorMultiplo";
import { FiltroPeriodo } from "@/components/FiltroPeriodo";
import { calcularRoi, taxaDeAcerto } from "@/lib/stats";
import { agruparPorDia, diasAbertosDeSaida } from "@/lib/dias";
import { chaveDeCasa, normalizarTexto } from "@/lib/texto";
import {
  canonizarSelecao,
  casasParaFiltro,
  chavesSelecionadas,
} from "@/lib/filtroDeCasas";
import {
  canonizarEsportes,
  chaveDoEsporteDaAposta,
  esportesMarcados,
  esportesParaFiltro,
} from "@/lib/filtroDeEsportes";
import { classificarAba, VALOR_UNIDADE } from "@/lib/constants";
import { apostasParaCsv, nomeDoArquivo } from "@/lib/csv";
import { textoDasApostas } from "@/texto/apostas";
import { textoDaForma } from "@/texto/forma";
import { textoDasRotas } from "@/texto/rotas";
import {
  abaDoEndereco,
  abaParaEndereco,
  escolher,
  lerData,
  lerLista,
} from "@/lib/endereco";
import {
  corDoValor,
  ehZero,
  FORMATO_ROI,
  FORMATO_TAXA,
  formatarInteiro,
  formatarOdd,
  formatarOddExata,
} from "@/lib/format";
import { SEM_DATA } from "@/lib/padroes";

/**
 * Quantas apostas a tela desenha de saída.
 *
 * Sem limite, Abril26 punha 2.452 linhas na tela de uma vez: 44.753 nós no DOM
 * e 665.421 px de altura, cerca de 800 telas de rolagem. Desenhar só uma parte
 * derruba isso para a ordem de 2 mil nós e é o que devolve a fluidez à busca.
 *
 * Nos cartões o limite é por dia: os dias mais recentes abrem até somar isto, e
 * os anteriores aparecem recolhidos. Na tabela, que não tem dias, é por bloco,
 * com "Show N more" no fim.
 */
const APOSTAS_POR_BLOCO = 100;

/**
 * Quais dias do feed estão abertos, antes das escolhas feitas dia a dia.
 *
 * - `automatica`: os mais recentes, até somar {@link APOSTAS_POR_BLOCO}.
 * - `todos` e `nenhum`: o que Expandir tudo e Recolher tudo pedem.
 */
type Abertura = "automatica" | "todos" | "nenhum";

/**
 * O detalhe da aposta só desce quando alguém abre uma.
 *
 * É um diálogo inteiro que a maior parte das visitas nunca vê —
 * quem entra para conferir o resultado do dia rola o feed e sai. Fora do
 * pacote inicial, a primeira pintura da tela chega antes.
 *
 * `ssr: false` porque o diálogo nunca existe na primeira pintura: ele depende
 * de um clique, e renderizá-lo no servidor seria trabalho jogado fora.
 */
const DetalheAposta = dynamic(
  () => import("@/components/DetalheAposta").then((m) => m.DetalheAposta),
  { ssr: false }
);

export default function ApostasPage() {
  const idioma = useIdioma();
  const F = textoDaForma(idioma);
  const {
    bets,
    tabs,
    activeTab,
    setActiveTab,
    grupo,
    trocarGrupo,
    grupos,
    loading,
    mostrarEsqueleto,
    falha,
    isMock,
    recarregar,
  } = useBets();

  const {
    converter,
    formatarValorComSinal,
    formatarValor,
    numeroAnimado,
    naEscalaDaTela,
    // Para o CSV, que diz no cabeçalho em que moeda está e arredonda nas casas
    // dela (#242). A tela não precisa dela: quem formata já a carrega.
    moeda,
  } = useUnidade();

  // `search` é o que está digitado; `buscaAplicada` é o que de fato filtra.
  // Sem essa separação, cada tecla refiltrava tudo e remontava a lista inteira
  // — medi entre 640 e 1.199 ms de interface travada por caractere.
  const [search, setSearch] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [statusFilter, setStatusFilter] = useState<FiltroDeResultado>(SEM_RECORTE);
  // Listas vazias = sem filtro. Ver SeletorMultiplo para o porquê.
  const [sportsFilter, setSportsFilter] = useState<string[]>([]);
  const [bookiesFilter, setBookiesFilter] = useState<string[]>([]);
  const [admsFilter, setAdmsFilter] = useState<string[]>([]);
  // Intervalo em "YYYY-MM-DD"; string vazia deixa o lado em aberto.
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [oddRangeFilter, setOddRangeFilter] = useState<
    typeof SEM_RECORTE | "BAIXA" | "MEDIA" | "ALTA"
  >(SEM_RECORTE);

  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [visiveis, setVisiveis] = useState(APOSTAS_POR_BLOCO);
  const [abertura, setAbertura] = useState<Abertura>("automatica");
  // O que o visitante abriu ou fechou à mão, dia a dia. Guarda a decisão, e não
  // um "inverter": o padrão de um dia muda quando o filtro muda, e um inverter
  // guardado passaria a fechar o dia que a pessoa tinha aberto.
  const [escolhas, setEscolhas] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [selectedBet, setSelectedBet] = useState<BetItem | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setBuscaAplicada(search), 250);
    return () => clearTimeout(id);
  }, [search]);

  // A aba que chegou pelo endereço, junto com o recorte. Ver o efeito abaixo.
  const abaDoLink = useRef<string | null>(null);

  // Trocar de aba zera os recortes presos ao mês anterior: as datas não
  // existem na aba nova e as casas/esportes podem não existir também.
  useEffect(() => {
    // Menos quando a aba veio do endereço: aí o recorte veio com ela, e zerar
    // apagaria justamente o filtro que a pessoa abriu pelo link.
    if (abaDoLink.current === activeTab) {
      abaDoLink.current = null;
      return;
    }
    setDe("");
    setAte("");
    setSportsFilter([]);
    setBookiesFilter([]);
    setAdmsFilter([]);
    setAbertura("automatica");
    setEscolhas(new Map());
  }, [activeTab]);

  // O recorte vai para o endereço, e volta dele ao abrir: "voltar" do navegador
  // devolve a tela como estava, e o link compartilhado abre o mesmo recorte.
  useEstadoNaUrl(
    {
      aba: abaParaEndereco(activeTab),
      grupo: grupoParaEndereco(grupo),
      q: buscaAplicada,
      resultado: statusFilter === SEM_RECORTE ? "" : statusFilter.toLowerCase(),
      esporte: sportsFilter.join(","),
      casa: bookiesFilter.join(","),
      adm: admsFilter.join(","),
      de,
      ate,
      odd: oddRangeFilter === SEM_RECORTE ? "" : oddRangeFilter.toLowerCase(),
      vista: viewMode === "table" ? "tabela" : "",
    },
    (lidos) => {
      // O grupo antes da aba: trocar de grupo volta a aba ao mês, e a aba do
      // link tem de vencer essa volta.
      if (ehGrupo(lidos.grupo) && lidos.grupo !== grupo) trocarGrupo(lidos.grupo);
      const aba = abaDoEndereco(lidos.aba);
      if (aba && aba !== activeTab) {
        abaDoLink.current = aba;
        setActiveTab(aba);
      }
      if (lidos.q) {
        setSearch(lidos.q);
        setBuscaAplicada(lidos.q);
      }
      const resultado = escolher(lidos.resultado?.toUpperCase(), [
        "GREEN",
        "RED",
        "VOID",
        "PENDENTE",
      ] as const);
      if (resultado) setStatusFilter(resultado);
      setSportsFilter(lerLista(lidos.esporte));
      setBookiesFilter(lerLista(lidos.casa));
      setAdmsFilter(lerLista(lidos.adm));
      setDe(lerData(lidos.de));
      setAte(lerData(lidos.ate));
      const odd = escolher(lidos.odd?.toUpperCase(), ["BAIXA", "MEDIA", "ALTA"] as const);
      if (odd) setOddRangeFilter(odd);
      if (lidos.vista === "tabela") setViewMode("table");
    }
  );

  // Uma opção por esporte, e não por grafia (#426). `MMA` e `Boxe` caem na
  // mesma regra de `src/lib/esportes.ts` e saem na tela como "MMA / Fighting":
  // o filtro listava duas linhas com esse texto, e marcar uma escondia a
  // aposta da outra. As opções e a contagem saem juntas porque a contagem é a
  // soma das grafias — montada à parte, pelo texto cru, ela diria 4 ao lado de
  // uma opção que recorta 5.
  const esportesDoFiltro = useMemo(
    () => esportesParaFiltro(bets.map((b) => b.esporte)),
    [bets]
  );

  // Pelo RÓTULO, que é o que a pessoa lê na lista. Ordenar pelo valor cru
  // punha Football (Futebol) antes de Basketball (NBA), e a lista deixava de
  // estar em ordem alfabética para quem a lê (#225). A reordenação é aqui, e
  // não em `filtroDeEsportes.ts`, porque o rótulo mora em `src/texto/` e
  // `src/lib/` não importa de lá.
  const sports = useMemo(
    () =>
      [...esportesDoFiltro.opcoes].sort((a, b) =>
        rotuloDoEsporte(a, idioma).localeCompare(rotuloDoEsporte(b, idioma), "pt-BR")
      ),
    [esportesDoFiltro, idioma]
  );

  // Uma opção por casa, e não por grafia (#290). As opções e a contagem saem
  // juntas porque a contagem é a soma de todas as grafias daquela casa:
  // montada à parte, pelo texto cru, ela diria 54 ao lado de uma opção que
  // traz 64. A regra de qual grafia representa a casa está em
  // `src/lib/filtroDeCasas.ts`, e não aqui, porque o vitest não parseia `.tsx`.
  const casasDoFiltro = useMemo(() => casasParaFiltro(bets.map((b) => b.casa)), [bets]);
  const bookies = casasDoFiltro.opcoes;

  // A aposta é comparada por CHAVE, e não pelo texto que a pessoa marcou: é o
  // que faz a aposta escrita na outra grafia entrar no recorte.
  const casasMarcadas = useMemo(() => chavesSelecionadas(bookiesFilter), [bookiesFilter]);

  // A aposta é comparada por CHAVE também no esporte: é o que faz a aposta de
  // `Boxe` entrar quando a pessoa marca a opção que a tela escreve
  // "MMA / Fighting".
  const esportesChaveados = useMemo(() => esportesMarcados(sportsFilter), [sportsFilter]);

  // Link compartilhado antes da #290 traz a grafia de então. O recorte já sai
  // certo pela chave; isto faz a caixa aparecer marcada, porque o
  // `SeletorMultiplo` compara o rótulo com `includes`. `canonizarSelecao`
  // devolve a MESMA lista quando nada muda, e é o que impede o laço.
  useEffect(() => {
    setBookiesFilter((atual) => canonizarSelecao(atual, bookies));
  }, [bookies]);

  // O mesmo para o esporte: link de antes da #426 pode trazer `esporte=Boxe`
  // enquanto a lista passou a oferecer `MMA`.
  useEffect(() => {
    setSportsFilter((atual) => canonizarEsportes(atual, sports));
  }, [sports]);

  // O campo interno se chama `tipster` porque espelha a coluna da planilha. Na
  // tela é "adm", e é assim que o grupo fala.
  const adms = useMemo(
    () =>
      Array.from(new Set(bets.map((b) => b.tipster)))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, "pt-BR")),
    [bets]
  );

  const availableDays = useMemo(() => {
    const dates = Array.from(new Set(bets.map((b) => b.data))).filter(
      (d) => d && d !== SEM_DATA
    );
    dates.sort((a, b) => parseDateTimestamp(b) - parseDateTimestamp(a));
    return dates;
  }, [bets]);

  // Extremos da aba, para o calendário não abrir em dia sem aposta nenhuma.
  const limitesDeData = useMemo(() => {
    if (availableDays.length === 0) return { min: undefined, max: undefined };
    return {
      min: paraISO(availableDays[availableDays.length - 1]) || undefined,
      max: paraISO(availableDays[0]) || undefined,
    };
  }, [availableDays]);

  const contagemPorEsporte = esportesDoFiltro.contagem;

  const contagemPorCasa = casasDoFiltro.contagem;

  const contagemPorAdm = useMemo(() => {
    const m = new Map<string, number>();
    bets.forEach((b) => {
      if (b.tipster) m.set(b.tipster, (m.get(b.tipster) ?? 0) + 1);
    });
    return m;
  }, [bets]);

  /**
   * O texto procurável de cada aposta, sem acento e em minúsculas.
   *
   * A busca comparava os campos crus: "Milão" achava 10 apostas e "milao"
   * achava 33, porque a planilha grafa o mesmo time das duas formas — e nenhuma
   * das duas buscas mostrava as 43. Normalizar dentro do filtro resolveria, mas
   * refaria a conta em até 7.858 apostas a cada tecla; aqui é uma vez por aba.
   */
  const indiceDeBusca = useMemo(() => {
    const indice = new Map<string, string>();
    for (const bet of bets) {
      indice.set(
        bet.id,
        normalizarTexto(
          // Os quatro entram pelo rótulo, e não crus: o índice procura o que
          // a pessoa LÊ. Quem vê "No bookmaker" no cartão e digita isso tem de
          // achar a aposta; campo cru deixaria a frase da tela sem resposta.
          `${bet.partida || F.campoVazio.partida} ${bet.tip || F.campoVazio.tip} ` +
            `${bet.casa || F.campoVazio.casa} ${bet.tipster || F.campoVazio.tipster}`
        )
      );
    }
    return indice;
    // `F.campoVazio` nas dependências, e não só `bets` (#467): o índice guarda
    // o que a pessoa LÊ, e as quatro palavras de campo não preenchido mudam com
    // o idioma. Sem isto, trocar de idioma deixaria o índice montado com os
    // rótulos do idioma anterior, e a busca pela frase que está na tela não
    // acharia a aposta — exatamente o que o comentário acima promete que
    // funciona. O memo é refeito por aba, não por idioma, então em inglês puro
    // isto nunca falharia: o defeito nasceria no dia do segundo idioma, longe
    // de quem escreveu a linha.
  }, [bets, F.campoVazio]);

  const filteredBets = useMemo(() => {
    const termo = normalizarTexto(buscaAplicada);
    const deTs = timestampDoISO(de);
    const ateTs = timestampDoISO(ate);
    return bets.filter((bet) => {
      const matchesSearch =
        termo === "" || (indiceDeBusca.get(bet.id) ?? "").includes(termo);

      const matchesStatus =
        statusFilter === SEM_RECORTE || bet.resultado === statusFilter;
      const matchesSport =
        esportesChaveados.size === 0 ||
        esportesChaveados.has(chaveDoEsporteDaAposta(bet.esporte));
      const matchesBookie =
        casasMarcadas.size === 0 || casasMarcadas.has(chaveDeCasa(bet.casa));
      const matchesAdm = admsFilter.length === 0 || admsFilter.includes(bet.tipster);

      // Intervalo fechado dos dois lados quando ambos estão preenchidos.
      let matchesDay = true;
      if (deTs || ateTs) {
        const ts = parseDateTimestamp(bet.data);
        if (ts === 0) matchesDay = false;
        else if (deTs && ts < deTs) matchesDay = false;
        else if (ateTs && ts > ateTs) matchesDay = false;
      }

      let matchesOdd = true;
      if (oddRangeFilter === "BAIXA") matchesOdd = bet.odd < 1.8;
      else if (oddRangeFilter === "MEDIA") matchesOdd = bet.odd >= 1.8 && bet.odd <= 3.0;
      else if (oddRangeFilter === "ALTA") matchesOdd = bet.odd > 3.0;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesSport &&
        matchesBookie &&
        matchesAdm &&
        matchesOdd &&
        matchesDay
      );
    });
  }, [
    bets,
    indiceDeBusca,
    buscaAplicada,
    statusFilter,
    esportesChaveados,
    casasMarcadas,
    admsFilter,
    de,
    ate,
    oddRangeFilter,
  ]);

  const resumo = useMemo(() => {
    const greens = filteredBets.filter((b) => b.resultado === "GREEN").length;
    const reds = filteredBets.filter((b) => b.resultado === "RED").length;
    const pendentes = filteredBets.filter((b) => b.resultado === "PENDENTE").length;
    const voids = filteredBets.filter((b) => b.resultado === "VOID").length;
    // Cru: quem imprime converte uma vez, no fim (#259). Convertido aqui, o
    // cartão escrevia "+5.00u" com 1u = R$ 0,01 onde o mesmo recorte em
    // 1u = R$ 100 escreve "+4.61u".
    const lucro = filteredBets.reduce((acc, b) => acc + b.lucro, 0);
    const odd =
      filteredBets.length > 0
        ? filteredBets.reduce((acc, b) => acc + b.odd, 0) / filteredBets.length
        : 0;
    return {
      greens,
      reds,
      pendentes,
      voids,
      lucro,
      odd,
      taxa: taxaDeAcerto(greens, reds),
      // razão: independe da unidade escolhida
      roi: calcularRoi(filteredBets),
    };
  }, [filteredBets]);

  // Volta ao primeiro bloco sempre que o recorte muda, senão o visitante
  // continuaria vendo 500 linhas depois de restringir o filtro.
  useEffect(() => {
    setVisiveis(APOSTAS_POR_BLOCO);
  }, [
    buscaAplicada,
    statusFilter,
    sportsFilter,
    bookiesFilter,
    admsFilter,
    de,
    ate,
    oddRangeFilter,
    activeTab,
  ]);

  /**
   * O que de fato vai para a tela. Os totais do resumo continuam saindo de
   * `filteredBets` — o recorte é do desenho, não da conta.
   */
  const betsVisiveis = useMemo(
    () => filteredBets.slice(0, visiveis),
    [filteredBets, visiveis]
  );
  const restantes = filteredBets.length - betsVisiveis.length;

  /** Frase curta do recorte de data, para o subtítulo dizer o que está na tela. */
  const periodo = F.intervaloEmPalavras(intervaloDeDatas(de, ate));

  const trecho = F.periodoDaAba(classificarAba(activeTab));

  const T = textoDasApostas(idioma);

  // O feed em dias, sobre tudo o que o filtro deixa passar — e não só sobre o
  // que já está desenhado. Antes o último dia da tela podia aparecer com metade
  // da contagem até alguém clicar em "Show N more"; com o dia recolhível, o
  // cabeçalho é o que fica à vista, e tem de falar do dia inteiro. A ordem e o
  // porquê de não reordenar estão em lib/dias.ts.
  const dias = useMemo(() => agruparPorDia(filteredBets), [filteredBets]);
  const abertosDeSaida = useMemo(
    () => diasAbertosDeSaida(dias, APOSTAS_POR_BLOCO),
    [dias]
  );

  const estaAberto = useCallback(
    (data: string) =>
      escolhas.get(data) ??
      (abertura === "todos" || (abertura === "automatica" && abertosDeSaida.has(data))),
    [escolhas, abertura, abertosDeSaida]
  );

  const todosAbertos = dias.every((d) => estaAberto(d.data));
  const todosFechados = dias.every((d) => !estaAberto(d.data));

  function alternarDia(data: string) {
    const abrir = !estaAberto(data);
    setEscolhas((anteriores) => new Map(anteriores).set(data, abrir));
  }

  // Tudo ou nada apaga as escolhas de dia: "Collapse all" que deixasse aberto
  // o dia que a pessoa abriu à mão não estaria recolhendo tudo.
  function abrirTodos(abrir: boolean) {
    setAbertura(abrir ? "todos" : "nenhum");
    setEscolhas(new Map());
  }

  // Um botão só, que oferece o contrário do último "tudo": depois de recolher
  // tudo, expandir; depois de expandir, recolher. Abrir ou fechar dias à mão
  // não troca a oferta — a não ser que deixe o botão sem efeito: com tudo
  // aberto ele recolhe, e com tudo fechado ele expande, venha de onde vier.
  const expandirEhAProxima = !todosAbertos && (todosFechados || abertura === "nenhum");

  const fecharDetalhe = useCallback(() => setSelectedBet(null), []);

  /**
   * Baixa o recorte em CSV: tudo o que o filtro deixa passar, e não só o que
   * está desenhado — com dias recolhidos e "Show N more", a tela mostra uma
   * parte, e a planilha de quem baixa precisa do recorte inteiro. Gerado aqui
   * mesmo, sem ir ao servidor.
   */
  function baixarCsv() {
    const csv = apostasParaCsv(filteredBets, converter, VALOR_UNIDADE, moeda);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = nomeDoArquivo(activeTab, statusFilter, de, ate, grupo);
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revogar na mesma volta cancela o download em parte dos navegadores.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleCopyBet(bet: BetItem) {
    const texto =
      `${bet.partida || F.campoVazio.partida} - ${bet.tip || F.campoVazio.tip} ` +
      `@${formatarOddExata(bet.odd, idioma)} (${bet.casa || F.campoVazio.casa})`;
    try {
      await navigator.clipboard.writeText(texto);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard indisponível (contexto inseguro ou permissão negada)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <BarraDeProgresso ativo={loading} />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div className="min-w-0">
          {grupos.length > 1 && (
            <div className="mb-3">
              <SeletorGrupo grupos={grupos} grupo={grupo} onChange={trocarGrupo} />
            </div>
          )}
          <h1 className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight">
            {textoDasRotas(idioma).apostas.titulo}
          </h1>
          {/* Um destaque só, e por isso sem `papel`: o nome do período. O
              parêntese com o intervalo sai sem destaque nenhum — é o contrário
              do Painel, e a divergência está escrita nos dois dicionários. */}
          <p className="text-sm text-[var(--text-2)] mt-1 font-sans">
            {T.escopo(trecho, periodo).map((parte, i) =>
              typeof parte === "string" ? (
                parte
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: a frase é fixa
                <span key={i} className="font-semibold text-[var(--text)]">
                  {parte.forte}
                </span>
              )
            )}
          </p>
          <LinkPlanilha idioma={idioma} className="mt-2" />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* No cabeçalho, e não na barra de filtros: lá ele empurrava as faixas
              de odd para uma terceira linha até em 1440 px. Aqui fica ao lado
              do outro controle que age sobre o feed inteiro, a visualização. */}
          <button
            type="button"
            onClick={baixarCsv}
            disabled={mostrarEsqueleto || Boolean(falha) || filteredBets.length === 0}
            title={T.csv.titulo(filteredBets.length)}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-[30px] bg-[var(--bg-card)] border border-tinta/[0.12] rounded-full shadow-sm text-xs font-semibold text-[var(--text-2)] hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {T.csv.rotulo}
          </button>

          {/* biome-ignore lint/a11y/useSemanticElements: o que a regra pede no lugar é <fieldset>, que traz borda, margem e padding do navegador e existe para agrupar campo de formulário — não uma barra de botões. */}
          <div
            className="flex items-center bg-[var(--bg-card)] border border-tinta/[0.12] rounded-full p-0.5 shadow-sm"
            role="group"
            aria-label={T.vista.aria}
          >
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              aria-pressed={viewMode === "cards"}
              aria-label={T.vista.cartoes}
              className={`p-1.5 rounded-full transition-all ${
                viewMode === "cards"
                  ? "bg-[var(--accent)] text-[var(--sobre-cor)]"
                  : "text-[var(--text-2)] hover:text-[var(--accent)]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-pressed={viewMode === "table"}
              aria-label={T.vista.tabela}
              className={`p-1.5 rounded-full transition-all ${
                viewMode === "table"
                  ? "bg-[var(--accent)] text-[var(--sobre-cor)]"
                  : "text-[var(--text-2)] hover:text-[var(--accent)]"
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          <SeletorAba
            tabs={tabs}
            activeTab={activeTab}
            onChange={setActiveTab}
            onRecarregar={recarregar}
            loading={loading}
            id="seletor-apostas"
          />
        </div>
      </div>

      {(isMock || falha) && (
        <div className="space-y-4 mb-6">
          {isMock && <AvisoMock idioma={idioma} />}
          {falha && (
            <AvisoErro causa={falha} onTentarNovamente={recarregar} idioma={idioma} />
          )}
        </div>
      )}

      {grupoDoId(grupo).atrasoDias > 0 && (
        <div className="mb-6">
          <AvisoAtraso grupo={grupo} />
        </div>
      )}

      <div className="mb-6">
        <SeletorUnidade />
      </div>

      {/* Resumo do filtro atual */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider">
            {T.resumo.lucro}
          </div>
          <div
            className={`font-mono text-xl sm:text-2xl font-bold mt-1 tracking-tight ${
              // A cor pelo número que o cartão escreve, e não pelo cru: a
              // régua de zero é a da casa que vai aparecer (ver `ehZero`).
              ehZero(naEscalaDaTela(resumo.lucro))
                ? "text-[var(--text)]"
                : naEscalaDaTela(resumo.lucro) > 0
                  ? "text-[var(--green)]"
                  : "text-[var(--red)]"
            }`}
          >
            <NumeroAnimado {...numeroAnimado(resumo.lucro)} />
          </div>
        </div>

        <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider">
            {T.resumo.greenRed}
          </div>
          <div className="font-mono text-xl sm:text-2xl font-bold mt-1 tracking-tight">
            <span className="text-[var(--green)]">
              {formatarInteiro(resumo.greens, idioma)}
            </span>{" "}
            <span className="text-[var(--text-3)] font-normal text-sm">/</span>{" "}
            <span className="text-[var(--red)]">
              {formatarInteiro(resumo.reds, idioma)}
            </span>
            {resumo.voids > 0 && (
              <span className="text-[var(--text-2)] text-sm font-normal">
                {T.resumo.voids(formatarInteiro(resumo.voids, idioma))}
              </span>
            )}
          </div>
        </div>

        <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider">
            {T.resumo.acerto}
          </div>
          <div className="font-mono text-xl sm:text-2xl font-bold text-[var(--text)] mt-1 tracking-tight">
            {resumo.greens + resumo.reds > 0 ? (
              <NumeroAnimado value={resumo.taxa} format={FORMATO_TAXA} suffix="%" />
            ) : (
              T.resumo.semValor
            )}
          </div>
        </div>

        <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider">
            {T.resumo.roi}
          </div>
          <div
            className={`font-mono text-xl sm:text-2xl font-bold mt-1 tracking-tight ${
              // Sem aposta decidida o cartão mostra um traço, que não é ganho:
              // saía verde. E com aposta decidida o ROI zerado também não é
              // ganho — daí corDoValor, e não `roi >= 0`.
              resumo.greens + resumo.reds === 0
                ? "text-[var(--text)]"
                : corDoValor(resumo.roi)
            }`}
          >
            {resumo.greens + resumo.reds > 0 ? (
              <NumeroAnimado value={resumo.roi} format={FORMATO_ROI} suffix="%" />
            ) : (
              T.resumo.semValor
            )}
          </div>
          <div className="text-[10.5px] text-[var(--text-3)] mt-0.5">
            {T.resumo.oddMedia(
              resumo.odd > 0 ? formatarOdd(resumo.odd, idioma) : T.resumo.semValor
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* Filtros */}
        <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="w-4 h-4 text-[var(--text-3)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="busca-apostas" className="sr-only">
                {T.busca.rotulo}
              </label>
              <input
                id="busca-apostas"
                type="search"
                placeholder={T.busca.dica}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[var(--bg)] border border-tinta/[0.06] rounded-full pl-9 pr-3.5 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--text-3)] outline-none focus:border-[var(--accent)] transition-colors"
              />
            </div>

            {/* biome-ignore lint/a11y/useSemanticElements: o que a regra pede no
                  lugar é <fieldset>, que chega com borda, margem e padding do
                  navegador e existe para agrupar campo de formulário. Aqui é uma
                  barra de pílulas: trocar custaria regressão visual sem ganho de
                  leitura. */}
            <div
              className="flex items-center gap-1 flex-wrap"
              role="group"
              aria-label={T.resultado.aria}
            >
              {([SEM_RECORTE, "GREEN", "RED", "VOID", "PENDENTE"] as const).map(
                (status) => {
                  const isActive = statusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      aria-pressed={isActive}
                      className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border transition-all ${
                        isActive
                          ? "bg-[var(--accent)] text-[var(--sobre-cor)] border-[var(--accent)]"
                          : "bg-[var(--bg-card)] text-[var(--text-2)] border-tinta/[0.08] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      }`}
                    >
                      {T.resultado.rotulos[status]}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-tinta/[0.05]">
            <div className="flex items-center gap-2 flex-wrap">
              <FiltroPeriodo
                de={de}
                ate={ate}
                onChange={(novoDe, novoAte) => {
                  setDe(novoDe);
                  setAte(novoAte);
                }}
                min={limitesDeData.min}
                max={limitesDeData.max}
              />

              <SeletorMultiplo
                rotuloVazio={T.filtros.esportes.vazio}
                substantivo={T.filtros.esportes.substantivo}
                opcoes={sports}
                selecionadas={sportsFilter}
                onChange={setSportsFilter}
                contagem={contagemPorEsporte}
                rotuloDoValor={(valor) => rotuloDoEsporte(valor, idioma)}
              />

              <SeletorMultiplo
                rotuloVazio={T.filtros.casas.vazio}
                substantivo={T.filtros.casas.substantivo}
                opcoes={bookies}
                selecionadas={bookiesFilter}
                onChange={setBookiesFilter}
                contagem={contagemPorCasa}
              />

              <SeletorMultiplo
                rotuloVazio={T.filtros.adms.vazio}
                substantivo={T.filtros.adms.substantivo}
                opcoes={adms}
                selecionadas={admsFilter}
                onChange={setAdmsFilter}
                contagem={contagemPorAdm}
              />
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {/* biome-ignore lint/a11y/useSemanticElements: o que a regra pede no
                  lugar é <fieldset>, que chega com borda, margem e padding do
                  navegador e existe para agrupar campo de formulário. Aqui é uma
                  barra de pílulas: trocar custaria regressão visual sem ganho de
                  leitura. */}
              <div
                className="flex items-center gap-1"
                role="group"
                aria-label={T.odd.aria}
              >
                <span className="text-[11px] font-medium text-[var(--text-3)] mr-1">
                  {T.odd.rotulo}
                </span>
                {/* A ordem dos botões é desta lista, e não do mapa de rótulos:
                    é ela que decide o que a pessoa lê da esquerda para a
                    direita, e isso é decisão de tela. */}
                {([SEM_RECORTE, "BAIXA", "MEDIA", "ALTA"] as const).map((faixa) => (
                  <button
                    key={faixa}
                    type="button"
                    onClick={() => setOddRangeFilter(faixa)}
                    aria-pressed={oddRangeFilter === faixa}
                    className={`px-2 py-0.5 min-h-[24px] text-[10.5px] font-semibold rounded-full border transition-all ${
                      oddRangeFilter === faixa
                        ? "bg-[var(--accent)] text-[var(--sobre-cor)] border-[var(--accent)]"
                        : "bg-[var(--bg-card)] text-[var(--text-2)] border-tinta/[0.08] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    }`}
                  >
                    {T.odd.faixas[faixa]}
                  </button>
                ))}
              </div>

              {/* Recolher e expandir os dias mora aqui, no fim da barra de
                  filtros, e não numa linha própria: é o controle que decide o
                  que o filtro mostra, e fica ao alcance de quem acabou de
                  filtrar. Só nos cartões, que é onde há dias. */}
              {viewMode === "cards" && !mostrarEsqueleto && !falha && dias.length > 0 && (
                <button
                  type="button"
                  onClick={() => abrirTodos(expandirEhAProxima)}
                  className="flex items-center gap-1 px-2 py-0.5 min-h-[24px] text-[10.5px] font-semibold rounded-full border bg-[var(--bg-card)] text-[var(--text-2)] border-tinta/[0.08] hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
                >
                  {expandirEhAProxima ? (
                    <ChevronsUpDown className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <ChevronsDownUp className="w-3 h-3" aria-hidden="true" />
                  )}
                  {expandirEhAProxima ? T.dias.expandir : T.dias.recolher}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Feed */}
        {mostrarEsqueleto ? (
          <SkeletonLinhas quantidade={6} altura="h-20" />
        ) : falha ? null : filteredBets.length === 0 ? (
          <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-16 text-center">
            <p className="text-sm font-medium text-[var(--text-3)]">
              {bets.length === 0 ? T.vazio.naAba(trecho) : T.vazio.nosFiltros}
            </p>
          </div>
        ) : viewMode === "cards" ? (
          <div className="space-y-3 animate-entrada">
            {dias.map((dia, indice) => {
              const aberto = estaAberto(dia.data);
              const idApostas = `apostas-do-dia-${indice}`;
              // O resultado do dia no número que a pílula ESCREVE: é dele
              // que a cor tem de sair (#103, #260). Era `converter`, a escala
              // de dinheiro, enquanto a pílula imprime unidade — um dia de
              // trinta centavos escrevia "0.00u" em verde. Lendo o cru seria o
              // outro erro, e é o que o comentário lá embaixo já dizia ter
              // consertado, mas com o teste no valor errado.
              const lucroDoDia = naEscalaDaTela(dia.lucro);
              // Sem `layout` do framer: ela anima mudanças de tamanho por
              // transform, e ao mudar a altura das linhas a seção inteira
              // travou em scaleY(11.67) com translateY de 1504px — o feed
              // ficava esticado e ilegível. Mesmo motivo pelo qual o
              // AnimatePresence saiu das linhas.
              return (
                <section key={dia.data} className="space-y-2">
                  {/* O cabeçalho inteiro é o botão, e continua dizendo quantas
                      apostas o dia tem e como ele fechou mesmo recolhido — é o
                      que deixa o mês legível como lista de dias.

                      Abrir e fechar é instantâneo, de propósito: é gesto de
                      repetição, e quem recolhe dez dias seguidos não quer
                      esperar dez animações. Só a seta gira.

                      E não afunda ao ser pressionado. O `scale(0.97)` que
                      todo botão faz no clique (globals.css), num botão da
                      largura da tela, puxa a borda esquerda ~17 px para dentro
                      — e a seta, que mora nela, fugia de baixo do cursor entre
                      o apertar e o soltar. O clique acabava no <h2> de fora e
                      nunca chegava ao botão: clicar na seta não fazia nada. */}
                  <h2>
                    <button
                      type="button"
                      onClick={() => alternarDia(dia.data)}
                      aria-expanded={aberto}
                      aria-controls={aberto ? idApostas : undefined}
                      className="group/dia w-full flex items-center gap-3 py-1 rounded-lg text-left focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer active:transform-none"
                    >
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-[var(--text-3)] group-hover/dia:text-[var(--accent)] transition-transform duration-150 ${
                          aberto ? "" : "-rotate-90"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-mono font-bold text-[var(--text)] group-hover/dia:text-[var(--accent)] transition-colors">
                        {/* A data se escreve AQUI, e não dentro de
                            `agruparPorDia`: `dia.data` volta a ser reparseada
                            por `parseDateTimestamp` em `lib/dias.ts` para
                            ordenar, e é chave de `escolhas` e
                            `abertosDeSaida`. Formatar na origem zeraria a
                            ordenação em silêncio (#224). */}
                        {F.dataPorExtenso(dia.data)}
                      </span>
                      <span className="text-[11px] text-[var(--text-3)]">
                        {T.dias.contagem(dia.apostas.length)}
                      </span>
                      <span className="flex-1 h-px bg-tinta/[0.06]" aria-hidden="true" />
                      {/* Zero é neutro: o dia de hoje, só com pendentes, saía
                          verde, com "+R$ 0,00", como se tivesse dado lucro. */}
                      <span
                        className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                          ehZero(lucroDoDia)
                            ? "bg-[var(--text-2-soft)] text-[var(--text-2)]"
                            : lucroDoDia > 0
                              ? "bg-[var(--green-soft)] text-[var(--green)]"
                              : "bg-[var(--red-soft)] text-[var(--red)]"
                        }`}
                      >
                        {formatarValorComSinal(dia.lucro)}
                      </span>
                    </button>
                  </h2>

                  {/* Recolhido, o dia sai do DOM em vez de só se esconder: é o
                      que mantém leve um mês de 2.452 apostas. */}
                  {aberto && (
                    <div id={idApostas} className="space-y-2">
                      {dia.apostas.map((bet) => {
                        const isGreen = bet.resultado === "GREEN";
                        const isRed = bet.resultado === "RED";
                        const isVoid = bet.resultado === "VOID";

                        return (
                          // Botão comum, com entrada só de opacidade e por CSS.
                          // Era um motion.button com entrada em escala, e o
                          // framer deixa `transform` no style do elemento:
                          // estilo inline ganha de classe, e o
                          // hover:-translate-y-0.5 nunca acontecia. Sem framer
                          // aqui a linha também sai mais barata, e há milhares
                          // delas num mês.
                          //
                          // `content-visibility: auto` deixa o navegador pular o
                          // layout do cartão fora da tela. Com Abril26 inteiro
                          // aberto (2.452 cartões), Expandir tudo caiu de 517
                          // para 194 ms e cada troca de filtro de ~600 para
                          // ~325 ms. O tamanho reservado é a caixa de conteúdo
                          // medida, e o `auto` troca pelo tamanho real assim
                          // que o cartão é desenhado uma vez.
                          //
                          // No desktop são 87 px. No celular são 10rem = 150,
                          // e não os 128 de antes da #605: ali a tip já ganhava
                          // linha própria, e agora o NOME da partida também
                          // pode ganhar uma segunda. Medido a 375px com o
                          // `content-visibility` forçado a `visible`, a maior
                          // caixa de conteúdo é 148,7 px — o cartão em que as
                          // duas coisas acontecem ao mesmo tempo. O teto é
                          // fechado porque o nome tem `line-clamp-2`: sem ele
                          // um nome de 76 caracteres levava o cartão a mais do
                          // que o dobro do vizinho, e a reserva não tem teto
                          // nenhum para perseguir.
                          <button
                            key={bet.id}
                            type="button"
                            onClick={() => setSelectedBet(bet)}
                            aria-label={T.linha.aria({
                              partida: bet.partida || F.campoVazio.partida,
                              tip: bet.tip || F.campoVazio.tip,
                            })}
                            className="w-full text-left bg-[var(--bg-card)] border border-tinta/[0.07] rounded-xl overflow-hidden shadow-sm focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer hover:-translate-y-0.5 hover:shadow-card active:translate-y-0 transition-[transform,box-shadow] duration-150 grid grid-cols-[5px_1fr] group animate-aparecer [content-visibility:auto] [contain-intrinsic-size:auto_5.8rem] max-sm:[contain-intrinsic-size:auto_10rem]"
                          >
                            <div
                              className={
                                isGreen
                                  ? "bg-[var(--green)]"
                                  : isRed
                                    ? "bg-[var(--red)]"
                                    : isVoid
                                      ? "bg-[var(--text-3)]"
                                      : "bg-[var(--amber)]"
                              }
                            />

                            <div className="p-3.5 sm:p-4 space-y-2 min-w-0">
                              {/* Linha 1 — esporte, partida e casa.
                                        O `truncate` só vale de `sm:` para cima.
                                        Abaixo disso o nome da partida quebra em
                                        mais de uma linha, porque ali ele perde:
                                        a linha tem 312px a 375px, o nome fica
                                        com 126 a 179 e o mais longo do feed
                                        pede 239. Medidos em produção a
                                        24/12/2026, 21 dos 162 cartões saíam
                                        cortados. O corte só desaparece entre
                                        467 e 476px — daí `sm:`, que é o degrau
                                        existente logo acima disso. */}
                              <div className="flex flex-wrap items-center max-sm:items-start gap-x-2.5 gap-y-1.5">
                                <SportBadge idioma={idioma} sport={bet.esporte} />
                                <span className="text-[13.5px] font-bold text-[var(--text)] tracking-tight group-hover:text-[var(--accent)] transition-colors min-w-0 flex-1 break-words max-sm:line-clamp-2 sm:truncate">
                                  {bet.partida || F.campoVazio.partida}
                                </span>
                                <BookieBadge idioma={idioma} bookie={bet.casa} />
                              </div>

                              {/* Linha 2 — odd, valor, status e lucro sempre visíveis */}
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1.5 border-t border-tinta/[0.04]">
                                {/* No mobile a tip ocupa a linha inteira; a
                                        partir de sm divide espaço com o resto. */}
                                <span className="text-xs text-[var(--text-2)] font-medium w-full sm:w-auto sm:min-w-0 sm:flex-1 truncate">
                                  {bet.tip || F.campoVazio.tip}
                                </span>

                                {bet.tipster && (
                                  <span className="text-[10px] text-[var(--text-3)] px-1.5 py-0.5 bg-[var(--bg)] rounded shrink-0">
                                    {bet.tipster}
                                  </span>
                                )}

                                <span className="text-xs font-mono font-bold text-[var(--text)] bg-[var(--bg)] px-2 py-0.5 rounded border border-tinta/[0.04] shrink-0">
                                  {T.linha.odd(formatarOddExata(bet.odd, idioma))}
                                </span>

                                <span className="text-xs font-mono text-[var(--text-2)] shrink-0">
                                  {formatarValor(bet.valor)}
                                </span>

                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider shrink-0 ${
                                    isGreen
                                      ? "bg-[var(--green-soft)] text-[var(--green)]"
                                      : isRed
                                        ? "bg-[var(--red-soft)] text-[var(--red)]"
                                        : isVoid
                                          ? "bg-[var(--text-2-soft)] text-[var(--text-2)]"
                                          : "bg-[var(--amber-soft)] text-[var(--amber)]"
                                  }`}
                                >
                                  {bet.resultado}
                                </span>

                                <span
                                  className={`font-mono text-xs font-bold shrink-0 ${
                                    // Do valor IMPRESSO, não do resultado: "0.00u" saía
                                    // verde pelo `isGreen` (#262).
                                    bet.resultado === "PENDENTE" || isVoid
                                      ? "text-[var(--text-3)]"
                                      : corDoValor(naEscalaDaTela(bet.lucro))
                                  }`}
                                >
                                  {bet.resultado === "PENDENTE" || isVoid
                                    ? T.linha.semLucro
                                    : formatarValorComSinal(bet.lucro)}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        ) : (
          <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto animate-entrada">
              <table className="w-full text-left text-xs">
                <caption className="sr-only">{T.tabela.legenda(trecho)}</caption>
                <thead className="bg-[var(--bg-soft)] border-b border-tinta/[0.06] text-[var(--text-3)] uppercase tracking-wider text-[10px] font-bold">
                  <tr>
                    <th scope="col" className="py-3 px-4">
                      {T.tabela.data}
                    </th>
                    <th scope="col" className="py-3 px-3">
                      {T.tabela.esporte}
                    </th>
                    <th scope="col" className="py-3 px-4">
                      {T.tabela.partida}
                    </th>
                    <th scope="col" className="py-3 px-3">
                      {T.tabela.casa}
                    </th>
                    <th scope="col" className="py-3 px-3 text-right">
                      {T.tabela.odd}
                    </th>
                    <th scope="col" className="py-3 px-3 text-right">
                      {T.tabela.valor}
                    </th>
                    <th scope="col" className="py-3 px-3 text-center">
                      {T.tabela.status}
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      {T.tabela.lucro}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tinta/[0.05]">
                  {betsVisiveis.map((bet) => {
                    const isGreen = bet.resultado === "GREEN";
                    const isRed = bet.resultado === "RED";
                    const isVoid = bet.resultado === "VOID";
                    return (
                      <tr
                        key={bet.id}
                        onClick={() => setSelectedBet(bet)}
                        className="hover:bg-[var(--bg-soft)] cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono text-[11px] text-[var(--text-2)] whitespace-nowrap">
                          {F.dataPorExtenso(bet.data)}
                        </td>
                        <td className="py-2.5 px-3">
                          <SportBadge idioma={idioma} sport={bet.esporte} />
                        </td>
                        <td className="py-2.5 px-4 max-w-xs">
                          {/* A linha inteira abre o detalhe no clique, mas <tr>
                                não recebe foco: pelo teclado a tabela não abria
                                nada. O botão no nome da partida é esse caminho. */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBet(bet);
                            }}
                            className="block max-w-full text-left font-bold text-[var(--text)] truncate hover:text-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
                          >
                            {bet.partida || F.campoVazio.partida}
                          </button>
                          <div className="text-[11px] text-[var(--text-2)] truncate">
                            {bet.tip || F.campoVazio.tip}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <BookieBadge idioma={idioma} bookie={bet.casa} />
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-right text-[var(--text)]">
                          {formatarOddExata(bet.odd, idioma)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-right text-[var(--text-2)] whitespace-nowrap">
                          {formatarValor(bet.valor)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${
                              isGreen
                                ? "bg-[var(--green-soft)] text-[var(--green)]"
                                : isRed
                                  ? "bg-[var(--red-soft)] text-[var(--red)]"
                                  : isVoid
                                    ? "bg-[var(--text-2-soft)] text-[var(--text-2)]"
                                    : "bg-[var(--amber-soft)] text-[var(--amber)]"
                            }`}
                          >
                            {bet.resultado}
                          </span>
                        </td>
                        <td
                          className={`py-2.5 px-4 font-mono font-bold text-right whitespace-nowrap ${
                            // Do valor IMPRESSO, não do resultado (#262). Aqui o selo fica
                            // em outro `<td>`, então a varredura da suíte não alcança este
                            // sítio — o modo tabela não é o padrão. Lacuna na #373.
                            bet.resultado === "PENDENTE" || isVoid
                              ? "text-[var(--text-3)]"
                              : corDoValor(naEscalaDaTela(bet.lucro))
                          }`}
                        >
                          {bet.resultado === "PENDENTE" || isVoid
                            ? T.linha.semLucro
                            : formatarValorComSinal(bet.lucro)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {viewMode === "table" && restantes > 0 && (
          <div className="mt-5 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setVisiveis((v) => v + APOSTAS_POR_BLOCO)}
              className="px-6 py-2.5 bg-[var(--accent)] text-[var(--sobre-cor)] text-sm font-bold rounded-full hover:bg-[var(--accent-hover)] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-all"
            >
              {T.mais.rotulo(Math.min(restantes, APOSTAS_POR_BLOCO))}
            </button>
            <p className="text-[11px] text-[var(--text-3)]">
              {T.mais.quantos({
                exibindo: formatarInteiro(betsVisiveis.length, idioma),
                total: formatarInteiro(filteredBets.length, idioma),
              })}
            </p>
          </div>
        )}
      </div>

      <div className="mt-8">
        <SecaoTelegram idioma={idioma} />
      </div>

      {/* Sem AnimatePresence: o diálogo desmonta direto, e o porquê está em
          Dialogo.tsx — animar a saída deixava o véu preso no DOM engolindo
          clique, três vezes neste projeto. */}
      {selectedBet && (
        <DetalheAposta
          bet={selectedBet}
          onFechar={fecharDetalhe}
          onCopiar={handleCopyBet}
          copiado={copied}
          naEscalaDaTela={naEscalaDaTela}
          formatarValor={formatarValor}
          formatarValorComSinal={formatarValorComSinal}
        />
      )}
    </div>
  );
}
