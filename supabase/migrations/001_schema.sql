-- ============================================================
-- Tabla: profiles
-- Reemplaza Auth.gs + _config:supervisores
-- ============================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  nombre TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('admin', 'supervisor')),
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Tabla: solicitudes
-- Reemplaza hoja _solicitudes
-- ============================================================
CREATE TABLE solicitudes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo TEXT NOT NULL CHECK (tipo IN (
    'cambio_turno', 'vacaciones', 'licencia',
    'reemplazo', 'correccion_inconsistencia',
    'agregar_promotor', 'sacar_promotor', 'eliminar_turno'
  )),
  solicitante_id UUID REFERENCES profiles(id) NOT NULL,
  solicitante_nombre TEXT NOT NULL,
  solicitante_email TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
  datos JSONB NOT NULL DEFAULT '{}',
  tiendas TEXT,
  cantidad_cambios INTEGER DEFAULT 1,
  motivo_solicitud TEXT,
  fecha_resolucion TIMESTAMPTZ,
  resuelto_por UUID REFERENCES profiles(id),
  resuelto_por_email TEXT,
  motivo_rechazo TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Tabla: historial
-- Reemplaza hoja _historial
-- ============================================================
CREATE TABLE historial (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  accion TEXT NOT NULL,
  usuario_id UUID REFERENCES profiles(id),
  usuario_email TEXT NOT NULL,
  tipo_solicitud TEXT,
  solicitud_id UUID REFERENCES solicitudes(id),
  detalle JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Tabla: config
-- Reemplaza hoja _config (key-value)
-- ============================================================
CREATE TABLE config (
  clave TEXT PRIMARY KEY,
  valor JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Índices
-- ============================================================
CREATE INDEX idx_solicitudes_estado ON solicitudes(estado);
CREATE INDEX idx_solicitudes_solicitante ON solicitudes(solicitante_id);
CREATE INDEX idx_solicitudes_created ON solicitudes(created_at DESC);
CREATE INDEX idx_historial_created ON historial(created_at DESC);
CREATE INDEX idx_historial_solicitud ON historial(solicitud_id);

-- ============================================================
-- Row Level Security
-- ============================================================

-- Profiles: todos los autenticados ven todos los perfiles.
-- Son solo 6 usuarios, no hay datos sensibles que restringir.
-- Esto evita recursión infinita (no se puede consultar profiles
-- dentro de una política de profiles).
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios autenticados ven perfiles" ON profiles
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Solicitudes: supervisores ven las suyas, admins ven todas.
-- La consulta a profiles para verificar rol es segura aquí
-- porque no hay recursión (solicitudes -> profiles, no profiles -> profiles).
ALTER TABLE solicitudes ENABLE ROW LEVEL SECURITY;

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

-- Historial: todos los autenticados ven y crean
ALTER TABLE historial ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ver historial" ON historial
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Insertar historial" ON historial
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Config: todos leen, admins escriben
ALTER TABLE config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Leer config" ON config
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins modifican config" ON config
  FOR ALL USING (
    auth.uid() IN (SELECT id FROM profiles WHERE rol = 'admin')
  );
