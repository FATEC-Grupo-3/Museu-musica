export function sessaoGet(chave: string): string | null {
  if (typeof sessionStorage === 'undefined') return null;
  return sessionStorage.getItem(chave);
}
export function sessaoSet(chave: string, valor: string): void {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.setItem(chave, valor);
}
export function sessaoRemove(chave: string): void {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.removeItem(chave);
}
