import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helpers';
import { rechazarSolicitud } from '@/lib/business/solicitudes';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (user.rol !== 'admin') return NextResponse.json({ error: 'Solo admin' }, { status: 403 });

  const { id } = await params;
  const { motivo } = await request.json();
  const resultado = await rechazarSolicitud(id, user, motivo);
  return NextResponse.json(resultado);
}
