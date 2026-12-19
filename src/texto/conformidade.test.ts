import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { valoresDaUnidade } from "@/lib/perguntas";
import { textoDaCalculadora } from "./calculadora";
import { AVISO } from "./conformidade";
import { textoDaMoldura } from "./moldura";
import { textoDasPerguntas } from "./perguntas";

/**
 * O par entre a frase e quem a diz (#297).
 *
 * Não confere redação — confere que as telas dizem **a mesma**. Antes desta
 * trava, `checar:conformidade` ficava verde com as três divergindo, porque ele
 * pergunta se a frase existe em algum lugar do site, e o rodapé já respondia
 * sim pelos outros dois.
 *
 * Por isso o teste lê as três superfícies pelo acessador, e não o arquivo:
 * o que importa é o que chega à tela depois de composto, que é onde a cópia
 * se escondia.
 */

/**
 * O rodapé achatado numa string.
 *
 * `responsavel()` devolve trechos — uns com destaque, outros texto puro —, e
 * aqui os dois viram letra, porque o destaque é decisão de pintura e não de
 * redação.
 */
function rodape(): string {
  const T = textoDaMoldura(IDIOMA_PADRAO).rodape;
  const responsavel = T.responsavel()
    .map((parte) => (typeof parte === "string" ? parte : parte.forte))
    .join("");
  return `${responsavel} ${T.naoSomos}`;
}

/**
 * Todas as respostas do FAQ, emendadas: a frase pode estar em qualquer uma.
 *
 * `conteudo` é função, e não objeto — ela recebe os valores da unidade porque
 * duas respostas citam quanto vale 1u. Esquecer de chamá-la devolve string
 * vazia, e aí `not.toContain` passa por vacuidade: foi o que aconteceu na
 * primeira escrita deste arquivo. A guarda de âncora logo abaixo existe por
 * causa disso.
 */
function faq(): string {
  return Object.values(
    textoDasPerguntas(IDIOMA_PADRAO).conteudo(valoresDaUnidade(IDIOMA_PADRAO))
  )
    .flatMap((p) => p.resposta)
    .join(" ");
}

function calculadora(): string {
  return textoDaCalculadora(IDIOMA_PADRAO).pagina.aviso;
}

describe("o aviso de risco", () => {
  it("as três superfícies têm texto — senão o resto passa por vacuidade", () => {
    // Uma âncora por superfície, escolhida fora do assunto desta trava: se um
    // acessador mudar de forma e devolver vazio, é aqui que aparece, e não
    // num `not.toContain` que fica verde sem ler nada.
    expect(rodape()).toContain("18");
    expect(faq()).toContain("GeogeTips");
    expect(calculadora()).toContain("expected value");
  });

  it("as três superfícies dão o conselho na mesma letra", () => {
    for (const [nome, texto] of [
      ["o rodapé", rodape()],
      ["o FAQ", faq()],
      ["a calculadora", calculadora()],
    ] as const) {
      expect(texto, nome).toContain(AVISO.naoPersiga);
    }
  });

  it("o rodapé e o FAQ dizem o risco e o enquadramento na mesma letra", () => {
    for (const [nome, texto] of [
      ["o rodapé", rodape()],
      ["o FAQ", faq()],
    ] as const) {
      expect(texto, nome).toContain(AVISO.risco);
      expect(texto, nome).toContain(AVISO.naoSomos);
    }
  });

  it("nenhuma superfície traz a redação que havia divergido", () => {
    // O FAQ dizia "never to recover **a loss**", no singular, enquanto o
    // rodapé e o `checar-conformidade.mjs` diziam "losses". A calculadora
    // parava antes da oração, e isso o primeiro teste pega pela ausência.
    for (const [nome, texto] of [
      ["o rodapé", rodape()],
      ["o FAQ", faq()],
      ["a calculadora", calculadora()],
    ] as const) {
      expect(texto, nome).not.toContain("to recover a loss");
    }
  });
});
