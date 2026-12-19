import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { CORES } from "@/lib/cores";
import { ImageResponse } from "next/og";
import { MarcaG } from "@/components/MarcaG";
import { getBetsFromTab, USANDO_MOCK } from "@/lib/sheets";
import { computeStatsFromBets } from "@/lib/stats";
import { MOCK_BETS } from "@/lib/data";
import { ABA_TODOS } from "@/lib/constants";
import { ehZero, formatarInteiro, formatarTaxa, formatarUnidades } from "@/lib/format";
import { fontesDaImagem } from "@/lib/fontes";
import { textoDoCompartilhamento } from "@/texto/compartilhamento";
import { textoDaHome } from "@/texto/home";

// Lido no idioma padrão: a casca da raiz não vê parâmetro de segmento, e
// `headers()` aqui tornaria todas as páginas dinâmicas. Está preso pela lista
// `PENDENTES` de `src/lib/caminhos.test.ts`, que acusa no segundo idioma.
const T = textoDoCompartilhamento(IDIOMA_PADRAO);
// O título sai aqui e no `<h1>` da home, e por isso mora no dicionário dela.
const HERO = textoDaHome(IDIOMA_PADRAO).hero;

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = T.alt;

// Cinco minutos, e não o minuto da home: cada geração busca quatro fontes no
// Google, e o app de mensagem guarda o preview do link por conta própria. O
// número velho aqui dura no máximo esse tempo.
export const revalidate = 300;

const TITULO_1 = HERO.primeira;
const TITULO_2 = HERO.segunda;
const RODAPE = T.rodape;

/**
 * Busca uma fonte do Google Fonts como arquivo, só com os caracteres usados.
 *
 * A imagem de compartilhamento saía na fonte genérica do sistema, e não na DM
 * Serif e na Inter do site: é a primeira coisa que alguém vê de um link
 * mandado no grupo, e parecia de outro lugar. O gerador de imagem não lê
 * woff2, então a folha de estilo é pedida sem navegador moderno no cabeçalho —
 * assim o Google responde com TrueType. `text=` recorta a fonte ao que a
 * imagem escreve: alguns KB em vez da família inteira.
 *
 * Se a busca falhar, a imagem sai assim mesmo, na fonte de recurso do
 * repositório: preview de link sem fonte bonita é melhor que preview nenhum.
 *
 * Isso era promessa e não acontecia (#184). Com as quatro buscas falhando, a
 * lista de fontes ficava vazia, o Satori lançava `No fonts are loaded` e o
 * **build morria** na prerenderização desta rota. Quem monta a lista agora é
 * `fontesDaImagem`, em `src/lib/fontes.ts`, e ela nunca sai vazia.
 *
 * O teto é de 15 s, e não de 5: numa tarde de rede ruim o `fonts.gstatic.com`
 * respondeu em 10 106 ms, dentro do que vale a pena esperar para ter a fonte
 * de verdade. Passado o teto, a face cai no recurso sem derrubar nada.
 */
async function carregarFonte(
  familia: string,
  texto: string
): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${familia}&text=${encodeURIComponent(texto)}`,
      { signal: AbortSignal.timeout(15000) }
    ).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const resposta = await fetch(url, { signal: AbortSignal.timeout(15000) });
    return resposta.ok ? await resposta.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/**
 * A fonte de recurso, do próprio repositório. O porquê está em
 * `src/lib/fontes.ts`, ao lado da licença dela.
 *
 * Mora em `public/` e é **lida do disco**, não buscada. A primeira tentativa
 * foi `fetch(new URL("./fonte.ttf", import.meta.url))`, que é a forma que a
 * documentação do Next mostra — e ela falha aqui: o Next transforma o arquivo
 * num endereço do site (`/_next/static/media/...`), e durante a
 * prerenderização não há base para o `fetch` resolver endereço relativo.
 * Saía `TypeError: Failed to parse URL`, trocando um build morto por outro.
 *
 * `public/` resolve os dois tempos: existe em disco no build e vai inteiro
 * para o pacote, então vale também numa revalidação sob demanda.
 *
 * Não tem teto nem `catch`: falhar aqui é arquivo faltando no pacote, e isso
 * tem de aparecer.
 */
async function fonteDeRecurso(): Promise<ArrayBuffer> {
  const caminho = path.join(process.cwd(), "public", "fontes", "dm-serif-display.ttf");
  const bytes = await readFile(caminho);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

export default async function OpenGraphImage() {
  let stats: ReturnType<typeof computeStatsFromBets> | null = null;
  try {
    stats = computeStatsFromBets(
      USANDO_MOCK ? MOCK_BETS : await getBetsFromTab(ABA_TODOS)
    );
  } catch {
    stats = null;
  }

  const temNumeros = Boolean(stats && stats.totalBets > 0);

  const metricas =
    temNumeros && stats
      ? [
          {
            rotulo: T.metricas.apostas,
            valor: formatarInteiro(stats.totalBets, IDIOMA_PADRAO),
            cor: CORES.text,
          },
          {
            rotulo: T.metricas.acerto,
            valor: formatarTaxa(stats.taxaAcerto, IDIOMA_PADRAO),
            cor: CORES.text,
          },
          {
            rotulo: T.metricas.resultado,
            valor: formatarUnidades(stats.totalUnidades, IDIOMA_PADRAO),
            // Hex do CORES, e não corDoValor: o Satori não resolve var(). O
            // grupo empatado, e o recorte só com aposta pendente, escreviam
            // "0.00u" sem sinal já em verde no card que vai para o WhatsApp.
            cor: ehZero(stats.totalUnidades)
              ? CORES.text
              : stats.totalUnidades > 0
                ? CORES.green
                : CORES.red,
          },
        ]
      : [];

  // Tudo que a Inter escreve na imagem, para o recorte da fonte levar só isso.
  const textoInter = [...metricas.flatMap((m) => [m.rotulo, m.valor]), RODAPE].join("");

  // A ordem destas quatro é contrato com `FACES_DA_IMAGEM`: o casamento é por
  // posição. Trocar uma sem trocar a outra daria à face os bytes da vizinha.
  const [recurso, buscadas] = await Promise.all([
    fonteDeRecurso(),
    Promise.all([
      carregarFonte("DM+Serif+Display", `GeogeTips${TITULO_1}`),
      carregarFonte("DM+Serif+Display:ital@1", TITULO_2),
      carregarFonte("Inter:wght@700", textoInter),
      carregarFonte("Inter:wght@600", textoInter),
    ]),
  ]);

  const fontes = fontesDaImagem(buscadas, recurso);

  // Toda face tem bytes agora, inclusive quando a busca falhou, então o nome
  // da família não degrada mais junto: era `serif ? "DM Serif Display" :
  // "serif"`, e o ramo genérico nunca chegava a desenhar — o Satori já tinha
  // lançado.
  const SERIF = "DM Serif Display";
  const SANS = "Inter";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: CORES.bg,
        padding: 72,
        fontFamily: SANS,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <MarcaG tamanho={52} tinta={CORES.text} no={CORES.accent} fundo={CORES.bg} />
        <div
          style={{
            display: "flex",
            fontSize: 36,
            fontFamily: SERIF,
            letterSpacing: -0.5,
          }}
        >
          <span style={{ color: CORES.text }}>Geoge</span>
          <span style={{ color: CORES.accent }}>Tips</span>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div
          style={{
            fontSize: 74,
            lineHeight: 1.05,
            color: CORES.text,
            letterSpacing: -2.5,
            maxWidth: 900,
            fontFamily: SERIF,
          }}
        >
          {TITULO_1}
        </div>
        <div
          style={{
            fontSize: 74,
            lineHeight: 1.05,
            color: CORES.accent,
            letterSpacing: -2.5,
            fontStyle: "italic",
            fontFamily: SERIF,
          }}
        >
          {TITULO_2}
        </div>
      </div>

      {metricas.length > 0 ? (
        <div style={{ display: "flex", gap: 56 }}>
          {metricas.map((m) => (
            <div
              key={m.rotulo}
              style={{ display: "flex", flexDirection: "column", gap: 6 }}
            >
              <div
                style={{
                  fontSize: 17,
                  color: CORES.text3,
                  letterSpacing: 2,
                  fontWeight: 600,
                }}
              >
                {m.rotulo}
              </div>
              <div style={{ fontSize: 46, color: m.cor, fontWeight: 700 }}>{m.valor}</div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: 26, color: CORES.text2 }}>{RODAPE}</div>
      )}
    </div>,
    { ...size, fonts: fontes }
  );
}
