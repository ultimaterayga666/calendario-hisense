import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function safeFetch(url: string, init?: RequestInit) {
  const start = Date.now();
  try {
    const res = await fetch(url, init);
    const text = await res.text().catch(() => '');
    return {
      ok: true,
      status: res.status,
      ms: Date.now() - start,
      headers: Object.fromEntries(res.headers.entries()),
      bodyPreview: text.slice(0, 500),
    };
  } catch (err) {
    return {
      ok: false,
      ms: Date.now() - start,
      error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
    };
  }
}

export async function GET() {
  const ip = await safeFetch('https://ipinfo.io/json');

  const sgmLogin = await safeFetch('https://masterb.cygnusop.cl/Usuario/Usuario_Login', {
    method: 'POST',
    headers: {
      'accept': 'application/json, text/javascript, */*; q=0.01',
      'content-type': 'application/json; charset=UTF-8',
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/145.0.0.0 Safari/537.36',
    },
    body: JSON.stringify({ USR_LOGIN: 'invalid_test', USR_PASSWORD: 'invalid_test' }),
  });

  const sgmTurnos = await safeFetch('https://turnosb.cygnusop.cl/', { method: 'GET' });

  return NextResponse.json({
    region: process.env.VERCEL_REGION ?? 'local',
    deployment: process.env.VERCEL_URL ?? 'local',
    ip,
    sgmLogin,
    sgmTurnos,
  });
}
