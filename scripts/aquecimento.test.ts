import { createServer, type Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";

import aquecerASuite from "../e2e/aquecimento";
import { ROTAS } from "../e2e/rotas";
import { aquecer } from "./aquecimento.mjs";

/**
 * O aquecimento da suíte de tela (#133).
 *
 * Medido contra um servidor de mentira, e não contra o site: o que está sob
 * prova é a **regra** — pede todas, em série, lê o corpo, e reprova rota que
 * não responda 200. O lado de integração mede-se rodando `npm run e2e`.
 *
 * Mora em `scripts/` porque o `include` do Vitest cobre `src/` e `scripts/`, e
 * não cobre `e2e/`. É também por isso que a lógica mora no `.mjs` daqui e só a
 * cola mora em `e2e/aquecimento.ts`: lógica que nenhuma bateria alcança é
 * lógica que apodrece calada.
 */

let servidor: Server | undefined;

/** Sobe um servidor que regista o que lhe pedem e devolve o que mandarmos. */
async function servidorDeMentira(
  responder: (caminho: string) => number,
  atrasoDoCorpoMs = 0
) {
  const pedidos: { caminho: string; quando: number }[] = [];
  servidor = createServer((req, res) => {
    pedidos.push({ caminho: req.url ?? "", quando: performance.now() });
    const estado = responder(req.url ?? "");
    res.writeHead(estado, { "content-type": "text/html" });
    // O corpo sai DEPOIS dos cabeçalhos, com atraso opcional. É isto que
    // distingue quem lê a página de quem se contenta com o cabeçalho.
    //
    // O `flushHeaders` mais o primeiro pedaço não são enfeite: sem eles o Node
    // segura os cabeçalhos até ao `end`, e aí o atraso atinge os dois lados
    // igualmente — foi assim que a primeira versão desta prova passou verde
    // com o `await resposta.text()` do aquecimento comentado fora.
    if (!atrasoDoCorpoMs) {
      res.end("<html><body>página</body></html>");
      return;
    }
    res.flushHeaders();
    res.write("<html><body>");
    setTimeout(() => res.end("página</body></html>"), atrasoDoCorpoMs);
  });
  await new Promise<void>((pronto) => servidor?.listen(0, "127.0.0.1", pronto));
  const porta = (servidor.address() as { port: number }).port;
  return { base: `http://127.0.0.1:${porta}`, pedidos };
}

afterEach(async () => {
  if (servidor) await new Promise((pronto) => servidor?.close(pronto));
  servidor = undefined;
});

describe("o aquecimento da suíte", () => {
  it("pede todas as rotas que recebe, e só uma vez cada", async () => {
    const { base, pedidos } = await servidorDeMentira(() => 200);
    const caminhos = ["/en", "/en/bets", "/en/stats"];

    await aquecer(base, caminhos, () => {});

    expect(pedidos.map((p) => p.caminho)).toEqual(caminhos);
  });

  it("pede em série, e não todas ao mesmo tempo", async () => {
    // Aquecer em paralelo fabricaria a contenção que a #213 mediu e a #214
    // resolveu pondo a suíte em um worker. Dez renderizações frias ao mesmo
    // tempo são o problema, não a cura.
    //
    // A prova é de ordem e não de relógio: um servidor que só responde depois
    // de o anterior ter respondido não poderia completar em paralelo. Aqui
    // basta ver que cada pedido chega depois de o anterior ter sido servido,
    // e o contador de simultâneos mede exatamente isso.
    let dentro = 0;
    let maisQueUmAoMesmoTempo = false;
    const { base } = await servidorDeMentira(() => {
      dentro += 1;
      if (dentro > 1) maisQueUmAoMesmoTempo = true;
      dentro -= 1;
      return 200;
    });

    await aquecer(base, ["/a", "/b", "/c", "/d"], () => {});

    expect(maisQueUmAoMesmoTempo, "o aquecimento passou a pedir em paralelo").toBe(false);
  });

  it("espera a página inteira, e não só os cabeçalhos", async () => {
    // Sem ler o corpo, o `fetch` volta assim que os cabeçalhos chegam — e o
    // Next pode nem ter terminado de renderizar. O aquecimento mediria o
    // cabeçalho e deixaria a renderização para o primeiro teste, que é
    // exatamente o que a #133 quer evitar.
    //
    // Medido assim porque a versão anterior desta bateria não o media: tirar
    // o `await resposta.text()` do aquecimento passava verde, já que o
    // servidor de mentira respondia instantâneo e não havia diferença a ver.
    const ATRASO = 150;
    const { base } = await servidorDeMentira(() => 200, ATRASO);

    const [medida] = await aquecer(base, ["/en"], () => {});

    expect(
      medida.ms,
      "o aquecimento voltou antes do corpo: parou de ler a resposta"
    ).toBeGreaterThanOrEqual(ATRASO - 20);
  });

  it("reprova nomeando a rota que não respondeu 200", async () => {
    const { base } = await servidorDeMentira((c) => (c === "/en/quebrada" ? 500 : 200));

    await expect(aquecer(base, ["/en", "/en/quebrada"], () => {})).rejects.toThrow(
      /\/en\/quebrada[\s\S]*500/
    );
  });

  it("reprova com lista vazia, em vez de dizer que aqueceu", async () => {
    // Lista vazia é o defeito silencioso desta peça: a rodada seguiria como se
    // tivesse aquecido, e ninguém saberia. Se `ROTAS` mudar de forma e a cola
    // passar a extrair nada, é aqui que isso aparece.
    const { base } = await servidorDeMentira(() => 200);

    await expect(aquecer(base, [], () => {})).rejects.toThrow(/vazia/);
  });

  it("relata quantas rotas aqueceu e qual foi a mais lenta", async () => {
    const { base } = await servidorDeMentira(() => 200);
    const ditos: string[] = [];

    const medidas = await aquecer(base, ["/a", "/b"], (t) => ditos.push(t));

    expect(medidas).toHaveLength(2);
    expect(ditos).toHaveLength(1);
    expect(ditos[0], "o relato deixou de dizer quantas").toMatch(/2 rota\(s\)/);
    expect(ditos[0], "o relato deixou de dizer qual foi a pior").toMatch(
      /a mais lenta foi \//
    );
  });

  it("a cola aquece exatamente as rotas de ROTAS, e nenhuma a mais", async () => {
    // Executada, e não varrida. A versão anterior só confirmava que o
    // `import { ROTAS }` estava escrito no arquivo — e um `import` continua
    // escrito mesmo quando ninguém o usa, por isso trocar a derivação por uma
    // lista datilografada de uma rota passava verde.
    const { base, pedidos } = await servidorDeMentira(() => 200);
    const esperadas = Object.values(ROTAS).flatMap((p) => Object.values(p));

    await aquecerASuite({ webServer: { url: base } } as never);

    expect(pedidos.map((p) => p.caminho).sort()).toEqual([...esperadas].sort());
    expect(
      esperadas.length,
      "ROTAS encolheu a ponto de não haver o que aquecer"
    ).toBeGreaterThan(8);
  });

  it("a cola do globalSetup tira a lista de ROTAS, e o config a chama", async () => {
    // Varredura de fonte, e não execução, por uma razão: executar a cola
    // pediria um servidor com o site inteiro. O que esta prova impede é a
    // peça certa ficar desligada — aquecimento que ninguém chama é o mesmo
    // que aquecimento nenhum, e nada mais aqui o notaria.
    const { readFileSync } = await import("node:fs");
    const cola = readFileSync("e2e/aquecimento.ts", "utf8");
    const config = readFileSync("playwright.config.mts", "utf8").replace(/\s+/g, " ");

    expect(cola, "a cola deixou de derivar a lista de `ROTAS`").toMatch(
      /import \{ ROTAS \} from "\.\/rotas"/
    );
    expect(cola, "a cola deixou de chamar o aquecimento").toContain("aquecer(");
    expect(config, "o `globalSetup` deixou de chamar a cola").toContain(
      '"./e2e/aquecimento.ts"'
    );
    expect(
      config.indexOf("conferir-build-da-suite.mjs"),
      "o aquecimento passou à frente da conferência do carimbo: aquecer um " +
        "servidor errado não serve de nada"
    ).toBeLessThan(config.indexOf("./e2e/aquecimento.ts"));
  });
});
