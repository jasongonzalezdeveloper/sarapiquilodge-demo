/**
 * Acceso al panel. Es solo visual para la demo: no protege nada. En producción
 * la autenticación debe hacerse en el servidor.
 */
const KEY = "sarapiqui-lodge-sesion";
const listeners = new Set<() => void>();
let memory = false;

export function isLoggedIn(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return memory;
  }
}

function set(value: boolean): void {
  memory = value;
  try {
    if (value) window.localStorage.setItem(KEY, "1");
    else window.localStorage.removeItem(KEY);
  } catch {
    // Modo privado: queda en memoria.
  }
  listeners.forEach((l) => l());
}

export const logIn = () => set(true);
export const logOut = () => set(false);

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
