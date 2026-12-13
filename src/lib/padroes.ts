/**
 * Os valores que o código **escreve e depois compara**.
 *
 * Eles parecem texto de tela, e não são: a planilha vem com célula vazia, o
 * código preenche com um padrão, e mais adiante **outro trecho compara contra
 * esse mesmo padrão** para decidir o que fazer. Traduzir um deles sem trocar a
 * comparação quebra comportamento — sem erro, sem teste vermelho e sem
 * diferença visível na tela, que é a pior combinação possível.
 *
 * Por isso eles moram aqui, e **não** em `src/texto/`. A fronteira da #127 é
 * essa: `src/texto/` é o que a pessoa lê; este arquivo é o que o código
 * compara. A virada de idioma da #218 traduziu `src/texto/` inteiro e **não**
 * tocou neste arquivo.
 *
 * ## Módulo folha, de propósito
 *
 * Não importa nada, e não pode passar a importar. `src/lib/date.ts` é
 * consumido por componentes de cliente, e o comentário de topo dele explica
 * por que: eles não podem alcançar `sheets.ts`, que puxa `fs` e `googleapis`.
 * Uma dependência aqui atravessaria essa fronteira por tabela.
 *
 * ## As duas armadilhas que este arquivo existe para evitar
 *
 * **O mesmo texto em dois papéis.** Nem toda aparição destas palavras é
 * sentinela:
 *
 * - `"—"` é sentinela em cinco lugares — a data que não deu para ler. Nos
 *   outros dez é texto de tela, o travessão de "não há valor" que aparece em
 *   "average odd —" e no ROI sem apostas. Só os cinco primeiros são daqui.
 * - `"Futebol"` é sentinela quando é o esporte que a planilha não informou, e
 *   continua sendo o padrão que `src/lib/esportes.ts` casa. De lá sai só a
 *   `chave` do catálogo, e o rótulo vem de `src/texto/selos.ts`, que a #218
 *   traduziu para "Football": aquele se traduziu, este não.
 *
 * ## As duas sentinelas que a #226 apagou, e por que apagar foi melhor que
 * traduzir
 *
 * Até a #226 este arquivo tinha mais duas: `ADM_GERAL = "Geral"` e
 * `SEM_CASA = "Sem Casa"`, escritas por `linhas.ts` quando a célula de adm ou
 * de casa vinha vazia. Elas não eram vocabulário da planilha — a planilha vem
 * com a célula **vazia**, e a palavra era invenção nossa —, e por isso iam à
 * tela em português num site inglês. Duas medições decidiram o conserto:
 *
 * 1. **A tela já mentia com elas.** `BookieBadge` procurava "Sem Casa" no
 *    registro das 99 casas, não achava, e caía no rótulo de reserva: a tela
 *    dizia "Sem Casa — bookmaker not yet registered", apresentando a sentinela
 *    como casa de apostas que faltava cadastrar. Traduzir o valor trocaria a
 *    palavra e manteria a mentira. (A frase de cadastro não existe mais: a
 *    #416 a tirou, porque 92% das apostas caíam nela.)
 * 2. **Traduzir tinha janela de defasagem; esvaziar não tem.** A comparação
 *    que esconde o selo do adm vive em `bets/page.tsx`, que é `"use client"`:
 *    a constante viaja no bundle do navegador, e a aposta chega do servidor a
 *    cada 60 s. Trocar o valor faria, entre o deploy e o recarregamento, dado
 *    novo encontrar constante velha. Com o campo vazio, `bet.tipster && …` já
 *    é falso, e o código antigo acerta com o dado novo.
 *
 * Esvaziar também fez duas guardas voltarem a funcionar. `stats.ts` tinha
 * `if (!b.casa) return;` para manter aposta sem casa fora do ranking de casas,
 * e ela **nunca disparava**, porque `linhas.ts` já havia preenchido o campo.
 *
 * Quem nomeia o campo vazio agora é `CAMPO_VAZIO`, em `src/texto/forma.ts`.
 * A regra que sobrou aqui é a mesma, e mais estreita: só entra neste arquivo
 * valor que o código **compara**, e todo valor que só vai à tela mora em
 * `src/texto/`.
 */

/** A data que não deu para ler. Escrita por `sheets.ts`, lida por `date.ts`. */
export const SEM_DATA = "—";

/** O esporte que a planilha não informou. */
export const ESPORTE_PADRAO = "Futebol";

/** O balde de esportes sem classificação, em `stats.ts`. Nasce como chave. */
export const OUTROS_ESPORTES = "Outros";
