import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { textoDosAvisos } from "./avisos";
import { textoDoErro } from "./erro";

/**
 * A trava da tela de erro (#127).
 *
 * Esta é a única seção do dicionário em que **nada** foi medido na tela
 * rodando: `error.tsx` só aparece quando um componente lança durante o
 * desenho, e não há rota que leve até lá. Nenhuma suíte de tela alcança estas
 * cinco frases, e por isso elas só têm esta trava — o que vale também para a
 * tradução delas.
 */

const T = textoDoErro(IDIOMA_PADRAO);

describe("texto da tela de erro", () => {
  it("o selo e o título dizem o que houve", () => {
    expect(T.selo).toBe("Something went wrong");
    expect(T.titulo).toBe("This screen did not load.");
  });

  it("a frase do meio promete que os números sobreviveram", () => {
    // É o motivo desta tela existir em vez da mensagem padrão do Next: num
    // site que vive de não esconder nada, a falha também precisa ser dita com
    // clareza.
    expect(T.texto).toBe(
      "It was the site that broke, not the numbers: they are all still in the " +
        "spreadsheet, exactly as the bot recorded them. Trying again usually fixes it."
    );
    expect(T.texto).toContain("in the spreadsheet");
  });

  it("os dois caminhos de volta são distintos", () => {
    expect(T.tentar).toBe("Try again");
    expect(T.inicio).toBe("Back to home");
  });

  it("o botão desta tela não diz o mesmo que o do aviso de leitura", () => {
    // "Try again" recarrega a tela; o de `avisos.ts` repete a leitura da
    // planilha. Frases parecidas, botões diferentes.
    //
    // A asserção lê o outro dicionário em vez de repetir a frase dele: em
    // português eram "Tentar de novo" e "Tentar novamente", duas frases que o
    // inglês colapsa com facilidade numa só. Comparar os dois lados é o que
    // deixa a divergência vermelha aqui, e não na tela.
    expect(T.tentar).not.toBe(textoDosAvisos(IDIOMA_PADRAO).erro.tentar);
  });

  it("nenhuma entrada de texto começa ou termina com espaço", () => {
    const sobrando: string[] = [];
    for (const [k, v] of Object.entries(T)) {
      if (typeof v === "string" && v !== v.trim()) sobrando.push(k);
    }
    expect(sobrando).toEqual([]);
  });
});
