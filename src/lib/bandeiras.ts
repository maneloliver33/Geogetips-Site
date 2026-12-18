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
 * ## O que a bandeira **não** cobre: `public/` (#538)
 *
 * Ela esconde a **rota**, e não os arquivos que a rota desenha. Com a bandeira
 * desligada, `/en/products` sai 307 — e `/oddlogger/fechamento-mensal.png` sai
 * **200**. Medido no site no ar, não deduzido.
 *
 * O motivo é de desenho e está no `rotaDeBandeira`: ela casa `/<idioma>/<slug>`
 * e o caminho inteiro. `/oddlogger/logo.png` não tem segmento de idioma, não é
 * um slug, devolve `null`, e o `middleware` deixa passar — o `matcher` dele
 * exclui só `_next/*`, então o pedido chega e é servido.
 *
 * **Decidido em 18/12/2026 que fica assim**, e não que se conserta: barrar
 * estático custaria um ramo a mais em todo pedido e uma lista de prefixos a
 * manter em dia, para proteger o que ninguém devia pôr ali de qualquer forma.
 *
 * A consequência é esta, e tem de ser lida antes de commitar imagem: **arquivo
 * em `public/` de rota atrás de bandeira está publicado no momento em que entra
 * na `main`**, e também no github.com, que é público. Foi por isso que os prints
 * do OddLogger foram borrados na #510 — a suposição de que a bandeira os
 * escondia era falsa.
 *
 * Responder erro seria o desenho óbvio, e não funciona: a casca completa do
 * documento é a do `/_not-found` que o build gera como arquivo, e nada que
 * passe por renderização chega nela. Medido três vezes, e registrado na
 * #390 para a segunda tela atrás de bandeira não gastar os mesmos builds.
 *
 * ## É a mesma leitura de `modoDemonstracao`, desde a #368
 *
 * Não era. Quando este módulo nasceu, `modoDemonstracao` em `src/lib/sheets.ts`
 * ligava só com `"1"` e recusava `true`, e a diferença era decidida: a
 * variável do mock podia já estar posta na Vercel com um valor que ninguém
 * daqui conseguia ler, e passar a aceitar `true` acenderia a faixa de
 * demonstração no site ao vivo às cegas. Estava escrito nos dois lados para a
 * unificação não acontecer por parecer limpeza.
 *
 * O Carlos leu o painel da Vercel: a variável **não existe** em produção. Com
 * isso o motivo da diferença deixou de existir, e manter duas listas iguais
 * seria a duplicação de verdade. `modoDemonstracao` passou a delegar para cá.
 *
 * O que a delegação **não** pode perder é o que só a mensagem dela tinha: a
 * etiqueta `[demonstração]` no log, que é por onde se procura, e a frase que
 * diz a consequência — o site serve dado real. Daí o terceiro argumento, em
 * vez de uma segunda cópia da regra.
 *
 * As cinco grafias de `LIGA` são as que uma pessoa escreve sem pensar: `1`,
 * `true`, `yes`, `on`, `sim`.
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
export function bandeiraLigada(
  bruto: string | undefined,
  variavel: string,
  aviso: { etiqueta?: string; consequencia?: string } = {}
): boolean {
  const valor = (bruto ?? "").trim().toLowerCase();
  if (LIGA.includes(valor)) return true;
  if (DESLIGA.includes(valor)) return false;

  const etiqueta = aviso.etiqueta ?? "bandeira";
  const consequencia = aviso.consequencia ? `, e ${aviso.consequencia}` : "";
  console.warn(
    `[${etiqueta}] ${variavel} veio "${valor}", que não liga nem desliga — ` +
      `ficou DESLIGADA${consequencia}. ` +
      `Para ligá-la, o valor é um de: ${LIGA.join(", ")}.`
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

/**
 * A contagem de visitas roda? (#428)
 *
 * Só no site de verdade. A bandeira não é uma variável nossa: é a `VERCEL_ENV`,
 * que a própria Vercel escreve, e que vale `production`, `preview` ou
 * `development`. Comparar com `production` resolve dois problemas de uma vez, e
 * os dois foram medidos antes de a regra existir.
 *
 * ## Fora da Vercel, o contador é um erro de console
 *
 * O script mora em `/_vercel/insights/script.js`, caminho que **só existe na
 * Vercel**. Em `localhost` o servidor devolve o 404 do site, que é HTML, e o
 * navegador escreve duas linhas vermelhas:
 *
 * ```
 * Failed to load resource: the server responded with a status of 404 (Not Found)
 * Refused to execute script from '…/_vercel/insights/script.js' because its MIME
 * type ('text/html') is not executable, and strict MIME type checking is enabled.
 * ```
 *
 * Isso reprovou **sete** testes de tela na primeira versão da #428 —
 * `telas.spec.ts` e `hidratacao.spec.ts` e `tema.spec.ts` recolhem erro de
 * console e exigem lista vazia. Eles estavam certos: um erro de console que a
 * suíte aprende a ignorar é o próximo erro de verdade que ninguém vê.
 *
 * ## E prévia não pode gastar a cota
 *
 * `preview` também roda na Vercel, e um `VERCEL=1` contaria as visitas de todo
 * deploy de ramo junto com as do site. O plano Hobby dá **50 mil eventos por
 * mês**, compartilhados entre os projetos da conta, e ao bater o teto a coleta
 * **para** até o ciclo seguinte — não cobra a mais, simplesmente deixa de
 * contar. Número de prévia não é audiência, e gastaria o teto de quem é.
 *
 * ## Por que não tem interruptor nosso
 *
 * Porque um interruptor a mais é um jeito a mais de o site ir ao ar sem contar
 * nada, e ninguém perceber até alguém abrir o painel semanas depois. A direção
 * segura aqui é o contrário da `MOSTRAR_PRODUTOS`: tela que aparece sem querer
 * é pior que tela que não aparece; contagem que não acontece é pior que
 * contagem a mais.
 */
export function ambienteDeProducao(vercelEnv: string | undefined): boolean {
  return vercelEnv === "production";
}

/** A fiação. A regra está logo acima, onde o teste a alcança com um argumento. */
export const MEDIR_AUDIENCIA = ambienteDeProducao(process.env.VERCEL_ENV);
