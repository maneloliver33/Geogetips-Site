"use client";

import { useIdioma } from "@/hooks/useIdioma";
import { useRef } from "react";
import { textoDaHome } from "@/texto/home";
import {
  motion,
  useScroll,
  useTransform,
  useMotionTemplate,
  type MotionValue,
} from "framer-motion";

export interface ItemCarrossel {
  titulo: string;
  texto: string;
  icone: React.ReactNode;
  corIcone: string;
}

/**
 * Mantém a faixa dentro de [0, 1] e estritamente crescente.
 *
 * O framer-motion transforma `useTransform` ligado à rolagem numa animação
 * WAAPI e usa a faixa de entrada como offsets de keyframe — que o browser
 * exige entre 0 e 1. Uma faixa começando em -0.1 derruba a página inteira.
 */
function faixaSegura(pontos: number[]): number[] {
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const saida: number[] = [];
  pontos.forEach((n, i) => {
    const v = clamp(n);
    saida.push(i === 0 ? v : Math.max(v, saida[i - 1] + 0.0001));
  });
  // Se o empurrão passou de 1, recua tudo mantendo a ordem
  const excesso = saida[saida.length - 1] - 1;
  if (excesso > 0) return saida.map((n) => Math.max(0, n - excesso));
  return saida;
}

/**
 * Faixa segura que cobre a rolagem inteira, com os valores que casam com ela.
 *
 * Na animação WAAPI, a faixa não segura o valor das pontas: sem keyframe no 0
 * ou no 1, o navegador cria um e o preenche com o valor de base do elemento —
 * o estilo que o framer escreveu na primeira pintura, com a rolagem no topo.
 * O primeiro card abre nítido, então o valor de base dele é opacidade 1: a
 * faixa dele acabava em 0,3 e, dali até o fim, ele voltava apagado atrás dos
 * outros (#59). Repetir o valor da ponta até 0 e até 1 tira a decisão do
 * navegador; dentro da faixa nada muda.
 */
function trilha<T>(pontos: number[], valores: T[]): [number[], T[]] {
  const faixa = faixaSegura(pontos);
  const saida = [...valores];
  if (faixa[0] > 0) {
    faixa.unshift(0);
    saida.unshift(saida[0]);
  }
  if (faixa[faixa.length - 1] < 1) {
    faixa.push(1);
    saida.push(saida[saida.length - 1]);
  }
  return [faixa, saida];
}

/** Quanto de rolagem cada card ocupa. Menos que isso fica atropelado. */
const ALTURA_POR_CARD_VH = 85;

interface CardProps {
  item: ItemCarrossel;
  indice: number;
  total: number;
  progresso: MotionValue<number>;
}

function Card({ item, indice, total, progresso }: CardProps) {
  const idioma = useIdioma();
  // Cada card tem um "centro" na linha do tempo da rolagem. Ele chega do fundo,
  // passa nítido pelo centro e volta para o fundo — sem nunca deslizar de lado.
  const centro = (indice + 0.5) / total;
  const janela = 1 / total;

  // Nas bordas o card não desaparece: o primeiro já chega nítido e o último
  // permanece até o fim. Sem isso a seção abre e fecha com a tela vazia.
  const primeiro = indice === 0;
  const ultimo = indice === total - 1;

  // Cinco pontos em vez de três: o card entra, GANHA UM PLATÔ nítido e só
  // depois recua. Com três pontos ele passava nítido por um instante só, e a
  // troca deixava dois cards borrados sobrepostos na tela.
  const transicao = janela * 0.55;
  const inicio = primeiro ? 0 : centro - janela;
  const fim = ultimo ? 1 : centro + janela;

  const pontos = [
    inicio,
    primeiro ? 0 : inicio + transicao,
    centro,
    ultimo ? 1 : fim - transicao,
    fim,
  ];

  const nasBordas = <T,>(fora: T, dentro: T): T[] => [
    primeiro ? dentro : fora,
    dentro,
    dentro,
    dentro,
    ultimo ? dentro : fora,
  ];

  const escala = useTransform(progresso, ...trilha(pontos, nasBordas(0.45, 1)));
  const opacidade = useTransform(progresso, ...trilha(pontos, nasBordas(0, 1)));
  const desfoqueRaw = useTransform(progresso, ...trilha(pontos, nasBordas(14, 0)));
  const desfoque = useMotionTemplate`blur(${desfoqueRaw}px)`;
  // Leve deslocamento vertical reforça a sensação de profundidade
  const y = useTransform(
    progresso,
    ...trilha(pontos, [primeiro ? 0 : 40, 0, 0, 0, ultimo ? 0 : -40])
  );

  return (
    <motion.article
      style={{ scale: escala, opacity: opacidade, filter: desfoque, y }}
      className="absolute inset-x-0 top-0 mx-auto max-w-2xl bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-7 sm:p-9 shadow-subtle"
    >
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 ${item.corIcone}`}
      >
        {item.icone}
      </div>
      <h3 className="font-serif text-2xl sm:text-3xl text-[var(--text)] tracking-tight mb-3">
        {item.titulo}
      </h3>
      <p className="text-[15px] sm:text-base text-[var(--text-2)] leading-relaxed">
        {item.texto}
      </p>
      <div className="mt-6 pt-4 border-t border-tinta/[0.06] font-mono text-[11px] text-[var(--text-3)]">
        {textoDaHome(idioma).carrossel.contador({
          atual: String(indice + 1).padStart(2, "0"),
          total: String(total).padStart(2, "0"),
        })}
      </div>
    </motion.article>
  );
}

function Marcador({
  indice,
  total,
  progresso,
}: {
  indice: number;
  total: number;
  progresso: MotionValue<number>;
}) {
  const centro = (indice + 0.5) / total;
  const janela = 1 / total;
  const pontos = [centro - janela / 2, centro, centro + janela / 2];
  const escala = useTransform(progresso, ...trilha(pontos, [1, 2.2, 1]));
  const opacidade = useTransform(progresso, ...trilha(pontos, [0.25, 1, 0.25]));

  return (
    <motion.span
      style={{ scaleY: escala, opacity: opacidade }}
      className="block w-1 h-4 rounded-full bg-[var(--accent)] origin-center"
    />
  );
}

export function CarrosselProfundidade({
  itens,
  cabecalho,
}: {
  itens: ItemCarrossel[];
  /** Fica DENTRO da área fixa, para viajar junto com os cards. */
  cabecalho?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  // Sem movimento, o carrossel vira uma grade normal: mesmo conteúdo, sem
  // depender de rolagem para revelar informação.
  const grade = (
    <div className="max-w-5xl mx-auto px-6">
      {/* Na versão animada o gap da área fixa separa os dois; aqui não havia
          nada, e o título encostava no primeiro card. */}
      <div className="mb-8">{cabecalho}</div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {itens.map((item) => (
          <article
            key={item.titulo}
            className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-7 shadow-sm"
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center mb-5 ${item.corIcone}`}
            >
              {item.icone}
            </div>
            <h3 className="text-base font-bold text-[var(--text)] mb-1.5 tracking-tight">
              {item.titulo}
            </h3>
            <p className="text-[13.5px] text-[var(--text-2)] leading-relaxed">
              {item.texto}
            </p>
          </article>
        ))}
      </div>
    </div>
  );

  // No celular também vai a grade. Cada card pede 85% da altura da tela em
  // rolagem, e no celular isso dava ~2.800 px — umas quatro telas — para
  // cinco cartões de duas linhas. A grade mostra o mesmo com a rolagem nativa
  // e um terço da altura; o efeito de profundidade fica para a tela larga.
  //
  // A escolha é do CSS, não de um `matchMedia` depois de carregar: assim o
  // servidor já manda as duas e a largura decide desde a primeira pintura.
  // Decidindo no navegador, o celular abria com o carrossel e trocava pela
  // grade logo em seguida — a página pulava, e o título era desmontado e
  // montado de novo embaixo de quem estivesse rolando. A versão escondida
  // fica fora da árvore de acessibilidade, então leitor de tela não ouve
  // nada em dobro.
  //
  // "Reduzir movimento" também decide no CSS (`motion-reduce:`), pelo mesmo
  // motivo: decidido no render, o navegador desenhava a grade onde o servidor
  // tinha mandado o carrossel, e a hidratação quebrava. O `!` é para ganhar do
  // `md:`, que o Tailwind escreve depois na folha.
  return (
    <>
      <div className="md:hidden motion-reduce:!block">{grade}</div>
      <div
        ref={ref}
        style={{ height: `${itens.length * ALTURA_POR_CARD_VH}vh` }}
        className="relative hidden md:block motion-reduce:!hidden"
      >
        <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-hidden">
          <div className="max-w-5xl mx-auto px-6 h-full flex flex-col justify-center gap-8 sm:gap-10">
            {/* Cabeçalho dentro da área fixa: sem isso ele fica preso no topo do
              documento enquanto os cards ficam centralizados na viewport, e
              abre um vão enorme entre um e outro. */}
            {cabecalho}

            {/* Altura fixa para todos: o card é posicionado em absoluto e sem
              isso o bloco pularia conforme o texto de cada um. Calibrada para
              o card mais alto (~305px) sem sobrar vão. */}
            <div className="relative flex-none h-[min(46vh,360px)]">
              {/* Trilha de progresso lateral */}
              <div
                className="absolute -left-2 sm:-left-6 top-1/2 -translate-y-1/2 flex flex-col gap-2 z-10"
                aria-hidden="true"
              >
                {itens.map((item, i) => (
                  <Marcador
                    key={item.titulo}
                    indice={i}
                    total={itens.length}
                    progresso={scrollYProgress}
                  />
                ))}
              </div>

              {itens.map((item, i) => (
                <Card
                  key={item.titulo}
                  item={item}
                  indice={i}
                  total={itens.length}
                  progresso={scrollYProgress}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
