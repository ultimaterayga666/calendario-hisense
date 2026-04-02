import { SGM_BASE_AUTH, SGM_ENDPOINTS } from '@/lib/config';

let cachedToken: string | null = null;
let tokenExpiry = 0;
const TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export async function obtenerTokenSgm(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiry) {
    return cachedToken;
  }
  return renovarTokenSgm();
}

export async function renovarTokenSgm(): Promise<string> {
  const login = process.env.SGM_LOGIN;
  const password = process.env.SGM_PASSWORD;

  if (!login || !password) {
    throw new Error('Credenciales SGM no configuradas (SGM_LOGIN / SGM_PASSWORD)');
  }

  const res = await fetch(SGM_BASE_AUTH + SGM_ENDPOINTS.LOGIN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ USR_LOGIN: login, USR_PASSWORD: password }),
  });

  if (!res.ok) {
    throw new Error(`Error en login SGM. HTTP ${res.status}`);
  }

  const data = await res.json();
  const token = data.usR_TOKEN;

  if (!token) {
    throw new Error('No se recibió token del SGM');
  }

  cachedToken = token;
  tokenExpiry = Date.now() + TOKEN_TTL_MS;

  return token;
}
