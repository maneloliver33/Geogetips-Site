import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { IDIOMAS } from "@/lib/caminhos";
import { textoDaForma } from "@/texto/forma";
import { ESPORTE_PADRAO, OUTROS_ESPORTES, SEM_DATA } from "./padroes";

/**
 * As sentinelas (#127).
 *
 * Dois trabalhos. O primeiro é a trava: estes três valores atravessam a
 * planilha, a agregação e a tela, e trocar um deles muda comportamento sem
 * mudar nada visível. O segundo é a cerca: `src/lib` não pode voltar
 * a escrever o literal, nem passar a importar texto de tela.
 *
 * Eram cinco. A #226 apagou `ADM_GERAL` e `SEM_CASA`, que não eram vocabulário
 * da planilha — a célula vem **vazia**, e a palavra era invenção nossa — e por
 * isso iam à tela em português. Hoje o campo vazio chega vazio e quem o nomeia
 * é `CAMPO_VAZIO`, de `src/texto/forma.ts`. A terceira guarda deste arquivo
 * é o outro lado dessa troca: as palavras do dicionário não podem voltar para
 * `src/lib`. Desde a #325 a cerca varre a pasta inteira, e não uma lista
 * de arquivos escolhidos — era o escopo que a frase prometia e a lista não
 * entregava.
 */

/**
 * Toda fonte de `src/lib`, varrida em vez de listada.
 *
 * Era a #325. Aqui havia uma lista datilografada de nove arquivos, e `src/lib`
 * tem **trinta e dois**. O docblock ainda dizia "são estes sete" — a lista
 * cresceu três vezes (#226, #274, #330) e a frase não acompanhou nenhuma.
 *
 * O buraco não era teórico: `src/lib/data.ts` tem oito `esporte: "Futebol"` e
 * `grep -c data.ts src/lib/padroes.test.ts` dava **zero**. Literal de sentinela
 * dentro de `src/lib`, e nada vermelho.
 *
 * Agora a varredura descobre, e o que fica de fora se declara com motivo. É o
 * inverso da lista velha: quem acrescenta arquivo a `src/lib` está coberto por
 * omissão, e quem quer ficar fora tem de escrever por quê.
 *
 * ## O que a cerca já pegou, e por que vale caro
 *
 * O conhecimento que estava nos comentários da lista velha, e que se perderia
 * ao apagá-la:
 *
 * - **`linhas.ts`** entrou na #226, e faltava desde o começo: é **este** o
 *   arquivo que escreve todas as sentinelas (`linhasParaBets`). As duas frases
 *   que a #226 tirou de lá — "Aposta Registrada" e "Aposta" — estavam
 *   datilografadas, sem import e sem literal de sentinela, e **nenhuma guarda
 *   as via**. É por isso que a terceira guarda existe.
 * - **`grupos.ts`**, também da #226, pelo motivo menos óbvio: `aplicarAtraso`
 *   filtra por `parseDateTimestamp(b.data)`, e `date.ts` compara contra o
 *   `SEM_DATA`. Aposta de data ilegível **sai** do recorte do grupo pago — a
 *   consequência aqui não é rótulo errado, é aposta que desaparece.
 * - **`esportes.ts`** entrou na #274, quando o catálogo saiu de dentro de um
 *   componente com a promessa de que `src/lib` compara e `src/texto` escreve.
 *   Promessa de comentário não segura nada; esta cerca segura.
 * - **`falhaDeLeitura.ts`** (#176) e **`respostaDeBets.ts`** (#330) são
 *   vocabulário de fronteira: os dois lados os importam, então rótulo de pessoa
 *   ali atravessa a fronteira em vez de ficar em `src/texto`.
 *
 * ## A cerca não alcança a tela, e é de propósito
 *
 * Lá as mesmas palavras aparecem legitimamente como texto: `apostas/page.tsx`
 * escreve "—" em cinco lugares como "não há valor". Varrer ali daria alarme
 * falso, e alarme falso treina gente a ignorar alarme.
 */
function fontesDeLib(): string[] {
  return readdirSync("src/lib", { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".ts") && !e.name.endsWith(".test.ts"))
    .map((e) => `src/lib/${e.name}`)
    .sort();
}

/**
 * As fontes de `src/lib` que escrevem a sentinela por direito.
 *
 * Só a **primeira** guarda as isenta — a do literal. As outras duas, do import
 * e da palavra do campo vazio, varrem os trinta e dois sem exceção nenhuma,
 * porque nenhum arquivo de `src/lib` tem motivo para importar `src/texto` nem
 * para datilografar frase de tela. Medido: zero acertos nos trinta e dois.
 */
const ESCREVEM_A_SENTINELA: Readonly<Record<string, string>> = {
  "src/lib/padroes.ts": "é onde as três nascem; varrê-lo seria a cerca se confirmando",
  "src/lib/data.ts":
    "dado de demonstração, servido só com o modo demonstração ligado: os oito " +
    "esportes de futebol são o valor CRU que a planilha entrega, a mesma palavra " +
    "em outro papel. Importar ESPORTE_PADRAO aqui mentiria — ele quer dizer " +
    "esporte não informado, e lá quer dizer jogo de futebol",
  "src/lib/types.ts":
    "a união de esportes é documental, e o `| string` no fim dela já a abre: o " +
    "literal ali é exemplo de valor possível, não comparação",
};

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

  it("a varredura achou as fontes de lib, e não uma pasta vazia", () => {
    // Controle positivo com valor que **não** sai da lista varrida — era o
    // defeito do antigo `toBe(CAMINHO_DE_DADOS.length)`, que conferia a lista
    // contra ela mesma e dava `0 === 0` sobre pasta vazia.
    expect(
      fontesDeLib().length,
      "a varredura não achou fonte nenhuma em src/lib"
    ).toBeGreaterThan(25);
  });

  it("a isenção não apodrece: todo arquivo dela existe, com motivo escrito", () => {
    // É o que impede esta lista de repetir o defeito da que ela substituiu.
    // Arquivo renomeado deixa a isenção pendurada, e a isenção pendurada
    // esconde a conferência do arquivo que tomou o nome dele.
    const noDisco = fontesDeLib();
    const fantasmas = Object.keys(ESCREVEM_A_SENTINELA).filter(
      (c) => !noDisco.includes(c)
    );

    expect(
      fantasmas,
      `isenção para arquivo que não existe mais:\n- ${fantasmas.join("\n- ")}`
    ).toEqual([]);

    for (const [caminho, motivo] of Object.entries(ESCREVEM_A_SENTINELA)) {
      expect(motivo.length, `${caminho} isento sem motivo escrito`).toBeGreaterThan(30);
    }
  });

  it("src/lib lê a constante, e não o literal", () => {
    const culpados: string[] = [];

    for (const caminho of fontesDeLib()) {
      if (caminho in ESCREVEM_A_SENTINELA) continue;
      const codigo = codigoSemComentario(caminho);
      if (codigo.length < 40) continue;

      for (const valor of [SEM_DATA, ESPORTE_PADRAO, OUTROS_ESPORTES]) {
        if (codigo.includes(`"${valor}"`)) culpados.push(`${caminho}: "${valor}"`);
      }
    }

    expect(
      culpados,
      `sentinela datilografada em src/lib. Trocar a constante deixaria este lugar para trás, e o código passaria a comparar contra duas verdades:\n- ${culpados.join("\n- ")}`
    ).toEqual([]);
  });

  it("src/lib não importa texto de tela", () => {
    // A inversão que a #127 existe para evitar: `src/texto/` é o que a pessoa
    // lê, e quem lê a planilha não pode depender disso. Se um dia precisar,
    // é sinal de que a decisão de texto subiu para o lugar errado.
    // O padrão é ancorado na barra de propósito: `src/lib/esportes.ts` e
    // `src/lib/stats.ts` importam `from "./texto"`, que é `src/lib/texto.ts` —
    // módulo de lib, e os dois estão certos. Padrão solto deixaria a cerca
    // vermelha na main em dois arquivos sem defeito nenhum.
    //
    // E cobre o caminho relativo, que antes passava em pé: só `@/texto` era
    // vigiado, e um `from "../texto/forma"` entrava calado.
    const culpados: string[] = [];
    for (const caminho of fontesDeLib()) {
      const codigo = codigoSemComentario(caminho);
      if (/from ["'](?:@\/texto|\.\.\/texto)\//.test(codigo)) culpados.push(caminho);
    }

    expect(
      culpados,
      `arquivo de src/lib importando src/texto. A seta que a #151 decidiu é texto para lib, e nunca o contrário:\n- ${culpados.join("\n- ")}`
    ).toEqual([]);
  });

  it("src/lib não datilografa a palavra do campo vazio", () => {
    // O outro lado da #226. Não dá para proibir o import e deixar a cópia à
    // mão passar: era exatamente assim que "Aposta Registrada" e "Aposta"
    // viviam em `linhas.ts` — sem import, sem literal de sentinela e sem
    // guarda nenhuma.
    //
    // Quem tiver de preencher campo vazio tem dois caminhos, e os dois passam
    // pela tela: ou a tela escreve `campo || CAMPO_VAZIO.x`, ou a palavra nova
    // entra em `src/texto/forma.ts` ao lado destas.
    //
    // ## Por que varre TODOS os idiomas, e não só o publicado (#467)
    //
    // Porque `CAMPO_VAZIO` virou `textoDaForma(idioma).campoVazio`, e a
    // tradução óbvia desta linha — `textoDaForma("en").campoVazio` — deixaria
    // a cerca valendo só para o inglês. No dia do segundo idioma, a palavra
    // nova datilografada em `src/lib` passaria verde: é a mesma forma de
    // defeito que a #448 e a #463 nomearam neste projeto, uma guarda que fica
    // verde dizendo a coisa errada.
    //
    // Percorrer `IDIOMAS` faz a cerca crescer sozinha com o idioma. Enquanto
    // houver um só, o laço roda uma vez e o resultado é o mesmo de antes.
    const culpados: string[] = [];
    const palavras = IDIOMAS.flatMap((idioma) =>
      Object.values(textoDaForma(idioma).campoVazio).map((valor) => ({ idioma, valor }))
    );
    for (const caminho of fontesDeLib()) {
      const codigo = codigoSemComentario(caminho);
      for (const { idioma, valor } of palavras) {
        if (codigo.includes(valor)) culpados.push(`${caminho}: "${valor}" (${idioma})`);
      }
    }

    expect(
      culpados,
      `palavra do dicionário datilografada em src/lib. Era assim que "Aposta Registrada" vivia em linhas.ts, sem import e sem guarda nenhuma:\n- ${culpados.join("\n- ")}`
    ).toEqual([]);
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
