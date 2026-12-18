import type { FullConfig } from "@playwright/test";

import { aquecer } from "../scripts/aquecimento.mjs";
import { ROTAS } from "./rotas";

/**
 * O segundo `globalSetup` da suíte: aquece as rotas antes do primeiro teste
 * (#133).
 *
 * Este arquivo é só a cola. A lógica, e o porquê dela, estão em
 * `scripts/aquecimento.mjs`, que é `.mjs` para poder ser medido por um teste
 * de unidade contra um servidor de mentira — o `include` do Vitest cobre
 * `scripts/`, e não cobre `e2e/`.
 *
 * A cola mora aqui, e não lá, por um motivo só: a lista de rotas sai de
 * `e2e/rotas.ts`, que é TypeScript. O Playwright compila o que põe no
 * `globalSetup`; um `.mjs` não importaria aquele arquivo.
 *
 * ## Por que a lista sai de `ROTAS` e não do `/sitemap.xml`
 *
 * Porque o conjunto certo é **o que a suíte visita**, e é esse que `ROTAS` é,
 * por construção: rota que a suíte visite sem estar ali já não teria teste.
 * O sitemap é outro conjunto — ele existe para buscadores, deixa a calculadora
 * de fora de propósito e emite endereços absolutos com `SITE_URL`.
 *
 * Derivar de `ROTAS` também é o que impede esta lista de apodrecer: rota nova
 * entra lá uma vez e aparece aqui sozinha.
 */
export default async function aquecerASuite(config: FullConfig) {
  const base = config.webServer?.url;
  const caminhos = Object.values(ROTAS).flatMap((porIdioma) => Object.values(porIdioma));
  await aquecer(base as string, caminhos);
}
