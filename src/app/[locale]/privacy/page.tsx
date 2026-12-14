import { idiomaDaRota } from "@/lib/metadados";
import type { ResolvingMetadata } from "next";
import { PaginaJuridica } from "@/components/PaginaJuridica";
import type { ParamsDeIdioma } from "@/lib/metadados";
import { metadadosDeRota } from "@/texto/metadadosDeRota";
import { textoJuridico } from "@/texto/juridico";
import { textoDasRotas } from "@/texto/rotas";

export function generateMetadata({ params }: ParamsDeIdioma, pai: ResolvingMetadata) {
  return metadadosDeRota("privacidade", params, pai);
}

/**
 * A política de privacidade.
 *
 * Os cookies são **uma seção daqui**, e não uma terceira página: o site não
 * serve cookie nenhum, e uma página inteira para dizer isso daria à ausência
 * mais destaque do que ela merece — além de um terceiro documento para manter
 * em sincronia com os outros dois.
 */
export default async function PrivacidadePage({ params }: ParamsDeIdioma) {
  const idioma = await idiomaDaRota(params);
  const T = textoJuridico(idioma);
  return (
    <PaginaJuridica
      idioma={idioma}
      titulo={textoDasRotas(idioma).privacidade.titulo}
      abertura={T.privacidade.abertura}
      secoes={T.privacidade.secoes}
    />
  );
}
