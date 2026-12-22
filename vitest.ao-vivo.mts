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
 * `scripts/casas-ao-vivo.ts` precisa do contrário: a planilha no ar. Ele não
 * pode entrar naquele include, senão o CI passaria a depender da rede e a dar
 * vermelho por motivo que não é código. E não pode ser um `.mjs` chamado por
 * `node`, porque importa `src/lib/sheets.ts`, cujos imports relativos não têm
 * extensão — o vitest é o único transpilador que o projeto declara.
 *
 * Daí este arquivo: mesmo alias, mesmo ambiente, outro include. Roda só quando
 * alguém pede, por `npm run checar:casas`.
 *
 * Sem `env: { TZ }`: o outro config fixa Tóquio para as contas de data não
 * dependerem do relógio de quem roda. Aqui não se mede data nenhuma — contam-se
 * nomes de casa —, e fixar fuso daria a impressão de que importa.
 */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["scripts/casas-ao-vivo.ts"],
    // A planilha inteira, em rede: o teto do vitest (5 s) não chega.
    testTimeout: 120_000,
  },
});
