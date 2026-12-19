import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { existsSync as existeSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAVES_GUARDADAS } from "@/lib/juridico";
import { AVISO } from "./conformidade";
import { type Bloco, type Secao, textoJuridico } from "./juridico";

const T = textoJuridico(IDIOMA_PADRAO);

/**
 * O texto das duas páginas jurídicas (#312).
 *
 * Três trabalhos, e nenhum é "o texto está bonito":
 *
 * 1. **A contagem.** A política afirma que são **cinco** as chaves do
 *    navegador, com a palavra escrita por extenso em três frases. Chave nova
 *    muda a tabela e não muda a palavra — e aí o documento mente em número,
 *    que é a forma de mentira mais fácil de provar contra nós.
 * 2. **A cerca.** As três frases de risco vêm de `conformidade.ts`. Redigitar
 *    uma delas aqui seria a quarta cópia do defeito que a #297 consertou, agora
 *    numa página que existe para ser citada como compromisso.
 * 3. **O idioma.** O site publica em inglês. Acento português numa página
 *    jurídica é o tipo de vazamento que ninguém revisa duas vezes.
 */

/** Todo texto que sai na tela das duas páginas, numa string só. */
function prosa(secoes: readonly Secao[], abertura: readonly unknown[]): string {
  const pedacos: string[] = [];

  const doPedaco = (partes: readonly unknown[]) => {
    for (const parte of partes) {
      if (typeof parte === "string") pedacos.push(parte);
      else if (parte && typeof parte === "object" && "forte" in parte) {
        pedacos.push(String((parte as { forte: string }).forte));
      }
    }
  };

  doPedaco(abertura);
  for (const secao of secoes) {
    pedacos.push(secao.titulo);
    for (const bloco of secao.blocos as readonly Bloco[]) {
      if ("p" in bloco) doPedaco(bloco.p);
      else if ("lista" in bloco) for (const item of bloco.lista) doPedaco(item);
      else for (const linha of bloco.tabela) pedacos.push(linha.chave, linha.guarda);
    }
  }
  return pedacos.join(" ");
}

const TERMOS = prosa(T.termos.secoes, T.termos.abertura);
const PRIVACIDADE = prosa(T.privacidade.secoes, T.privacidade.abertura);

describe("a forma das duas páginas", () => {
  it("toda seção tem título e pelo menos um bloco", () => {
    const secoes = [...T.termos.secoes, ...T.privacidade.secoes];

    // O controle positivo: sem ele, um dicionário vazio passaria o laço inteiro.
    expect(secoes.length).toBeGreaterThan(20);

    for (const secao of secoes) {
      expect(secao.titulo.length, secao.id).toBeGreaterThan(2);
      expect(secao.blocos.length, secao.id).toBeGreaterThan(0);
    }
  });

  it("o id de cada seção serve de âncora, e não repete na mesma página", () => {
    for (const [nome, secoes] of [
      ["termos", T.termos.secoes],
      ["privacidade", T.privacidade.secoes],
    ] as const) {
      const ids = secoes.map((s) => s.id);
      // Âncora com maiúscula, espaço ou acento quebra o link que alguém cola.
      for (const id of ids) expect(id, `${nome}/${id}`).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(new Set(ids).size, nome).toBe(ids.length);
    }
  });

  it("as duas dizem a data de atualização", () => {
    expect(T.rotuloDaData).toBe("Last updated");
    // Mês por extenso, e não `11/12/2026`: numérico é ambíguo entre o leitor
    // britânico e o americano, e nesta página a data tem peso.
    //
    // `[A-Z][a-z]+` continua a servir porque estas duas páginas ficam em inglês
    // por decisão — a #449 tira `/terms` e `/privacy` da tradução de propósito.
    // Se essa decisão virar, esta forma é um dos lugares a rever.
    expect(T.atualizadoEm).toMatch(/^\d{1,2} [A-Z][a-z]+ \d{4}$/);
  });
});

describe("a contagem das chaves", () => {
  it("a palavra escrita na prosa é o número real de chaves", () => {
    expect(
      CHAVES_GUARDADAS.length,
      'a política escreve "five" por extenso em três frases de src/texto/juridico.ts. ' +
        "Mudou o número de chaves: mude as frases, não só a tabela."
    ).toBe(5);

    expect(PRIVACIDADE).toContain("five small settings");
    expect(PRIVACIDADE).toContain("all five");
    expect(PRIVACIDADE).toContain("five browser settings");
  });

  it("a tabela lista as cinco, na ordem da lista de dados", () => {
    const daTabela: string[] = [];
    for (const secao of T.privacidade.secoes) {
      for (const bloco of secao.blocos as readonly Bloco[]) {
        if ("tabela" in bloco)
          for (const linha of bloco.tabela) daTabela.push(linha.chave);
      }
    }
    expect(daTabela).toEqual([...CHAVES_GUARDADAS]);
  });

  it("cada chave da tabela diz o que guarda, e a da banca diz que é da banca", () => {
    for (const secao of T.privacidade.secoes) {
      for (const bloco of secao.blocos as readonly Bloco[]) {
        if (!("tabela" in bloco)) continue;
        for (const linha of bloco.tabela) {
          expect(linha.guarda.length, linha.chave).toBeGreaterThan(15);
        }
        const kelly = bloco.tabela.find((l) => l.chave === "geogetips:kelly");
        // É a única com número de quem digita, e a política promete dizer isso.
        expect(kelly?.guarda).toContain("bankroll");
      }
    }
  });
});

/**
 * A cerca das frases de conformidade.
 *
 * Estrutural, e não lexical: ela não pergunta se a frase certa está lá — ela
 * prova que a **literal** não foi redigitada no arquivo. Uma lista de frases
 * proibidas ficaria vermelha no próprio código que usa `AVISO`, porque o valor
 * é o mesmo; o que distingue cópia de uso é o arquivo em que a literal mora.
 */
describe("as frases de risco não têm por onde ser redigitadas", () => {
  it("nenhuma das três está escrita em juridico.ts", () => {
    const codigo = readFileSync("src/texto/juridico.ts", "utf8");
    const culpados: string[] = [];
    for (const [nome, frase] of Object.entries(AVISO)) {
      // Sem as aspas em volta, de propósito. Exigi-las deixava a cerca
      // atravessável: `"That is the whole service. We are not a bookmaker…"`
      // emenda a frase numa string mais longa e nenhuma aspa encosta nela.
      // Medido ao provar esta trava vermelha — ela passou, e não devia.
      if (codigo.includes(frase)) culpados.push(`AVISO.${nome}`);
    }
    expect(
      culpados,
      `frase de conformidade redigitada em src/texto/juridico.ts — importe de conformidade.ts:\n- ${culpados.join("\n- ")}`
    ).toEqual([]);
  });

  it("mas as três saem na tela, porque os termos as dizem", () => {
    expect(TERMOS).toContain(AVISO.risco);
    expect(TERMOS).toContain(AVISO.naoPersiga);
    expect(TERMOS).toContain(AVISO.naoSomos);
  });
});

describe("o idioma das duas páginas", () => {
  it("não sobrou acento português em nenhuma frase", () => {
    // O mesmo controle de `avisos.test.ts`: a página tem de ter texto para a
    // varredura valer alguma coisa.
    expect(TERMOS.length).toBeGreaterThan(1500);
    expect(PRIVACIDADE.length).toBeGreaterThan(1500);

    expect(TERMOS).not.toMatch(/[À-ÿ]/);
    expect(PRIVACIDADE).not.toMatch(/[À-ÿ]/);
  });

  it("as duas dizem o endereço de contato, e é o do domínio", () => {
    // A política promete que alguém responde. Promessa sem endereço na tela
    // é promessa que a pessoa não tem como cobrar.
    expect(TERMOS).toContain("contact@geogetips.com");
    expect(PRIVACIDADE).toContain("contact@geogetips.com");
  });

  it("a privacidade afirma as ausências medidas", () => {
    // Os fatos que a medição sustenta. Se o site passar a servir cookie ou a
    // carregar coisa de outro domínio, é aqui que a mentira fica registrada —
    // e este teste é o lugar de procurá-la.
    //
    // A lista encolheu na #428, e por um motivo que vale ler: até então ela
    // dizia "no analytics and no third-party trackers". Ligar a contagem de
    // visitas tornou metade da frase falsa, e esta guarda ficou vermelha
    // exatamente como foi desenhada para ficar. O conserto não foi apagá-la:
    // foi trocar a promessa que o site não cumpre mais pela que ele cumpre.
    expect(PRIVACIDADE).toContain("no cookies");
    expect(PRIVACIDADE).toContain("no advertising trackers");
    expect(PRIVACIDADE).toContain("no fonts, no advertising pixels, no embedded players");
  });

  it("a privacidade conta o que a medição faz, e não só o que ela não faz", () => {
    // A contraparte da guarda de cima. Aquela cobra as ausências; esta cobra
    // que a presença esteja dita — com o que é contado, de onde o script vem e
    // o que a contagem não consegue fazer. Uma política que só liste ausências
    // depois de o site ganhar um contador é verdadeira por omissão.
    expect(PRIVACIDADE).toContain("What we count");
    expect(PRIVACIDADE).toContain("cannot be followed to another website");
    expect(PRIVACIDADE).toContain("no cookie, and no identifier of any kind");

    // E NÃO cita caminho do contador (#430). A #428 afirmou "/_vercel/insights",
    // e o navegador carrega o script de um caminho com hash — a Vercel ofusca
    // de propósito, para não ser bloqueada por extensão. O caminho clássico
    // existe, mas é para onde o script MANDA evento, não de onde ele vem.
    //
    // Promessa de página jurídica tem de ser o que se mede e se sustenta:
    // mesma origem. Caminho é escolha da Vercel, e pode trocar amanhã.
    expect(PRIVACIDADE).not.toContain("_vercel");
  });

  it("os termos dizem que não somos casa de apostas e que não guardamos dinheiro", () => {
    expect(TERMOS).toContain("We never hold your money");
    expect(TERMOS).toContain("no account, no login, no deposit and no payment");
  });
});

describe("o que o glossário afirma sobre estas páginas (#455)", () => {
  const GLOSSARIO = readFileSync("src/texto/GLOSSARIO.md", "utf8");

  it("as duas páginas existem, como o parágrafo diz", () => {
    // Até a #455 o glossário afirmava que elas **não existiam** — era verdade em
    // 11/12/2026 e deixou de ser quando a #130 fechou, e ninguém reparou. Agora o
    // parágrafo afirma o contrário, e afirmação nova apodrece igual à antiga:
    // apagar uma destas telas deixaria o glossário a mentir outra vez, na direção
    // oposta.
    for (const rota of ["terms", "privacy"]) {
      expect(
        existeSync(`src/app/[locale]/${rota}/page.tsx`),
        `\`/en/${rota}\` sumiu, e o \`GLOSSARIO.md\` diz que ela existe (#455)`
      ).toBe(true);
    }
  });

  it("não há irmão `_PT` do texto jurídico, e o parágrafo diz por quê", () => {
    // A outra metade da afirmação. `juridico.ts` é o único dicionário desta pasta
    // sem `*_PT`, nem em preparo, e isso é decisão: traduzir aquele texto exige
    // decidir qual lei ele afirma, que é a #451 e é do dono.
    //
    // No dia em que a #451 responder e o `JURIDICO_PT` entrar, esta prova fica
    // vermelha — e é isso que se quer, porque o parágrafo do glossário passa a
    // estar desactualizado no mesmo instante.
    const fonte = readFileSync("src/texto/juridico.ts", "utf8");
    expect(
      /export const JURIDICO_PT\b/.test(fonte),
      "entrou um `JURIDICO_PT`: actualize o parágrafo do `GLOSSARIO.md` sobre a #451"
    ).toBe(false);

    expect(GLOSSARIO, "o parágrafo deixou de nomear a #451 como o que falta").toMatch(
      /qual lei ele afirma[^.]*#451/
    );
  });
});
