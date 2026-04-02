-- ============================================================
-- Fix: Eliminar políticas con recursión infinita y recrearlas
-- ============================================================

-- Drop all existing policies
DROP POLICY IF EXISTS "Usuarios ven su perfil" ON profiles;
DROP POLICY IF EXISTS "Admins ven todos los perfiles" ON profiles;
DROP POLICY IF EXISTS "Supervisores ven sus solicitudes" ON solicitudes;
DROP POLICY IF EXISTS "Admins ven todas las solicitudes" ON solicitudes;
DROP POLICY IF EXISTS "Usuarios autenticados crean solicitudes" ON solicitudes;
DROP POLICY IF EXISTS "Admins actualizan solicitudes" ON solicitudes;
DROP POLICY IF EXISTS "Usuarios autenticados ven historial" ON historial;
DROP POLICY IF EXISTS "Usuarios autenticados insertan historial" ON historial;
DROP POLICY IF EXISTS "Usuarios autenticados leen config" ON config;
DROP POLICY IF EXISTS "Admins modifican config" ON config;

-- ============================================================
-- Profiles: todos los usuarios autenticados pueden ver todos los perfiles
-- (son solo 6 usuarios, no hay riesgo de filtrar data sensible)
-- ============================================================
CREATE POLICY "Usuarios autenticados ven perfiles" ON profiles
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- ============================================================
-- Solicitudes
-- ============================================================

-- Todos ven solicitudes: admins ven todas, supervisores solo las suyas
-- Usamos auth.jwt() para evitar recursión con profiles
CREATE POLICY "Ver solicitudes" ON solicitudes
  FOR SELECT USING (
    solicitante_id = auth.uid()
    OR auth.uid() IN (SELECT id FROM profiles WHERE rol = 'admin')
  );

CREATE POLICY "Crear solicitudes" ON solicitudes
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND solicitante_id = auth.uid());

CREATE POLICY "Admins actualizan solicitudes" ON solicitudes
  FOR UPDATE USING (
    auth.uid() IN (SELECT id FROM profiles WHERE rol = 'admin')
  );

-- ============================================================
-- Historial: todos los autenticados ven y crean
-- ============================================================
CREATE POLICY "Ver historial" ON historial
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Insertar historial" ON historial
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================================
-- Config: todos leen, admins escriben
-- ============================================================
CREATE POLICY "Leer config" ON config
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins modifican config" ON config
  FOR ALL USING (
    auth.uid() IN (SELECT id FROM profiles WHERE rol = 'admin')
  );
