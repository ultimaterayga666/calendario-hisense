// SGM API Base URLs
export const SGM_BASE_AUTH = 'https://masterb.cygnusop.cl';
export const SGM_BASE_TURNOS = 'https://turnosb.cygnusop.cl';

export const SGM_ENDPOINTS = {
  LOGIN: '/Usuario/Usuario_Login',
  LISTAR_PDS: '/General/par_traerPDS',
  GRILLA_TURNOS: '/admTurnos/traerGrillaTurnos',
  BUSCAR_TRABAJADOR: '/admTurnos/traer_trabajadorAT',
  GUARDAR_TURNO: '/admTurnos/guardar_tipoTurno',
  INSERTAR_REEMPLAZO: '/admTurnos/reemplazo_insertar',
  AGREGAR_TRABAJADOR_PDS: '/admTurnos/trabajador_pds_agregar',
  SALIDA_SALA: '/admTurnos/SALIDA_SALA_GUARDAR',
  PDS_POR_PERSONA: '/admTurnos/pdsxpersona_traer',
  ELIMINAR_TURNO: '/admTurnos/SGM_turno_eliminar',
} as const;

// IDs from environment (server-side only)
export function getSgmIds() {
  return {
    CTA_AUTOID: parseInt(process.env.SGM_CTA_AUTOID || '10913', 10),
    USR_AUTOID: parseInt(process.env.SGM_USR_AUTOID || '237328', 10),
    UXS: process.env.SGM_UXS || '1662522',
  };
}

export const TURNOS_VALIDOS = ['AM', 'DL', 'NT'] as const;

export const TIPOS_REEMPLAZO = {
  VACACIONES: '5215',
  LICENCIA: '5216',
} as const;

export const ESTADOS = {
  PENDIENTE: 'pendiente',
  APROBADA: 'aprobada',
  RECHAZADA: 'rechazada',
} as const;

export const MOTIVOS_SALIDA: Record<number, string> = {
  597: 'SALIDA AJUSTE DE ESTRUCTURA',
  608: 'SALIDA AJUSTE INICIO MES',
  610: 'SALIDA DE SALA SIN ATENCION',
  607: 'SALIDA POR CAMBIO DE JORNADA',
  606: 'SALIDA POR TRASLADO',
  609: 'SALIDA PROHIBICION DE INGRESO',
};

export const COLORES_TURNO: Record<string, string> = {
  AM: '#4CAF50',
  DL: '#9E9E9E',
  NT: '#EF5350',
};

export const COLORES_ESTADO: Record<string, string> = {
  V: '#FF9800',
  L: '#FFEB3B',
  A: '#F44336',
};

export const API_DELAY_MS = 300;

export const TIPO_SOLICITUD_LABELS: Record<string, string> = {
  cambio_turno: 'Cambio de Turno',
  vacaciones: 'Vacaciones',
  licencia: 'Licencia Médica',
  reemplazo: 'Reemplazo',
  correccion_inconsistencia: 'Corrección de Inconsistencia',
  agregar_promotor: 'Agregar Promotor a Tienda',
  sacar_promotor: 'Sacar Promotor de Tienda',
  eliminar_turno: 'Eliminación de Turnos',
};
