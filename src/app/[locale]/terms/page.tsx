import { idiomaDaRota } from "@/lib/metadados";
import type { ResolvingMetadata } from "next";
import { PaginaJuridica } from "@/components/PaginaJuridica";
import type { ParamsDeIdioma } from "@/lib/metadados";
import { metadadosDeRota } from "@/texto/metadadosDeRota";
import { textoJuridico } from "@/texto/juridico";
import { textoDasRotas } from "@/texto/rotas";

export function generateMetadata({ params }: ParamsDeIdioma, pai: ResolvingMetadata) {
  return metadadosDeRota("termos", params, pai);
}

/**
 * Os termos de uso.
 *
 * A forma toda vem de `PaginaJuridica`, e o texto de `src/texto/juridico.ts`:
 * esta página só liga os dois e diz qual dos dois documentos é. É de propósito
 * que não haja nada além disso aqui — dois documentos jurídicos com marcação
 * divergente é o defeito que o componente existe para impedir.
 */
export default async function TermosPage({ params }: ParamsDeIdioma) {
  const idioma = await idiomaDaRota(params);
  const T = textoJuridico(idioma);
  return (
    <PaginaJuridica
      idioma={idioma}
      titulo={textoDasRotas(idioma).termos.titulo}
      abertura={T.termos.abertura}
      secoes={T.termos.secoes}
    />
  );
}
