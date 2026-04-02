import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helpers';
import { aprobarSolicitud } from '@/lib/business/solicitudes';

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (user.rol !== 'admin') return NextResponse.json({ error: 'Solo admin' }, { status: 403 });

  const { id } = await params;
  const resultado = await aprobarSolicitud(id, user);
  return NextResponse.json(resultado);
}
