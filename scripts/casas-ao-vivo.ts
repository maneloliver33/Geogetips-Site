/**
 * Confere a lista de casas em uso contra a planilha ao vivo.
 *
 * ## Por que não é um teste da suíte
 *
 * Porque lê dado vivo, e `BookieBadge.test.ts` já diz por que isso não entra na
 * bateria: "teste que lê dado vivo fica vermelho por motivo que não é código".
 * O CI também não tem credencial nenhuma — nem precisa, porque sem ela a
 * leitura cai no caminho público do gviz —, mas depender da rede para fechar um
 * PR trocaria uma trava por uma fonte de falso vermelho.
 *
 * Então a divisão é esta: quem reprova no CI é a trava de
 * `BookieBadge.test.ts`, contra a lista datilografada de `casas-em-uso.ts`;
 * quem mantém essa lista honesta é este comando, rodado à mão quando o mês
 * vira. Sem ele a lista apodrecia calada, que é exatamente o defeito da #564.
 *
 *     npm run checar:casas
 *
 * ## Por que corre sob o vitest, e não com `node`
 *
 * Porque precisa de `getBetsFromTab`, que vive em `src/lib/sheets.ts`, e o
 * `node` sozinho não importa esse arquivo: os imports de `src/lib` são
 * relativos e sem extensão, e o projeto não tem `tsx` nem `ts-node`. O vitest
 * é o único transpilador declarado como dependência — por isso este arquivo
 * roda por `vitest.ao-vivo.mts`, que é um include separado e NÃO entra no
 * `npm run teste`.
 *
 * ## O que ele não faz
 *
 * Não escreve `casas-em-uso.ts` sozinho. Imprime o que mudou e deixa a edição
 * para quem está a ver: lista gerada por máquina deixaria de ser afirmação
 * datilografada, e é justamente isso que a faz valer como segunda fonte contra
 * o registro — a mesma razão de `e2e/rotas.ts` não importar o mapa de caminhos
 * do site.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { CASAS_EM_USO, MEDIDO_EM } from "@/components/casas-em-uso";
import { ABA_TODOS } from "@/lib/constants";
import { getBetsFromTab } from "@/lib/sheets";
import { chaveDeCasa } from "@/lib/texto";
import { corpoDoRegistro } from "./sem-comentario.mjs";

/**
 * As grafias que o registro reivindica: nome e alias, lado a lado.
 *
 * O recorte vem de `sem-comentario.mjs` desde a #670. Antes dela esta função
 * fatiava o texto cru, e um `nome: "` escrito em comentário entrava na lista
 * como se fosse casa — então o comando diria que a planilha tem pílula para uma
 * casa que o registro nunca declarou.
 */
function grafiasDoRegistro(): string[] {
  return corpoDoRegistro(
    readFileSync(join("src", "components", "BookieBadge.tsx"), "utf8")
  )
    .split("\n  {")
    .slice(1)
    .flatMap((bloco) => {
      const nome = /nome: "([^"]+)"/.exec(bloco);
      if (!nome) return [];
      const a = /alias: \[([^\]]*)\]/.exec(bloco);
      return [nome[1], ...(a ? [...a[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [])];
    });
}

function alinhar(linhas: [string, string][]): string {
  const larg = Math.max(...linhas.map(([a]) => a.length));
  return linhas.map(([a, b]) => `  ${a.padEnd(larg)}  ${b}`).join("\n");
}

test("as casas da planilha ao vivo, contra a lista e contra o registro", async () => {
  // Teto largo: a planilha inteira, em rede, com todas as abas.
  const apostas = await getBetsFromTab(ABA_TODOS);

  // Controle positivo, e o motivo de este comando sair com erro em vez de
  // imprimir "tudo certo": leitura que falhou devolve lista vazia, e lista
  // vazia passaria por "nenhuma casa fora", que é o pior resultado possível.
  expect(
    apostas.length,
    "a planilha não devolveu aposta nenhuma — leitura falhou, e lista vazia não é lista limpa"
  ).toBeGreaterThan(50);

  const porCasa = new Map<string, number>();
  let semCasa = 0;
  for (const aposta of apostas) {
    // `casa` pode ser string vazia: a planilha permite a célula em branco, e o
    // modelo não inventa rótulo de reserva. Contar isso como casa daria uma
    // "casa sem nome" na lista.
    const nome = aposta.casa.trim();
    if (!nome) {
      semCasa++;
      continue;
    }
    porCasa.set(nome, (porCasa.get(nome) ?? 0) + 1);
  }

  const doRegistro = new Set(grafiasDoRegistro().map(chaveDeCasa));
  expect(doRegistro.size, "não li grafia nenhuma do registro").toBeGreaterThan(100);

  const naLista = new Map(CASAS_EM_USO.map((c) => [chaveDeCasa(c.nome), c]));
  const vivas = [...porCasa.entries()]
    .map(([nome, apostas_]) => ({ nome, apostas: apostas_, chave: chaveDeCasa(nome) }))
    .sort((a, b) => b.apostas - a.apostas);

  const total = vivas.reduce((s, c) => s + c.apostas, 0);
  const semPilula = vivas.filter((c) => !doRegistro.has(c.chave));
  const foraDaLista = vivas.filter((c) => !naLista.has(c.chave));
  const soNaLista = CASAS_EM_USO.filter(
    (c) => !vivas.some((v) => v.chave === chaveDeCasa(c.nome))
  );
  const fatia =
    total === 0 ? 0 : (100 * semPilula.reduce((s, c) => s + c.apostas, 0)) / total;

  console.log(
    [
      "",
      `Planilha ao vivo: ${total} apostas com casa, ${vivas.length} casas distintas.` +
        (semCasa ? ` (${semCasa} apostas com a célula CASA em branco.)` : ""),
      `Lista de casas-em-uso.ts: ${CASAS_EM_USO.length} casas, medida em ${MEDIDO_EM}.`,
      "",
      `SEM PÍLULA: ${semPilula.length} casa(s), ${fatia.toFixed(2)}% das apostas.`,
      semPilula.length
        ? alinhar(semPilula.map((c) => [c.nome, `${c.apostas} aposta(s)`]))
        : "  nenhuma",
      "",
      `FORA DA LISTA datilografada: ${foraDaLista.length} casa(s).`,
      foraDaLista.length
        ? `${alinhar(
            foraDaLista.map((c) => [`{ nome: "${c.nome}", apostas: ${c.apostas} },`, ""])
          )}\n  ^ acrescente estas a src/components/casas-em-uso.ts e atualize MEDIDO_EM.`
        : "  nenhuma",
      "",
      `NA LISTA e já não aparecem na planilha: ${soNaLista.length}.`,
      soNaLista.length
        ? `${alinhar(soNaLista.map((c) => [c.nome, `${c.apostas} na última medição`]))}` +
          "\n  ^ não se apagam por sumirem de um mês: a lista é histórico, não fotografia."
        : "  nenhuma",
      "",
    ].join("\n")
  );

  // Este comando não reprova por casa sem pílula — quem reprova é a trava de
  // `BookieBadge.test.ts`, depois de a lista ser atualizada. Reprovar aqui
  // também faria o mesmo defeito acusar duas vezes, e esconderia o relatório
  // atrás de uma falha de asserção.
  expect(
    foraDaLista.map((c) => c.nome),
    "a planilha tem casa que a lista datilografada não conhece: atualize casas-em-uso.ts"
  ).toEqual([]);
});
