import type { MetadataRoute } from "next";
import { caminho, type ChaveDeRota, IDIOMAS } from "@/lib/caminhos";
import { SITE_URL } from "@/lib/constants";

/**
 * As páginas do sitemap, pela **chave** da rota (#128).
 *
 * Era o caminho datilografado (`"/painel"`). Agora o endereço sai de
 * `caminhos.ts`, e o sitemap passa a ser idioma × rota: com o segundo idioma
 * ele dobra sozinho, sem ninguém mexer aqui.
 *
 * A `calculadora` fica fora de propósito — ela pede para não ser indexada
 * enquanto não se decide se é aberta ou exclusiva do canal pago. O motivo está
 * no docblock dela.
 */
const PAGINAS: {
  rota: ChaveDeRota;
  frequencia: "hourly" | "daily" | "monthly";
  prioridade: number;
}[] = [
  { rota: "home", frequencia: "daily", prioridade: 1 },
  { rota: "painel", frequencia: "hourly", prioridade: 0.9 },
  { rota: "apostas", frequencia: "hourly", prioridade: 0.9 },
  { rota: "historico", frequencia: "daily", prioridade: 0.7 },
  { rota: "adms", frequencia: "daily", prioridade: 0.7 },
  { rota: "estatisticas", frequencia: "daily", prioridade: 0.7 },
  { rota: "perguntas", frequencia: "monthly", prioridade: 0.6 },
  // Os dois documentos entram, com a menor prioridade da lista: são página que
  // se procura pelo nome, nunca pelo assunto. Ficar **fora** seria pior — o
  // rodapé as linka em toda rota, e página linkada de toda rota e ausente do
  // sitemap é exatamente o que um rastreador reporta como inconsistência.
  { rota: "termos", frequencia: "monthly", prioridade: 0.3 },
  { rota: "privacidade", frequencia: "monthly", prioridade: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const agora = new Date();
  return IDIOMAS.flatMap((idioma) =>
    PAGINAS.map((p) => ({
      url: `${SITE_URL}${caminho(p.rota, idioma)}`,
      lastModified: agora,
      changeFrequency: p.frequencia,
      priority: p.prioridade,
    }))
  );
}
