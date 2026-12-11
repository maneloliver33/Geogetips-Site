import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAMPO_VAZIO } from "@/texto/forma";
import { ESPORTE_PADRAO, OUTROS_ESPORTES, SEM_DATA } from "./padroes";

/**
 * As sentinelas (#127).
 *
 * Dois trabalhos. O primeiro é a trava: estes três valores atravessam a
 * planilha, a agregação e a tela, e trocar um deles muda comportamento sem
 * mudar nada visível. O segundo é a cerca: o caminho de dados não pode voltar
 * a escrever o literal, nem passar a importar texto de tela.
 *
 * Eram cinco. A #226 apagou `ADM_GERAL` e `SEM_CASA`, que não eram vocabulário
 * da planilha — a célula vem **vazia**, e a palavra era invenção nossa — e por
 * isso iam à tela em português. Hoje o campo vazio chega vazio e quem o nomeia
 * é `CAMPO_VAZIO`, de `src/texto/forma.ts`. A terceira guarda deste arquivo
 * é o outro lado dessa troca: as palavras do dicionário não podem voltar para
 * o caminho de dados.
 */

/**
 * Onde as sentinelas nascem e são comparadas. São estes sete, e só.
 *
 * A cerca **não** alcança os arquivos de tela, e é de propósito: lá as mesmas
 * palavras aparecem legitimamente como texto. `apostas/page.tsx` escreve "—"
 * em cinco lugares como "não há valor". Varrer ali daria alarme falso, e
 * alarme falso treina gente a ignorar alarme.
 *
 * `src/lib/esportes.ts` entrou na #274 e é o caso de borda da lista: tem
 * `"futebol"` escrito e passa a primeira guarda de qualquer jeito, porque a
 * sentinela é `"Futebol"` e o padrão de busca é minúsculo — a comparação é
 * exata, com as aspas em volta.
 *
 * Ele entra aqui pela **segunda** guarda. A #274 tirou o catálogo de esportes
 * de dentro de um componente com a promessa de que `src/lib/` compara e
 * `src/texto/` escreve, e de que a dependência só vai num sentido. Promessa de
 * comentário não segura nada; esta cerca segura.
 */
const CAMINHO_DE_DADOS = [
  "src/lib/sheets.ts",
  "src/lib/stats.ts",
  "src/lib/date.ts",
  "src/lib/endereco.ts",
  // Entrou na #226, e faltava desde o começo: é **este** o arquivo que escreve
  // todas as sentinelas (`linhasParaBets`), e era o único de todo o caminho de
  // dados que a cerca não vigiava. As duas frases que a #226 tirou de lá —
  // "Aposta Registrada" e "Aposta" — estavam datilografadas, e nenhuma guarda
  // as via.
  "src/lib/linhas.ts",
  // Também da #226, e pelo motivo menos óbvio dos cinco: `aplicarAtraso` filtra
  // por `parseDateTimestamp(b.data)`, e `date.ts` compara contra o `SEM_DATA`.
  // Aposta de data ilegível **sai** do recorte do grupo pago — a consequência
  // aqui não é rótulo errado, é aposta que desaparece.
  "src/lib/grupos.ts",
  // Entrou na #274, com o catálogo de esportes. Ver o docblock acima: está
  // aqui pela guarda do import, não pela do literal.
  "src/lib/esportes.ts",
  // Entrou na #176, e também pela guarda do import: é o vocabulário de causa
  // da falha de leitura, e o dicionário importa o TIPO dele. A seta tem de
  // continuar `texto` → `lib`, e é esta linha que a segura.
  "src/lib/falhaDeLeitura.ts",
  // Entrou na #330, e pelo mesmo motivo que `falhaDeLeitura.ts`: é o
  // vocabulário de uma fronteira, e os dois lados dela o importam. A rota
  // escreve o contrato e o hook o lê — se um rótulo de pessoa entrar aqui,
  // ele atravessa a fronteira em vez de ficar em `src/texto`.
  "src/lib/respostaDeBets.ts",
];

/** Sem comentário: `endereco.ts` cita "Futebol,NFL" num docblock de exemplo. */
function codigoSemComentario(caminho: string): string {
  return readFileSync(caminho, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^[ \t]*\/\/.*$/gm, "");
}

describe("sentinelas", () => {
  it("valem exatamente o que o código já escrevia", () => {
    // A trava. Trocar qualquer uma destas linhas é mudar o que a planilha
    // preenche e o que o código compara ao mesmo tempo — e tem de ser decisão,
    // não efeito colateral de uma tradução.
    expect({ SEM_DATA, ESPORTE_PADRAO, OUTROS_ESPORTES }).toEqual({
      SEM_DATA: "—",
      ESPORTE_PADRAO: "Futebol",
      OUTROS_ESPORTES: "Outros",
    });
  });

  it("o caminho de dados lê a constante, e não o literal", () => {
    const culpados: string[] = [];
    let arquivosLidos = 0;

    for (const caminho of CAMINHO_DE_DADOS) {
      const codigo = codigoSemComentario(caminho);
      expect(codigo.length, `${caminho} veio vazio`).toBeGreaterThan(100);
      arquivosLidos += 1;

      for (const valor of [SEM_DATA, ESPORTE_PADRAO, OUTROS_ESPORTES]) {
        if (codigo.includes(`"${valor}"`)) culpados.push(`${caminho}: "${valor}"`);
      }
    }

    // Sem este guarda, uma lista de arquivos vazia passaria o laço inteiro.
    expect(arquivosLidos).toBe(CAMINHO_DE_DADOS.length);
    expect(culpados).toEqual([]);
  });

  it("o caminho de dados não importa texto de tela", () => {
    // A inversão que a #127 existe para evitar: `src/texto/` é o que a pessoa
    // lê, e quem lê a planilha não pode depender disso. Se um dia precisar,
    // é sinal de que a decisão de texto subiu para o lugar errado.
    for (const caminho of CAMINHO_DE_DADOS) {
      const codigo = codigoSemComentario(caminho);
      expect(codigo, `${caminho} importa de @/texto`).not.toMatch(/from ["']@\/texto/);
    }
  });

  it("o caminho de dados não datilografa a palavra do campo vazio", () => {
    // O outro lado da #226. Não dá para proibir o import e deixar a cópia à
    // mão passar: era exatamente assim que "Aposta Registrada" e "Aposta"
    // viviam em `linhas.ts` — sem import, sem literal de sentinela e sem
    // guarda nenhuma.
    //
    // Quem tiver de preencher campo vazio tem dois caminhos, e os dois passam
    // pela tela: ou a tela escreve `campo || CAMPO_VAZIO.x`, ou a palavra nova
    // entra em `src/texto/forma.ts` ao lado destas.
    const culpados: string[] = [];
    for (const caminho of CAMINHO_DE_DADOS) {
      const codigo = codigoSemComentario(caminho);
      for (const valor of Object.values(CAMPO_VAZIO)) {
        if (codigo.includes(valor)) culpados.push(`${caminho}: "${valor}"`);
      }
    }
    expect(culpados).toEqual([]);
  });
});

/**
 * Os cinco lugares por onde a frase de erro voltaria a virar tela (#176).
 *
 * ## Por que estrutural, e não lexical
 *
 * O jeito óbvio seria uma lista das catorze frases proibidas, grepada nos seis
 * arquivos. Duas coisas matam isso.
 *
 * Uma: "Erro desconhecido ao ler a planilha." não tem um acento sequer, e
 * passaria por qualquer varredura de acentuação — que é como se pegaria a
 * família inteira de uma vez.
 *
 * Duas, e é a decisiva: a frase do cabeçalho **continua** sendo composta em
 * `sheets.ts`, porque virou detalhe de log. Uma lista de frases proibidas
 * cruzada com `sheets.ts` ficaria vermelha no código do próprio conserto.
 *
 * Então se proíbe o **canal**, não a palavra. A frase não volta porque não há
 * onde pôr.
 */
const PORTAS_DA_FRASE = [
  {
    caminho: "src/lib/sheets.ts",
    // Todo `throw` daqui é `FalhaDeLeitura`, que leva causa num campo e texto
    // no `message` — e `message` nunca é serializado para a resposta. Um
    // `new Error("frase")` reabriria a cadeia inteira de uma vez.
    proibido: ["new Error("],
  },
  {
    caminho: "src/app/api/bets/route.ts",
    // `error:` em corpo de resposta é o campo que carregava a frase. E a rota
    // não pode ler o dicionário: ela responde cacheada por 60s, então um corpo
    // traduzido serviria um idioma a quem pediu outro.
    proibido: ["error:", 'from "@/texto'],
  },
  { caminho: "src/app/api/resumo/route.ts", proibido: ["error:", 'from "@/texto'] },
  {
    caminho: "src/hooks/useBets.ts",
    // Ler `json.error` é o terceiro salto, o que punha a frase na tela.
    proibido: ["json.error", "json?.error"],
  },
  { caminho: "src/hooks/useResumoMensal.ts", proibido: ["json.error", "json?.error"] },
];

describe("a frase de erro não tem por onde voltar", () => {
  it("nenhum dos cinco arquivos reabre o canal da frase", () => {
    const culpados: string[] = [];
    let arquivosLidos = 0;

    for (const { caminho, proibido } of PORTAS_DA_FRASE) {
      const codigo = codigoSemComentario(caminho);
      expect(codigo.length, `${caminho} veio vazio`).toBeGreaterThan(100);
      arquivosLidos += 1;

      for (const trecho of proibido) {
        if (codigo.includes(trecho)) culpados.push(`${caminho}: ${trecho}`);
      }
    }

    // A lição do guarda irmão, acima: lista vazia passaria o laço inteiro sem
    // conferir nada.
    expect(arquivosLidos).toBe(PORTAS_DA_FRASE.length);
    expect(culpados).toEqual([]);
  });
});
