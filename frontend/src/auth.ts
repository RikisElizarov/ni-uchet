export type Me = { id: number; username: string; role: "admin" | "user" };

const TOKEN_KEY = "ni_token";
const ME_KEY = "ni_me";

export function getToken(): string {
  return localStorage.getItem(TOKEN_KEY) || "";
}
export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ME_KEY);
}
export function setMe(me: Me) {
  localStorage.setItem(ME_KEY, JSON.stringify(me));
}
export function getMe(): Me | null {
  const raw = localStorage.getItem(ME_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
export function isAdmin(): boolean {
  const me = getMe();
  return !!me && me.role === "admin";
}
