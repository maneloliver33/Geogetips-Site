/**
 * ARQUIVO GERADO — não edite aqui.
 *
 * Sai de src/lib/{stats,dias,linhas,constants,date,format,texto}.ts via scripts/gerar-apps-script.mjs.
 * Rode `npm run gerar:contas` depois de mudar a origem. Editar este arquivo
 * faz o painel divergir do site, que é exatamente o que ele existe para
 * impedir.
 */

var Contas = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // contas.ts
  var contas_exports = {};
  __export(contas_exports, {
    VALOR_UNIDADE: () => VALOR_UNIDADE,
    abaDoMesAtual: () => abaDoMesAtual,
    agruparPorDia: () => agruparPorDia,
    calcularRoi: () => calcularRoi,
    computeStatsFromBets: () => computeStatsFromBets,
    ehZero: () => ehZero,
    formatarPorcentagem: () => formatarPorcentagem,
    formatarTaxa: () => formatarTaxa,
    formatarUnidades: () => formatarUnidades,
    formatarUnidadesSimples: () => formatarUnidadesSimples,
    inicioDeHoje: () => inicioDeHoje,
    linhasParaBets: () => linhasParaBets,
    localizarCabecalho: () => localizarCabecalho,
    mapaDeCabecalho: () => mapaDeCabecalho,
    mediaDeOdd: () => mediaDeOdd,
    normalizarTexto: () => normalizarTexto,
    ordemDaAba: () => ordemDaAba,
    paraISO: () => paraISO,
    parseCurrency: () => parseCurrency,
    parseDateTimestamp: () => parseDateTimestamp,
    parseOdd: () => parseOdd,
    parseResultado: () => parseResultado,
    parseUnidades: () => parseUnidades,
    reaisParaUnidades: () => reaisParaUnidades,
    taxaDeAcerto: () => taxaDeAcerto,
    timestampDoISO: () => timestampDoISO
  });

  // src/lib/constants.ts
  var VALOR_UNIDADE = 100;
  var MESES = [
    "Janeiro",
    "Fevereiro",
    "Mar\xE7o",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro"
  ];
  var FUSO_DO_GRUPO = "America/Sao_Paulo";
  function mesEAnoDoGrupo(ref) {
    var _a, _b;
    const partes = new Intl.DateTimeFormat("en-US", {
      timeZone: FUSO_DO_GRUPO,
      year: "numeric",
      month: "numeric"
    }).formatToParts(ref);
    return {
      mes: Number((_a = partes.find((p) => p.type === "month")) == null ? void 0 : _a.value) - 1,
      ano: Number((_b = partes.find((p) => p.type === "year")) == null ? void 0 : _b.value)
    };
  }
  function abaDoMesAtual(ref = /* @__PURE__ */ new Date()) {
    const { mes, ano } = mesEAnoDoGrupo(ref);
    return `${MESES[mes]}${String(ano).slice(-2)}`;
  }
  var ID_DA_PLANILHA = "1wIUWUDb4EjV2BfXZgIpYqOwxtjUEpkS46glw0nwdFEc";
  var PLANILHA_URL = `https://docs.google.com/spreadsheets/d/${ID_DA_PLANILHA}/edit?usp=sharing`;
  function ordemDaAba(nome) {
    const m = nome.trim().match(/^([A-Za-zÀ-ÿ]+)(\d{2})$/);
    if (!m) return 0;
    const idx = MESES.findIndex((mes) => mes.toLowerCase() === m[1].toLowerCase());
    if (idx < 0) return 0;
    return (2e3 + parseInt(m[2], 10)) * 100 + idx + 1;
  }
  function reaisParaUnidades(valor) {
    return parseFloat((valor / VALOR_UNIDADE).toFixed(2));
  }
  var SITE_URL_PADRAO = "https://geogetips.com";
  function enderecoDoSite(bruto) {
    const valor = (bruto != null ? bruto : "").trim();
    if (!valor) return SITE_URL_PADRAO;
    if (!/^https?:\/\//i.test(valor)) {
      throw new Error(
        `NEXT_PUBLIC_SITE_URL precisa come\xE7ar com https:// \u2014 veio "${valor}". Sem esquema, o layout raiz lan\xE7a \`Invalid URL\` e o build de produ\xE7\xE3o n\xE3o termina.`
      );
    }
    try {
      new URL(valor);
    } catch {
      throw new Error(`NEXT_PUBLIC_SITE_URL n\xE3o \xE9 um endere\xE7o v\xE1lido \u2014 veio "${valor}".`);
    }
    return valor.replace(/\/+$/, "");
  }
  var SITE_URL = enderecoDoSite("");

  // src/lib/padroes.ts
  var SEM_DATA = "\u2014";
  var ESPORTE_PADRAO = "Futebol";
  var OUTROS_ESPORTES = "Outros";

  // src/lib/date.ts
  function parseDateTimestamp(dateStr) {
    if (!dateStr || dateStr === SEM_DATA) return 0;
    const parts = dateStr.split("/");
    if (parts.length !== 3) return 0;
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(year)) return 0;
    return Date.UTC(year, month, day);
  }
  function paraISO(dateStr) {
    if (!dateStr || dateStr === SEM_DATA) return "";
    const [d, m, a] = dateStr.split("/");
    if (!d || !m || !a) return "";
    return `${a}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  function timestampDoISO(iso) {
    if (!iso) return 0;
    const [a, m, d] = iso.split("-").map((n) => parseInt(n, 10));
    if (!a || !m || !d) return 0;
    return Date.UTC(a, m - 1, d);
  }
  function inicioDeHoje(ref = /* @__PURE__ */ new Date()) {
    const partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(ref);
    const [ano, mes, dia] = partes.split("-").map((n) => Number.parseInt(n, 10));
    return Date.UTC(ano, mes - 1, dia);
  }

  // src/lib/texto.ts
  function normalizarTexto(valor) {
    return Array.from(valor.toLowerCase().normalize("NFD")).filter((c) => {
      var _a;
      const cp = (_a = c.codePointAt(0)) != null ? _a : 0;
      return cp < 768 || cp > 879;
    }).join("").trim();
  }
  function chaveDeCasa(nome) {
    return normalizarTexto(nome).replace(/\s+/g, "");
  }

  // src/lib/stats.ts
  function identidadeDosAdms(bets) {
    const nomeDoId = /* @__PURE__ */ new Map();
    const idsDoNome = /* @__PURE__ */ new Map();
    bets.forEach((b) => {
      var _a;
      const id = b.admId;
      if (!id) return;
      const ts = parseDateTimestamp(b.data);
      if (!b.tipster) return;
      const atual = nomeDoId.get(id);
      if (!atual || ts > atual.ts) nomeDoId.set(id, { nome: b.tipster, ts });
      const ids = (_a = idsDoNome.get(b.tipster)) != null ? _a : /* @__PURE__ */ new Set();
      ids.add(id);
      idsDoNome.set(b.tipster, ids);
    });
    const idDoNome = /* @__PURE__ */ new Map();
    Array.from(idsDoNome.entries()).forEach(([nome, ids]) => {
      if (ids.size === 1) idDoNome.set(nome, Array.from(ids)[0]);
    });
    return {
      chave: (b) => b.admId || idDoNome.get(b.tipster) || b.tipster,
      nome: (chave) => {
        var _a, _b;
        return (_b = (_a = nomeDoId.get(chave)) == null ? void 0 : _a.nome) != null ? _b : chave;
      }
    };
  }
  function grafiasDasCasas(bets) {
    const porChave = /* @__PURE__ */ new Map();
    bets.forEach((b) => {
      var _a, _b;
      const chave = chaveDeCasa(b.casa);
      if (!chave) return;
      const grafias = (_a = porChave.get(chave)) != null ? _a : /* @__PURE__ */ new Map();
      grafias.set(b.casa, ((_b = grafias.get(b.casa)) != null ? _b : 0) + 1);
      porChave.set(chave, grafias);
    });
    const escolhida = /* @__PURE__ */ new Map();
    porChave.forEach((grafias, chave) => {
      const [melhor] = Array.from(grafias.entries()).sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR")
      )[0];
      escolhida.set(chave, melhor);
    });
    return {
      /** Casa vazia volta vazia, e casa de uma grafia só volta como veio. */
      nome: (casa) => {
        var _a;
        return (_a = escolhida.get(chaveDeCasa(casa))) != null ? _a : casa;
      }
    };
  }
  function taxaDeAcerto(greens, reds) {
    const finalizadas = greens + reds;
    if (finalizadas === 0) return 0;
    return parseFloat((greens / finalizadas * 100).toFixed(1));
  }
  function ehResolvida(b) {
    if (b.resultado === "GREEN" || b.resultado === "RED") return true;
    return b.resultado === "PENDENTE" && b.lucro !== 0;
  }
  function calcularRoi(bets) {
    const investido = bets.reduce((acc, b) => acc + (ehResolvida(b) ? b.valor : 0), 0);
    if (investido === 0) return 0;
    const lucro = bets.reduce((acc, b) => acc + b.lucro, 0);
    return parseFloat((lucro / investido * 100).toFixed(2));
  }
  function mediaDeOdd(bets) {
    if (bets.length === 0) return 0;
    const soma = bets.reduce((acc, b) => acc + b.odd, 0);
    return parseFloat((soma / bets.length).toFixed(2));
  }
  function somar(mapa, chave, b) {
    const a = mapa.get(chave) || {
      apostas: 0,
      greens: 0,
      reds: 0,
      lucro: 0,
      apostado: 0
    };
    a.apostas += 1;
    a.lucro += b.lucro;
    if (ehResolvida(b)) a.apostado += b.valor;
    if (b.resultado === "GREEN") a.greens += 1;
    if (b.resultado === "RED") a.reds += 1;
    mapa.set(chave, a);
  }
  function recortes(mapa) {
    return Array.from(mapa.entries()).map(([nome, a]) => ({
      nome,
      apostas: a.apostas,
      taxaAcerto: taxaDeAcerto(a.greens, a.reds),
      lucro: parseFloat(a.lucro.toFixed(2)),
      roi: a.apostado > 0 ? parseFloat((a.lucro / a.apostado * 100).toFixed(2)) : 0
    })).sort((x, y) => y.apostas - x.apostas);
  }
  function computeStatsFromBets(bets) {
    const totalBets = bets.length;
    const greenBets = bets.filter((b) => b.resultado === "GREEN");
    const redBets = bets.filter((b) => b.resultado === "RED");
    const greens = greenBets.length;
    const reds = redBets.length;
    const pendings = bets.filter((b) => b.resultado === "PENDENTE").length;
    const voids = bets.filter((b) => b.resultado === "VOID").length;
    const totalLucro = bets.reduce((acc, b) => acc + b.lucro, 0);
    const totalApostado = bets.reduce((acc, b) => acc + (ehResolvida(b) ? b.valor : 0), 0);
    const lucros = bets.filter((b) => b.resultado === "GREEN" || b.resultado === "RED").map((b) => b.lucro);
    const maiorGreen = lucros.length > 0 ? Math.max(...lucros, 0) : 0;
    const maiorRed = lucros.length > 0 ? Math.min(...lucros, 0) : 0;
    const adms = identidadeDosAdms(bets);
    const grafia = grafiasDasCasas(bets);
    const tipsterMap = /* @__PURE__ */ new Map();
    bets.forEach((b) => {
      const chave = adms.chave(b);
      const t = tipsterMap.get(chave) || {
        esportes: /* @__PURE__ */ new Set(),
        greens: 0,
        reds: 0,
        voids: 0,
        pendentes: 0,
        total: 0,
        lucro: 0,
        apostado: 0,
        somaOdds: 0,
        finalizadas: 0,
        porCasa: /* @__PURE__ */ new Map(),
        porEsporte: /* @__PURE__ */ new Map()
      };
      somar(t.porCasa, grafia.nome(b.casa), b);
      somar(t.porEsporte, b.esporte || OUTROS_ESPORTES, b);
      t.total += 1;
      t.lucro += b.lucro;
      if (b.esporte) t.esportes.add(b.esporte);
      if (b.resultado === "GREEN") t.greens += 1;
      if (b.resultado === "RED") t.reds += 1;
      if (b.resultado === "VOID") t.voids += 1;
      if (b.resultado === "PENDENTE") t.pendentes += 1;
      if (b.resultado === "GREEN" || b.resultado === "RED") {
        t.somaOdds += b.odd;
        t.finalizadas += 1;
      }
      if (ehResolvida(b)) t.apostado += b.valor;
      tipsterMap.set(chave, t);
    });
    const tipsters = Array.from(tipsterMap.entries()).map(([chave, d]) => ({
      nome: adms.nome(chave),
      esportes: Array.from(d.esportes),
      taxaAcerto: taxaDeAcerto(d.greens, d.reds),
      totalApostas: d.total,
      lucroUnidades: reaisParaUnidades(d.lucro),
      oddMedia: d.finalizadas > 0 ? parseFloat((d.somaOdds / d.finalizadas).toFixed(2)) : 0,
      greens: d.greens,
      reds: d.reds,
      voids: d.voids,
      pendentes: d.pendentes,
      roi: d.apostado > 0 ? parseFloat((d.lucro / d.apostado * 100).toFixed(2)) : 0,
      porCasa: recortes(d.porCasa),
      porEsporte: recortes(d.porEsporte)
    })).sort((a, b) => b.lucroUnidades - a.lucroUnidades);
    const sportMap = /* @__PURE__ */ new Map();
    bets.forEach((b) => {
      let cleanSport = (b.esporte || OUTROS_ESPORTES).trim() || OUTROS_ESPORTES;
      cleanSport = cleanSport.charAt(0).toUpperCase() + cleanSport.slice(1);
      const s = sportMap.get(cleanSport) || {
        total: 0,
        greens: 0,
        reds: 0,
        lucro: 0,
        apostado: 0
      };
      s.total += 1;
      s.lucro += b.lucro;
      if (b.resultado === "GREEN") s.greens += 1;
      if (b.resultado === "RED") s.reds += 1;
      if (ehResolvida(b)) s.apostado += b.valor;
      sportMap.set(cleanSport, s);
    });
    const sports = Array.from(sportMap.entries()).map(([esporte, d]) => {
      let icone = "soccer";
      const lower = esporte.toLowerCase();
      if (lower.includes("nba") || lower.includes("basquete")) icone = "basketball";
      else if (lower.includes("t\xEAnis") || lower.includes("tenis")) icone = "tennis";
      return {
        esporte,
        icone,
        apostas: d.total,
        taxaAcerto: taxaDeAcerto(d.greens, d.reds),
        lucro: parseFloat(d.lucro.toFixed(2)),
        roi: d.apostado > 0 ? parseFloat((d.lucro / d.apostado * 100).toFixed(2)) : 0
      };
    }).sort((a, b) => b.apostas - a.apostas);
    const bookieMap = /* @__PURE__ */ new Map();
    bets.forEach((b) => {
      if (!b.casa) return;
      const nome = grafia.nome(b.casa);
      const c = bookieMap.get(nome) || { apostas: 0, lucro: 0, apostado: 0 };
      c.apostas += 1;
      c.lucro += b.lucro;
      if (ehResolvida(b)) c.apostado += b.valor;
      bookieMap.set(nome, c);
    });
    const maxBookie = Math.max(...Array.from(bookieMap.values()).map((c) => c.apostas), 1);
    const bookies = Array.from(bookieMap.entries()).map(([casa, c]) => ({
      casa,
      apostas: c.apostas,
      percentual: Math.round(c.apostas / maxBookie * 100),
      lucro: parseFloat(c.lucro.toFixed(2)),
      apostado: parseFloat(c.apostado.toFixed(2)),
      roi: c.apostado > 0 ? parseFloat((c.lucro / c.apostado * 100).toFixed(2)) : 0
    })).sort((a, b) => b.apostas - a.apostas);
    return {
      totalBets,
      greens,
      reds,
      pendings,
      voids,
      totalLucro: parseFloat(totalLucro.toFixed(2)),
      totalUnidades: reaisParaUnidades(totalLucro),
      totalApostado: parseFloat(totalApostado.toFixed(2)),
      taxaAcerto: taxaDeAcerto(greens, reds),
      roi: calcularRoi(bets),
      maiorGreen: parseFloat(maiorGreen.toFixed(2)),
      maiorRed: parseFloat(maiorRed.toFixed(2)),
      // Odds reais — antes eram três literais escritos no JSX da página de estatísticas
      somaOdds: parseFloat(bets.reduce((acc, b) => acc + b.odd, 0).toFixed(2)),
      oddMediaGeral: mediaDeOdd(bets),
      oddMediaGreen: mediaDeOdd(greenBets),
      oddMediaRed: mediaDeOdd(redBets),
      tipsters,
      sports,
      bookies
    };
  }

  // src/lib/dias.ts
  function agruparPorDia(apostas, ref = /* @__PURE__ */ new Date()) {
    const porData = /* @__PURE__ */ new Map();
    for (const aposta of apostas) {
      const lista = porData.get(aposta.data);
      if (lista) lista.push(aposta);
      else porData.set(aposta.data, [aposta]);
    }
    const hoje = inicioDeHoje(ref);
    const passado = [];
    const futuro = [];
    for (const [data, doDia] of porData) {
      const dia = {
        data,
        apostas: doDia,
        lucro: doDia.reduce((acc, a) => acc + a.lucro, 0)
      };
      const ts = parseDateTimestamp(data);
      if (ts > hoje) futuro.push({ dia, ts });
      else passado.push(dia);
    }
    futuro.sort((a, b) => a.ts - b.ts);
    return [...passado, ...futuro.map((f) => f.dia)];
  }

  // src/lib/linhas.ts
  var MAPA_PADRAO = {
    data: 0,
    esporte: 1,
    tipster: 2,
    partida: 3,
    tip: 4,
    casa: 5,
    valor: 6,
    odd: 7,
    resultado: 8,
    lucro: 9,
    id: 10,
    unidades: -1,
    link: -1,
    admId: -1
  };
  var NOMES = {
    data: ["data"],
    esporte: ["esporte"],
    tipster: ["adm", "tipster"],
    partida: ["partida"],
    tip: ["tip"],
    casa: ["casa"],
    valor: ["valor"],
    unidades: ["stake_u", "unidades", "stake"],
    odd: ["odd"],
    resultado: ["resultado"],
    lucro: ["lucro_u", "lucro/perda", "lucro"],
    id: ["msg_id", "record_id", "id"],
    link: ["link"],
    admId: ["adm_id"]
  };
  var OBRIGATORIOS = [
    "data",
    "esporte",
    "tipster",
    "partida",
    "tip",
    "casa",
    "odd",
    "resultado"
  ];
  var COLUNAS_ESPERADAS = OBRIGATORIOS.map(
    (campo) => NOMES[campo][0].toUpperCase()
  );
  var COLUNAS_DE_STAKE = [
    NOMES.unidades[0].toUpperCase(),
    NOMES.valor[0].toUpperCase()
  ];
  function normalizar(texto) {
    return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
  }
  function mapaDeCabecalho(linha) {
    const indices = /* @__PURE__ */ new Map();
    linha.forEach((celula, i) => {
      const nome = normalizar(celula || "");
      if (nome && !indices.has(nome)) indices.set(nome, i);
    });
    const achar = (campo) => {
      for (const nome of NOMES[campo]) {
        const i = indices.get(nome);
        if (i !== void 0) return i;
      }
      return -1;
    };
    const mapa = {
      data: achar("data"),
      esporte: achar("esporte"),
      tipster: achar("tipster"),
      partida: achar("partida"),
      tip: achar("tip"),
      casa: achar("casa"),
      odd: achar("odd"),
      resultado: achar("resultado"),
      valor: achar("valor"),
      unidades: achar("unidades"),
      lucro: achar("lucro"),
      id: achar("id"),
      link: achar("link"),
      admId: achar("admId")
    };
    if (OBRIGATORIOS.some((campo) => mapa[campo] < 0)) return null;
    if (mapa.valor < 0 && mapa.unidades < 0) return null;
    return mapa;
  }
  function localizarCabecalho(linhas, limite = 10) {
    const ate = Math.min(limite, linhas.length);
    for (let i = 0; i < ate; i++) {
      const mapa = mapaDeCabecalho(linhas[i]);
      if (mapa) return { mapa, primeiraLinha: i + 1 };
    }
    return null;
  }
  function parseCurrency(str) {
    if (!str) return 0;
    const cleaned = str.replace(/R\$/g, "").replace(/\s+/g, "").replace(/\./g, "").replace(",", ".");
    const num = parseFloat(cleaned);
    return Number.isNaN(num) ? 0 : num;
  }
  function parseUnidades(str) {
    if (!str) return 0;
    const limpo = str.replace(/[^\d,.-]/g, "");
    const normalizado = limpo.includes(",") && limpo.includes(".") ? limpo.replace(/\./g, "").replace(",", ".") : limpo.replace(",", ".");
    const num = parseFloat(normalizado);
    return Number.isNaN(num) ? 0 : num;
  }
  var LINK_PERMITIDO = /^https:\/\/[^\s"'<>`\\]+$/i;
  function linkSeguro(bruto) {
    const limpo = bruto.trim();
    return LINK_PERMITIDO.test(limpo) ? limpo : "";
  }
  function parseOdd(str) {
    if (!str) return 1;
    const num = parseFloat(str.replace(",", ".").trim());
    return Number.isNaN(num) ? 1 : num;
  }
  var PALAVRAS_DE_VOID = ["VOID", "ANULAD", "CANCELAD", "REEMBOLS", "DEVOLVID"];
  var PALAVRAS_DE_GREEN = ["GREEN", "WIN", "WON", "GANH"];
  var PALAVRAS_DE_RED = ["RED", "LOSS", "LOST", "PERD"];
  var contemUma = (r, palavras) => palavras.some((palavra) => r.includes(palavra));
  function parseResultado(raw) {
    const r = raw.toUpperCase();
    if (contemUma(r, PALAVRAS_DE_VOID)) return "VOID";
    if (r.includes("HALF")) return contemUma(r, PALAVRAS_DE_GREEN) ? "GREEN" : "RED";
    if (contemUma(r, PALAVRAS_DE_GREEN)) return "GREEN";
    if (contemUma(r, PALAVRAS_DE_RED)) return "RED";
    return "PENDENTE";
  }
  function linhasParaBets(tab, rows, mapa = MAPA_PADRAO) {
    const bets = [];
    const emUnidades = mapa.unidades >= 0;
    rows.forEach((row, index) => {
      const cel = (coluna) => coluna < 0 ? "" : (row[coluna] || "").trim();
      const dataStr = cel(mapa.data);
      const partida = cel(mapa.partida);
      if (!dataStr && !partida) return;
      const odd = parseOdd(cel(mapa.odd));
      const resultado = parseResultado(cel(mapa.resultado) || "PENDENTE");
      const valor = emUnidades ? parseUnidades(cel(mapa.unidades)) * VALOR_UNIDADE : parseCurrency(cel(mapa.valor));
      const lucroRaw = cel(mapa.lucro);
      const lucroDeclarado = emUnidades ? parseUnidades(lucroRaw) * VALOR_UNIDADE : parseCurrency(lucroRaw);
      let lucro = 0;
      if (resultado === "VOID") {
        lucro = 0;
      } else if (lucroRaw) {
        lucro = lucroDeclarado;
      } else if (resultado === "GREEN") {
        lucro = valor * (odd - 1);
      } else if (resultado === "RED") {
        lucro = -valor;
      }
      const link = linkSeguro(cel(mapa.link));
      const admId = cel(mapa.admId);
      bets.push({
        id: cel(mapa.id) || `${tab}-${index + 4}`,
        data: dataStr || SEM_DATA,
        esporte: cel(mapa.esporte) || ESPORTE_PADRAO,
        // Célula vazia chega **vazia** (#226): quem nomeia o que falta é a tela,
        // pelo `CAMPO_VAZIO` de `src/texto/forma.ts`, e não este arquivo. Antes
        // daqui saíam "Geral", "Aposta Registrada", "Aposta" e "Sem Casa", e as
        // quatro iam à tela em português num site inglês.
        //
        // Esvaziar é mais seguro que traduzir, e não é questão de gosto: a
        // comparação que esconde o selo do adm vive num componente de cliente
        // (`bets/page.tsx` é "use client"), então a constante viaja no bundle do
        // navegador enquanto a aposta chega do servidor a cada 60 s. Trocar o
        // valor faria, por uma janela de deploy, dado novo encontrar constante
        // velha — e o selo apareceria em toda aposta sem adm, sem erro nenhum.
        // Com o campo vazio, `bet.tipster && …` já é falso: o código **antigo**
        // acerta com o dado novo.
        tipster: cel(mapa.tipster),
        partida,
        tip: cel(mapa.tip),
        casa: cel(mapa.casa),
        // Três casas: a planilha tem odds como 2,625, e duas as mostravam
        // "2,63" no feed, no detalhe e no CSV. A tela escreve a terceira só
        // quando ela existe (`formatarOddExata`).
        odd: parseFloat(odd.toFixed(3)),
        valor: parseFloat(valor.toFixed(2)),
        unidades: reaisParaUnidades(valor),
        resultado,
        lucro: parseFloat(lucro.toFixed(2)),
        ...link ? { link } : {},
        ...admId ? { admId } : {}
      });
    });
    return ordenarApostas(bets);
  }
  function ordenarApostas(bets, ref = /* @__PURE__ */ new Date()) {
    const hoje = inicioDeHoje(ref);
    return bets.map((bet, posicao) => {
      const ts = parseDateTimestamp(bet.data);
      return {
        bet,
        posicao,
        ts,
        longoPrazo: bet.resultado === "PENDENTE" && ts > hoje
      };
    }).sort((a, b) => {
      if (a.longoPrazo !== b.longoPrazo) return a.longoPrazo ? 1 : -1;
      if (a.longoPrazo) return a.ts - b.ts || a.posicao - b.posicao;
      return b.ts - a.ts || b.posicao - a.posicao;
    }).map((x) => x.bet);
  }

  // src/lib/format.ts
  var LOCALE_DOS_NUMEROS = "pt-BR";
  var DECIMAL = 1.1.toLocaleString(LOCALE_DOS_NUMEROS).replace(/\d/g, "");
  var FORMATO_ROI = {
    signDisplay: "exceptZero",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  };
  var FORMATO_TAXA = {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  };
  var PORCENTAGEM = new Intl.NumberFormat(LOCALE_DOS_NUMEROS, FORMATO_ROI);
  function formatarPorcentagem(valor) {
    return `${PORCENTAGEM.format(valor)}%`;
  }
  var TAXA = new Intl.NumberFormat(LOCALE_DOS_NUMEROS, FORMATO_TAXA);
  function formatarTaxa(valor) {
    return `${TAXA.format(valor)}%`;
  }
  function formatarDecimal(valor, casas = 2) {
    return valor.toFixed(casas).replace(".", DECIMAL);
  }
  function ehZero(valor, casas = 2) {
    return Math.abs(valor) < 0.5 * 10 ** -casas;
  }
  var INTEIRO = new Intl.NumberFormat(LOCALE_DOS_NUMEROS, { maximumFractionDigits: 0 });
  function formatarUnidades(unidades) {
    const tamanho = formatarDecimal(Math.abs(unidades), 2);
    if (ehZero(unidades)) return `${tamanho}u`;
    return `${unidades > 0 ? "+" : "-"}${tamanho}u`;
  }
  function formatarUnidadesSimples(unidades) {
    const tamanho = formatarDecimal(Math.abs(unidades), 2);
    if (ehZero(unidades) || unidades > 0) return `${tamanho}u`;
    return `-${tamanho}u`;
  }
  return __toCommonJS(contas_exports);
})();
