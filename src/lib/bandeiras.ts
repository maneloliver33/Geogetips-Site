/**
 * As bandeiras de ambiente que ligam tela ainda não publicada.
 *
 * O site inteiro, até aqui, foi ao ar de uma vez: cada PR que mergeava aparecia
 * em `geogetips.com` no deploy seguinte. A #13 é a primeira tela que não pode
 * seguir esse caminho — ela existe para **ser construída à vista**, enquanto
 * produto e serviço ainda não existem, e quem decide quando ela aparece é o
 * dono do site, não o merge.
 *
 * Então a tela mora na `main`, com teste e build passando como qualquer outra,
 * e a bandeira decide se ela responde. Desligada, a rota **redireciona**
 * para a home — 307, decidido no `middleware` antes de qualquer
 * renderização — e os links para ela não são desenhados. Não é página
 * escondida com aviso: é página que não está publicada.
 *
 * Responder erro seria o desenho óbvio, e não funciona: a casca completa do
 * documento é a do `/_not-found` que o build gera como arquivo, e nada que
 * passe por renderização chega nela. Medido três vezes, e registrado na
 * #390 para a segunda tela atrás de bandeira não gastar os mesmos builds.
 *
 * ## Por que não é a mesma leitura de `modoDemonstracao`
 *
 * `src/lib/sheets.ts` já lê uma variável de ambiente, e **de propósito** com
 * regra diferente: ela liga só com `"1"`, e recusa `true`. O motivo está no
 * docblock dela e é específico — a variável do mock já está (ou pode estar)
 * posta na Vercel com um valor que ninguém daqui consegue ler, e passar a
 * aceitar `true` acenderia a faixa de demonstração no site ao vivo às cegas.
 * A #368 é essa decisão, e é do Carlos.
 *
 * Esta variável não tem esse passado: ela nasce aqui, não está posta em
 * ambiente nenhum, e o valor que alguém vai digitar quando quiser ligá-la é o
 * que esta linha decidir. Por isso aceita as cinco grafias de `LIGA` que uma
 * pessoa escreve sem pensar — `1`, `true`, `yes`, `on`, `sim` — em vez de
 * herdar uma restrição que só faz sentido do outro lado.
 *
 * Não são duas cópias da mesma regra: são **duas regras diferentes**, e a
 * diferença é decidida. Quem vier unificá-las tem de escolher qual das duas
 * sobrevive, e escolher a generosa muda o que a produção faz. Está escrito nos
 * dois lados para que a unificação não aconteça por parecer limpeza.
 *
 * ## A direção segura é desligado
 *
 * Valor que não se entende desliga, e reclama nomeando a variável. Para uma
 * tela que anuncia produto que ainda não existe, aparecer sem querer é pior
 * que não aparecer querendo.
 */

/** As grafias que ligam. */
const LIGA = ["1", "true", "yes", "on", "sim"];

/** As grafias que desligam sem ambiguidade — e o vazio, que é a ausência. */
const DESLIGA = ["", "0", "false", "no", "off", "nao", "não"];

/**
 * Lê uma bandeira de ambiente, e **reclama** quando o valor não liga nem
 * desliga.
 *
 * As três respostas, como em `modoDemonstracao`:
 *
 * - uma grafia de `LIGA`: liga, calado.
 * - vazio ou uma grafia de `DESLIGA`: desliga, calado. Quem escreve um destes
 *   quer desligar, e não há nada a avisar.
 * - qualquer outra coisa: desliga e reclama, nomeando a variável, mostrando o
 *   valor e dizendo como se liga.
 *
 * O `variavel` é argumento e não vem de `process.env`: a mensagem precisa dizer
 * **qual** variável estava errada, e quem lê o aviso não tem o código na frente.
 */
export function bandeiraLigada(bruto: string | undefined, variavel: string): boolean {
  const valor = (bruto ?? "").trim().toLowerCase();
  if (LIGA.includes(valor)) return true;
  if (DESLIGA.includes(valor)) return false;

  console.warn(
    `[bandeira] ${variavel} veio "${valor}", que não liga nem desliga — ` +
      `ficou DESLIGADA. Para ligá-la, o valor é um de: ${LIGA.join(", ")}.`
  );
  return false;
}

/**
 * A tela de produtos e serviços aparece?
 *
 * Desligada em produção até o Carlos autorizar, e é só esta variável que muda
 * isso — não há segundo interruptor. Quem liga em desenvolvimento põe
 * `NEXT_PUBLIC_SHOW_PRODUCTS=1` no `.env.local`.
 *
 * `NEXT_PUBLIC_` porque o menu e o rodapé são componentes de cliente: sem o
 * prefixo a variável não chega ao navegador, e os links ficariam escondidos no
 * servidor e desenhados no cliente — ou o contrário, que é pior.
 *
 * Isto é lido em tempo de **compilação**, como toda `NEXT_PUBLIC_`: virar a
 * variável na Vercel pede um build novo para ter efeito. É o comportamento
 * desejado — a tela muda por deploy, que é o que "eu autorizo quando subir"
 * quer dizer.
 */
export const MOSTRAR_PRODUTOS = bandeiraLigada(
  process.env.NEXT_PUBLIC_SHOW_PRODUCTS,
  "NEXT_PUBLIC_SHOW_PRODUCTS"
);
