import { IDIOMA_PADRAO, IDIOMAS } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
// Caminho relativo, e não o alias `@/`: é como todos os testes deste
// repositório importam. (O `vitest.config.mts` **declara** o alias hoje; a
// versão anterior deste comentário dizia que não.)
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { SITE_URL } from "../lib/constants";
import { textoDasRotas } from "./rotas";

/**
 * O dicionário de nomes de rota (#127, primeiro pedaço).
 *
 * Dois trabalhos aqui. O primeiro é a trava: este PR afirma que **nenhum
 * caractere muda na tela**, e a única forma de uma afirmação dessas valer
 * alguma coisa é estar escrita num teste. O segundo é amarrar o dicionário ao
 * sitemap, porque as duas listas de rota precisam dizer a mesma coisa e nada as
 * obrigava a isso.
 */

/**
 * De caminho para chave do dicionário.
 *
 * Mora no teste de propósito: o caminho é identificador e a chave é semântica,
 * e é justamente por não serem a mesma coisa que o dicionário não é indexado
 * por caminho. A #128 previa que os caminhos mudassem e as chaves ficassem, e
 * foi o que aconteceu: só esta tabela precisou de linha nova — o dicionário
 * não foi tocado.
 *
 * Os valores são datilografados, e não saíram de `caminho()`. Se saíssem, o
 * teste conferiria o sitemap contra a mesma função que o monta, e mudar o
 * slug dos dois lados de uma vez ficaria verde.
 */
const CHAVE_DO_SLUG = {
  "": "home",
  "/dashboard": "painel",
  "/bets": "apostas",
  "/history": "historico",
  "/tipsters": "adms",
  "/stats": "estatisticas",
  "/faq": "perguntas",
  "/terms": "termos",
  "/privacy": "privacidade",
} as const;

/**
 * Os prefixos de idioma, também datilografados.
 *
 * Separar o prefixo do slug não é economia de linhas: é o desenho. `SLUG`, em
 * `caminhos.ts`, **não** é por idioma — `/pt/dashboard` e `/en/dashboard` são o
 * mesmo endereço com outra língua, e só o conteúdo muda. Uma tabela de 18
 * caminhos inteiros esconderia isso e deixaria passar um slug traduzido num
 * idioma só.
 *
 * Não sai de `IDIOMAS` pelo mesmo motivo que os slugs não saem de `caminho()`:
 * idioma novo tem de vir aqui ser escrito à mão, e é esse o trabalho que a
 * tabela existe para cobrar.
 */
const PREFIXOS = ["/en", "/pt"] as const;

const CHAVE_DO_CAMINHO = Object.fromEntries(
  PREFIXOS.flatMap((prefixo) =>
    Object.entries(CHAVE_DO_SLUG).map(([slug, chave]) => [`${prefixo}${slug}`, chave])
  )
) as Record<string, keyof ReturnType<typeof textoDasRotas>>;

function caminhosDoSitemap(): string[] {
  return sitemap().map((p) => p.url.replace(SITE_URL, ""));
}

describe("nomes de rota", () => {
  it("toda rota do sitemap tem nome no dicionário", () => {
    const caminhos = caminhosDoSitemap();

    // Sem este guarda, um sitemap vazio passaria o laço inteiro sem conferir
    // nada — e "o teste passou" diria o contrário do que aconteceu.
    expect(caminhos.length).toBeGreaterThan(0);

    for (const caminho of caminhos) {
      const chave = CHAVE_DO_CAMINHO[caminho as keyof typeof CHAVE_DO_CAMINHO];
      expect(chave, `o sitemap tem ${caminho} e o dicionário não`).toBeDefined();
      expect(textoDasRotas(IDIOMA_PADRAO)[chave].titulo.length).toBeGreaterThan(0);
      expect(textoDasRotas(IDIOMA_PADRAO)[chave].descricao.length).toBeGreaterThan(0);
    }
  });

  it("a calculadora tem nome e fica fora do sitemap, de propósito", () => {
    // O comentário de topo de calculadora/page.tsx explica: enquanto não se
    // decide se ela é aberta ou exclusiva do canal pago, a página existe só
    // para quem tem o endereço — fora do menu, fora do sitemap, com noindex.
    // e2e/calculadora.spec.ts cobra a mesma coisa pelo outro lado.
    expect(textoDasRotas(IDIOMA_PADRAO).calculadora.titulo).toBe(
      "Expected Value Calculator"
    );
    expect(caminhosDoSitemap()).not.toContain("/en/calculator");
  });

  it("os títulos são, caractere a caractere, os da tabela do glossário", () => {
    // A trava. Os dez títulos são decisão de marca: oito estão
    // escritos na tabela de `src/texto/GLOSSARIO.md`: divergir aqui faz o site
    // chamar a mesma tela de dois jeitos, e nada mais pega isso.
    expect(textoDasRotas(IDIOMA_PADRAO)).toEqual({
      home: {
        titulo: "GeogeTips — Maths that wins",
        descricao:
          "An open record of sports bets: every one on the spreadsheet, with ROI, win rate and bankroll over time. Free group on Telegram.",
      },
      painel: {
        titulo: "Performance Dashboard",
        descricao:
          "Profit, ROI, win rate and bankroll over time for GeogeTips, all calculated from the public spreadsheet of bets.",
      },
      apostas: {
        titulo: "Bet Feed",
        descricao:
          "Every GeogeTips bet in chronological order, with odd, bookmaker, stake and result. Filter by date, sport, bookmaker and odd range.",
      },
      historico: {
        titulo: "Month-by-Month History",
        descricao:
          "Result, ROI and win rate for every GeogeTips month side by side, including the negative ones.",
      },
      adms: {
        titulo: "Tipster Performance",
        descricao:
          "Win rate, volume, ROI and profit in units for every GeogeTips tipster.",
      },
      estatisticas: {
        titulo: "Stats & Patterns",
        descricao:
          "Result distribution, average odds and profit by sport and by bookmaker on GeogeTips.",
      },
      perguntas: {
        titulo: "Frequently Asked Questions",
        descricao:
          "How GeogeTips profit, ROI, win rate and max drawdown are calculated, and what people ask before joining the group.",
      },
      calculadora: {
        titulo: "Expected Value Calculator",
        descricao:
          "Fair odds, hold, surebet and multiples: find out whether an odd pays more than the real probability justifies, and how much to stake on it by the Kelly criterion.",
      },
      termos: {
        titulo: "Terms of Use",
        descricao:
          "What GeogeTips is and is not: a public record of betting results, not a bookmaker. The age limit, the limits of the numbers, and where to get help.",
      },
      privacidade: {
        titulo: "Privacy Policy",
        descricao:
          "No account, no cookies and no trackers. The five settings your browser keeps, what our host records, and your rights under UK data protection law.",
      },
      produtos: {
        titulo: "Products & Services",
        descricao:
          "What GeogeTips offers beyond the free record of results. Each product has its own page, with what it does, what it costs and a manual.",
      },
      oddlogger: {
        titulo: "OddLogger manual",
        descricao:
          "How the OddLogger Telegram bot works: what it needs, how to write a tip it can read, the commands, the reports and the reaction counter.",
      },
    });
  });
});

/**
 * O que o site publica sobre os próprios endereços (#210).
 *
 * Tudo aqui sai de `SITE_URL`, e um valor com barra final produzia barra
 * dupla em toda URL do sitemap e no `Sitemap:` do robots — calado, porque o
 * build passa e só o rastreador percebe.
 */
describe("os endereços publicados", () => {
  it("nenhuma URL do sitemap tem barra dupla", () => {
    for (const pagina of sitemap()) {
      expect(pagina.url, pagina.url).not.toMatch(/[^:]\/\//);
    }
  });

  it("são nove páginas por idioma: as sete de dado mais os dois documentos", () => {
    // A #12 manda conferir "as seis páginas". Eram sete, e a #312 fez nove.
    // A calculadora continua fora de propósito, e por isso dez rotas dão nove
    // entradas — é a diferença que o teste logo acima prende pelo outro lado.
    //
    // O nove é datilografado; o número de idiomas não, porque página que existe
    // tem de entrar no sitemap em toda língua publicada — crescer aqui é o
    // comportamento certo, não o defeito. Quem cobra que o idioma novo foi de
    // fato pensado é o teste acima: `PREFIXOS` é escrito à mão, e enquanto o
    // prefixo não estiver lá o caminho novo fica sem chave e reprova.
    const PAGINAS = 9;
    expect(sitemap()).toHaveLength(PAGINAS * IDIOMAS.length);
  });

  it("o Host do robots sai sem esquema, porque a diretiva não aceita", () => {
    const r = robots();
    expect(r.host).toBe(new URL(SITE_URL).host);
    expect(String(r.host)).not.toContain("://");
  });

  it("o sitemap do robots aponta para o endereço do site, sem barra dupla", () => {
    const r = robots();
    expect(r.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(String(r.sitemap)).not.toMatch(/[^:]\/\//);
  });
});
