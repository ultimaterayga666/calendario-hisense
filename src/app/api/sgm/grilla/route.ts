import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helpers';
import { obtenerGrillaTurnos, obtenerGrillaPorRut } from '@/lib/business/turnos';

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { codigoPds, rut, fechaDesde, fechaHasta } = await request.json();

  const data = rut
    ? await obtenerGrillaPorRut(rut, fechaDesde, fechaHasta)
    : await obtenerGrillaTurnos(codigoPds, fechaDesde, fechaHasta);

  return NextResponse.json(data);
}
