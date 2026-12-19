import { idiomaDaRota } from "@/lib/metadados";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Minus,
  FileSpreadsheet,
  Target,
  Landmark,
  BarChart3,
  Bot,
} from "lucide-react";
import { caminho } from "@/lib/caminhos";
import { getBetsFromTab, USANDO_MOCK } from "@/lib/sheets";
import { computeStatsFromBets, type BetStats } from "@/lib/stats";
import { MOCK_BETS } from "@/lib/data";
import { type PeriodoDoHistorico, periodoDoHistorico } from "@/lib/periodo";
import { ABA_TODOS } from "@/lib/constants";
import {
  corDoValor,
  ehZero,
  formatarInteiro,
  formatarPorcentagem,
  formatarUnidades,
  formatarDecimal,
  formatarOdd,
  formatarTaxa,
} from "@/lib/format";
import { BotaoTelegram, SecaoTelegram } from "@/components/Telegram";
import { TextoQueCai, Revelar, EntradaSequencial } from "@/components/animacoes";
import { CarrosselProfundidade } from "@/components/CarrosselProfundidade";
import { textoDaForma } from "@/texto/forma";
import type { ParamsDeIdioma } from "@/lib/metadados";
import { textoDaHome } from "@/texto/home";

// Página de captação: renderizada no servidor para que os números apareçam no
// HTML inicial (SEO e preview de link).
//
// Não há `export const revalidate` aqui, e a ausência é deliberada (#372).
// Havia um, com 60, e ele **não fazia nada**: quem decide a frescura desta
// página é o `next: { revalidate: 60 }` da leitura, em
// `src/lib/planilhaPublica.ts`. Os dois números serem iguais era o que
// escondia — a declaração parecia funcionar porque coincidia com quem manda.
//
// Medido em três builds, lendo a coluna `Revalidate` da tabela de rotas: baixar
// o do `fetch` para 30s mudou o relatório para `30s`; subir o declarado aqui
// para 600 não mexeu em nada.
//
// O prazo continua tendo de acompanhar o da API e o da leitura: com 300s, home
// e painel mostrariam totais diferentes do mesmo dado por até quatro minutos.
// Essa é a razão de o número ser o que é, e ela agora mora onde o número mora.

/**
 * Os números da home e desde quando eles existem, das mesmas apostas: o
 * período tem de descrever exatamente o histórico que o total conta.
 */
async function carregarResumo(): Promise<{
  stats: BetStats | null;
  periodo: PeriodoDoHistorico | null;
}> {
  try {
    const bets = USANDO_MOCK ? MOCK_BETS : await getBetsFromTab(ABA_TODOS);
    return { stats: computeStatsFromBets(bets), periodo: periodoDoHistorico(bets) };
  } catch {
    // Sem planilha, a home simplesmente não afirma número nenhum.
    return { stats: null, periodo: null };
  }
}

/**
 * Os cinco cartões: a ordem, o ícone e a cor, que são desenho.
 *
 * O texto de cada um vem do dicionário, pela chave. Separado assim porque as
 * duas metades têm donos diferentes — a cor do ícone não se traduz, e a frase
 * não se escolhe por paleta.
 */
/**
 * O tipo do dicionário desta tela, só para as duas montagens abaixo (#444).
 *
 * Elas eram constantes de módulo e liam um `T` lido também no módulo. Com o
 * idioma no argumento isso deixou de existir, e passá-lo é mais honesto que
 * repetir a leitura: a página lê uma vez e entrega.
 */
type Texto = ReturnType<typeof textoDaHome>;

const funcionalidades = (T: Texto) => [
  {
    ...T.funcionalidades.registro,
    icone: <Bot className="w-6 h-6" strokeWidth={1.75} />,
    corIcone: "bg-[var(--accent-soft)] text-[var(--accent)]",
  },
  {
    ...T.funcionalidades.planilha,
    icone: <FileSpreadsheet className="w-6 h-6" strokeWidth={1.75} />,
    corIcone: "bg-[var(--green-soft)] text-[var(--green)]",
  },
  {
    ...T.funcionalidades.adms,
    icone: <Target className="w-6 h-6" strokeWidth={1.75} />,
    corIcone: "bg-[var(--amber-soft)] text-[var(--amber)]",
  },
  {
    titulo: T.funcionalidades.banca.titulo,
    texto: T.funcionalidades.banca.texto,
    icone: <Landmark className="w-6 h-6" strokeWidth={1.75} />,
    corIcone: "bg-[var(--accent-soft)] text-[var(--accent)]",
  },
  {
    ...T.funcionalidades.estatisticas,
    icone: <BarChart3 className="w-6 h-6" strokeWidth={1.75} />,
    corIcone: "bg-[var(--green-soft)] text-[var(--green)]",
  },
];

/** Os três passos, na ordem em que a página os numera. */
const passos = (T: Texto) => [T.passos.entrada, T.passos.registro, T.passos.conferencia];

export default async function HomePage({ params }: ParamsDeIdioma) {
  const idioma = await idiomaDaRota(params);
  const F = textoDaForma(idioma);
  const T = textoDaHome(idioma);
  const FUNCIONALIDADES = funcionalidades(T);
  const PASSOS = passos(T);
  const { stats, periodo } = await carregarResumo();
  const temNumeros = Boolean(stats && stats.totalBets > 0);

  return (
    <div className="w-full">
      {/* Hero */}
      <section className="pt-24 pb-16 px-6 md:px-12 text-center max-w-4xl mx-auto">
        <EntradaSequencial indice={0}>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[var(--accent-soft)] border border-[color:color-mix(in_srgb,var(--accent)_12%,transparent)] rounded-full text-xs font-semibold text-[var(--accent)] mb-7">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{T.selo}</span>
          </div>
        </EntradaSequencial>

        {/* Duas linhas separadas: a segunda cai depois e é a que carrega a ênfase */}
        <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl leading-[1.1] tracking-[-1.5px] text-[var(--text)] mb-5">
          <TextoQueCai texto={T.hero.primeira} atraso={0.3} className="block" />
          <TextoQueCai
            texto={T.hero.segunda}
            atraso={0.75}
            intervalo={0.07}
            className="block italic text-[var(--accent)]"
          />
        </h1>

        <EntradaSequencial indice={0} base={1.5}>
          <p className="text-base sm:text-lg text-[var(--text-2)] leading-relaxed max-w-xl mx-auto mb-9 font-sans">
            {T.chamada}
          </p>
        </EntradaSequencial>

        <EntradaSequencial indice={1} base={1.5}>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <BotaoTelegram idioma={idioma} />
            <Link
              href={caminho("painel", idioma)}
              className="px-7 py-3 bg-transparent text-[var(--text)] text-sm font-semibold border border-tinta/15 rounded-full hover:border-[var(--accent)] hover:text-[var(--accent)] active:scale-[0.98] transition-all inline-flex items-center gap-2"
            >
              <span>{T.verResultados}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </EntradaSequencial>

        <EntradaSequencial indice={2} base={1.5}>
          <p className="text-xs text-[var(--text-3)] mt-5">{T.promessa}</p>
        </EntradaSequencial>
      </section>

      {/* Faixa de números — só aparece quando existe dado real para mostrar */}
      {temNumeros && stats && (
        <EntradaSequencial
          indice={3}
          base={1.5}
          className="flex flex-wrap items-center justify-center gap-6 md:gap-10 px-6 pb-16 text-xs text-[var(--text-3)] font-medium"
        >
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-[var(--text-2)] text-sm">
              {formatarInteiro(stats.totalBets, idioma)}
            </span>
            {periodo
              ? T.numeros.apostas({
                  quantas: stats.totalBets,
                  desde: F.mesEAno(periodo.desde),
                })
              : T.numeros.apostasSemPeriodo(stats.totalBets)}
          </div>
          {periodo && (
            <>
              <div className="w-1 h-1 rounded-full bg-tinta/15 hidden sm:block" />
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-[var(--text-2)] text-sm">
                  {formatarInteiro(periodo.diasComAposta, idioma)}
                </span>
                {T.numeros.dias(periodo.diasComAposta)}
              </div>
            </>
          )}
          <div className="w-1 h-1 rounded-full bg-tinta/15 hidden sm:block" />
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-[var(--text-2)] text-sm">
              {formatarTaxa(stats.taxaAcerto, idioma)}
            </span>
            {T.numeros.acerto}
          </div>
          <div className="w-1 h-1 rounded-full bg-tinta/15 hidden sm:block" />
          <div className="flex items-center gap-2">
            <span className={`font-mono font-bold text-sm ${corDoValor(stats.roi)}`}>
              {formatarPorcentagem(stats.roi, idioma)}
            </span>
            {T.numeros.roi}
          </div>
          <div className="w-1 h-1 rounded-full bg-tinta/15 hidden sm:block" />
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-[var(--text-2)] text-sm">
              {T.numeros.bot}
            </span>
            {T.numeros.botRotulo}
          </div>
        </EntradaSequencial>
      )}

      {/* Prévia do painel */}
      <Revelar className="max-w-5xl mx-auto px-6 mb-20">
        <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl overflow-hidden shadow-subtle">
          <div className="h-10 bg-[var(--bg-alt)] border-b border-tinta/[0.07] flex items-center px-4 gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-tinta/20" />
            <div className="w-2.5 h-2.5 rounded-full bg-tinta/20" />
            <div className="w-2.5 h-2.5 rounded-full bg-tinta/20" />
            {/* A MESMA expressão do `href` do botão "See the results", mais
                acima neste arquivo — não um valor parecido guardado noutro
                lugar. Para conferir, procure `caminho("painel", idioma)`: as
                duas ocorrências são as duas pontas. Por busca e não por
                distância, porque distância escrita envelhece a cada linha que
                entra no arquivo, e esta já tinha envelhecido.

                Até a #509 isto vinha do dicionário da home, lido no idioma
                padrão: a barra escrevia `/en/dashboard` numa tela noutra
                língua, enquanto o botão ao lado levava ao endereço certo.
                O campo saiu do dicionário porque endereço não é frase — não se
                traduz nem se revisa —, e toda prova que o via tinha de o
                declarar excepção. */}
            <div className="ml-4 px-3 py-1 bg-[color:color-mix(in_srgb,var(--bg-card)_70%,transparent)] rounded-md text-[11px] font-mono text-[var(--text-2)] border border-tinta/[0.04]">
              {caminho("painel", idioma)}
            </div>
          </div>
          <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-4 bg-[var(--bg-soft)]">
            <div className="p-5 bg-[var(--bg-card)] rounded-xl border border-tinta/[0.06] shadow-sm">
              <div className="text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider mb-2">
                {T.previa.lucro.titulo}
              </div>
              {/* Sem planilha não há alta nem queda: o traço saía em verde, com
                  a seta para cima, como se o grupo estivesse no lucro. */}
              {/* Decide e imprime o MESMO número. Até a #253 a cor saía de
                  `stats.totalLucro` — reais crus — e o texto logo abaixo saía em
                  unidade, e as duas réguas de zero ficam a cem passos uma da
                  outra: `ehZero` chama zero abaixo de meio centavo, e "0.00u"
                  cobre tudo abaixo de meio real. Com trinta centavos o cartão
                  escrevia `0.00u` em verde, com a seta de alta.
                  
                  Não há teste prendendo isto, e não dá para haver: o número é o
                  agregado de todas as abas, e a suíte não tem como pô-lo na
                  janela de R$ 0,005 a R$ 0,49. O que prende é a forma — com um
                  número só, discordar deixa de ser possível. */}
              <div
                className={`font-serif text-3xl tracking-tight ${
                  !temNumeros || !stats
                    ? "text-[var(--text-3)]"
                    : corDoValor(stats.totalUnidades)
                }`}
              >
                {/* Em unidade, sempre: esta página é renderizada no servidor,
                    e a escolha entre unidade e dinheiro vive no navegador de
                    quem lê. Mostrar o padrão aqui é o mais próximo do certo —
                    se um dia incomodar ver dinheiro no Painel e unidade na
                    home, este cartão vira componente de cliente. */}
                {temNumeros && stats
                  ? formatarUnidades(stats.totalUnidades, idioma)
                  : T.previa.semValor}
              </div>
              <div className="text-xs font-medium text-[var(--text-2)] mt-1.5 flex items-center gap-1">
                {/* Sem dado o cartão mostra "—", e zero não é ganho: os dois
                    levam o traço, como o Painel e o Histórico já fazem. */}
                {!temNumeros || !stats || ehZero(stats.totalUnidades) ? (
                  <Minus className="w-3.5 h-3.5" />
                ) : stats.totalUnidades > 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                <span>
                  {temNumeros && stats
                    ? T.previa.lucro.unidades(
                        formatarDecimal(stats.totalUnidades, idioma, 2)
                      )
                    : T.previa.lucro.semDado}
                </span>
              </div>
            </div>

            <div className="p-5 bg-[var(--bg-card)] rounded-xl border border-tinta/[0.06] shadow-sm">
              <div className="text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider mb-2">
                {T.previa.acerto.titulo}
              </div>
              <div className="font-serif text-3xl text-[var(--text)] tracking-tight">
                {temNumeros && stats
                  ? formatarTaxa(stats.taxaAcerto, idioma)
                  : T.previa.semValor}
              </div>
              <div className="text-xs font-medium text-[var(--text-2)] mt-1.5">
                {temNumeros && stats
                  ? T.previa.acerto.placar({
                      greens: formatarInteiro(stats.greens, idioma),
                      reds: formatarInteiro(stats.reds, idioma),
                    })
                  : T.previa.acerto.semDado}
              </div>
            </div>

            <div className="p-5 bg-[var(--bg-card)] rounded-xl border border-tinta/[0.06] shadow-sm">
              <div className="text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider mb-2">
                {T.previa.roi.titulo}
              </div>
              <div
                className={`font-serif text-3xl tracking-tight ${
                  !temNumeros || !stats
                    ? "text-[var(--text-3)]"
                    : stats.roi > 0
                      ? "text-[var(--green)]"
                      : stats.roi < 0
                        ? "text-[var(--red)]"
                        : "text-[var(--text)]"
                }`}
              >
                {temNumeros && stats
                  ? formatarPorcentagem(stats.roi, idioma)
                  : T.previa.semValor}
              </div>
              <div className="text-xs font-medium text-[var(--text-2)] mt-1.5">
                {temNumeros && stats
                  ? T.previa.roi.oddMedia(formatarOdd(stats.oddMediaGeral, idioma))
                  : T.previa.roi.semDado}
              </div>
            </div>
          </div>
        </div>
      </Revelar>

      {/* Funcionalidades */}
      <section className="mb-24">
        <CarrosselProfundidade
          itens={FUNCIONALIDADES}
          cabecalho={
            <div className="flex-none">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)] mb-2">
                {T.funcionalidades.selo}
              </div>
              {/* Duas entradas e um <br> entre elas: a quebra é desenho, e
                  cada idioma decide a sua. Ver o dicionário. */}
              <h2 className="font-serif text-3xl md:text-4xl text-[var(--text)] tracking-tight leading-tight">
                {T.funcionalidades.titulo[0]}
                <br />
                {T.funcionalidades.titulo[1]}
              </h2>
            </div>
          }
        />
      </section>

      {/* Conversão */}
      <Revelar className="max-w-5xl mx-auto px-6 mb-24">
        <SecaoTelegram idioma={idioma} />
      </Revelar>

      {/* Como funciona */}
      <section className="bg-[var(--bg-card)] border-y border-tinta/[0.07] py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <Revelar>
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)] mb-3">
              {T.passos.selo}
            </div>
            <h2 className="font-serif text-3xl md:text-4xl text-[var(--text)] tracking-tight mb-12">
              {T.passos.titulo}
            </h2>
          </Revelar>

          {/* Um Revelar por passo quebraria o <ol>, que só aceita <li> como
              filho direto. Os três entram juntos, como um bloco. */}
          <Revelar atraso={0.08}>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-10 list-none p-0 m-0">
              {PASSOS.map((passo, i) => (
                <li key={passo.titulo}>
                  {/* Numeral decorativo: o <ol> já anuncia a ordem, e num cinza
                      tão claro ele não é texto para ser lido. */}
                  <div
                    aria-hidden="true"
                    className="font-serif text-5xl text-[var(--bg-tinted)] leading-none mb-4 tracking-tighter"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <h3 className="text-base font-bold text-[var(--text)] mb-2 tracking-tight">
                    {passo.titulo}
                  </h3>
                  <p className="text-[13.5px] text-[var(--text-2)] leading-relaxed">
                    {passo.texto}
                  </p>
                </li>
              ))}
            </ol>
          </Revelar>

          <Revelar atraso={0.12}>
            <Link
              href={caminho("perguntas", idioma)}
              className="inline-flex items-center gap-2 mt-12 text-sm font-semibold text-[var(--text)] hover:text-[var(--accent)] transition-colors"
            >
              <span>{T.passos.link}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </Revelar>
        </div>
      </section>
    </div>
  );
}
