import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  caminho,
  CHAVES_DE_ROTA,
  destinoDoIdioma,
  type ChaveDeRota,
  FORA_DO_IDIOMA,
  IDIOMA_PADRAO,
  IDIOMAS,
  idiomaPublicado,
  ROTAS_DE_BANDEIRA,
  rotaDeBandeira,
  mesmaRotaEm,
  rotaDoCaminho,
  textoEm,
} from "./caminhos";

/**
 * Os endereços do site (#128).
 *
 * Os valores esperados aqui são **datilografados**, e não montados com
 * `caminho()`. Montar com a própria função faria o teste concordar com ela em
 * qualquer valor que ela devolvesse.
 */
describe("caminho", () => {
  it("a home é o próprio prefixo, sem barra sobrando", () => {
    // `/en/` sairia no canônico e no sitemap como um endereço diferente de
    // `/en`, e o Next ainda redirecionaria um para o outro.
    expect(caminho("home")).toBe("/en");
  });

  it("os slugs são os aprovados, em inglês", () => {
    expect(caminho("painel")).toBe("/en/dashboard");
    expect(caminho("apostas")).toBe("/en/bets");
    expect(caminho("historico")).toBe("/en/history");
    expect(caminho("adms")).toBe("/en/tipsters");
    expect(caminho("estatisticas")).toBe("/en/stats");
    expect(caminho("perguntas")).toBe("/en/faq");
    expect(caminho("calculadora")).toBe("/en/calculator");
    expect(caminho("termos")).toBe("/en/terms");
    expect(caminho("privacidade")).toBe("/en/privacy");
    expect(caminho("produtos")).toBe("/en/products");
  });

  it("e nenhuma rota fica de fora dessas duas provas (#442)", () => {
    // O nome do `it` acima dizia "os nove slugs" e o corpo afirmava dez:
    // `produtos` entrou depois e o número escrito ao lado envelheceu sem nada
    // ficar vermelho. A correção não é trocar nove por dez — é parar de contar
    // na prosa e passar a provar.
    //
    // Esta lista é datilografada como os valores acima, e pelo mesmo motivo. O
    // que ela compara é **quais chaves existem**, nunca o endereço de nenhuma:
    // o docblock do `describe` proíbe montar valor esperado com `caminho()`,
    // e aqui não se monta valor nenhum.
    //
    // `home` entra porque ela é chave de rota como as outras; o endereço dela
    // é conferido no primeiro `it`, que é onde a regra da barra sobrando mora.
    const CONFERIDAS = [
      "home",
      "painel",
      "apostas",
      "historico",
      "adms",
      "estatisticas",
      "perguntas",
      "calculadora",
      "termos",
      "privacidade",
      "produtos",
      "oddlogger",
    ];

    expect([...CONFERIDAS].sort()).toEqual([...CHAVES_DE_ROTA].sort());
  });

  it("toda chave tem caminho, e nenhum repete", () => {
    const todos = CHAVES_DE_ROTA.map((chave) => caminho(chave));
    // A contagem é datilografada de propósito: derivar de `CHAVES_DE_ROTA`
    // faria o teste conferir a lista contra ela mesma, e apagar uma chave
    // ficaria verde. Quem acrescenta rota vem mexer aqui, que é o pedido.
    //
    // Doze desde o manual do OddLogger. A décima primeira (`produtos`) e a décima
    // segunda (`manualOddlogger`) são as que podem redirecionar com a chave declarada — ela depende de bandeira de ambiente, e o mapa de
    // caminhos não consulta bandeira. O docblock de `SLUG` diz por quê.
    expect(todos).toHaveLength(12);
    expect(new Set(todos).size).toBe(todos.length);
    for (const c of todos) expect(c.startsWith(`/${IDIOMA_PADRAO}`)).toBe(true);
  });
});

/**
 * A rota atrás de bandeira, reconhecida pelo caminho (#13).
 *
 * Função pura, aqui fora do `middleware` pelo mesmo motivo que
 * `destinoDoIdioma`: a decisão se testa sem subir servidor.
 */
/**
 * A volta de `caminho()`, que o seletor de idioma da #446 vai usar.
 *
 * As provas aqui são de **escopo** e de **borda**, não de cada endereço um por
 * um: a primeira percorre `CHAVES_DE_ROTA` e `IDIOMAS`, então rota nova e
 * idioma novo entram na conta sem ninguém vir editar lista — ao contrário da
 * `PENDENTES` lá embaixo, que é datilografada e por isso apodreceu (#396).
 */
describe("rotaDoCaminho", () => {
  it("fecha o círculo: todo caminho que `caminho()` monta volta na chave dele", () => {
    for (const idioma of IDIOMAS) {
      for (const chave of CHAVES_DE_ROTA) {
        expect(rotaDoCaminho(caminho(chave, idioma)), `${chave} em ${idioma}`).toEqual({
          chave,
          idioma,
        });
      }
    }
  });

  it("reconhece a home, que tem slug vazio", () => {
    // A home é o caso que uma implementação por `startsWith` erraria: o slug
    // dela é `""`, então `/en` é prefixo de **todos** os outros caminhos. Com
    // igualdade exata ela é só mais uma entrada; esta prova é o que impede
    // alguém de trocar a comparação por prefixo e achar que passou.
    expect(rotaDoCaminho("/en")).toEqual({ chave: "home", idioma: "en" });
    expect(rotaDoCaminho("/en/")).toEqual({ chave: "home", idioma: "en" });
  });

  it("casa o caminho inteiro, e não o começo dele", () => {
    // Decidido, e não acidente: nenhuma rota do `SLUG` tem rota filha hoje, e
    // dizer que `/en/bets/123` "é apostas" faria o seletor prometer página que
    // o site não tem. No dia em que existir rota filha, estas duas acusam.
    for (const caso of ["/en/productsx", "/en/products/extra", "/en/dashboard/2026"]) {
      expect(rotaDoCaminho(caso), caso).toBeNull();
    }
  });

  it("não vê rota no que está fora do idioma", () => {
    // Esta é a prova que sustenta a afirmação do docblock: a igualdade exata
    // já exclui `FORA_DO_IDIOMA` e endereço com ponto, então guarda explícita
    // para eles seria linha que nenhuma entrada alcança. Se um dia passar a
    // ser alcançável — slug com ponto, idioma chamado `api` —, aqui fica
    // vermelho, e é aí que a guarda se escreve.
    for (const fora of FORA_DO_IDIOMA) {
      expect(rotaDoCaminho(`/${fora}`), fora).toBeNull();
      expect(rotaDoCaminho(`/${fora}/bets`), `${fora}/bets`).toBeNull();
    }
    for (const caso of ["/favicon.ico", "/en/sitemap.xml", "/opengraph-image.png"]) {
      expect(rotaDoCaminho(caso), caso).toBeNull();
    }
  });

  it("não aceita endereço sem o prefixo de idioma", () => {
    // Quem trata esse caso é `destinoDoIdioma`, antes, e devolver a chave aqui
    // faria o seletor montar endereço a partir de rota que o visitante nunca
    // pediu nesse idioma.
    for (const chave of CHAVES_DE_ROTA) {
      const semIdioma = caminho(chave).replace(`/${IDIOMA_PADRAO}`, "") || "/";
      expect(rotaDoCaminho(semIdioma), semIdioma).toBeNull();
    }
  });

  it("não vê rota em idioma que não está publicado", () => {
    // O laço é sobre `IDIOMAS`, então um código de idioma plausível mas não
    // publicado tem de dar `null` — senão o seletor aceitaria `/fr/dashboard`
    // hoje e mandaria a pessoa para uma página que não existe.
    for (const inventado of ["fr", "pt-BR", "es", "xx"]) {
      if ((IDIOMAS as readonly string[]).includes(inventado)) continue;
      for (const chave of CHAVES_DE_ROTA) {
        const alheio = caminho(chave).replace(`/${IDIOMA_PADRAO}`, `/${inventado}`);
        expect(rotaDoCaminho(alheio), alheio).toBeNull();
      }
    }
  });
});

/**
 * E a de bandeira é a de cima com filtro de escopo — não um segundo laço.
 *
 * As provas desta seção continuam as mesmas de antes da #445 de propósito: elas
 * são o que mostra que reescrever `rotaDeBandeira` em cima de `rotaDoCaminho`
 * não mudou nenhuma resposta dela.
 */
describe("mesmaRotaEm", () => {
  it("leva à mesma rota, em cada idioma publicado", () => {
    for (const de of IDIOMAS) {
      for (const para of IDIOMAS) {
        for (const chave of CHAVES_DE_ROTA) {
          expect(
            mesmaRotaEm(caminho(chave, de), para),
            `${chave}: de ${de} para ${para}`
          ).toBe(caminho(chave, para));
        }
      }
    }
  });

  it("cai na home quando o endereço não é de rota conhecida", () => {
    // Não é desistência: é o único endereço que seguramente existe no idioma
    // escolhido. Devolver `null` aqui faria cada chamador decidir de novo, e a
    // decisão errada é silenciosa — `href` vazio parece link e não leva a
    // lugar nenhum.
    for (const idioma of IDIOMAS) {
      for (const caso of ["/en/nao-existe", "/en/bets/123", "/api/bets", "/", ""]) {
        expect(mesmaRotaEm(caso, idioma), `${caso} em ${idioma}`).toBe(
          caminho("home", idioma)
        );
      }
    }
  });

  it("leva a busca junto, que é onde mora o estado da tela (#458)", () => {
    // O defeito que a issue mediu: quem tinha filtrado por esporte e casa
    // trocava de idioma e recomeçava a filtrar. Não é perda de página — é perda
    // de trabalho.
    for (const idioma of IDIOMAS) {
      expect(mesmaRotaEm(caminho("painel"), idioma, "janela=90D")).toBe(
        `${caminho("painel", idioma)}?janela=90D`
      );
      expect(
        mesmaRotaEm(caminho("apostas"), idioma, "esporte=Football&casa=Bet365")
      ).toBe(`${caminho("apostas", idioma)}?esporte=Football&casa=Bet365`);
    }
  });

  it("aceita a busca com e sem `?`, porque as duas fontes discordam", () => {
    // `useSearchParams().toString()` devolve sem o `?`; `window.location.search`
    // devolve com. Normalizar na função é uma linha; errar o lado disso no ponto
    // de chamada dá `?janela=90D` colado sem separador, e nada reprova.
    for (const idioma of IDIOMAS) {
      const esperado = `${caminho("painel", idioma)}?janela=90D`;
      expect(mesmaRotaEm(caminho("painel"), idioma, "janela=90D")).toBe(esperado);
      expect(mesmaRotaEm(caminho("painel"), idioma, "?janela=90D")).toBe(esperado);
    }
  });

  it("sem busca não inventa `?`, nem com busca vazia", () => {
    // Um `?` pendurado no fim muda o endereço canônico e aparece no histórico.
    for (const idioma of IDIOMAS) {
      for (const vazia of [undefined, "", "?"]) {
        expect(
          mesmaRotaEm(caminho("painel"), idioma, vazia),
          `busca ${JSON.stringify(vazia)}`
        ).toBe(caminho("painel", idioma));
      }
    }
  });

  it("a busca sobrevive também quando a rota não é conhecida", () => {
    // A queda na home é decisão da #446 e continua valendo. O que esta prova
    // fixa é que ela não vira desculpa para jogar a busca fora junto: a pessoa
    // perde a página, não os filtros.
    for (const idioma of IDIOMAS) {
      expect(mesmaRotaEm("/en/nao-existe", idioma, "janela=90D")).toBe(
        `${caminho("home", idioma)}?janela=90D`
      );
    }
  });

  it("nunca devolve endereço vazio nem sem prefixo de idioma", () => {
    // A garantia que o seletor depende: todo `href` que ele monta é endereço
    // de verdade. Percorre as rotas e um punhado de lixo, e cobra a forma.
    const entradas = [
      ...CHAVES_DE_ROTA.map((c) => caminho(c)),
      "/en/nao-existe",
      "/api/bets",
      "/favicon.ico",
      "/",
    ];
    for (const idioma of IDIOMAS) {
      for (const entrada of entradas) {
        for (const busca of ["", "janela=90D", "?janela=90D"]) {
          const destino = mesmaRotaEm(entrada, idioma, busca);
          expect(destino.length, `${entrada} deu endereço vazio`).toBeGreaterThan(0);
          expect(destino.startsWith(`/${idioma}`), `${entrada} deu ${destino}`).toBe(
            true
          );
          // As três formas de endereço mal montado que esta função poderia
          // produzir se alguém mexesse nela: `?` duplicado (não tirar o da
          // frente), `?` sem nada depois (pôr o separador com busca vazia) e
          // barra dobrada.
          //
          // A barra dobrada não é alcançável hoje — `base` vem sempre de
          // `caminho()`, e nenhum slug termina em barra —, e está aqui pela
          // forma, não por defeito presente. A primeira versão deste comentário
          // prometia as três e o regex só media duas; nomear uma cerca que não
          // existe é pior do que não ter a cerca, porque quem lê confia nela.
          expect(destino, `${entrada} com "${busca}" deu ${destino}`).not.toMatch(
            /\?\?|\?$|\/\//
          );
        }
      }
    }
  });
});

describe("rotaDeBandeira", () => {
  it("reconhece o caminho da rota de bandeira, com e sem barra no fim", () => {
    expect(rotaDeBandeira("/en/products")).toEqual({ chave: "produtos", idioma: "en" });
    // O recorte de barra no fim, e NÃO porque o pedido chegue assim da
    // internet: o Next normaliza antes do middleware (#402). Medido em
    // produção — `/en/products/` responde 308 para `/en/products`, e
    // `/en/dashboard/` também, que mostra ser normalização genérica. O
    // middleware não emite 308 em lugar nenhum do código dele.
    //
    // Quem chega com barra no fim é quem chama esta função direto: estes
    // testes, e a sonda de `src/middleware.test.ts`. O recorte mantém a função
    // honesta para eles, e é esse o motivo de ele ficar.
    expect(rotaDeBandeira("/en/products/")).toEqual({ chave: "produtos", idioma: "en" });
  });

  it("devolve o idioma que casou, em todos os idiomas publicados", () => {
    // Percorre `IDIOMAS` de propósito: hoje é um, e no dia do segundo esta
    // asserção cobre o caminho novo sem ninguém vir editá-la. É o contrário da
    // lista `PENDENTES` lá embaixo, que é datilografada e por isso apodreceu —
    // foi assim que esta tela ficou de fora dela (#396).
    //
    // O idioma tem de sobreviver daqui até o redirecionamento: o `middleware`
    // usa `bandeira.idioma` para montar a home. Antes do #396 a função
    // devolvia só a chave, e quem pedia `/fr/products` com a bandeira
    // desligada caía na home inglesa.
    for (const idioma of IDIOMAS) {
      for (const chave of ROTAS_DE_BANDEIRA) {
        expect(rotaDeBandeira(caminho(chave, idioma)), `${chave} em ${idioma}`).toEqual({
          chave,
          idioma,
        });
      }
    }
  });

  it("não confunde rota nenhuma com ela", () => {
    for (const caso of [
      "/en",
      "/en/dashboard",
      "/en/bets",
      "/en/calculator",
      // Sem prefixo de idioma: quem trata é `destinoDoIdioma`, antes. Devolver
      // a chave aqui faria o `middleware` mandar para a home quem merecia
      // o prefixo de idioma — dois redirecionamentos diferentes, e o errado.
      "/products",
      // Prefixo do caminho, e caminho mais fundo: nenhum dos dois é a rota.
      "/en/productsx",
      "/en/products/extra",
      "/",
    ]) {
      expect(rotaDeBandeira(caso), caso).toBeNull();
    }
  });

  it("toda rota declarada atrás de bandeira existe de verdade", () => {
    // Controle positivo, e cerca contra lista que apodrece: entrada aqui com
    // chave que saiu do `SLUG` nem compila, e lista vazia deixaria os dois
    // testes de cima sem o que reconhecer — o primeiro ficaria vermelho, mas o
    // segundo passaria calado, que é o que este pega.
    expect(ROTAS_DE_BANDEIRA.length, "a lista de rotas de bandeira veio vazia").toBe(2);

    for (const chave of ROTAS_DE_BANDEIRA) {
      expect(CHAVES_DE_ROTA, `${chave} não é rota`).toContain(chave);
      expect(rotaDeBandeira(caminho(chave))?.chave, `${chave} não se reconhece`).toBe(
        chave
      );
    }
  });

  it("é a geral recortada: reconhece o que ela reconhece, e só dentro do escopo", () => {
    // A trava do laço único (#445). Percorre **todas** as rotas e compara as
    // duas funções entrada por entrada: dentro de `ROTAS_DE_BANDEIRA` as duas
    // têm de dar a mesma resposta, e fora dela a de bandeira tem de dar `null`
    // enquanto a geral reconhece. Um laço próprio que divergisse — rota nova
    // acrescentada só num dos dois — fica vermelho aqui.
    const escopo = ROTAS_DE_BANDEIRA as readonly ChaveDeRota[];
    for (const idioma of IDIOMAS) {
      for (const chave of CHAVES_DE_ROTA) {
        const endereco = caminho(chave, idioma);
        const geral = rotaDoCaminho(endereco);
        expect(geral, `${endereco} não é rota para a geral`).not.toBeNull();
        if (escopo.includes(chave)) {
          expect(rotaDeBandeira(endereco), `${endereco} é de bandeira`).toEqual(geral);
        } else {
          expect(rotaDeBandeira(endereco), `${endereco} não é de bandeira`).toBeNull();
        }
      }
    }
  });
});

describe("textoEm", () => {
  it("o `/en` serve inglês, e diz isso", () => {
    // Entre a #128 e a #218 esta asserção dizia o contrário, e era verdade: as
    // rotas viraram primeiro e o dicionário depois, então o `lang`, o
    // `og:locale` e a chave do `hreflang` descreviam o texto que existia
    // — português — e não o endereço em que ele morava. A #218 traduziu, e os
    // dois lados passaram a coincidir.
    //
    // A asserção continua datilografada, e não montada de `IDIOMA_PADRAO`:
    // é ela que fica vermelha se alguém publicar um idioma sem traduzir o
    // dicionário dele, que é o erro que a tabela existe para tornar visível.
    expect(textoEm("en")).toEqual({ lang: "en", og: "en_US", nome: "English" });
  });

  it("todo idioma publicado tem as três etiquetas", () => {
    for (const idioma of IDIOMAS) {
      expect(textoEm(idioma).lang.length, idioma).toBeGreaterThan(0);
      expect(textoEm(idioma).og, idioma).toMatch(/^[a-z]{2}(_[A-Z]{2})?$/);
      // O `nome` entrou com a #446, e é o que o seletor de idioma escreve. Sem
      // ele o controle desenharia um item em branco — clicável, e sem dizer
      // para onde vai. Idioma publicado sem nome é defeito, não omissão.
      expect(textoEm(idioma).nome.trim().length, idioma).toBeGreaterThan(0);
    }
  });

  it("o português e o espanhol saem nos valores já decididos, se entrarem", () => {
    // Trava condicional, e é de propósito que ela não falhe hoje: os dois
    // idiomas ainda não estão publicados, e esta prova existe para que os
    // valores decididos não vivam só no corpo de uma issue.
    //
    // Decidido pelo dono em 13/12/2026, com a razão: o espanhol é o da
    // **América Latina**, então `es-419` e `og` mexicano. Publicar espanhol
    // genérico (`es`, `es_ES`) é escolher outro público, e é o erro que esta
    // prova pega — ele passaria por todas as outras, porque formato de etiqueta
    // continua válido.
    //
    // O segmento fica curto (`/es`, `/pt`) e a região vai só no `hreflang` e no
    // `og`: a tabela `TEXTO_EM` já tinha essa forma, e é o que permite endereço
    // curto sem perder a região para quem indexa.
    const DECIDIDOS: Record<string, { lang: string; og: string }> = {
      pt: { lang: "pt-BR", og: "pt_BR" },
      es: { lang: "es-419", og: "es_MX" },
    };

    for (const idioma of IDIOMAS) {
      const esperado = DECIDIDOS[idioma];
      if (!esperado) continue;
      expect(textoEm(idioma).lang, `o hreflang de /${idioma}`).toBe(esperado.lang);
      expect(textoEm(idioma).og, `o og:locale de /${idioma}`).toBe(esperado.og);
    }

    // E o controle que impede a prova de virar letra morta: se alguém publicar
    // um segmento de português ou espanhol com outro nome — `pt-br`, `es-419`
    // como segmento —, o mapa acima deixa de alcançá-lo e esta linha avisa.
    for (const idioma of IDIOMAS) {
      const raiz = idioma.split("-")[0];
      if (raiz !== "pt" && raiz !== "es") continue;
      expect(
        Object.keys(DECIDIDOS),
        `/${idioma} é ${raiz} e não está no mapa de valores decididos acima`
      ).toContain(idioma);
    }
  });

  it("cada idioma se escreve no próprio idioma, e não no da tela", () => {
    // A razão de ser do campo: quem não lê a língua em que o site está precisa
    // reconhecer a sua na lista. Por isso o nome não sai de dicionário — sairia
    // uma cópia por dicionário, e a que divergisse só apareceria para quem não
    // consegue conferir. O porquê longo está no docblock de `TEXTO_EM`.
    //
    // A prova possível hoje, com um idioma só, é que o nome do inglês é o nome
    // inglês dele. No dia do português, `Português` com cedilha e acento é o
    // que esta asserção vai cobrar — e `Portuguese` aqui ficaria vermelho.
    expect(textoEm("en").nome).toBe("English");
  });
});

describe("idiomaPublicado", () => {
  it("diz sim para o publicado e não para o resto", () => {
    expect(idiomaPublicado("en")).toBe(true);
    expect(idiomaPublicado("pt")).toBe(false);
    expect(idiomaPublicado("")).toBe(false);
    expect(idiomaPublicado("EN")).toBe(false);
  });
});

describe("destinoDoIdioma", () => {
  it("a raiz vai para o idioma padrão, sem barra no fim", () => {
    expect(destinoDoIdioma("/")).toBe("/en");
  });

  it("endereço sem idioma ganha o prefixo", () => {
    expect(destinoDoIdioma("/dashboard")).toBe("/en/dashboard");
    // O que não existe também ganha: é assim que ele cai no 404 **do site**,
    // com menu e com os seis atalhos, em vez da tela padrão do Next.
    expect(destinoDoIdioma("/nao-existe")).toBe("/en/nao-existe");
  });

  it("quem já tem idioma fica onde está", () => {
    expect(destinoDoIdioma("/en")).toBeNull();
    expect(destinoDoIdioma("/en/dashboard")).toBeNull();
    expect(destinoDoIdioma("/en/nao-existe")).toBeNull();
  });

  it("o que não é página fica onde está", () => {
    for (const fora of FORA_DO_IDIOMA) {
      expect(destinoDoIdioma(`/${fora}`), fora).toBeNull();
      expect(destinoDoIdioma(`/${fora}/qualquer`), fora).toBeNull();
    }
    // Arquivo tem ponto no nome, e endereço de norma também.
    expect(destinoDoIdioma("/robots.txt")).toBeNull();
    expect(destinoDoIdioma("/sitemap.xml")).toBeNull();
    expect(destinoDoIdioma("/fontes/dm-serif-display.ttf")).toBeNull();
  });
});

/**
 * ## A trava do segundo idioma
 *
 * Este teste fica **vermelho** no dia em que `IDIOMAS` ganhar um segundo item.
 * Não é defeito: é o recado de que os lugares listados abaixo decidem o idioma
 * por `IDIOMA_PADRAO` e precisam passar a decidi-lo por pedido.
 *
 * A estrutura — segmento `[locale]`, `caminhos.ts`, `hreflang`, sitemap por
 * idioma × rota — já está pronta e não muda. O que falta é a seleção por
 * pedido nos links, e está escrito aqui para a decisão não depender de alguém
 * se lembrar.
 */
/**
 * Os lugares que escolhem o idioma pelo padrão, e vão ter de escolher por
 * pedido no dia do segundo idioma.
 *
 * Saiu de dentro do `it` na #401, porque agora duas asserções a leem: a que
 * avisa quando `IDIOMAS` crescer, e a que confere se a própria lista está
 * completa.
 */
const PENDENTES = [
  // O `Footer.tsx` saiu daqui na #511: passou a receber o idioma por
  // propriedade de `[locale]/layout.tsx`, que vê o parâmetro da rota. O que o
  // prendia nunca foi o corpo dele, era o pai.
  //
  // O `not-found.tsx` **fica**, e por motivo diferente do de antes: ele agora
  // desenha a moldura, mas a rota `/_not-found` não tem segmento de idioma
  // para ler. `IDIOMA_PADRAO` ali é a resposta certa, não uma dívida.
  "src/app/not-found.tsx — os seis atalhos, o botão de voltar, e dois dicionários",
  "src/app/layout.tsx — o `lang` do <html>, e os dicionários de moldura e de rotas",
  // As que a #444 trouxe: lugares onde o dicionário é lido no idioma padrão
  // porque não há pedido de onde tirar o idioma, ou porque tirá-lo é reforma.
  "src/app/opengraph-image.tsx — o cartão de prévia, que fica fora do segmento",
];

/**
 * A leitura do padrão que **não tem saída suportada hoje**, aceite como defeito
 * escrito por decisão de 15/12/2026.
 *
 * ## O que foi medido, no Next instalado
 *
 * O `lang` do `<html>` só pode sair de um layout de raiz, e um layout de raiz
 * nunca vê o parâmetro do segmento. Não é falta de tentativa — é que não há
 * onde, e cada saída fecha-se por uma linha do próprio Next (15.5.29):
 *
 * - **O parâmetro não sobe.** `getRootParams` para no primeiro layout que
 *   encontra descendo (`create-component-tree.js:766-768`), então com
 *   `app/layout.tsx` na raiz até `unstable_rootParams()` devolve `{}`.
 * - **Duas raízes por grupo de rota não servem.** Exigem remover o `layout.js`
 *   de topo, e aí a rota interna `/_not-found` — que só se compõe da raiz
 *   **literal**, porque a varredura ancora `^not-found.<ext>$`
 *   (`find-page-file.js:69`, `:106-114`) e `entries.js:373-375` troca a chave —
 *   fica sem raiz: com `app/not-found.tsx` presente o build **morre**
 *   (`next-app-loader/index.js:571-575`, `process.exit(1)`); sem ele, o 404 cai
 *   no layout embutido, `<html><body>{children}</body></html>` pelado
 *   (`builtin/layout.js:14-20`). É a regressão da #128.
 * - **`experimental.globalNotFound`** daria `lang` de rota a tudo que renderiza,
 *   e a documentação oferece-o exatamente para este caso. Ligar a bandeira
 *   remove o layout da raiz do `/_not-found` (`next-app-loader/index.js:341-343`)
 *   — e **esta linha estava medida pela metade**, o que se viu na #449.
 *
 *   O comentário imediatamente acima dela, no próprio Next, diz o que falta:
 *   *"if global-not-found is in definedFilePaths, remove root layout for
 *   /_not-found"*. A remoção é o desenho, não o defeito — o substituto previsto é
 *   um `app/global-not-found.tsx`, que desenha o documento inteiro, `<html>`
 *   incluído. E a morte do build citada logo abaixo **não dispara** nesse caso:
 *   `next-app-loader/index.js:570-571` calcula `isGlobalNotFoundPath` e salta o
 *   `process.exit(1)` quando o arquivo existe sob a bandeira. Conferido lendo as
 *   duas linhas no Next 15.5.29 instalado.
 *
 *   Ou seja: a bandeira **sem** o arquivo dá o 404 pelado descrito acima; a
 *   bandeira **com** o arquivo não dá. É um terceiro arranjo, e as linhas aqui
 *   mediram os dois primeiros. Montá-lo nesta árvore é a #634, e não é de graça:
 *   move o `<html>` para dentro de `[locale]`, o que torna falsa a prosa de **13
 *   arquivos** que nomeiam `app/layout.tsx` ou `app/not-found.tsx` (28 ocorrências,
 *   contadas em 28/12/2026, este arquivo de fora), quebra
 *   as listas datilografadas de `cores.test.ts` e `metadadosDeRota.test.ts`, e
 *   liga bandeira experimental num site no ar.
 *
 *   `vercel/next.js#85446` continua aberto, e nada na bandeira toca o caminho do
 *   `notFound()` dinâmico.
 *
 * ## O que isto custa, escrito para não se esquecer
 *
 * Toda página portuguesa vai declarar `lang="en"`. Leitor de tela pronuncia a
 * prosa portuguesa com fonética inglesa, e o buscador recebe uma declaração que
 * contradiz o conteúdo. Foi aceite por ser mais barato do que segurar o idioma
 * inteiro à espera do conserto rio acima — **não** por ser inofensivo.
 *
 * ## Por que é a leitura, e não o arquivo
 *
 * `src/app/layout.tsx` tem **três** leituras que a varredura vê, e só uma é o
 * `lang`: a `textoDasRotas` dos metadados, a `textoEm` do `lang` e a
 * `textoDaMoldura` do atalho "pular para o conteúdo". Desculpar o arquivo
 * desculparia as três.
 *
 * A moldura desceu para dentro do segmento na #511, e as outras duas **não**
 * saíram — a previsão escrita aqui antes estava errada. Elas ficam porque o
 * que as prende não é a moldura: os metadados e o atalho de pular moram no
 * layout da raiz, e um layout de raiz nunca vê o parâmetro do segmento. Sair
 * daqui exigiria tirá-los da raiz, e a raiz é o que o `/_not-found` tem.
 *
 * Por isso a desculpa é um padrão de fonte, e não um nome de arquivo. A prova
 * logo abaixo cobra que o padrão ainda case alguma coisa: desculpa que já não
 * desculpa nada sai daqui, como em todas as outras listas deste arquivo.
 */
const SEM_SAIDA_HOJE: ReadonlyArray<readonly [string, RegExp, string]> = [
  [
    "src/app/layout.tsx",
    /textoEm\(IDIOMA_PADRAO\)/,
    "o `lang` do `<html>`: um layout de raiz não vê o parâmetro do segmento, e " +
      "nenhum arranjo suportado do Next 15.5.29 dá os dois ao mesmo tempo sem " +
      "quebrar o `/_not-found` — ver o docblock acima, com as linhas",
  ],
];

/**
 * Os pendentes que a varredura **não alcança**, e por isso dependem de alguém
 * escrever a entrada à mão.
 *
 * Está vazia desde a #498, e vazia é o estado certo. Ela guardava
 * `src/app/layout.tsx` com este motivo escrito: *"cujo pendente é o `lang` do
 * `<html>` e não uma chamada de `caminho()`"*. Era verdade — até a #444
 * acrescentar o segundo padrão da varredura, `texto…(IDIOMA_PADRAO)`,
 * justamente para alcançar estes casos. Desde então o arquivo tem três leituras
 * que ela vê, e a exceção não desculpava mais nada: continuava escrita, a falar
 * de um limite que o projeto já tinha vencido.
 *
 * Fica declarada, em vez de sumir, porque o caso volta a existir no dia em que
 * um pendente não for nem chamada de `caminho()` nem leitura de dicionário — um
 * atributo escrito à mão, por exemplo. A prova "não guarda alcance que a
 * varredura já alcança" é o que a impede de voltar a mentir.
 */
const ALCANCE_FORA_DA_VARREDURA: string[] = [];

/**
 * Arquivos que a varredura não olha, e por quê.
 *
 * - `caminhos.ts` é onde `caminho()` e `IDIOMA_PADRAO` moram: a varredura
 *   acusaria a própria função que ela mede.
 * - Arquivo de teste não desenha link para ninguém; `caminho("x")` ali é
 *   fixture ou asserção, e pô-los na lista seria ensinar a ignorá-la.
 */
const FORA_DA_VARREDURA = ["src/lib/caminhos.ts"];

/**
 * O que conta como escolher o idioma pelo padrão.
 *
 * ## Por que isto deixou de ser uma lista de escritas (#646)
 *
 * Até aqui a varredura casava duas: `caminho()` com **um** argumento, que é por
 * definição `IDIOMA_PADRAO`, e dicionário lido com `IDIOMA_PADRAO` escrito —
 * esta segunda exigida pela #444 justamente para a varredura a alcançar.
 *
 * As duas mediam **forma**, e forma contorna-se sem querer. Medido em
 * 28/12/2026, plantando cada escrita num arquivo de produção, as duas a
 * compilar com `tsc` e a suíte a correr por cima:
 *
 * | o que se escreve | a varredura de então |
 * | --- | --- |
 * | `textoDoErro(IDIOMA_PADRAO)` | apanha, e nomeia o arquivo |
 * | `const i = IDIOMA_PADRAO; textoDoErro(i)` | passa calada |
 *
 * E a segunda era mais estreita do que o nome dela dizia: ancorava em `texto…`,
 * que é a convenção de nome dos montadores de dicionário. Leitura literal do
 * padrão por função chamada outra coisa escapava — foi assim que
 * `perguntasDe(IDIOMA_PADRAO)`, em `src/lib/perguntas.ts`, nunca apareceu aqui.
 *
 * Agora a segunda metade casa o **símbolo**. Arquivo de produção que nomeie
 * `IDIOMA_PADRAO` no código ou passa a receber o idioma do pedido, ou está numa
 * das duas listas de propósito com a razão escrita. Variável intermediária,
 * valor padrão de parâmetro, reserva de ternário e alias de importação caem
 * todos na mesma cerca, porque nenhum deles consegue **não** nomear o símbolo —
 * nem o alias, que o nomeia na linha do `import`.
 *
 * A primeira metade fica: `caminho("home")` não nomeia o símbolo nenhuma vez, e
 * é por isso que a prova de aridade da #501 continua ao lado desta.
 *
 * O que ela não vê, e está escrito para quem mexer aqui saber: o símbolo dentro
 * de string literal de código contaria como leitura, e o mesmo vale para a prosa
 * que `semComentario` não alcança — comentário de JSX, o que abre com chaveta
 * seguida de barra-asterisco, e corpo de bloco sem asterisco de continuação.
 * Medido arquivo a arquivo: as linhas de
 * produção que nomeiam o símbolo são hoje todas `import`, assinatura ou chamada,
 * e nenhuma vive em prosa que escape. A exposição não nasceu aqui — a conta de
 * aridade tem a mesma —, mas casar o símbolo alarga-a, e por isso ficou na #648.
 */
const leOIdiomaPadrao = (fonte: string) =>
  /caminho\("[^"]+"\)/.test(fonte) || /\bIDIOMA_PADRAO\b/.test(fonte);

/**
 * O fonte sem comentário, porque a varredura mede **comportamento**, e
 * comentário não liga para lugar nenhum.
 *
 * ## Por que isto apareceu (#498)
 *
 * A #493 consertou `src/lib/perguntas.ts` — os dois destinos passaram a
 * `caminho(chave, idioma)` — e deixou no arquivo um docblock que **cita** a
 * chamada antiga, para explicar o defeito que ela causava:
 *
 *     tem o idioma como argumento opcional, e `caminho("apostas")` dá `/en/bets`
 *
 * A varredura lia isso como chamada. O arquivo ficava na lista do que falta por
 * causa da frase que conta que ele ficou pronto — e **as duas provas daqui
 * ficavam cegas**: a do sentido direto porque a lista já o cobria, e a do
 * inverso porque ele continuava entre os medidos. Cerca que recebe medida errada
 * não é cerca, é carimbo.
 *
 * Medido na #498: dos dezesseis arquivos acusados então, três casavam só ou
 * também dentro de comentário — `src/lib/perguntas.ts` (1 de 1),
 * `src/texto/home.ts` (2 de 3) e `src/components/BlocoDeRisco.tsx` (1 de 2).
 *
 * ## O que ela tira, e o que não tira
 *
 * Tira a linha que é só comentário — a de barra dupla, a que abre bloco e a
 * continuação com asterisco — e o rabo de comentário numa linha de código. O
 * `[^:]` antes da barra dupla é o que impede um `https://` de virar comentário e
 * comer o resto da linha.
 *
 * Não é analisador de JavaScript: barra dupla dentro de string de código conta
 * como comentário, e bloco que abre e fecha no meio de uma linha de código
 * escapa. Nenhum dos dois existe hoje nos arquivos varridos, e as três provas
 * abaixo medem os dois sentidos para quem mexer aqui saber o que quebrou.
 *
 * Usa `startsWith` em vez de uma regex com três escapes porque o que se lê aqui
 * tem de ser o que acontece.
 */
const semComentario = (fonte: string) =>
  fonte
    .split("\n")
    .filter((l) => {
      const limpa = l.trimStart();
      return !limpa.startsWith("//") && !limpa.startsWith("/*") && !limpa.startsWith("*");
    })
    .join("\n")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");

/**
 * Os arquivos de código do site: todo `.ts`/`.tsx` versionado em `src`, menos os
 * de teste.
 *
 * A varredura de `PENDENTES` parte daqui e tira `FORA_DA_VARREDURA`; a prova do
 * segundo argumento (#501) usa o conjunto inteiro, porque aquela exceção desculpa
 * arquivo na conta de **aridade**, e não na de escrever o padrão à mão — a
 * definição de `caminho()` está nas duas listas, cada uma com a sua razão.
 *
 * Uma função só, e não duas, porque duas divergem: a primeira versão desta
 * prova repetia o `git ls-files` com o filtro ligeiramente diferente, e o
 * docblock dizia que era "o mesmo conjunto" sem que fosse.
 */
function arquivosDoSite(): string[] {
  return execFileSync("git", ["ls-files", "src"], { encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
}

/**
 * Onde `IDIOMA_PADRAO` aparece dentro de uma chamada de `caminho()` de
 * propósito, e por quê. Cobrada nos dois sentidos pelas provas da #501.
 */
const IDIOMA_A_MAO_DE_PROPOSITO: Record<string, string> = {
  "src/lib/caminhos.ts":
    "é a definição de `caminho()`: ali `IDIOMA_PADRAO` é o valor padrão do " +
    "parâmetro, que é justamente o que faz a chamada de um argumento existir",
  "src/lib/metadados.ts":
    "o `x-default` do hreflang aponta para o idioma padrão por definição — é o " +
    "destino de quem não casa com nenhum idioma declarado, e não uma tela",
};

/**
 * Quem lê o padrão de propósito **fora** de uma chamada de `caminho()`, e por
 * quê. A lista irmã é `IDIOMA_A_MAO_DE_PROPOSITO`, e a divisão entre as duas é a
 * da prova que cada uma serve: aquela desculpa escrever o padrão no segundo
 * argumento (#501), esta desculpa o arquivo nomear o símbolo (#646).
 *
 * Quem está nas duas não se repete: `src/lib/metadados.ts` lê o padrão uma vez
 * só, dentro de `caminho()`, e a razão dele está escrita lá — a varredura desta
 * prova desconta as duas listas, para a razão viver num lugar só.
 *
 * Cobrada nos dois sentidos, como todas as listas deste arquivo: quem a
 * varredura acusa e não está aqui reprova a prova de cima, e entrada que a
 * varredura já não acusa reprova a de baixo.
 */
const PADRAO_DE_PROPOSITO: Record<string, string> = {
  "src/hooks/useIdioma.ts":
    "é a reserva do gancho, e ela só entra fora de uma rota de idioma — hoje " +
    "só `/_not-found`, cuja casca já está em PENDENTES. O porquê longo está no " +
    "docblock do arquivo",
  "src/lib/moeda.ts":
    "é o valor padrão de `nomeDaMoeda`, mantido por decisão da #468 e com a " +
    "razão escrita no docblock de `src/lib/format.ts`: ali o custo de errar é " +
    "uma palavra em inglês, e não um número com o separador trocado",
  "src/lib/perguntas.ts":
    "a ordem do FAQ colhe os `id` das perguntas, e `id` é âncora: `/en/faq#roi` " +
    "e `/pt/faq#roi` são a mesma pergunta, então qualquer idioma serve e o " +
    "padrão é o que deixa a lista continuar a ser constante de módulo",
};

/**
 * O fonte sem comentário de cada arquivo do site, lido **uma vez** por rodada.
 *
 * A lista dos arquivos vem do índice do git; o conteúdo vem do disco. A
 * distinção importa e já esteve escrita errada aqui: sobra de build e arquivo
 * não rastreado não entram na lista, mas o que se mede é o que está gravado na
 * árvore de trabalho — por isso arquivo novo só é visto depois de `git add`
 * (#13) e edição não commitada **é** vista.
 *
 * ## Por que é constante de módulo, e não um ajudante chamado dentro do `it`
 *
 * As provas deste bloco que medem o repositório pediam todas a mesma varredura, e
 * cada uma pagava o seu `git ls-files` e as suas cento e trinta e uma leituras
 * **dentro do próprio relógio**. O `testTimeout` do vitest aqui é o padrão de cinco segundos, e o
 * `npm run teste` levanta oitenta e cinco processos ao mesmo tempo: medido nesta
 * máquina, a mesma prova corre em catorze segundos numa rodada e estoura os cinco
 * na seguinte, sem o arquivo mudar uma vírgula. Cerca que reprova por relógio é
 * cerca em que ninguém acredita, e a seguir desliga-se.
 *
 * Avaliada na carga do módulo, a varredura acontece **uma vez** e fora do relógio
 * de qualquer prova — o tempo de importar não é cobrado por `testTimeout`. O que
 * sobra dentro de cada `it` é regex sobre texto já lido.
 */
const FONTES_DO_SITE: ReadonlyMap<string, string> = new Map(
  arquivosDoSite().map((f) => [f, semComentario(readFileSync(f, "utf8"))])
);

/**
 * Os arquivos de produção que a varredura acusa, sem descontar lista nenhuma.
 *
 * Sem desconto de propósito: quem consome decide o que desculpa. A prova de
 * completude tira as duas listas de propósito; a que confere se uma razão ainda
 * dá razão a alguma coisa precisa justamente de ver os desculpados.
 */
function arquivosQueUsamOPadrao(): string[] {
  return [...FONTES_DO_SITE]
    .filter(([f]) => !FORA_DA_VARREDURA.includes(f))
    .filter(([, fonte]) => leOIdiomaPadrao(fonte))
    .map(([f]) => f);
}

/**
 * As funções cujo idioma **pode ser omitido**, descobertas pela assinatura.
 *
 * ## Por que descobrir em vez de datilografar (#646)
 *
 * A varredura de cima mede o arquivo que **nomeia** `IDIOMA_PADRAO`. Quem o lê
 * sem o nomear é quem **chama** uma destas funções sem o idioma — e esse arquivo
 * não nomeia nada, então a cerca de cima não o vê. Foi assim que
 * `SeletorUnidade.tsx` ficou a escrever `nomeDaMoeda(m)` com o idioma na mão
 * trinta linhas acima: a lista nomeava `moeda.ts`, e a vítima era outro arquivo.
 *
 * O `GLOSSARIO.md` da #468 rejeitou fechar isto por varredura, e a razão escrita
 * era o custo: *"uma prova por função: aqui seriam vinte e seis, cada uma a
 * contar argumentos de uma assinatura diferente"*. A objeção vale contra **vinte
 * e seis provas**, e não contra uma só que descubra a família: a assinatura é
 * que diz quem tem omissão, e quem acrescentar a vigésima sétima função não
 * precisa de se lembrar daqui.
 *
 * ## O que ela não vê, e está escrito
 *
 * Conta argumentos por regex, como a prova de aridade da #501, e por isso não
 * casa chamada com parêntese ou vírgula dentro — `nomeDaMoeda(m, idiomaDe(x))`
 * escapa, e `nomeDaMoeda(a, b)` também, que é o que se quer. Também supõe que o
 * tipo de cada parâmetro não traz vírgula (`Record<string, X>` partiria a
 * contagem); nenhuma das três funções de hoje tem um, e a prova fabricada
 * abaixo é que prende o contador, para quem mexer aqui saber o que quebrou.
 *
 * Procura as duas formas de declarar, e não só a palavra `function`: as três de
 * hoje são declarações, mas uma seta atribuída a `const` — como a própria
 * `semComentario` deste arquivo — escaparia à descoberta, e aí a cerca ficaria
 * calada sobre uma função inteira em vez de sobre uma chamada.
 */
function funcoesComIdiomaOmissivel(
  fonte: string
): Array<{ nome: string; indice: number }> {
  // Peneira barata antes das regexes: sem esta linha as duas varrem as
  // declarações de cento e trinta e um arquivos para achar três, e o preço disso
  // não é teórico — esta prova corre num dos oitenta e cinco processos que o
  // vitest levanta ao mesmo tempo, e prova vizinha que estoura o relógio por
  // disputa de máquina é cerca que ninguém acredita.
  //
  // É a **mesma** forma que o laço abaixo procura, e não um atalho mais apertado:
  // peneira mais estreita do que o casador devolve lista vazia sem reprovar, que
  // é exatamente o defeito que esta prova existe para apanhar.
  if (!/:\s*Idioma\s*=/.test(fonte)) return [];

  const achadas: Array<{ nome: string; indice: number }> = [];
  const declaracoes = [
    /function\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)/g,
    /const\s+([A-Za-z0-9_]+)\s*=\s*\(([^)]*)\)\s*=>/g,
  ];
  for (const padrao of declaracoes) {
    for (const m of fonte.matchAll(padrao)) {
      const indice = (m[2] ?? "").split(",").findIndex((p) => /:\s*Idioma\s*=/.test(p));
      if (indice >= 0) achadas.push({ nome: m[1] ?? "", indice });
    }
  }
  return achadas;
}

/**
 * As chamadas que omitem o idioma: menos argumentos do que a posição em que ele
 * entra.
 *
 * Não corta as assinaturas antes de procurar, e isso é medido e não suposto: uma
 * declaração com o idioma na segunda posição traz vírgula e o contador não a
 * casa; na primeira, ela conta um argumento e um não é menos do que zero. O
 * corte que estava aqui não mudava nenhuma das duas, e prova morta com docblock
 * a dizer que ela segura alguma coisa é o defeito que este arquivo caça.
 */
function chamadasQueOmitemOIdioma(
  fonte: string,
  familia: Array<{ nome: string; indice: number }>
): string[] {
  const omissas: string[] = [];
  for (const { nome, indice } of familia) {
    // Mesma peneira, e aqui ela é exata: o casador exige o nome, logo quem não o
    // tem no fonte não pode casar.
    if (!fonte.includes(nome)) continue;

    for (const m of fonte.matchAll(new RegExp(`\\b${nome}\\(([^(),]*)\\)`, "g"))) {
      const argumentos = (m[1] ?? "").trim() === "" ? 0 : 1;
      if (argumentos <= indice) omissas.push(`${nome}(${(m[1] ?? "").trim()})`);
    }
  }
  return omissas;
}

describe("o que o segundo idioma vai cobrar", () => {
  it("a lista está completa: todo lugar que usa o padrão aparece nela", () => {
    // A trava que faltava (#401). A asserção vizinha mede `IDIOMAS.length` e
    // usa a lista só como texto da mensagem — lista vazia, com entrada
    // inventada ou faltando metade dos lugares passava igual. Foi assim que a
    // tela de produtos ficou de fora: a #13 acrescentou um lugar que usa
    // `caminho()` sem idioma, a suíte inteira passou verde, e quem achou foi
    // revisão adversarial, não teste.
    const medidos = arquivosQueUsamOPadrao();

    // Controle positivo, com a razão corrigida na #507.
    //
    // Ele nasceu porque "varredura que não lê nada passa calada". Já não passa:
    // desde a prova reversa, varredura vazia acusa a lista **inteira**, pelo
    // nome de cada arquivo. O piso ficou só pela mensagem própria, que é mais
    // direta do que uma acusação por arquivo da lista.
    //
    // E o número saiu de cima. Ele era 5, dito "folgado de propósito, ele cobra
    // que a varredura funcione, não quantos lugares existem" — mas era contagem,
    // e a #507 provou-o ao tirar dois arquivos da lista: o piso reprovou por os
    // lugares terem diminuído, que é justamente o que se quer que aconteça. Um
    // número à mão aqui reprova a cada conserto, e chega a zero reprovando
    // quando a lista esvaziar, que é a meta.
    if (PENDENTES.length > 0) {
      expect(medidos.length, "a varredura não achou arquivo nenhum").toBeGreaterThan(0);
    }

    // As duas listas de propósito saem daqui, e não de dentro da varredura: a
    // prova de baixo precisa de ver os desculpados para saber se a razão deles
    // ainda desculpa alguma coisa.
    const foraDaLista = medidos
      .filter((f) => !(f in PADRAO_DE_PROPOSITO) && !(f in IDIOMA_A_MAO_DE_PROPOSITO))
      .filter((f) => !PENDENTES.some((e) => e.startsWith(f)));

    expect(
      foraDaLista,
      "estes lugares escolhem o idioma pelo padrão e não estão na lista acima. " +
        "Acrescente cada um com o que ele precisa passar a escolher por pedido:"
    ).toEqual([]);
  });

  it("a varredura vê o padrão lido por tabela, e não só a escrita literal (#646)", () => {
    // O controle positivo da #646, e ele mede o casador em fonte fabricada em
    // vez de medir o repositório, pelo motivo da prova do `semComentario`: cerca
    // que se prova contra o estado de hoje passa a passar no dia em que o último
    // caso real for consertado, e aí deixa de medir sem ninguém notar.
    //
    // Cada linha de cima é uma forma que a varredura de antes da #646 deixava
    // passar calada, as duas primeiras medidas a compilar em 28/12/2026.
    const apanha = [
      "const i = IDIOMA_PADRAO;",
      "export function f(idioma: Idioma = IDIOMA_PADRAO) {}",
      "return ehIdioma(v) ? v : IDIOMA_PADRAO;",
      "import { IDIOMA_PADRAO as PADRAO } from './caminhos';",
      "...perguntasDe(IDIOMA_PADRAO).map((p) => p.id),",
      'const d = caminho("home");',
    ];
    for (const fonte of apanha) {
      expect(leOIdiomaPadrao(semComentario(fonte)), fonte).toBe(true);
    }

    // E o outro lado, sem o qual um casador que respondesse sempre `true`
    // passaria no primeiro: quem já recebe o idioma do pedido não é acusado, e
    // docblock que **cita** o símbolo também não — é o defeito da #498, do lado
    // novo da cerca.
    const naoApanha = [
      'const d = caminho("home", idioma);',
      "const T = textoDoErro(idioma);",
      " * e `IDIOMA_PADRAO` no meio de um docblock",
      "// const i = IDIOMA_PADRAO;",
      "const x = 1; // IDIOMA_PADRAO",
    ];
    for (const fonte of naoApanha) {
      expect(leOIdiomaPadrao(semComentario(fonte)), fonte).toBe(false);
    }
  });

  it("não guarda razão de propósito que já não dá razão a nada (#646)", () => {
    // Mesmo desenho da prova irmã da #501, e pelo mesmo motivo: arquivo que
    // deixou de ler o padrão sai da lista, em vez de ficar lá a desculpar o que
    // já não precisa de desculpa.
    const acusados = arquivosQueUsamOPadrao();

    expect(
      Object.keys(PADRAO_DE_PROPOSITO).filter((f) => !acusados.includes(f)),
      "estes já não leem o idioma padrão: a razão sai daqui"
    ).toEqual([]);

    for (const [arquivo, razao] of Object.entries(PADRAO_DE_PROPOSITO)) {
      expect(
        razao.length,
        `${arquivo} está desculpado sem razão escrita`
      ).toBeGreaterThan(40);
    }
  });

  it("ninguém cai no padrão omitindo o argumento (#646)", () => {
    // A outra metade do buraco, e a que tinha vítima. A cerca de cima acusa o
    // arquivo que **nomeia** `IDIOMA_PADRAO`; quem o lê por omissão não o nomeia,
    // e por isso `SeletorUnidade.tsx` escrevia `nomeDaMoeda(m)` com o idioma na
    // mão desde a linha 28 sem nada ficar vermelho. A lista acusava `moeda.ts`,
    // que é onde o padrão mora — e a vítima era outro arquivo.
    const fontes = FONTES_DO_SITE;

    const familia = [...fontes.values()].flatMap(funcoesComIdiomaOmissivel);

    // Controle positivo: família vazia não acusa ninguém, que é como esta
    // família de cerca falha — a prova fabricada abaixo é que prende a
    // descoberta forma a forma.
    expect(
      familia.length,
      "a varredura não achou nenhuma função com o idioma omissível"
    ).toBeGreaterThan(0);

    const acusados = [...fontes.entries()]
      .filter(
        ([f]) =>
          !(f in PADRAO_DE_PROPOSITO) &&
          !(f in IDIOMA_A_MAO_DE_PROPOSITO) &&
          !PENDENTES.some((e) => e.startsWith(f))
      )
      .map(([f, fonte]) => [f, chamadasQueOmitemOIdioma(fonte, familia)] as const)
      .filter(([, omissas]) => omissas.length > 0);

    expect(
      Object.fromEntries(acusados),
      "estas chamadas omitem o idioma e caem no padrão calado. Ou passam o " +
        "idioma da tela, ou o arquivo entra numa das listas com a razão escrita:"
    ).toEqual({});
  });

  it("o contador de argumentos apanha a omissão, e não a passagem (#646)", () => {
    // Fonte fabricada pelo motivo da prova do `semComentario`: cerca medida só
    // contra o estado de hoje passa a passar no dia em que o último caso real
    // for consertado, e aí deixa de medir sem ninguém notar.
    const familia = funcoesComIdiomaOmissivel(
      [
        "export function nomeDaMoeda(moeda: Moeda, idioma: Idioma = IDIOMA_PADRAO): string {",
        "export function perguntasDe(idioma: Idioma = IDIOMA_PADRAO): Pergunta[] {",
        "const textoDe = (idioma: Idioma = IDIOMA_PADRAO) => TEXTO[idioma];",
        "export function casasDaMoeda(moeda: Moeda): number {",
        "export function formatarReais(v: number, idioma: Idioma): string {",
      ].join("\n")
    );

    // A posição importa, e é ela que diz quantos argumentos faltam: quem tem
    // obrigatório não entra, e quem o recebe primeiro é omitido com zero.
    expect(familia).toEqual([
      { nome: "nomeDaMoeda", indice: 1 },
      { nome: "perguntasDe", indice: 0 },
      { nome: "textoDe", indice: 0 },
    ]);

    expect(chamadasQueOmitemOIdioma("const n = nomeDaMoeda(m);", familia)).toEqual([
      "nomeDaMoeda(m)",
    ]);
    expect(chamadasQueOmitemOIdioma("const p = perguntasDe();", familia)).toEqual([
      "perguntasDe()",
    ]);

    // E o outro lado, sem o qual um contador que acusasse sempre passaria no
    // primeiro: quem passa o idioma não é acusado.
    expect(
      chamadasQueOmitemOIdioma("const n = nomeDaMoeda(m, idioma);", familia)
    ).toEqual([]);
    expect(chamadasQueOmitemOIdioma("const p = perguntasDe(idioma);", familia)).toEqual(
      []
    );
    expect(
      chamadasQueOmitemOIdioma("const t = textoDe(IDIOMA_PADRAO);", familia)
    ).toEqual([]);
  });

  it("ninguém cala a varredura escrevendo o padrão no segundo argumento (#501)", () => {
    // O buraco que a varredura vizinha tem por construção: ela casa
    // `caminho("x")` — um argumento — e por isso mede **aridade**, não valor.
    // `caminho("x", IDIOMA_PADRAO)` tem dois argumentos, sai da varredura, sai
    // da lista, e devolve `/en/...` em toda tela. Seria o jeito mais curto de
    // pôr verde um arquivo sem consertar nada.
    //
    // Medido na #501: em código de produção há duas escritas à mão, as duas de
    // propósito, e estão nomeadas abaixo com a razão.
    const acusados = [...FONTES_DO_SITE]
      .filter(([, fonte]) => /caminho\([^)]*IDIOMA_PADRAO/.test(fonte))
      .map(([f]) => f);

    // Controle positivo: se a varredura parar de ler, ela não acha nem as duas
    // de propósito, e aí passaria calada — que é como esta família falha.
    expect(
      acusados.length,
      "a varredura não achou nem as escritas de propósito"
    ).toBeGreaterThan(0);

    expect(
      acusados.filter((f) => !(f in IDIOMA_A_MAO_DE_PROPOSITO)),
      "estes escrevem o idioma padrão à mão na chamada. Ou passam o idioma da " +
        "tela, ou entram em IDIOMA_A_MAO_DE_PROPOSITO com a razão escrita:"
    ).toEqual([]);
  });

  it("não guarda razão que já não dá razão a nada (#501)", () => {
    // Pelo modelo da #487: desculpa que sobrevive ao caso que ela desculpava
    // vira texto a falar de um limite que o projeto já venceu.
    const acusados = [...FONTES_DO_SITE]
      .filter(([, fonte]) => /caminho\([^)]*IDIOMA_PADRAO/.test(fonte))
      .map(([f]) => f);

    expect(
      Object.keys(IDIOMA_A_MAO_DE_PROPOSITO).filter((f) => !acusados.includes(f)),
      "estes já não escrevem o idioma padrão à mão: a razão sai daqui"
    ).toEqual([]);
  });

  it("a lista não guarda lugar que deixou de usar o padrão", () => {
    // O outro lado, e o que impede a lista de inchar: entrada que a varredura
    // não vê mais ou foi consertada (e aí sai), ou é de um caso que a varredura
    // não alcança — e esse caso tem de estar em `ALCANCE_FORA_DA_VARREDURA`,
    // com o motivo escrito, e não só na entrada.
    //
    // Esta prova existe desde a #401 e ficou **cega** até a #498:
    // `src/lib/perguntas.ts` já estava consertado pela #493 e continuava entre
    // os medidos, porque a varredura lia o docblock dele. Ela estava certa; a
    // medida é que estava errada. É o risco de toda cerca que recebe número de
    // outro lugar — e a razão de a varredura passar a tirar comentário.
    const medidos = arquivosQueUsamOPadrao();

    const soNaLista = PENDENTES.map((e) => e.split(" — ")[0]).filter(
      (f) => !medidos.includes(f) && !ALCANCE_FORA_DA_VARREDURA.includes(f)
    );

    expect(
      soNaLista,
      "estes já não usam o idioma padrão: ou saem da lista, ou o caso deles " +
        "entra em ALCANCE_FORA_DA_VARREDURA com o motivo escrito"
    ).toEqual([]);
  });

  it("não guarda alcance que a varredura já alcança", () => {
    // A terceira cerca, e o modelo é a #487, que fechou este mesmo buraco do
    // lado da sonda de tradução: lista de exceção que ninguém relê vira mentira
    // sobre o que a prova cobre.
    //
    // Esta existe porque aconteceu. `ALCANCE_FORA_DA_VARREDURA` guardou
    // `src/app/layout.tsx` desde a #401, dizendo que o pendente dele não era
    // chamada de `caminho()`. Verdade — e irrelevante desde a #444, que
    // acrescentou o padrão de leitura de dicionário à varredura. O arquivo tem
    // três dessas leituras, e a exceção ficou lá a desculpar o que já não
    // precisava de desculpa.
    const medidos = arquivosQueUsamOPadrao();

    expect(
      ALCANCE_FORA_DA_VARREDURA.filter((f) => medidos.includes(f)),
      "a varredura já alcança estes: tire-os de ALCANCE_FORA_DA_VARREDURA, " +
        "porque a entrada em PENDENTES basta"
    ).toEqual([]);
  });

  it("a varredura mede código, e não comentário (#498)", () => {
    // O controle que prende o ajudante pelos dois lados, em vez de confiar que
    // ele funciona porque a contagem caiu. Sem o segundo `expect`, um
    // `semComentario` que devolvesse string vazia passaria no primeiro.
    const comentada = [
      '// caminho("home")',
      '/* caminho("painel") */',
      ' * e `caminho("apostas")` no meio de um docblock',
      'const x = 1; // caminho("adms")',
      'const u = "https://geogetips.com"; // nada aqui',
    ].join("\n");

    expect(semComentario(comentada)).not.toMatch(/caminho\("/);

    // E o endereço sobrevive: o `[^:]` existe para a barra dupla de `https://`
    // não comer o resto da linha.
    expect(semComentario(comentada)).toContain("https://geogetips.com");

    // Código continua a ser visto, que é o que a varredura existe para medir.
    expect(semComentario('const d = caminho("home");')).toContain('caminho("home")');
  });

  it("a desculpa do `lang` ainda desculpa alguma coisa", () => {
    // Mesmo desenho das outras listas daqui: desculpa obsoleta sai. Se alguém
    // conseguir tirar o `textoEm(IDIOMA_PADRAO)` do layout da raiz, esta prova
    // fica vermelha e manda apagar a entrada em vez de a deixar a mentir.
    for (const [arquivo, padrao, razao] of SEM_SAIDA_HOJE) {
      const fonte = semComentario(readFileSync(arquivo, "utf8"));
      expect(
        padrao.test(fonte),
        `a desculpa de ${arquivo} já não casa nada no arquivo: apague a entrada`
      ).toBe(true);
      expect(
        razao.length,
        `${arquivo} está desculpado sem razão escrita`
      ).toBeGreaterThan(40);
    }
  });

  it("não se desculpa leitura de arquivo que nem está na lista", () => {
    // A desculpa é alívio dentro de PENDENTES, não porta de saída dela. Quem
    // desculpar um arquivo que não está na lista estaria a esconder leitura que
    // ninguém mais conta.
    const naLista = PENDENTES.map((e) => e.split(" — ")[0]);
    for (const [arquivo] of SEM_SAIDA_HOJE) {
      expect(naLista, `${arquivo} está desculpado mas não está em PENDENTES`).toContain(
        arquivo
      );
    }
  });

  it("enquanto há um idioma só, estes lugares podem usar o padrão", () => {
    // A mensagem separa as duas coisas de propósito. Quem acrescentar o segundo
    // idioma vai ver esta prova vermelha, e o que ela diz decide o que fazer:
    // leitura com saída é trabalho por fazer, leitura sem saída é defeito já
    // aceite, e confundir as duas custa ou um idioma segurado à toa ou um
    // defeito que entra sem ninguém decidir.
    const desculpadas = SEM_SAIDA_HOJE.map(([a, , razao]) => `${a} — ${razao}`);
    expect(
      IDIOMAS.length,
      `há mais de um idioma publicado.\n\nCom saída, e por fazer:\n- ${PENDENTES.join(
        "\n- "
      )}\n\nSem saída, aceite como defeito escrito (não segure o idioma por estas):\n- ${desculpadas.join(
        "\n- "
      )}`
    ).toBe(1);
  });
});

/**
 * ## A rota declarada existe no disco (#315)
 *
 * ### O buraco que isto fecha
 *
 * `ChaveDeRota` sai de `keyof typeof SLUG`, então o compilador cobra que **quem
 * usa** uma chave a tenha declarado. O que ninguém cobrava era o contrário: que
 * a chave declarada tivesse **página**.
 *
 * Uma chave no `SLUG` sem pasta em `src/app/[locale]/` compila, passa
 * `npx tsc --noEmit`, passa a suíte inteira, **entra no `sitemap.xml`** se
 * alguém a acrescentar a `PAGINAS` — e só se manifesta como 404 servido num
 * endereço que o próprio sitemap anuncia ao buscador.
 *
 * A suíte de tela parecia cobrir, e não cobria. `celular-e-compartilhamento`
 * percorre `Object.values(ROTA)` e exige 200 — mas `ROTA` é o mapa
 * **datilografado** de `e2e/rotas.ts`, que não importa de `src/` de propósito.
 * Quem mexer no `SLUG` e esquecer aquele arquivo fica verde dos dois lados. E
 * `conformidade-na-tela` também não pega, por um motivo preciso: **o 404 desenha
 * o rodapé**. Vinha do layout da raiz até a #511; hoje é uma linha escrita no
 * próprio `src/app/not-found.tsx`. O fato que esta trava precisa continua de
 * pé, mas por decisão daquele arquivo, e não por herança — tirar o rodapé de lá
 * tornaria esta explicação falsa.
 *
 * ### Por que no disco, e não por rota pedida
 *
 * Porque esta trava tem de ficar vermelha **antes** do build, antes do CI de
 * tela e antes de o sitemap anunciar o endereço. Ler o diretório custa
 * milissegundos e não pede servidor.
 */

/** A raiz do segmento de idioma. Datilografada: é a única coisa que não dá para derivar. */
const RAIZ_DAS_ROTAS = join("src", "app", "[locale]");

/**
 * As rotas que existem de verdade: pasta sob `[locale]` **com `page.tsx` dentro**.
 *
 * A pasta sozinha não basta. Uma pasta com só `layout.tsx` — estado meio a
 * meio de quem começou uma rota e parou — não serve página nenhuma, e contar
 * com ela faria a trava dizer que está tudo certo no exato caso que ela existe
 * para pegar.
 */
function rotasNoDisco(): string[] {
  const achadas: string[] = [];
  for (const item of readdirSync(RAIZ_DAS_ROTAS, { withFileTypes: true })) {
    if (!item.isDirectory()) continue;
    if (!readdirSync(join(RAIZ_DAS_ROTAS, item.name)).includes("page.tsx")) continue;
    achadas.push(`/${item.name}`);
  }
  return achadas;
}

/** O slug de uma chave, sem o prefixo de idioma: `painel` dá `/dashboard`, `home` dá `""`. */
function slugDe(chave: (typeof CHAVES_DE_ROTA)[number]): string {
  return caminho(chave).slice(`/${IDIOMA_PADRAO}`.length);
}

describe("a rota declarada existe no disco", () => {
  it("toda chave do SLUG tem página", () => {
    const noDisco = rotasNoDisco();

    // O controle positivo. Sem ele, um diretório ilegível ou renomeado daria
    // lista vazia, o laço abaixo reprovaria tudo — ou, pior, numa versão com
    // `toContain` invertido, passaria calado.
    expect(noDisco.length, "a varredura não achou pasta de rota nenhuma").toBeGreaterThan(
      5
    );

    const orfas: string[] = [];
    for (const chave of CHAVES_DE_ROTA) {
      const slug = slugDe(chave);
      const existe =
        slug === ""
          ? readdirSync(RAIZ_DAS_ROTAS).includes("page.tsx")
          : noDisco.includes(slug);
      if (!existe) orfas.push(`${chave} → ${slug === "" ? "(home)" : slug}`);
    }

    expect(
      orfas,
      `rota declarada em SLUG sem página em ${RAIZ_DAS_ROTAS}. Ela compila, entra no sitemap e responde 404:\n- ${orfas.join("\n- ")}`
    ).toEqual([]);
  });

  it("toda página no disco está declarada", () => {
    // O lado inverso: a rota órfã. Ela responde, e ninguém lhe dá canônico,
    // `hreflang` nem lugar no sitemap — existe para o visitante e não existe
    // para o buscador.
    const declarados = CHAVES_DE_ROTA.map(slugDe);
    const semChave = rotasNoDisco().filter((slug) => !declarados.includes(slug));

    expect(
      semChave,
      `página em ${RAIZ_DAS_ROTAS} sem chave no SLUG. Ela responde, e fica fora do canônico e do sitemap:\n- ${semChave.join("\n- ")}`
    ).toEqual([]);
  });

  it("nenhum slug tem mais de um segmento, que é o que esta trava sabe ler", () => {
    // `rotasNoDisco` lê **um** nível. No dia em que existir `/a/b`, as duas
    // guardas acima passariam a mentir em silêncio: a pasta `b` não apareceria
    // na lista e a chave seria acusada de órfã, ou pior, o contrário.
    //
    // Então a limitação se declara aqui, e fica vermelha quando for ultrapassada.
    // Quem criar rota aninhada torna `rotasNoDisco` recursiva e apaga este teste.
    for (const chave of CHAVES_DE_ROTA) {
      const slug = slugDe(chave);
      expect(
        slug.split("/").length,
        `${chave} → ${slug} tem mais de um segmento`
      ).toBeLessThan(3);
    }
  });
});

describe("a bandeira não alcança `public/` (#538)", () => {
  /**
   * Isto não é prova de defeito — é prova de **decisão**.
   *
   * A bandeira esconde a rota e não os arquivos dela. Ficou decidido em
   * 18/12/2026 que assim fica, porque barrar estático custaria um ramo a mais
   * em todo pedido para proteger o que ninguém devia pôr ali.
   *
   * O que estas provas impedem é a decisão mudar sozinha nos dois sentidos:
   * se alguém passar a barrar estático, elas reprovam e obrigam a corrigir os
   * docblocks que hoje prometem o contrário; e se alguém apagar a explicação,
   * também reprovam. Antes da #538 não havia nada aqui, e a suposição errada
   * — de que a bandeira escondia as imagens — chegou a mudar uma decisão de
   * produto na #510.
   */
  const ARQUIVOS_PUBLICOS = [
    "/oddlogger/logo.png",
    "/oddlogger/fechamento-mensal.png",
    "/fontes/dm-serif-display.ttf",
    "/casas/bet365.svg",
  ];

  it("nenhum arquivo de `public/` é visto como rota de bandeira", () => {
    for (const arquivo of ARQUIVOS_PUBLICOS) {
      expect(
        rotaDeBandeira(arquivo),
        `\`${arquivo}\` passou a ser rota de bandeira: se foi de propósito, os ` +
          "docblocks de `bandeiras.ts` e `rotaDeBandeira` prometem o contrário"
      ).toBeNull();
    }
  });

  it("o que distingue é o segmento de idioma, e não a pasta", () => {
    // `/en/products` é rota de bandeira; `/products` não é, nem `/oddlogger`.
    // Dizer isto aqui evita a leitura de que a regra é "tudo que mencione
    // oddlogger": ela é `/<idioma>/<slug>`, e só.
    expect(rotaDeBandeira("/en/products")).not.toBeNull();
    expect(rotaDeBandeira("/products")).toBeNull();
    expect(rotaDeBandeira("/oddlogger")).toBeNull();
  });

  it("os dois docblocks dizem que `public/` fica de fora, e por que decisão", () => {
    // Varredura de prosa, que esta casa sabe ser frágil — mas o que ela
    // guarda aqui não é um número: é a frase sem a qual a prova acima parece
    // defeito tolerado em vez de decisão tomada.
    const bandeiras = readFileSync("src/lib/bandeiras.ts", "utf8").replace(
      /\n\s*\*/g,
      " "
    );
    const caminhos = readFileSync("src/lib/caminhos.ts", "utf8").replace(/\n\s*\*/g, " ");

    for (const [nome, prosa] of [
      ["bandeiras.ts", bandeiras],
      ["caminhos.ts", caminhos],
    ] as const) {
      expect(prosa, `\`${nome}\` deixou de citar a decisão da #538`).toContain("#538");
      expect(prosa, `\`${nome}\` deixou de nomear \`public/\``).toMatch(/public\//);
    }
  });
});
