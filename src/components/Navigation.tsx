"use client";

import { SeletorIdioma } from "@/components/SeletorIdioma";
import { useIdioma } from "@/hooks/useIdioma";
import { useEffect, useRef, useState } from "react";
import { useLinkStatus } from "next/link";
import { LinkInterno } from "@/components/LinkInterno";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { DURACAO, MOLA_CURTA, VEU } from "@/lib/movimento";
import { Menu, X } from "lucide-react";
import { BotaoTelegram, IconeTelegram } from "@/components/Telegram";
import { textoDoTelegram } from "@/texto/telegram";
import { BotaoTema } from "@/components/BotaoTema";
import { MarcaG } from "@/components/MarcaG";
import { MOSTRAR_PRODUTOS } from "@/lib/bandeiras";
import { type Idioma, caminho } from "@/lib/caminhos";
import { TELEGRAM_URL } from "@/lib/constants";
import { textoDaMoldura } from "@/texto/moldura";

type Moldura = ReturnType<typeof textoDaMoldura>;

/**
 * Os sete itens do menu, agora função do idioma (#444).
 *
 * Era constante de módulo, e por isso o rótulo de cada link saía num idioma só
 * por processo. Virou função do **dicionário**, e não do idioma, para a tela
 * ler uma vez e entregar, e manteve-se **uma** lista: ela é percorrida em dois
 * lugares desta tela — a fila do desktop e a gaveta do telefone —, e duas
 * listas seria a divergência que o comentário abaixo já previa.
 *
 * A forma — `=> [` fechando em `];` na coluna zero — é lida como texto pela
 * trava de `src/components/Footer.test.ts`, que compara as entradas do menu
 * com as do rodapé e com o sitemap. Mudar a forma pede mudar o abridor lá.
 *
 * ## O `href` passou a seguir o idioma (#501)
 *
 * Era `caminho()` com um argumento só — isto é, `IDIOMA_PADRAO` —, e era por
 * isso que este arquivo estava na lista `PENDENTES` de
 * `src/lib/caminhos.test.ts`. O rótulo já vinha no idioma da tela e o endereço
 * não, na mesma entrada da mesma lista.
 *
 * Por isso a função passou a receber **os dois**: o dicionário, que ela já
 * recebia para a tela ler uma vez e entregar, e o idioma, que a tela também já
 * tem (`useIdioma()`, logo abaixo). Receber o idioma e derivar o dicionário
 * aqui dentro seria lê-lo duas vezes — uma por chamada —, que é justamente o
 * que o parágrafo acima evitou.
 *
 * **A assinatura é lida como texto** pela trava de `Footer.test.ts`, no campo
 * `abridor`: mudá-la pede mudar a string de lá, e foi o que a #501 fez. O
 * classificador de lá também passou a aceitar a chamada com dois argumentos.
 */
const itensDoMenu = (T: Moldura, idioma: Idioma) => [
  { label: T.rotas.home, href: caminho("home", idioma) },
  { label: T.rotas.painel, href: caminho("painel", idioma) },
  { label: T.rotas.apostas, href: caminho("apostas", idioma) },
  { label: T.rotas.historico, href: caminho("historico", idioma) },
  { label: T.rotas.adms, href: caminho("adms", idioma) },
  { label: T.rotas.estatisticas, href: caminho("estatisticas", idioma) },
  { label: T.rotas.perguntas, href: caminho("perguntas", idioma) },
  // A tela da #13, e o único item do site que pode não estar aqui.
  //
  // Espalhado por condição, e não desenhado com `&&` no JSX lá embaixo, porque
  // esta lista é percorrida em **dois** lugares nesta tela — a fila do desktop
  // e a gaveta do telefone — e um `&&` por lugar é a próxima divergência: liga
  // num, esquece no outro, e ninguém acusa.
  //
  // `MOSTRAR_PRODUTOS` é constante de compilação (`NEXT_PUBLIC_`), então com a
  // bandeira desligada o item não fica escondido por CSS nem filtrado em tempo
  // de execução: ele não entra no pacote.
  ...(MOSTRAR_PRODUTOS
    ? [{ label: T.rotas.produtos, href: caminho("produtos", idioma) }]
    : []),
];

/**
 * Ponto que acende no link do menu enquanto a tela dele não chega.
 *
 * As telas são estáticas e o Next as busca antes do clique, então quase sempre
 * a troca é instantânea. Mas em rede lenta, clicando antes dessa busca
 * terminar, a tela antiga ficava uns 2 s parada sem sinal de que o clique
 * tinha pegado. Um `loading.tsx` daria esse retorno, só que atrasa em ~250 ms
 * a primeira visita de todo mundo (#17); `useLinkStatus` só age depois do
 * clique, no link clicado.
 *
 * Os 150 ms de espera para acender evitam piscar quando a troca é imediata. A
 * pulsação fica num elemento de dentro: a animação também mexe na opacidade e,
 * no mesmo elemento, passaria por cima da espera.
 */
function Pendente({ className = "" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      data-indicador="navegacao"
      className={`pointer-events-none transition-opacity ${
        pending ? "opacity-100 duration-200 delay-150" : "opacity-0 duration-100"
      } ${className}`}
    >
      <span
        className={`block w-1.5 h-1.5 rounded-full bg-[var(--accent)] ${
          pending ? "motion-safe:animate-pulse" : ""
        }`}
      />
    </span>
  );
}

function Navigation() {
  const idioma = useIdioma();
  const T = textoDaMoldura(idioma);
  const navItems = itensDoMenu(T, idioma);
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const botaoMenu = useRef<HTMLButtonElement>(null);
  const primeiroLink = useRef<HTMLAnchorElement>(null);

  // Fecha ao navegar
  useEffect(() => {
    setAberto(false);
  }, [pathname]);

  // Fecha quando a tela passa para o menu do computador. O painel é
  // `md:hidden` e some sozinho, mas a trava de rolagem do `body` ficava: girar
  // o tablet com o menu aberto deixava a página sem rolar.
  useEffect(() => {
    if (!aberto) return;
    const computador = window.matchMedia("(min-width: 768px)");
    const fechar = () => {
      if (computador.matches) setAberto(false);
    };
    fechar();
    computador.addEventListener("change", fechar);
    return () => computador.removeEventListener("change", fechar);
  }, [aberto]);

  // Esc fecha, e o fundo não rola enquanto o menu está aberto
  useEffect(() => {
    if (!aberto) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setAberto(false);
        botaoMenu.current?.focus();
      }
    }
    // Leva o foco para dentro do menu: sem isto, quem navega por teclado abria
    // o painel e continuava no botão, atrás dele. Foco direto, sem
    // requestAnimationFrame: o efeito já roda com o painel montado, e o rAF fica
    // parado em aba em segundo plano — o foco simplesmente não chegava.
    primeiroLink.current?.focus();
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", onKey);
    };
  }, [aberto]);

  return (
    <>
      <nav
        aria-label={T.navegacao.principal}
        className="fixed top-0 left-0 right-0 z-50 h-16 flex items-center justify-between bg-[color:color-mix(in_srgb,var(--bg)_90%,transparent)] backdrop-blur-md border-b border-tinta/[0.07]"
      >
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Fecha o menu como os outros links: na home o caminho não muda,
              e ele ficava aberto com a página travada sem rolagem. */}
          <LinkInterno
            href={caminho("home", idioma)}
            onClick={() => setAberto(false)}
            className="flex items-center gap-2.5 group"
          >
            {/* No hover o G gira um pouco, como nó em órbita. */}
            <MarcaG className="w-[32px] h-[32px] text-[var(--text)] transition-transform duration-300 group-hover:-rotate-12" />
            <span className="font-serif text-xl tracking-tight text-[var(--text)]">
              Geoge<span className="text-[var(--accent)]">Tips</span>
            </span>
          </LinkInterno>

          {/* Desktop */}
          <div className="hidden md:flex items-center gap-1.5 bg-[var(--bg-soft)] p-1 rounded-full border border-tinta/[0.05]">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <LinkInterno
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative px-4 py-1.5 text-xs font-bold rounded-full transition-colors duration-150 ${
                    isActive
                      ? "text-[var(--text)]"
                      : "text-[var(--text-2)] hover:text-[var(--accent)]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 bg-[var(--pilula)] rounded-full shadow-sm"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                  <Pendente className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10" />
                </LinkInterno>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* Fora do menu do celular de propósito: trocar de tema é coisa de
                um toque, e esconder atrás do menu dobraria o caminho. */}
            <BotaoTema />
            {/* Pelo mesmo motivo do tema, e no mesmo lugar: é onde se procura.
                Com um idioma só ele não desenha nada — a conta é sobre
                `IDIOMAS`, e está no docblock dele. */}
            <SeletorIdioma variante="compacto" />
            {/* Some de 768 a 1023 px: ali o menu do computador já aparece, e
                com os itens dele o botão passava da borda da tela. Eram sete
                quando isto foi medido; com a bandeira de produtos ligada são
                oito, o que só aperta mais. */}
            <BotaoTelegram
              idioma={idioma}
              variante="compacto"
              rotulo={textoDoTelegram(idioma).botaoCurto}
              className="hidden sm:inline-flex md:hidden lg:inline-flex"
            />

            {/* Botão do menu mobile */}
            <button
              ref={botaoMenu}
              type="button"
              onClick={() => setAberto((v) => !v)}
              aria-expanded={aberto}
              aria-controls="menu-mobile"
              aria-label={aberto ? T.navegacao.fechar : T.navegacao.abrir}
              className="md:hidden p-2.5 -mr-1 rounded-full text-[var(--text)] hover:bg-tinta/[0.05] active:scale-95 transition-all"
            >
              {aberto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Painel mobile.

          Duas peças soltas dentro do AnimatePresence, **cada uma com a sua
          key**. Antes elas vinham embrulhadas num fragmento sem key, e era
          isso que deixava o véu de tela cheia preso no DOM com opacidade 0
          depois de fechar, interceptando todo clique da página no celular.

          `pointerEvents: none` na saída é o cinto de segurança: mesmo que a
          animação trave no meio, o véu para de receber clique no instante em
          que começa a sair. */}
      <AnimatePresence>
        {aberto && (
          <motion.div
            key="veu-menu"
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-sm md:hidden"
            initial={VEU.initial}
            animate={VEU.animate}
            exit={{ ...VEU.exit, pointerEvents: "none" }}
            transition={{ duration: DURACAO.toque }}
            onClick={() => setAberto(false)}
          />
        )}
        {aberto && (
          <motion.div
            key="painel-menu"
            id="menu-mobile"
            className="fixed top-16 left-0 right-0 z-40 md:hidden bg-[var(--bg)] border-b border-tinta/[0.08] shadow-subtle px-4 py-3"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            // Sai mais curto do que entrou: quem fechou já foi embora.
            exit={{ opacity: 0, y: -8, pointerEvents: "none" }}
            transition={MOLA_CURTA}
          >
            {/* O painel fica fora do <nav> do topo; sem este marco a lista
                do celular não aparecia como navegação para leitor de tela. */}
            <nav aria-label={T.navegacao.menu}>
              <ul className="flex flex-col gap-0.5 list-none p-0 m-0">
                {navItems.map((item, i) => {
                  const isActive = pathname === item.href;
                  return (
                    <li key={item.href}>
                      {/* Na página atual o caminho não muda, e o menu ficava
                          aberto por cima dela: fecha no toque. Nas outras ele
                          espera a tela chegar, porque é nele que o ponto de
                          `Pendente` avisa, em rede lenta, que o toque pegou. */}
                      <LinkInterno
                        ref={i === 0 ? primeiroLink : undefined}
                        href={item.href}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => {
                          if (isActive) setAberto(false);
                        }}
                        className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${
                          isActive
                            ? "bg-[var(--pilula)] text-[var(--text)] shadow-sm"
                            : "text-[var(--text-2)] hover:bg-[color:color-mix(in_srgb,var(--pilula)_60%,transparent)] hover:text-[var(--accent)]"
                        }`}
                      >
                        {item.label}
                        <Pendente />
                      </LinkInterno>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex items-center justify-center gap-2 px-4 py-3 bg-[var(--accent)] text-[var(--sobre-cor)] rounded-xl text-sm font-bold hover:bg-[var(--accent-hover)] active:scale-[0.98] transition-all"
            >
              <IconeTelegram className="w-4 h-4" />
              {/* O rótulo do botão do Telegram, inteiro: aqui cabe a frase, e
                  no cabeçalho é o `botaoCurto` acima. Esta linha era a única
                  cópia datilografada que sobrou da extração da #127 — nenhum
                  teste de dicionário a alcançava, e a #218 a encontrou ainda
                  em português. */}
              <span>{textoDoTelegram(idioma).botao}</span>
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="h-16" />
    </>
  );
}
export { Navigation };
