import type { ResolvingMetadata } from "next";
import type { ParamsDeIdioma } from "@/lib/metadados";
import { metadadosDeRota } from "@/texto/metadadosDeRota";

// O `pai` é por onde as imagens do cartão chegam — ver o docblock de
// `metadadosDaPagina` em `src/lib/metadados.ts` (#221).
export function generateMetadata({ params }: ParamsDeIdioma, pai: ResolvingMetadata) {
  return metadadosDeRota("estatisticas", params, pai);
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
