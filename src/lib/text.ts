export const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
/** Texto seguro dentro de HTML ou SVG. */
export const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
