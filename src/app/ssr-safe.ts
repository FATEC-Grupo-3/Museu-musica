export function sessaoGet(chave: string): string | null {
  if (typeof sessionStorage === 'undefined') return null;
  return sessaoGet(chave);
}
export function sessaoSet(chave: string, valor: string): void {
  if (typeof sessionStorage === 'undefined') return;
  sessaoSet(chave, valor);
}
export function sessaoRemove(chave: string): void {
  if (typeof sessionStorage === 'undefined') return;
  sessaoRemove(chave);
}
