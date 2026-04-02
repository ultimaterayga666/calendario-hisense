// ============================================================
// SGM Types
// ============================================================

export interface CeldaTurno {
  turno: string;       // AM, DL, NT
  estado: string;      // P, F, V, L, A
  idCelda: string;     // ID para guardar_tipoTurno
  dotacion: number;    // 0-1
  valorCrudo: string;
}

export interface Promotor {
  rut: string;
  nombre: string;
  jornada: string;
  nombrePds: string;
  turnos: Record<string, CeldaTurno>;
}

export interface GrillaData {
  promotores: Promotor[];
  fechas: string[];
  cobertura: Record<string, string>;
}

export interface TrabajadorBusqueda {
  rut: string;
  nombreCompleto: string;
  jornada: string;
  region: string;
  fecIngreso: string;
  legajo: string;
}

export interface PuntoDeVenta {
  codigo: string;
  descripcion: string;
}

export interface PdsPersona {
  'ID PDS': number;
  CODIGO: string;
  'NOMBRE PDS': string;
}

// ============================================================
// Solicitudes
// ============================================================

export type EstadoSolicitud = 'pendiente' | 'aprobada' | 'rechazada';

export type TipoSolicitud =
  | 'cambio_turno'
  | 'vacaciones'
  | 'licencia'
  | 'reemplazo'
  | 'correccion_inconsistencia'
  | 'agregar_promotor'
  | 'sacar_promotor'
  | 'eliminar_turno';

export interface Solicitud {
  id: string;
  tipo: TipoSolicitud;
  solicitante_id: string;
  solicitante_nombre: string;
  solicitante_email: string;
  estado: EstadoSolicitud;
  datos: Record<string, unknown>;
  tiendas: string | null;
  cantidad_cambios: number;
  motivo_solicitud: string | null;
  fecha_resolucion: string | null;
  resuelto_por: string | null;
  resuelto_por_email: string | null;
  motivo_rechazo: string | null;
  created_at: string;
}

export interface HistorialEntry {
  id: number;
  accion: string;
  usuario_id: string;
  usuario_email: string;
  tipo_solicitud: string | null;
  solicitud_id: string | null;
  detalle: Record<string, unknown>;
  created_at: string;
}

// ============================================================
// Cambios (para enviar solicitudes)
// ============================================================

export interface CambioTurno {
  idCelda: string;
  tipoTurno: string;
  rut: string;
  nombre: string;
  fecha: string;
  turnoAnterior: string;
  nombrePds?: string;
}

export interface CambioEliminacion {
  idCelda: string;
  rut: string;
  nombre: string;
  fecha: string;
  turnoAnterior: string;
  nombrePds?: string;
}

// ============================================================
// Auth
// ============================================================

export type UserRole = 'admin' | 'supervisor';

export interface UserProfile {
  id: string;
  email: string;
  nombre: string;
  rol: UserRole;
}

// ============================================================
// Inconsistencias
// ============================================================

export interface DiaInvalido {
  fecha: string;
  tipo: 'DOBLE_AM' | 'AM_CON_DL' | 'DL_NO_GLOBAL' | 'TODO_NT';
  detalle: string;
  turnos: { tienda: string; turno: string; idCelda: string }[];
}

export interface Inconsistencia {
  rut: string;
  nombre: string;
  jornada: string;
  cantidadTiendas: number;
  tiendas: string[];
  diasInvalidos: DiaInvalido[];
  totalInconsistencias: number;
  filas: Promotor[];
}

export interface ResultadoInconsistencias {
  inconsistencias: Inconsistencia[];
  resumen: {
    totalPromotores: number;
    totalInconsistencias: number;
    tiendasAnalizadas: number;
    totalTiendas: number;
    erroresDescarga: number;
  };
  fechas: string[];
}
