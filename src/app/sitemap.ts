import type { MetadataRoute } from "next";
import { caminho, type ChaveDeRota, IDIOMAS } from "@/lib/caminhos";
import { idiomasAlternativos } from "@/lib/metadados";
import { SITE_URL } from "@/lib/constants";

/**
 * As páginas do sitemap, pela **chave** da rota (#128).
 *
 * Era o caminho datilografado (`"/painel"`). Agora o endereço sai de
 * `caminhos.ts`, e o sitemap passa a ser idioma × rota: com o segundo idioma
 * ele dobra sozinho, sem ninguém mexer aqui.
 *
 * Duas rotas ficam fora de propósito, e as duas pedem para não ser indexadas:
 *
 * - a `calculadora`, enquanto não se decide se é aberta ou exclusiva do canal
 *   pago — o motivo está no docblock dela;
 * - `produtos`, que desde a #13 só responde com a bandeira de ambiente ligada.
 *   Anunciar ao buscador um endereço que redireciona seria pior que omiti-lo.
 *
 * A segunda entrou com a #13 e esta prosa não acompanhou (#395). Quem confere
 * que elas continuam fora é `src/components/Footer.test.ts`.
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
      // Sem isto, cada idioma é uma página solta para quem indexa: o sitemap
      // lista os endereços e não diz que são a **mesma** página (#447). O Next
      // transforma este mapa em `xhtml:link`, um por chave.
      //
      // O mapa é o mesmo que o `<head>` de cada página declara, e vem da mesma
      // função — com `SITE_URL` por base, porque sitemap não aceita relativo.
      // Inclui o próprio idioma de propósito: conjunto de hreflang tem de ser
      // auto-referente, e a função já o faz pelo motivo escrito no docblock
      // dela.
      alternates: { languages: idiomasAlternativos(p.rota, SITE_URL) },
    }))
  );
}
