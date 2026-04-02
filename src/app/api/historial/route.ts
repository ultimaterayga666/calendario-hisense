import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helpers';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tipo = searchParams.get('tipo');
  const email = searchParams.get('email');
  const limit = parseInt(searchParams.get('limit') || '100', 10);

  const supabase = createAdminClient();
  let query = supabase.from('historial').select('*').order('created_at', { ascending: false }).limit(limit);

  if (tipo) query = query.eq('tipo_solicitud', tipo);
  if (email) query = query.eq('usuario_email', email);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}
