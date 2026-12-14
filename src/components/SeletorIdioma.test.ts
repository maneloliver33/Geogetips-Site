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
    expect(CODIGO).toMatch(/outros\.length === 0\)\s*return null/);
    expect(IDIOMAS.length, "com dois idiomas esta prova muda de sentido").toBe(1);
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
  });

  it("fecha ao sair e ao escapar", () => {
    // Camada que só fecha clicando de novo no gatilho prende quem abriu por
    // engano — e no teclado, sem Esc, prende de verdade.
    expect(CODIGO).toContain('"Escape"');
    expect(CODIGO).toContain("mousedown");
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
