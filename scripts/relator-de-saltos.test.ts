import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { SALTOS_ESPERADOS, vereditoDosSaltos } from "./relator-de-saltos.mjs";

/**
 * O contador de saltos da suíte de tela (#541).
 *
 * `test.skip()` tira a afirmação da rodada sem deixar vermelho, e até esta
 * issue nada contava. O que está sob prova aqui é a regra do veredito; o lado
 * de integração — o Playwright a chamar o relator — mede-se rodando a suíte.
 */
describe("o veredito dos saltos", () => {
  it("reprova quando aparece salto acima do esperado", () => {
    const v = vereditoDosSaltos(["painel › guarda o intervalo"], 0);

    expect(v?.reprova, "salto novo deixou de reprovar").toBe(true);
    expect(v?.texto, "a mensagem não nomeia a prova saltada").toContain(
      "painel › guarda o intervalo"
    );
  });

  it("não reprova quando o número é o esperado", () => {
    // O teto existe para o caso previsto: dado que legitimamente não vem.
    // Reprovar aí trocaria um silêncio por um falso vermelho.
    const v = vereditoDosSaltos(["um", "dois"], 2);

    expect(v?.reprova).toBe(false);
    expect(v?.texto).toContain("2 de 2");
  });

  it("cala-se quando não há salto nenhum e nenhum era esperado", () => {
    // Relatório que fala sem ter o que dizer treina quem o lê a não o ler.
    expect(vereditoDosSaltos([], 0)).toBeNull();
  });

  it("reprova ainda que o esperado seja mais que zero", () => {
    // O defeito a evitar é o teto virar licença: com dois esperados, três têm
    // de reprovar na mesma.
    expect(vereditoDosSaltos(["a", "b", "c"], 2)?.reprova).toBe(true);
  });

  it("a mensagem diz o que fazer, e não só que algo aconteceu", () => {
    const texto = vereditoDosSaltos(["x"], 0)?.texto ?? "";

    expect(texto, "deixou de dizer que salto não é verde").toContain("Salto não é verde");
    expect(texto, "deixou de dizer onde se sobe o teto").toContain("SALTOS_ESPERADOS");
  });

  it("o teto de hoje é zero, e está medido", () => {
    // Se alguém o subir sem medir, esta prova não impede — mas o docblock
    // exige dizer qual salto passou a ser esperado, e o diff fica à vista.
    expect(SALTOS_ESPERADOS).toBe(0);
  });

  it("o Playwright chama o relator, nos dois ambientes", () => {
    // Relator que ninguém regista não conta nada, e nada mais aqui o notaria.
    const config = readFileSync("playwright.config.mts", "utf8").replace(/\s+/g, " ");
    const vezes = config.split("./scripts/relator-de-saltos.mjs").length - 1;

    expect(vezes, "o relator de saltos saiu de um dos ambientes do `reporter`").toBe(2);
  });

  it("nenhum salto da suíte decide pela tela", () => {
    // A outra metade da #541. A condição tem de vir do dado: lida da tela, uma
    // regressão de desenho faz a prova **desaparecer** em vez de reprovar.
    const specs = readFileSync("e2e/ajudantes.ts", "utf8");
    expect(specs, "o ajudante que lê o dado sumiu").toContain(
      "export async function dadoDoPainel"
    );
  });
});
