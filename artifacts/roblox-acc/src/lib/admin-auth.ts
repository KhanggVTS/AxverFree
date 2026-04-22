const KEY = "rbx-admin-token";

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(KEY);
}

export function setAdminToken(token: string): void {
  window.localStorage.setItem(KEY, token);
}

export function clearAdminToken(): void {
  window.localStorage.removeItem(KEY);
}

export function adminHeaderInit(): RequestInit {
  const token = getAdminToken();
  return token ? { headers: { "x-admin-token": token } } : {};
}
