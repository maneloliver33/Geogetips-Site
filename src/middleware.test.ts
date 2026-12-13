import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { IDIOMAS, caminho, ROTAS_DE_BANDEIRA } from "@/lib/caminhos";

import { middleware } from "./middleware";

/**
 * A decisão do `middleware`, chamada de verdade (#396).
 *
 * As partes puras — `destinoDoIdioma` e `rotaDeBandeira` — já têm trava em
 * `src/lib/caminhos.test.ts`. O que faltava era medir a **junção**: as duas na
 * ordem certa, com o resultado virando `Location`. Foi exatamente ali que a #13
 * errou e nenhuma trava viu.
 *
 * ## Por que os laços percorrem `IDIOMAS`
 *
 * Porque com um idioma só nenhuma asserção distingue "a home do idioma que
 * casou" de "a home do idioma padrão": as duas dão `/en`. O defeito da #396 era
 * invisível por isso, e seguiria invisível num teste que datilografasse `/en`.
 *
 * Percorrendo `IDIOMAS`, a cobrança nasce junto com o segundo idioma, sem
 * ninguém vir editar este arquivo. É o contrário da lista `PENDENTES` de
 * `caminhos.test.ts`, que é datilografada e por isso apodreceu — foi assim que
 * a tela de produtos ficou de fora dela.
 *
 * Medido na cópia com `IDIOMAS = ["en", "fr"]`, antes e depois do conserto:
 *
 * | endereço | com o conserto | com o idioma descartado |
 * | --- | --- | --- |
 * | `/en/products` | 307 → `/en` | 307 → `/en` |
 * | `/fr/products` | 307 → **`/fr`** | 307 → **`/en`** |
 *
 * ## O que este arquivo não cobre
 *
 * `MOSTRAR_PRODUTOS` é avaliada no carregar do módulo, e `NEXT_PUBLIC_` é
 * substituída em tempo de compilação — então aqui a bandeira está sempre
 * desligada, que é o estado da produção. A tela com a bandeira **ligada** se
 * mede em build próprio, e está no PR da #13.
 *
 * E, o que é mais fácil de esquecer: **chamar `middleware()` pula o que o Next
 * faz antes dele** (#402). A normalização de barra no fim é o caso medido —
 * daqui, `/en/products/` chega inteiro à função e sai 307 para `/en/`; em
 * produção ele nunca chega, porque o Next responde 308 para `/en/products`
 * antes. Então conclusão tirada só daqui descreve um pipeline que não é o de
 * verdade, e por isso as medições de produção desta família se fazem com
 * `curl`, não com esta sonda.
 */
describe("middleware", () => {
  function pedir(caminhoPedido: string) {
    const resposta = middleware(
      new NextRequest(new URL(`https://geogetips.com${caminhoPedido}`))
    );
    return {
      status: resposta.status,
      destino: resposta.headers.get("location"),
    };
  }

  it("rota atrás de bandeira desligada vai para a home DO MESMO idioma", () => {
    for (const idioma of IDIOMAS) {
      for (const chave of ROTAS_DE_BANDEIRA) {
        const { status, destino } = pedir(caminho(chave, idioma));

        expect(status, `${chave} em ${idioma}`).toBe(307);
        expect(destino, `${chave} em ${idioma} não foi para a home deste idioma`).toBe(
          `https://geogetips.com${caminho("home", idioma)}`
        );
      }
    }
  });

  it("endereço sem prefixo de idioma ganha o prefixo, e não a home", () => {
    // Este teste NÃO prova que a ordem das duas decisões importa — medido,
    // inverter as duas dá resultado idêntico em todas as entradas, e a
    // justificativa contrária que a #13 escreveu é falsa (#398).
    //
    // O que ele cobra é o resultado: quem digita sem o prefixo chega ao
    // endereço da tela, e não à home. No dia em que a bandeira ligar, é essa
    // linha que diz que ele chega à tela.
    const { status, destino } = pedir("/products");

    expect(status).toBe(307);
    expect(destino, "endereço sem prefixo não chegou ao endereço da tela").toBe(
      "https://geogetips.com/en/products"
    );
  });

  it("rota comum passa sem redirecionamento", () => {
    // Controle positivo: um `middleware` que redirecionasse tudo faria os dois
    // testes de cima passarem por motivo errado.
    const { status, destino } = pedir(caminho("painel"));

    expect(status, "a rota comum foi redirecionada").toBe(200);
    expect(destino).toBeNull();
  });

  it("endereço sem rota nenhuma também passa, para o 404 do site", () => {
    // O outro lado do controle: quem decide o 404 é `src/app/not-found.tsx`, e
    // o `middleware` não pode adivinhar quais caminhos existem. Se isto virar
    // redirecionamento, a tela de erro do site deixa de ser alcançável.
    const { status } = pedir("/en/nao-existe");

    expect(status, "endereço desconhecido foi redirecionado em vez de seguir").toBe(200);
  });
});
