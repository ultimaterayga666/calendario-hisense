import { createClient } from '@/lib/supabase/server';
import type { UserProfile } from '@/types';

export async function getAuthUser(): Promise<UserProfile | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) return null;

  return {
    id: profile.id,
    email: profile.email,
    nombre: profile.nombre,
    rol: profile.rol,
  };
}
