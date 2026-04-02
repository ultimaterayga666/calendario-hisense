import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helpers';
import { obtenerPdsPorPersona } from '@/lib/business/turnos';

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { rut, fechaDesde, fechaHasta } = await request.json();
  const data = await obtenerPdsPorPersona(rut, fechaDesde, fechaHasta);
  return NextResponse.json(data);
}
