import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helpers';
import { analizarInconsistencias } from '@/lib/business/inconsistencias';

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { fechaDesde, fechaHasta } = await request.json();
  const data = await analizarInconsistencias(fechaDesde, fechaHasta);
  return NextResponse.json(data);
}
