const MARKS = /[«»¿¡ñÑáéíóúÁÉÍÓÚ]/;
const WORDS = /(?<![A-Za-z])(que|el|los|las|por|para|una|del|con|es|se|pero|también)(?![A-Za-z])/gi;

/** Heurística: ¿parece español este texto? Sirve para que no se cuele español en campos que deben ir en inglés. */
export function looksSpanish(text: string): boolean {
  if (MARKS.test(text)) return true;
  return (text.match(WORDS) ?? []).length >= 2;
}
