import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * O include separado dos comandos que leem dado vivo.
 *
 * `vitest.config.mts` cobre `src/**` e `scripts/**` — e nenhum desses testes
 * toca na rede, de propósito: `src/lib/sheets.test.ts` e
 * `src/lib/planilhaPublica.test.ts` usam cordas de fixture, e a suíte de tela
 * compila com `NEXT_PUBLIC_USE_MOCK=1`.
 *
 * Os `scripts/*-ao-vivo.ts` precisam do contrário: a planilha no ar. Não podem
 * entrar naquele include, senão o CI passaria a depender da rede e a dar
 * vermelho por motivo que não é código. E não podem ser `.mjs` chamados por
 * `node`, porque importam `src/lib/sheets.ts`, cujos imports relativos não têm
 * extensão — o vitest é o único transpilador que o projeto declara.
 *
 * Daí este arquivo: mesmo alias, mesmo ambiente, outro include. Roda só quando
 * alguém pede.
 *
 * ## Por que o include é um molde, e cada comando aponta o seu arquivo
 *
 * Porque são dois — `checar:casas` e `checar:mercados` — e eles leem a mesma
 * planilha para perguntas diferentes. Include com o nome de um só obrigaria a
 * editar este arquivo a cada irmão novo; include de molde com comando sem
 * filtro faria cada um rodar os dois, e esperar a rede duas vezes para ver
 * metade do que se pediu. Então o molde mora aqui e o filtro mora no
 * `package.json`, ao lado do nome do comando.
 *
 * Sem `env: { TZ }`: o outro config fixa Tóquio para as contas de data não
 * dependerem do relógio de quem roda. Aqui não se mede data nenhuma — contam-se
 * nomes de casa e termos de mercado —, e fixar fuso daria a impressão de que
 * importa.
 */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["scripts/*-ao-vivo.ts"],
    // A planilha inteira, em rede: o teto do vitest (5 s) não chega.
    testTimeout: 120_000,
  },
});
