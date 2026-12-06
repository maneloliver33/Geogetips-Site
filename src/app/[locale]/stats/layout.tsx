import type { ResolvingMetadata } from "next";
import { metadadosDaRota, type ParamsDeIdioma } from "@/lib/metadados";
import { textoDasRotas } from "@/texto/rotas";

// O `pai` é por onde as imagens do cartão chegam — ver o docblock de
// `metadadosDaPagina` em `src/lib/metadados.ts` (#221).
export function generateMetadata({ params }: ParamsDeIdioma, pai: ResolvingMetadata) {
  return metadadosDaRota("estatisticas", textoDasRotas().estatisticas, params, pai);
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
