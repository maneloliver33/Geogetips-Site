/**
 * Reprova `notFound()` alcançável em `src/app/` (#623).
 *
 * A régua e o porquê estão em `scripts/notfound.mjs`. Aqui fica a cerca e a
 * mensagem.
 *
 * ## A cerca
 *
 * Varredura que não achou chamada nenhuma sai verde sem medir, e é a forma
 * mais calada de uma trava falhar. Se o dia chegar em que `src/app/` não tem
 * `notFound()` em sítio nenhum, esta trava deixou de ter o que guardar e quem
 * a apagar decide isso por escrito — não por ela passar sozinha.
 */

import { CHAMADA, conferirNotFound, GUARDA, PASTA } from "./notfound.mjs";

const { arquivos, chamadas, desprotegidas } = conferirNotFound();

if (chamadas === 0) {
  console.error(
    `Li ${arquivos} arquivo(s) de ${PASTA} e não achei nenhuma chamada a \`${CHAMADA}()\`.\n\n` +
      "Isto não é bom sinal: a trava existe porque havia sete, e são elas que\n" +
      "a condição de idioma mantém fora de alcance. Ou a leitura quebrou, ou o\n" +
      "projeto deixou de usar `notFound()` — e aí apague esta conferência\n" +
      "dizendo por quê, em vez de a deixar a passar sem medir."
  );
  process.exit(1);
}

if (desprotegidas.length) {
  console.error(
    `notFound() alcançável: ${desprotegidas.length} de ${chamadas} chamada(s) em ${PASTA}.\n`
  );
  for (const { arquivo, linha, trecho } of desprotegidas) {
    console.error(`  ${arquivo}:${linha}`);
    console.error(`    ${trecho}`);
  }
  console.error(
    `\n\`${CHAMADA}()\` de dentro de rota que CASOU não recebe a casca do documento:` +
      '\no Next devolve `<html id="__next_error__">`, sem `lang` e sem as fontes.' +
      "\nQuem lê sem JS — o robô de prévia do Telegram, do WhatsApp, do Slack —" +
      "\nrecebe página branca. Prova de tela não apanha isso, porque o navegador" +
      "\nhidrata e a página aparece inteira." +
      "\n\nÉ defeito aberto do Next, não nosso, e a #390 tem o mecanismo com" +
      "\narquivo e linha. O que nos resta é não chegar lá." +
      `\n\nA forma que mantém isto fora de alcance é \`if (!${GUARDA}(…)) ${CHAMADA}();\`:` +
      "\no middleware garante que o idioma é sempre publicado, então a condição" +
      "\nnunca dá verdadeira pela web, e o 404 sai pelo arquivo estático de" +
      "\n`/_not-found`, que é gerado no build e não quebra." +
      "\n\nPrecisa de um 404 de verdade numa rota nova? O caminho é o desvio da" +
      "\n#13: redirecionar no `middleware`, que não tem corpo e por isso não tem" +
      "\ncasca para quebrar."
  );
  process.exit(1);
}

console.log(
  `notFound() em dia: ${chamadas} chamada(s) em ${arquivos} arquivos de ${PASTA}, todas atrás da condição de idioma.`
);
