import { type Idioma, textoEm } from "@/lib/caminhos";
import { DESTINOS } from "@/lib/juridico";
import type { Bloco, Paragrafo, PedacoJuridico, Secao } from "@/texto/juridico";
import { avisoDeIdiomaJuridico, textoJuridico } from "@/texto/juridico";

/**
 * O corpo das duas páginas jurídicas — termos e privacidade.
 *
 * ## Por que um componente, e não duas páginas escritas à mão
 *
 * Porque as duas têm **a mesma forma**: título, data de atualização, abertura, e
 * seções de `<h2>` com parágrafos. O que difere é só o texto, que já mora no
 * dicionário. Duas páginas escritas à mão divergiriam no espaçamento, no tamanho
 * de fonte e na marcação — e divergência de marcação entre duas páginas que a
 * pessoa lê em sequência é o tipo de coisa que ninguém nota no PR e todo mundo
 * nota na tela.
 *
 * ## O endereço é resolvido aqui, e o rótulo vem do dicionário
 *
 * É a regra que o rodapé já segue: o dicionário marca o trecho e diz o
 * `destino`, a tela traduz `destino` em endereço por `DESTINOS`. Assim o
 * endereço nunca entra na camada de texto, e a ordem das palavras nunca entra
 * na camada de dados.
 *
 * Trecho marcado **sem** destino sai em `<strong>`, que é o caso de
 * "no cookies" e "not cookies" — ênfase, não link.
 *
 * ## Sem JavaScript próprio
 *
 * Página de servidor, como o FAQ. É texto para ler, e tem de aparecer inteiro
 * para quem chega pela busca, para quem imprime e para o robô que indexa. Um
 * documento jurídico atrás de hidratação é um documento que pode não chegar.
 */

/** Um link de prosa: para fora abre em outra aba, `mailto:` abre no cliente. */
function LinkDaProsa({ texto, href }: { texto: string; href: string }) {
  const classe =
    "text-[var(--accent)] font-semibold hover:underline focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded py-[5px] -my-[5px]";

  // `mailto:` não tem aba para abrir, e `target="_blank"` nele deixa uma aba
  // vazia para trás em alguns navegadores.
  if (href.startsWith("mailto:")) {
    return (
      <a href={href} className={classe}>
        {texto}
      </a>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classe}>
      {texto}
    </a>
  );
}

/** Os pedaços de um parágrafo, na ordem em que o dicionário os escreveu. */
function Pedacos({ partes }: { partes: Paragrafo }) {
  return (
    <>
      {partes.map((parte: PedacoJuridico, i) => {
        if (typeof parte === "string") return parte;
        if (parte.destino) {
          return (
            <LinkDaProsa
              // biome-ignore lint/suspicious/noArrayIndexKey: o parágrafo é fixo
              key={i}
              texto={parte.forte}
              href={DESTINOS[parte.destino]}
            />
          );
        }
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: o parágrafo é fixo
          <strong key={i} className="text-[var(--text)] font-semibold">
            {parte.forte}
          </strong>
        );
      })}
    </>
  );
}

/**
 * Um bloco: parágrafo, lista ou a tabela das chaves.
 *
 * A tabela sai em `<dl>`, e não em `<table>`: são pares nome-significado, que é
 * exatamente o que uma lista de definições é — e num telefone de 375 px o `<dl>`
 * empilha sozinho, enquanto uma tabela de duas colunas ou estoura ou encolhe o
 * nome da chave até não dar para copiar.
 *
 * O nome da chave sai em `<code>` porque é o que a pessoa vai procurar nas
 * configurações do navegador, caractere a caractere.
 */
function BlocoDoTexto({ bloco }: { bloco: Bloco }) {
  if ("p" in bloco) {
    return (
      <p className="text-sm text-[var(--text-2)] leading-relaxed">
        <Pedacos partes={bloco.p} />
      </p>
    );
  }

  if ("lista" in bloco) {
    return (
      <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--text-2)] leading-relaxed">
        {bloco.lista.map((item, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a lista é fixa
          <li key={i}>
            <Pedacos partes={item} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <dl className="space-y-3 border-l-2 border-tinta/[0.07] pl-4">
      {bloco.tabela.map((linha) => (
        <div key={linha.chave}>
          <dt>
            <code className="text-xs font-mono font-semibold text-[var(--text)] break-all">
              {linha.chave}
            </code>
          </dt>
          <dd className="text-sm text-[var(--text-2)] leading-relaxed mt-0.5">
            {linha.guarda}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Uma seção, com o `id` que serve de âncora para quem cita a política. */
function SecaoDoTexto({ secao }: { secao: Secao }) {
  return (
    <section id={secao.id} className="space-y-3 scroll-mt-20">
      <h2 className="font-serif text-xl sm:text-2xl text-[var(--text)] tracking-tight">
        {secao.titulo}
      </h2>
      {secao.blocos.map((bloco, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a seção é fixa
        <BlocoDoTexto key={i} bloco={bloco} />
      ))}
    </section>
  );
}

export function PaginaJuridica({
  titulo,
  abertura,
  secoes,
  idioma,
}: {
  titulo: string;
  abertura: Paragrafo;
  secoes: readonly Secao[];
  idioma: Idioma;
}) {
  const T = textoJuridico(idioma);
  const aviso = avisoDeIdiomaJuridico(idioma);
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10 animate-entrada">
      <header className="space-y-3">
        <h1 className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight">
          {titulo}
        </h1>
        <p className="text-xs font-semibold text-[var(--text-3)] uppercase tracking-wide">
          {T.rotuloDaData}: {T.atualizadoEm}
        </p>
        <p className="text-sm text-[var(--text-2)] leading-relaxed">
          <Pedacos partes={abertura} />
        </p>

        {/*
          Dentro do `header`, e antes das seções: quem lê por leitor de tela
          ouve o aviso junto do título, e não depois de meia página de termos
          que já não entendeu. Fica fora do documento de propósito — ele é o
          que o site afirma, e isto é recado sobre ele.

          O `lang` deste parágrafo é o do idioma da rota, e é uma afirmação
          verdadeira: este texto **está** em português. O `<html>` à volta
          continua a declarar `en` — é o defeito aceite da #511, com saída na
          #634 —, e por isso este parágrafo herdaria inglês e seria lido com
          fonética inglesa. Marcar o que se sabe certo não conserta a página,
          mas é melhor do que uma afirmação errada a mais.
        */}
        {aviso !== null && (
          <p
            lang={textoEm(idioma).lang}
            className="text-[13px] text-[var(--text-2)] leading-relaxed bg-[var(--amber-soft)] border border-[color:color-mix(in_srgb,var(--amber)_30%,transparent)] rounded-2xl px-5 py-3"
          >
            {aviso}
          </p>
        )}
      </header>

      <div className="space-y-9">
        {secoes.map((secao) => (
          <SecaoDoTexto key={secao.id} secao={secao} />
        ))}
      </div>
    </div>
  );
}
