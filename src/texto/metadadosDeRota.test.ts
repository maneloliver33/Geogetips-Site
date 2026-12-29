import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { caminho, CHAVES_DE_ROTA, IDIOMA_PADRAO } from "@/lib/caminhos";

import { textoDasRotas } from "./rotas";

/**
 * Este arquivo teve teto próprio de trinta segundos, e deixou de precisar.
 *
 * Fica escrito porque a decisão foi tomada com medida, na #379, e desfazê-la
 * calado seria pior do que tê-la tomado: quem a encontrasse no histórico
 * procuraria a razão e não acharia.
 *
 * ## Por que o teto existia
 *
 * Porque as provas daqui chamavam `git ls-files` e abriam arquivo de `src/app`
 * **dentro do próprio relógio**, e o teto padrão de 5 s do vitest foi pensado
 * para o outro tipo de prova. A #379 mediu a prova mais pesada em 2089, 2524,
 * 2918, 2653 e 2803 ms com a máquina tranquila, e em 6895 e 7297 ms nas duas
 * rodadas que falharam com a máquina ocupada. Metade do teto em condição boa é
 * margem nenhuma, e o argumento que a #379 escreveu continua inteiro: um
 * `TestTimeoutError` apontando a linha do `it` é a mensagem menos útil que esta
 * suíte pode dar, porque manda procurar defeito onde não há.
 *
 * ## Por que ele sai agora (#651)
 *
 * Porque o teto tratava o sintoma. A causa era a varredura pagar-se dentro do
 * relógio, dezesseis vezes por rodada — ver o docblock de `ARQUIVOS_DO_APP`. Com
 * ela avaliada na carga do módulo, o que sobra dentro de cada `it` são vinte e
 * quatro leituras de arquivo e regex sobre o que já foi lido.
 *
 * Medido nesta máquina em 29/12/2026, o mesmo comando antes e depois da
 * mudança, prova a prova: a mais pesada passou de **2118 ms para 14 ms**, e as
 * nove juntas somam agora menos de setenta.
 *
 * Com essa margem, o teto alto já não protege de nada que mereça proteção — e
 * teto alto sobre prova rápida esconde a próxima lentidão de verdade. O padrão
 * volta a valer, que é o que faz o vermelho significar alguma coisa.
 *
 * O `src/app/api/bets/route.test.ts` fica sendo o único arquivo com teto
 * próprio, e pela razão dele, que é outra: ali o custo é importar `src/app` e
 * transformá-lo, e não ler o repositório.
 */

/**
 * Cada sítio de metadado passa a chave da pasta em que ele está.
 *
 * Era a segunda metade da #327. O invólucro de `metadadosDeRota.ts` tirou o par
 * solto — o texto agora sai da chave —, mas ainda se pode passar a chave **do
 * vizinho**: `metadadosDeRota("privacidade", …)` dentro de `terms/page.tsx`
 * compila, e aí o canônico e o título saem errados **juntos**, que é o caso que
 * nenhuma varredura de canônico pegaria.
 *
 * A trava mora aqui, e não na suíte de tela, pelo argumento que a #315 já
 * escreveu: lê o disco em milissegundos e fica vermelha antes do build, antes
 * do sitemap anunciar o endereço e sem subir servidor.
 */

/** Rota que não passa pelo invólucro, e o motivo de cada uma. */
const FIACAO_PROPRIA = {
  home: "slug vazio: o título sai de src/app/layout.tsx e os cartões do [locale]/layout.tsx",
  calculadora:
    "declara o próprio metadata com robots.index = false, e fica fora do sitemap",
  produtos:
    "declara o próprio metadata com robots.index = false, fica fora do sitemap, " +
    "e com NEXT_PUBLIC_SHOW_PRODUCTS desligada redireciona para a home (#13)",
  oddlogger:
    "o manual do primeiro produto: atrás da mesma bandeira de `produtos`, pede " +
    "robots.index = false e redireciona para a home com ela desligada",
} as const;

function pastaDe(chave: (typeof CHAVES_DE_ROTA)[number]): string {
  return caminho(chave).slice(`/${IDIOMA_PADRAO}`.length);
}

/**
 * Os arquivos de `src/app` rastreados pelo git, para a varredura não inventar.
 *
 * ## Por que é constante de módulo, e não um ajudante (#651)
 *
 * Porque era um ajudante, e cinco provas o chamavam — uma delas uma vez por
 * chave de rota. Medido em 29/12/2026, com um `git.cmd` instrumentado à frente
 * do PATH a registrar cada chamada e a delegar no git real: **dezesseis**
 * listagens numa única rodada deste arquivo.
 *
 * E o preço de cada uma é levantar o processo, não ler o disco. Medido nesta
 * máquina, repetido: uma listagem custa centenas de milissegundos, e as vinte e
 * quatro leituras que ela habilita custam menos de dez. Dezesseis listagens
 * passavam dos oito segundos — dentro do relógio das provas.
 *
 * Avaliada na carga do módulo, a varredura acontece uma vez e fora do relógio de
 * qualquer prova: o tempo de importar não é cobrado por `testTimeout`. É o
 * conserto da #646, e o modelo está em `src/lib/caminhos.test.ts`.
 *
 * Efeito colateral, e é a favor: as dezesseis listagens podiam em teoria ver
 * índices diferentes entre si. Agora são uma fotografia só, tirada na carga.
 */
const ARQUIVOS_DO_APP: readonly string[] = execFileSync("git", ["ls-files", "src/app"], {
  encoding: "utf8",
})
  .split("\n")
  .filter((f) => f.endsWith(".tsx"));

describe("o sítio de metadado passa a chave da própria pasta", () => {
  const esperadas = CHAVES_DE_ROTA.filter((c) => !(c in FIACAO_PROPRIA));

  it("a varredura achou chamada, e não uma lista vazia", () => {
    // Controle positivo com valor que **não** sai da lista varrida: renomear o
    // invólucro, ou mudar a forma da chamada, deixaria o laço abaixo sem nada
    // para conferir e ele passaria calado.
    const achadas = ARQUIVOS_DO_APP.filter((f) =>
      readFileSync(f, "utf8").includes("metadadosDeRota(")
    );

    expect(
      achadas.length,
      "a varredura não achou chamada de metadadosDeRota nenhuma"
    ).toBe(esperadas.length);
    expect(achadas.length, "sobraram chaves de menos para valer a trava").toBeGreaterThan(
      5
    );
  });

  it("a chave de cada sítio é a da pasta dele", () => {
    const erradas: string[] = [];

    for (const chave of esperadas) {
      const pasta = pastaDe(chave);
      const candidatos = ARQUIVOS_DO_APP.filter(
        (f) => f.includes(`${pasta}/layout.tsx`) || f.includes(`${pasta}/page.tsx`)
      );

      const chamadas = candidatos.flatMap((f) => {
        const achado = readFileSync(f, "utf8").match(/metadadosDeRota\("([a-z]+)"/);
        return achado ? [{ arquivo: f, usada: achado[1] }] : [];
      });

      if (chamadas.length === 0) {
        erradas.push(`${pasta} não chama metadadosDeRota (esperava a chave ${chave})`);
        continue;
      }
      for (const { arquivo, usada } of chamadas) {
        if (usada !== chave) {
          erradas.push(`${arquivo} passa "${usada}", e a pasta é de "${chave}"`);
        }
      }
    }

    expect(
      erradas,
      `o canônico sai da pasta e o título sai da chave: divergir publica uma rota com o nome da outra.\n- ${erradas.join("\n- ")}`
    ).toEqual([]);
  });

  it("nenhum sítio chama metadadosDaRota direto, que é a porta do par solto", () => {
    // `metadadosDaRota` continua recebendo chave **e** texto, porque é ela que
    // monta o metadado e os testes de `src/lib/metadados.test.ts` a exercitam
    // assim. O que não pode é um sítio novo chamá-la direto: ali o par solto
    // volta a existir, e o `tsc` aceita a troca.
    const diretos = ARQUIVOS_DO_APP.filter((f) =>
      readFileSync(f, "utf8").includes("metadadosDaRota(")
    );

    expect(
      diretos,
      `chame metadadosDeRota (src/texto/metadadosDeRota.ts): ela deriva o texto da chave, e assim o par não se forma errado.\n- ${diretos.join("\n- ")}`
    ).toEqual([]);
  });

  it("as rotas de fiação própria estão declaradas com motivo, e são as que eu penso", () => {
    // Se uma delas passar a usar o invólucro, esta lista mente: a trava acima
    // deixaria de cobrar a chave de uma rota que agora dá para cobrar.
    for (const [chave, motivo] of Object.entries(FIACAO_PROPRIA)) {
      expect(CHAVES_DE_ROTA, `${chave} não é chave de rota`).toContain(chave);
      expect(motivo.length, `${chave} sem motivo escrito`).toBeGreaterThan(20);

      const pasta = pastaDe(chave as (typeof CHAVES_DE_ROTA)[number]);
      const usa = ARQUIVOS_DO_APP.filter(
        (f) => pasta !== "" && f.includes(`${pasta}/`)
      ).some((f) => readFileSync(f, "utf8").includes("metadadosDeRota("));
      expect(usa, `${chave} já usa o invólucro: tire-a da lista de isenção`).toBe(false);
    }
  });
});

/**
 * Os sítios que montam o metadado à mão, e o motivo de cada um.
 *
 * Era a #348. Quatro arquivos de `src/app` montam metadado **sem** passar pelo
 * invólucro, e a trava acima não os alcança — ela confere a chave de quem
 * chama `metadadosDeRota`.
 *
 * A issue oferecia duas saídas, e a medição escolheu. Pôr a home no invólucro
 * **não** é refatoração: `metadadosDaPagina` (`src/lib/metadados.ts`) monta
 * `openGraph.title` e `twitter.title` como `titulo · GeogeTips`, e a home monta
 * os dois **sem** o sufixo, de propósito — o título da home já é o do site, e o
 * `title.template` da raiz é o que acrescenta o sufixo às outras nove. Passar a
 * home pelo invólucro mudaria o `<title>` e o cartão da página que mais gente
 * vai ver na estreia, e para pior: "GeogeTips … · GeogeTips".
 *
 * Então a fiação à mão fica, e o que esta trava cobra é o que a issue pede na
 * segunda saída: que esses sítios leiam o dicionário **pela chave**, nunca por
 * literal datilografado.
 *
 * ## A regra que se sustenta, no lugar da lista que apodrece
 *
 * O catálogo abaixo não é a conferência: é a **isenção**. A conferência é que
 * todo arquivo de `src/app` que monta metadado ou chama o invólucro ou está
 * declarado aqui. Sítio novo à mão entra vermelho, sem ninguém precisar se
 * lembrar de vir atualizar lista nenhuma.
 *
 * Medido: treze arquivos montam metadado em `src/app` — oito pelo invólucro,
 * quatro à mão, e o `not-found.tsx`, que monta metadado e **não é rota**.
 *
 * Eram doze até a #13. E vale registrar como a décima terceira quase entrou
 * sem ser vista: `ARQUIVOS_DO_APP` sai de `git ls-files`, então enquanto a
 * página nova não estava **rastreada** a varredura não a enxergava — medido,
 * doze sem ela no índice e treze com. A suíte ficava verde na árvore de
 * trabalho e ficaria vermelha no CI, depois do commit.
 *
 * Ler o índice do git em vez do disco continua certo: é o que impede a
 * varredura de contar sobra de build e arquivo de rascunho. O que isso cobra é
 * do autor — conferir a suíte com o arquivo novo já no índice, e não só no
 * disco. Fica escrito aqui porque o verde da árvore de trabalho é convincente.
 */
const FIACAO_A_MAO: Readonly<
  Record<string, { chave: (typeof CHAVES_DE_ROTA)[number] | null; motivo: string }>
> = {
  "src/app/layout.tsx": {
    chave: "home",
    motivo:
      "é daqui que sai o <title> da home, por title.default, e o title.template que põe o sufixo nas outras nove — casca, não rota",
  },
  "src/app/[locale]/layout.tsx": {
    chave: "home",
    motivo:
      "monta og:title e twitter:title sem o sufixo de marca, porque o título da home já é o do site",
  },
  "src/app/[locale]/calculator/page.tsx": {
    chave: "calculadora",
    motivo:
      "pede robots.index = false, e numa página fora do índice oferecer hreflang ao buscador é dizer duas coisas opostas",
  },
  "src/app/[locale]/products/page.tsx": {
    chave: "produtos",
    motivo:
      "pede robots.index = false pelo mesmo motivo da calculadora, e com NEXT_PUBLIC_SHOW_PRODUCTS desligada redireciona para a home — metadado completo para rota que não está publicada é metadado de página que não existe (#13)",
  },
  "src/app/[locale]/oddlogger/page.tsx": {
    chave: "oddlogger",
    motivo:
      "é filha de `produtos` e herda dela a bandeira e o `robots.index = false`: com NEXT_PUBLIC_SHOW_PRODUCTS desligada redireciona para a home, e metadado completo para rota que não está publicada é metadado de página que não existe",
  },
  "src/app/not-found.tsx": {
    chave: null,
    motivo:
      "não é rota: o texto sai de textoDaPaginaNaoEncontrada(IDIOMA_PADRAO), e não há chave nem canônico para conferir",
  },
};

/** Os arquivos de `src/app` que montam metadado, por qualquer das duas portas. */
function montamMetadado(): string[] {
  const PORTA = /export\s+(?:const\s+metadata|(?:async\s+)?function\s+generateMetadata)/;
  return ARQUIVOS_DO_APP.filter((f) => PORTA.test(readFileSync(f, "utf8")));
}

/**
 * O texto do arquivo sem comentário.
 *
 * Preciso disto para a conferência de literal datilografado: um docblock que
 * **cite** o título entre aspas para explicar algo não é o defeito, e sem tirar
 * comentário a trava acusaria justamente quem documentou bem.
 */
function semComentario(texto: string): string {
  return texto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}

/**
 * Toda string entre aspas duplas do arquivo, fora de comentário.
 *
 * Arquivo que não existe devolve lista vazia em vez de estourar: quem acusa
 * isenção fantasma é o último teste, com a mensagem que diz o que fazer. Sem
 * isto, uma entrada para arquivo apagado reprovava aqui também, com um ENOENT
 * que não explica nada — fabricado, era a terceira vermelha do mesmo defeito.
 */
function literaisDe(arquivo: string): string[] {
  if (!existsSync(arquivo)) return [];
  const achados = semComentario(readFileSync(arquivo, "utf8")).match(/"[^"\n]*"/g);
  return (achados ?? []).map((s) => s.slice(1, -1));
}

describe("os sítios que montam o metadado à mão leem o dicionário pela chave", () => {
  it("a varredura achou os sítios, e não uma lista vazia", () => {
    // Controle positivo com valor que **não** sai do catálogo: mudar a forma do
    // `export` deixaria todos os laços abaixo sem nada para conferir, e eles
    // passariam calados. Treze medidos; piso folgado em dez. (Eram doze até
    // a #13, e o docblock de cima foi atualizado sem esta linha — #395.)
    expect(
      montamMetadado().length,
      "a varredura não achou arquivo que monte metadado em src/app"
    ).toBeGreaterThan(9);
  });

  it("quem monta metadado ou usa o invólucro ou está declarado aqui", () => {
    // Esta é a regra que torna o catálogo acima inofensivo quando envelhece:
    // ele isenta, e isentar o que não existe mais é pego pelo último teste.
    // Sítio novo à mão entra vermelho sem ninguém se lembrar de nada.
    const soltos = montamMetadado().filter(
      (f) => !readFileSync(f, "utf8").includes("metadadosDeRota(") && !(f in FIACAO_A_MAO)
    );

    expect(
      soltos,
      `monta metadado sem passar por metadadosDeRota e sem motivo declarado: ou chame o invólucro, ou declare a isenção em FIACAO_A_MAO.\n- ${soltos.join("\n- ")}`
    ).toEqual([]);
  });

  it("cada sítio à mão lê a chave da própria rota, e nenhuma outra", () => {
    const erradas: string[] = [];
    const texto = textoDasRotas(IDIOMA_PADRAO);

    for (const [arquivo, { chave }] of Object.entries(FIACAO_A_MAO)) {
      if (chave === null || !existsSync(arquivo)) continue;
      const corpo = semComentario(readFileSync(arquivo, "utf8"));

      // O argumento é qualquer um: desde a #444 o dicionário pede o idioma, e
      // cada sítio passa o que tem à mão — `locale`, `idioma` ou o padrão. O
      // que esta prova mede é a **chave**, não de onde vem o idioma.
      const leitura = (c: string) => new RegExp(`textoDasRotas\\([^)]*\\)\\.${c}\\b`);

      if (!leitura(chave).test(corpo)) {
        erradas.push(`${arquivo} não lê textoDasRotas(...).${chave}`);
      }
      for (const outra of Object.keys(texto)) {
        if (outra === chave) continue;
        if (leitura(outra).test(corpo)) {
          erradas.push(
            `${arquivo} lê textoDasRotas(...).${outra}, e a rota dele é ${chave}`
          );
        }
      }
    }

    expect(
      erradas,
      `o título da rota sai da chave dela: ler a chave do vizinho publica uma página com o nome da outra, e nada mais reprova.\n- ${erradas.join("\n- ")}`
    ).toEqual([]);
  });

  it("nenhum sítio à mão datilografa título ou descrição que o dicionário já tem", () => {
    // O caso que ninguém pega de outro jeito: copiar o valor em vez de ler a
    // chave. Compila, sai certo hoje, e congela — mudar o dicionário deixa de
    // mudar a página, em silêncio.
    const doDicionario = new Set(
      Object.values(textoDasRotas(IDIOMA_PADRAO)).flatMap((r) => [r.titulo, r.descricao])
    );
    const copiados: string[] = [];

    for (const arquivo of Object.keys(FIACAO_A_MAO)) {
      for (const literal of literaisDe(arquivo)) {
        if (doDicionario.has(literal)) {
          copiados.push(`${arquivo}: "${literal}"`);
        }
      }
    }

    expect(
      copiados,
      `leia pela chave em vez de copiar o valor: cópia congela o texto, e mudar src/texto/rotas.ts deixa de mudar a página.\n- ${copiados.join("\n- ")}`
    ).toEqual([]);
  });

  it("o catálogo não isenta arquivo que saiu, nem sítio que já usa o invólucro", () => {
    for (const [arquivo, { chave, motivo }] of Object.entries(FIACAO_A_MAO)) {
      // `existsSync`, e não a varredura: quebrar a varredura já reprova o
      // controle positivo, e duas vermelhas pelo mesmo defeito esconderiam qual
      // delas é o diagnóstico. Conferido fabricando — a porta quebrada derrubava
      // este teste também, e agora derruba só o controle.
      expect(existsSync(arquivo), `${arquivo} não existe mais: tire-o do catálogo`).toBe(
        true
      );
      expect(motivo.length, `${arquivo} sem motivo escrito`).toBeGreaterThan(30);
      if (chave !== null) {
        expect(CHAVES_DE_ROTA, `${chave} não é chave de rota`).toContain(chave);
      }
      if (!existsSync(arquivo)) continue;
      expect(
        readFileSync(arquivo, "utf8").includes("metadadosDeRota("),
        `${arquivo} já usa o invólucro: tire-o do catálogo`
      ).toBe(false);
    }
  });
});
