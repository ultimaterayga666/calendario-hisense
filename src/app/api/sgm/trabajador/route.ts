import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helpers';
import { buscarTrabajador } from '@/lib/business/turnos';

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { busqueda } = await request.json();
  const data = await buscarTrabajador(busqueda);
  return NextResponse.json(data);
}
