import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helpers';
import { createAdminClient } from '@/lib/supabase/admin';
import { crearSolicitud } from '@/lib/business/solicitudes';
import type { TipoSolicitud } from '@/types';

export async function GET(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const estado = searchParams.get('estado');

  const supabase = createAdminClient();
  let query = supabase.from('solicitudes').select('*').order('created_at', { ascending: false });

  // Admins see all, supervisors see only theirs
  if (user.rol !== 'admin') {
    query = query.eq('solicitante_id', user.id);
  }

  if (estado) {
    query = query.eq('estado', estado);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { tipo, datos } = await request.json();
  const resultado = await crearSolicitud(tipo as TipoSolicitud, datos, user);
  return NextResponse.json(resultado);
}
