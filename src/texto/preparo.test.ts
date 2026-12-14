import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVISO, AVISO_PT } from "./conformidade";
import { ERRO_PT, textoDoErro } from "./erro";
import { MOLDURA_PT, textoDaMoldura } from "./moldura";
import { PALAVRAS_DA_FORMA, PALAVRAS_DA_FORMA_PT } from "./forma";
import { COMPARTILHAMENTO_PT, textoDoCompartilhamento } from "./compartilhamento";
import { GRUPOS_PT, textoDosGrupos } from "./grupos";
import { HOME_PT, textoDaHome } from "./home";
import { NAO_ENCONTRADA_PT, textoDaPaginaNaoEncontrada } from "./naoEncontrada";
import { PRODUTOS_PT, textoDosProdutos } from "./produtos";
import { TELEGRAM_PT, textoDoTelegram } from "./telegram";
import { ROTAS_PT, textoDasRotas } from "./rotas";

/**
 * Os dicionários já traduzidos e ainda não ligados, ao lado do inglês irmão.
 *
 * Datilografada de propósito, e conferida contra o diretório logo abaixo: é o
 * par que faz esquecer um dicionário acusar em vez de passar calado. Uma lista
 * montada por varredura concordaria com o esquecimento.
 *
 * O inglês vem pelo acessador, e não lendo o arquivo: assim a comparação é
 * entre dois objetos e não entre dois pedaços de texto, e não há como ela
 * confundir o irmão português com o inglês por estarem no mesmo arquivo.
 */
const EM_PREPARO = {
  AVISO_PT: { pt: AVISO_PT, en: AVISO },
  ERRO_PT: { pt: ERRO_PT, en: textoDoErro("en") },
  MOLDURA_PT: { pt: MOLDURA_PT, en: textoDaMoldura("en") },
  COMPARTILHAMENTO_PT: { pt: COMPARTILHAMENTO_PT, en: textoDoCompartilhamento("en") },
  GRUPOS_PT: { pt: GRUPOS_PT, en: textoDosGrupos("en") },
  HOME_PT: { pt: HOME_PT, en: textoDaHome("en") },
  NAO_ENCONTRADA_PT: { pt: NAO_ENCONTRADA_PT, en: textoDaPaginaNaoEncontrada("en") },
  PALAVRAS_DA_FORMA_PT: { pt: PALAVRAS_DA_FORMA_PT, en: PALAVRAS_DA_FORMA },
  PRODUTOS_PT: { pt: PRODUTOS_PT, en: textoDosProdutos("en") },
  TELEGRAM_PT: { pt: TELEGRAM_PT, en: textoDoTelegram("en") },
  ROTAS_PT: { pt: ROTAS_PT, en: textoDasRotas("en") },
} as const;

/**
 * Frases que podem sair idênticas em português sem ser esquecimento.
 *
 * Cada uma com o motivo escrito. A lista é curta de propósito: ela é o lugar
 * onde um "não traduzi" se disfarça de "não se traduz", e por isso cada entrada
 * tem de se justificar sozinha.
 */
const IGUAIS_DE_PROPOSITO: ReadonlyArray<readonly [string, string]> = [
  ["Tipsters", "é a palavra da comunidade de apostas em português do Brasil"],
  ["FAQ", "sigla usada em português tal como em inglês"],
  ["Menu", "a mesma palavra nos dois idiomas"],
  ["18+", "um número com um sinal, não uma frase"],
  ["BeGambleAware", "nome de entidade: se troca com a jurisdição, não se traduz"],
  [
    "Terms of Use",
    "o texto jurídico fica em inglês por decisão de 13/12/2026 (#451); título português sobre corpo inglês faria a página anunciar um idioma e escrever outro",
  ],
  [
    "What GeogeTips is and is not: a public record of betting results, not a bookmaker. The age limit, the limits of the numbers, and where to get help.",
    "mesma razão do título de /terms acima",
  ],
  ["Privacy Policy", "mesma razão de /terms (#451)"],
  [
    "GeogeTips - Sigma",
    "nome próprio de canal do Telegram: traduzir é renomear o produto. O docblock de `grupos.ts` separa os dois papéis — `gratis` é descrição e sai de interface, `sigma` é marca",
  ],
  ["Sigma", "a forma curta da mesma marca"],
  [
    "ROI",
    'sigla que quem aposta no Brasil usa em inglês. "Retorno sobre investimento" é a tradução certa e a palavra errada: ninguém no canal fala assim',
  ],
  [
    " green ·  red",
    '"green" e "red" são o vocabulário de quem aposta no Brasil, não anglicismo por preguiça. Trocar por "ganhou" e "perdeu" faria o site falar uma língua que o canal não fala',
  ],
  [
    ", ",
    'a vírgula que separa data de hora: os dois idiomas escrevem "03 de set de 2026, 14:32" com a mesma pontuação. Está aqui porque a sonda de montador lê o que fica entre os argumentos, e entre eles não há palavra nenhuma',
  ],
  [
    " · Samaritans 116 123.",
    "serviço britânico mantido enquanto a jurisdição da página em português não estiver decidida (#474); a entrada sai quando a decisão entrar, e bloqueia publicar /pt",
  ],
  [
    "No account, no cookies and no trackers. The five settings your browser keeps, what our host records, and your rights under UK data protection law.",
    "mesma razão de /terms (#451)",
  ],
];

/**
 * Valores que um dicionário guarda e que **não são frase** (#476).
 *
 * Diferente de `IGUAIS_DE_PROPOSITO`: aquela lista é para frase que sai igual
 * em português por uma razão de língua — marca, sigla, palavra que a comunidade
 * de apostas usa em inglês. Esta é para valor que nunca foi texto de tela:
 * chave de rota, endereço, número, pontuação.
 *
 * ## Por que duas listas, e não uma maior
 *
 * Porque a de exceções diz, no próprio docblock, que é curta de propósito — ela
 * é o lugar onde um "não traduzi" se disfarça de "não se traduz", e por isso
 * cada entrada tem de se justificar sozinha. Dos dez valores que a porta de
 * entrada trouxe, **seis não eram frase**: duas chaves de rota, um endereço, um
 * número, um travessão e uma barra. Enfiá-los lá faria a lista triplicar com
 * entradas que não têm nada que justificar, e quem a lesse a seguir deixaria de
 * distinguir decisão de língua de ruído de estrutura.
 *
 * Quem acrescentar aqui tem de poder dizer **por que o valor não é texto**. Se
 * o motivo for sobre língua, a entrada é da outra lista.
 */
const NAO_SAO_FRASE: ReadonlyArray<readonly [string, string]> = [
  ["painel", "chave de rota: `destino` de um cartão de produto, lida por `caminho()`"],
  ["telegram", "chave de rota, como acima"],
  [
    "/en/dashboard",
    'endereço, não frase: é `caminho("painel")` na prévia da home. Sai no idioma padrão porque o idioma dos endereços é a trava `PENDENTES`, de `caminhos.test.ts`, onde a entrada da home já está',
  ],
  ["24/7", "um número com uma barra"],
  ["—", "um travessão: o que a prévia mostra onde ainda não há valor"],
  [" / ", "a barra que separa a página atual do total, no carrossel"],
];

/** Marcas de língua inglesa, parentes das de `e2e/acessibilidade.spec.ts`. */
const MARCA_INGLESA = /\b(the|your|and|with|this|that|from|will|was|were)\b/i;

/**
 * Os quatro moldes de argumento com que a sonda chama cada montador.
 *
 * ## Por que quatro, e não um (#476)
 *
 * Porque um só deixava dois buracos, e esta área tem seis montadores que caem
 * neles:
 *
 * - **argumento que é objeto.** `previa.acerto.placar` recebe
 *   `{ greens, reds }`. Com texto no lugar do objeto, `d.greens` sai
 *   `undefined`, e a frase medida vira "undefined green · undefined red" — não
 *   estoura, não vai para `naoSondados`, e mede a coisa errada em silêncio. O
 *   molde de procuração devolve marca para qualquer propriedade pedida.
 * - **montador com ramo singular e plural.** `numeros.dias` escolhe entre "dia
 *   de aposta" e "dias de aposta" por `=== 1`. Com texto no argumento a
 *   comparação é sempre falsa, e **metade das formas nunca era lida**. Os
 *   moldes `1` e `2` abrem os dois ramos.
 *
 * Os quatro são tentados, e o que o montador não aceita estoura e é descartado.
 * Só vai para `naoSondados` o montador que **nenhum** dos quatro consegue
 * chamar — buraco visível não é buraco.
 *
 * A marca vai em guilhemés porque nenhuma frase do site as usa, e sai depois
 * por padrão (`«…»`) e não por valor exato, que é o que permite à
 * procuração inventar marca para propriedade que a sonda não conhecia.
 *
 * ## Cada molde limpa o que ele próprio injetou
 *
 * A primeira versão deixava o número na frase medida: `junta.dataEHora(1, 1)`
 * saía "1, 1", que é **idêntico ao inglês** — e a prova de frase idêntica
 * reprovou, com razão, porque identidade é precisamente o que ela caça. O ruído
 * não era inofensivo; era falso vermelho à espera.
 *
 * Então o molde de texto e o de procuração tiram as marcas por padrão, e os
 * numéricos tiram **o seu próprio número**, com `(?<!\d)n(?!\d)` para não
 * comer dígito que é conteúdo: "1, 1" vira ", ", e "18+" fica inteiro.
 */
const SEM_MARCA = (texto: string) => texto.replace(/\u00ab[^\u00bb]*\u00bb/g, "");

/** Tira o número que o molde injetou, e só ele: "1, 1" vira ", ", "18+" fica. */
const semNumero = (n: number) => (texto: string) =>
  SEM_MARCA(texto.replace(new RegExp(`(?<!\\d)${n}(?!\\d)`, "g"), ""));

const MOLDES_DE_ARGUMENTO: ReadonlyArray<{
  arg: (i: number) => unknown;
  limpa: (texto: string) => string;
}> = [
  { arg: (i) => `«a${i}»`, limpa: SEM_MARCA },
  { arg: () => 1, limpa: semNumero(1) },
  { arg: () => 2, limpa: semNumero(2) },
  {
    arg: (i) => new Proxy({}, { get: (_a, c) => `«a${i}.${String(c)}»` }),
    limpa: SEM_MARCA,
  },
];

/**
 * Todo texto de um dicionário, incluindo o que está dentro de lista, objeto e
 * **montador**.
 *
 * ## Por que sondar as funções (#467)
 *
 * Porque `return []` para função era um buraco, e a `forma.ts` mostrou o
 * tamanho dele: oito das suas 34 palavras — as cinco junções e as quatro
 * preposições de intervalo — vivem dentro de montadores. Com o buraco aberto,
 * `mesEAno: (mes, ano) => \`${mes} ${ano}\`` escrito em português passava nas
 * três provas: não tem marca inglesa, não é idêntico ao inglês (é o mesmo
 * código, não a mesma frase), e nem sequer entrava na contagem.
 *
 * Ou seja: o dicionário parecia completo, a bateria ficava verde, e o site
 * imprimia "agosto 2026".
 *
 * A sonda chama o montador com marcas no lugar dos argumentos e mede o que
 * sobra depois de as tirar. `(de, ate) => \`de ${de} a ${ate}\`` devolve
 * "de «arg0» a «arg1»", e o que fica a conferir é " de  a " — as palavras de
 * ligação, que é precisamente o que o português muda.
 *
 * Montador que não aceita texto nos argumentos vai para `naoSondados` em vez de
 * ser ignorado em silêncio: a prova conta-os e cobra que a lista escrita bata
 * com os que existem. Buraco visível não é buraco.
 */
function frases(valor: unknown, naoSondados: string[] = [], caminho = ""): string[] {
  if (typeof valor === "string") return [valor];
  if (typeof valor === "function") {
    const montador = valor as (...args: unknown[]) => unknown;
    const lidas: string[] = [];
    let algumaPassou = false;

    for (const molde of MOLDES_DE_ARGUMENTO) {
      const args = Array.from({ length: montador.length }, (_, i) => molde.arg(i));
      try {
        // A saída não é sempre texto: `rodape.ajuda` devolve `Trecho[]`, que já
        // é estrutura que este mesmo varredor percorre. Então desce nela em vez
        // de desistir — desistir é só para montador que a sonda não chama.
        const saiu = frases(montador(...args), naoSondados, caminho)
          .map(molde.limpa)
          // Molde que não servia ao montador deixa rasto: com texto no lugar de
          // um objeto, `d.greens` sai `undefined` e a frase medida vira
          // "undefined green · undefined red". Nenhum texto do site diz
          // "undefined", então a palavra é assinatura de molde errado — e a
          // saída inteira se descarta, porque o molde da procuração mede a
          // mesma frase sem rasto nenhum.
          .filter((frase) => !frase.includes("undefined"));
        if (saiu.length) {
          lidas.push(...saiu);
          algumaPassou = true;
        }
      } catch {
        // Molde que este montador não aceita. Só conta como buraco se nenhum
        // dos quatro passar.
      }
    }

    if (!algumaPassou) {
      naoSondados.push(caminho);
      return [];
    }
    return [...new Set(lidas)];
  }
  if (Array.isArray(valor))
    return valor.flatMap((v, i) => frases(v, naoSondados, `${caminho}[${i}]`));
  if (valor && typeof valor === "object")
    return Object.entries(valor).flatMap(([k, v]) =>
      frases(v, naoSondados, caminho ? `${caminho}.${k}` : k)
    );
  return [];
}

describe("dicionários em preparo", () => {
  it("a lista datilografada bate com o que existe no diretório", () => {
    // Sem isto, traduzir um dicionário e esquecer de o pôr aqui faria a bateria
    // continuar verde — e o dicionário iria ao ar sem nunca ter sido lido por
    // prova nenhuma. É o mesmo raciocínio dos PENDENTES de `caminhos.test.ts`:
    // a lista prende o que eu escrevi, a varredura prende o que eu esqueceria.
    const noDiretorio = execSync("git ls-files src/texto", { encoding: "utf8" })
      .split("\n")
      .filter((f) => f.endsWith(".ts") && !f.includes(".test."))
      .flatMap((f) => [...readFileSync(f, "utf8").matchAll(/^export const (\w+_PT)\b/gm)])
      .map((m) => m[1])
      .sort();

    expect(noDiretorio).toEqual(Object.keys(EM_PREPARO).sort());
  });

  for (const [nome, { pt, en }] of Object.entries(EM_PREPARO)) {
    describe(nome, () => {
      it("não deixou frase em inglês", () => {
        // O tipo cobra a chave; não cobra que a frase mudou de idioma.
        // `{ selo: "Something went wrong" }` passa no molde sem reclamar.
        const desculpas = new Set([
          ...IGUAIS_DE_PROPOSITO.map(([f]) => f),
          ...NAO_SAO_FRASE.map(([f]) => f),
        ]);
        for (const frase of frases(pt)) {
          // Uma frase que a lista de exceções já justifica não é conferida
          // aqui: as duas descrições jurídicas ficaram em inglês de propósito
          // (#451), e é a lista que carrega o motivo.
          if (desculpas.has(frase)) continue;
          expect(frase, `"${frase}" parece inglês`).not.toMatch(MARCA_INGLESA);
        }
      });

      it("não deixou frase idêntica à inglesa sem motivo escrito", () => {
        // A marca de língua acima não pega rótulo curto — "Try again" não tem
        // artigo nenhum, e passaria. Esta pega, comparando com o irmão inglês.
        const inglesas = new Set(frases(en));
        const desculpas = new Set([
          ...IGUAIS_DE_PROPOSITO.map(([f]) => f),
          ...NAO_SAO_FRASE.map(([f]) => f),
        ]);

        // Junta todas em vez de parar na primeira: um dicionário com seis
        // frases por traduzir dava seis rodadas da bateria, uma por frase. É o
        // mesmo `culpados` que as cercas de `padroes.test.ts` usam.
        const iguais = frases(pt).filter(
          (frase) => !desculpas.has(frase) && inglesas.has(frase)
        );
        expect(
          iguais,
          `frase igual à inglesa sem motivo escrito — traduza, ou escreva o porquê em IGUAIS_DE_PROPOSITO:\n- ${iguais.join("\n- ")}`
        ).toEqual([]);
      });

      it("não tem montador que a sonda não consiga ler", () => {
        // A sonda chama cada montador com marcas no lugar dos argumentos. Um
        // que não aceite texto — por esperar um objeto, ou outra função — sai
        // da conferência, e sem esta prova sairia em silêncio: a frase lá
        // dentro nunca seria lida por prova nenhuma.
        //
        // Hoje a lista está vazia, e é essa a afirmação que importa: as 34
        // palavras da forma e as 51 da moldura são todas legíveis. No dia em
        // que um montador precisar de argumento que não é texto, esta prova
        // fica vermelha e obriga a escrever como se confere a frase dele.
        const naoSondados: string[] = [];
        frases(pt, naoSondados);
        expect(
          naoSondados,
          `montador que a sonda não leu — a frase lá dentro não está a ser conferida por ninguém:\n- ${naoSondados.join("\n- ")}`
        ).toEqual([]);
      });

      it("tem exatamente as frases do inglês, nem mais nem menos", () => {
        // O molde já cobra as chaves. Esta conta as FRASES, que é outra coisa:
        // uma tradução que emendou duas frases numa só, ou que deixou um item
        // de lista para trás, passa no tipo e morre aqui.
        expect(frases(pt).length).toBe(frases(en).length);
      });
    });
  }
});
