export function sessaoGet(chave: string): string | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    return sessionStorage.getItem(chave);
  } catch {
    return null;
  }
}

export function sessaoSet(chave: string, valor: string): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(chave, valor);
  } catch {
    // Ignore storage quota or SSR access errors
  }
}

export function sessaoRemove(chave: string): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(chave);
  } catch {
    // Ignore SSR access errors
  }
}
