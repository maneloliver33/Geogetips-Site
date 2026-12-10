/** Normaliza para comparar sem acento, caixa ou espaço extra. */
export function normalizarTexto(valor: string): string {
  return (
    Array.from(valor.toLowerCase().normalize("NFD"))
      // descarta marcas de acentuação combinantes (U+0300 a U+036F)
      .filter((c) => {
        const cp = c.codePointAt(0) ?? 0;
        return cp < 0x0300 || cp > 0x036f;
      })
      .join("")
      .trim()
  );
}

/**
 * Chave de comparação de casa de apostas: ignora caixa, acento e espaço.
 *
 * A coluna `CASA` da planilha é texto livre que o parser do OddLoggerBot
 * adivinha, então a mesma casa chega grafada de várias formas — `Br365` e
 * `BR365` na mesma aba. Quem **mostra** a casa já usava esta chave para achá-la
 * no registro, e por isso as duas grafias saíam com a mesma pílula; quem
 * **agrupava** usava o texto cru, e por isso o ranking listava a mesma casa
 * duas vezes (#289). Uma definição só, aqui, para os dois lados não voltarem a
 * discordar.
 */
export function chaveDeCasa(nome: string): string {
  return normalizarTexto(nome).replace(/\s+/g, "");
}
