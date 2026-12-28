import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { IDIOMAS, textoEm } from "@/lib/caminhos";
import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { textoDaMoldura } from "@/texto/moldura";

/**
 * O seletor de idioma, lido como **texto** (#446).
 *
 * O vitest deste projeto não lê `.tsx` — o `tsconfig.json` tem
 * `jsx: "preserve"` —, então prova de componente aqui é prova de forma: o
 * arquivo é lido e as decisões que não podem se perder são procuradas nele.
 *
 * É prova fraca para comportamento e **forte** para ausência: "este arquivo não
 * guarda o idioma em lugar nenhum" é exatamente o tipo de coisa que um teste de
 * render não pega e uma varredura pega.
 *
 * O que cobre comportamento está em dois outros lugares: `mesmaRotaEm` tem
 * trava própria em `src/lib/caminhos.test.ts`, e a suíte de tela cobre o
 * controle desenhado.
 */

const FONTE = readFileSync("src/components/SeletorIdioma.tsx", "utf8");

/** O código sem comentário, para a varredura não achar palavra citada em prosa. */
const CODIGO = FONTE.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/**
 * O código com o espaço em volta da pontuação apertado.
 *
 * Varredura que casa chamada escrita à mão reprova no dia em que o Biome
 * resolver quebrar a linha, e aí a trava acusa a formatação em vez do código.
 * Apertar `(`, `,` e `)` tira a formatação da conta: `f(a, b, c)` e `f(\n  a,\n
 * b,\n  c\n)` viram a mesma coisa.
 */
const APERTADO = CODIGO.replace(/\s*([(),])\s*/g, "$1");

describe("seletor de idioma", () => {
  it("não guarda a escolha em lugar nenhum", () => {
    // A decisão da issue, e a diferença que não é detalhe em relação ao botão
    // de tema: o tema mora em `localStorage` porque não tem outro lugar onde
    // morar; o idioma mora no **endereço**. Guardar os dois criaria duas fontes
    // que podem discordar, e a que a pessoa vê é a do endereço.
    //
    // Esta é a prova que justifica o arquivo: nenhum teste de render acusaria
    // um `localStorage.setItem` a mais, porque a tela ficaria igual.
    for (const deposito of ["localStorage", "sessionStorage", "document.cookie"]) {
      expect(CODIGO, `o seletor passou a guardar idioma em ${deposito}`).not.toContain(
        deposito
      );
    }
  });

  it("navega por link, e não por empurrão no roteador", () => {
    // Link abre em aba nova com o meio clique, entra no histórico e é anunciado
    // como navegação. `router.push` daria o mesmo resultado visível e tiraria
    // as três coisas.
    expect(CODIGO).toContain("next/link");
    expect(CODIGO, "trocou Link por router.push").not.toContain("useRouter");
  });

  it("some sozinho com um idioma só, e pela conta e não por número escrito", () => {
    // O controle não desenha nada enquanto `IDIOMAS` tiver um item — decisão do
    // dono em 13/12/2026 — e volta sozinho no segundo. O que esta prova cobra é
    // que a conta seja sobre `IDIOMAS`: um `if (false)` ou um número
    // datilografado passaria no olho e nunca mais acenderia.
    expect(CODIGO).toMatch(/IDIOMAS\.filter\(/);
    expect(APERTADO).toMatch(/outros\.length === 0\)return null/);
    // Durante a #458 a cerca foi destravada duas vezes para medir — uma com
    // `if (false)`, outra com `=== -1` — e as duas vezes tudo ficou verde. Estas
    // duas linhas são o que faz uma destravada esquecida reprovar.
    expect(CODIGO, "a cerca virou constante").not.toMatch(/if \((?:false|true)\)/);
    expect(APERTADO, "a cerca virou número negativo").not.toMatch(
      /outros\.length === -\d\)/
    );
    // A cerca que estava nesta linha exigia `IDIOMAS.length === 1`, porque até
    // a #449 o controle nunca desenhava e as três linhas acima mediam um
    // mecanismo parado. Reprovou quando o português entrou, que é o serviço
    // dela, e saiu: hoje há dois idiomas e o seletor aparece de fato.
    //
    // O que ela cobrava continua cobrado pelas linhas acima — a conta é sobre
    // `IDIOMAS`, e não um número datilografado —, e isso vale com um idioma
    // ou com cinco. Que o controle **apareça** não se prova aqui: este
    // arquivo lê a fonte como texto, e quem o vê na tela é a suíte.
    expect(IDIOMAS.length, "ficou um idioma só: o seletor volta a sumir").toBeGreaterThan(
      1
    );
  });

  it("leva a busca em todo `href` que monta, e não só em um (#458)", () => {
    // O defeito era este: o seletor levava à mesma **rota** e perdia o **estado
    // da tela**, que mora na barra de endereço. São dois pontos de chamada, um
    // por variante, e consertar um só deixaria o outro a mentir — que é
    // exatamente o que aconteceu com os cartões da #517.
    const todas = APERTADO.match(/mesmaRotaEm\(/g) ?? [];
    const comBusca = APERTADO.match(/mesmaRotaEm\(pathname,idioma,busca\)/g) ?? [];
    expect(todas.length, "sumiram os pontos de chamada").toBe(2);
    expect(comBusca.length, "algum `href` ficou sem a busca").toBe(todas.length);
  });

  it("lê a busca pelo gancho do endereço, e nunca por `useSearchParams`", () => {
    // Prova de **ausência**, que é onde varredura de fonte é forte — e o caso é
    // exemplar: `useSearchParams` compila, passa em toda trava de unidade, não
    // derruba o build quando tem fronteira, e **mesmo assim leva busca vazia**.
    // Ele lê o estado do roteador, e os filtros deste site entram por
    // `replaceState`, que o roteador não observa.
    //
    // Medido na #458 com o seletor destravado: a barra de endereço dizia
    // `/en/bets?esporte=Football&casa=Bet365` e o `href` saía `/en/bets`. Nenhum
    // teste de unidade acusaria, porque a função pura estava certa e o
    // componente é que recebia vazio. O porquê inteiro está no docblock de
    // `useBuscaDoEndereco`.
    expect(CODIGO, "voltou a ler a busca pelo roteador").not.toContain("useSearchParams");
    expect(CODIGO).toContain("useBuscaDoEndereco");
  });

  it("o rótulo vem do dicionário, e não datilografado", () => {
    // Mesma regra do botão de tema. Rótulo escrito no componente é o que a #218
    // encontrou em português meses depois.
    const T = textoDaMoldura(IDIOMA_PADRAO).idioma;
    expect(CODIGO).toContain("textoDaMoldura");
    // Procura a string **entre aspas** ou como texto de JSX, e não o trecho
    // solto: `T.rodape` é "Language", e o ícone importado chama-se `Languages`.
    // Varredura que casasse o trecho solto ficaria vermelha por causa do nome do
    // ícone — prova que acusa a coisa errada é tão ruim quanto prova que nunca
    // acusa.
    for (const texto of [T.rotulo, T.titulo, T.rodape]) {
      expect(CODIGO, `"${texto}" foi datilografado no componente`).not.toContain(
        `"${texto}"`
      );
      expect(CODIGO, `"${texto}" foi escrito direto no JSX`).not.toContain(`>${texto}<`);
    }
  });

  it("escreve cada idioma no próprio idioma, pelo `textoEm`", () => {
    // O nome não sai de dicionário de tela: sairia uma cópia por dicionário, e
    // a que divergisse só apareceria para quem não consegue conferir. O porquê
    // está no docblock de `TEXTO_EM`.
    expect(CODIGO).toContain("textoEm(");
    for (const idioma of IDIOMAS) {
      expect(
        CODIGO,
        `"${textoEm(idioma).nome}" foi datilografado em vez de vir do textoEm`
      ).not.toContain(`"${textoEm(idioma).nome}"`);
    }
  });

  it("diz ao leitor de tela o que é, em que estado está e para onde vai", () => {
    // As quatro que a issue cobra, e nenhuma é decorativa:
    // - `aria-label` no botão, porque o conteúdo dele é código e ícone;
    // - `aria-expanded`, porque ele abre camada;
    // - `aria-current`, que é o que anuncia qual idioma está em uso — e é por
    //   isso que o rótulo diz a ação e não o idioma, senão o leitor anuncia o
    //   idioma duas vezes;
    // - `hrefLang`, que diz ao navegador que o link leva a outra língua.
    for (const atributo of ["aria-label", "aria-expanded", "aria-current", "hrefLang"]) {
      expect(CODIGO, `faltou ${atributo}`).toContain(atributo);
    }

    // E o `lang` do próprio rótulo, que a #449 trouxe. Não entra na lista de cima
    // de propósito: `toContain("lang")` casaria com o `hrefLang` da linha
    // anterior e passaria sem o atributo existir. Aqui o padrão exige o atributo
    // sozinho, com chaveta — e **conta**, porque são três lugares que escrevem o
    // autônimo e um que ficasse de fora não apareceria.
    const comLang = CODIGO.match(/\slang=\{textoEm\(/g) ?? [];
    expect(
      comLang.length,
      "cada lugar que escreve o nome de um idioma declara a língua dele: " +
        "`hrefLang` fala do destino do link, `lang` fala do texto visível"
    ).toBe(3);
  });

  it("fecha ao sair e ao escapar", () => {
    // Camada que só fecha clicando de novo no gatilho prende quem abriu por
    // engano — e no teclado, sem Esc, prende de verdade.
    //
    // Os ouvintes saíram daqui na #459 e moram no gancho. Esta ponta cobra que o
    // componente o **chame**, com os três argumentos; a outra ponta — que o
    // gancho de fato ouça `mousedown` e `Escape`, e os remova na limpeza — é
    // cobrada em `useFechaAoSairOuEscapar.test.ts`. Prender só uma delas deixava
    // a outra solta.
    expect(CODIGO, "parou de usar o gancho de fecho (#459)").toContain(
      "useFechaAoSairOuEscapar"
    );
    expect(APERTADO, "o gancho perdeu a caixa ou o que fazer ao fechar").toMatch(
      // O apertador desta prova trata de `(`, `)` e `,`; o espaço depois de `=>`
      // não encosta em nenhum dos três, e sobrevive. Por isso `\s*` aqui.
      /useFechaAoSairOuEscapar\(aberto,caixa,\(\)=>\s*setAberto\(false\)\)/
    );
  });

  it("as duas variantes existem, e são as duas que a moldura desenha", () => {
    // Uma variante que ninguém desenha é código morto que o Knip não vê, porque
    // o componente é usado. Esta prova é a que amarra as duas pontas.
    expect(CODIGO).toContain('variante === "extenso"');
    const navegacao = readFileSync("src/components/Navigation.tsx", "utf8");
    const rodape = readFileSync("src/components/Footer.tsx", "utf8");
    expect(navegacao, "o cabeçalho não desenha o compacto").toContain(
      '<SeletorIdioma variante="compacto"'
    );
    expect(rodape, "o rodapé não desenha o por extenso").toContain(
      '<SeletorIdioma variante="extenso"'
    );
  });
});
