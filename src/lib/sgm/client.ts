import { API_DELAY_MS, SGM_BASE_TURNOS, SGM_ENDPOINTS, getSgmIds } from '@/lib/config';
import { obtenerTokenSgm, renovarTokenSgm } from './auth';

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sgmFetch<T = unknown>(
  url: string,
  payload: Record<string, unknown>,
  conDelay = false
): Promise<T | null> {
  let token = await obtenerTokenSgm();

  const doFetch = async (t: string) => {
    return fetch(url, {
      method: 'POST',
      headers: {
        'accept': 'application/json, text/javascript, */*; q=0.01',
        'authorization': `Bearer ${t}`,
        'content-type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify(payload),
    });
  };

  let res = await doFetch(token);

  // Retry on 401
  if (res.status === 401) {
    token = await renovarTokenSgm();
    res = await doFetch(token);
  }

  if (conDelay) {
    await delay(API_DELAY_MS);
  }

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || `SGM API error. HTTP ${res.status} en ${url}`);
  }

  const text = await res.text();
  if (!text || text.trim() === '') return null;

  return JSON.parse(text) as T;
}

// ============================================================
// Public API functions
// ============================================================

export async function sgmListarPDS(fechaDesde: string, fechaHasta: string) {
  const ids = getSgmIds();
  return sgmFetch<Array<{ codigo: string; descripcion: string }>>(
    SGM_BASE_TURNOS + SGM_ENDPOINTS.LISTAR_PDS,
    {
      usr_autoid: ids.USR_AUTOID,
      cta_autoid: ids.CTA_AUTOID,
      id_region: -1,
      id_grupo: -1,
      fecha_desde: fechaDesde,
      fecha_hasta: fechaHasta,
      textoPrimerRegistro: '-1',
    }
  );
}

export async function sgmTraerGrillaTurnos(
  pdsAutoid: number,
  fechaDesde: string,
  fechaHasta: string
) {
  const ids = getSgmIds();
  return sgmFetch<Array<Record<string, string>>>(
    SGM_BASE_TURNOS + SGM_ENDPOINTS.GRILLA_TURNOS,
    {
      ruta: '',
      cta_autoid: ids.CTA_AUTOID,
      pds_autoid: pdsAutoid,
      fecha_desde: fechaDesde,  // underscore
      fechaHasta: fechaHasta,   // camelCase (API inconsistency)
      campo: 'turnoAsistencia',
    },
    true
  );
}

export async function sgmTraerGrillaPorRut(
  rut: string,
  fechaDesde: string,
  fechaHasta: string
) {
  const ids = getSgmIds();
  return sgmFetch<Array<Record<string, string>>>(
    SGM_BASE_TURNOS + SGM_ENDPOINTS.GRILLA_TURNOS,
    {
      ruta: '',
      cta_autoid: ids.CTA_AUTOID,
      pds_autoid: 0,
      fecha_desde: fechaDesde,
      fechaHasta: fechaHasta,
      campo: 'turnoAsistencia',
      rut: rut,
    },
    true
  );
}

export async function sgmBuscarTrabajador(busqueda: string) {
  const ids = getSgmIds();
  return sgmFetch<Array<Record<string, string>>>(
    SGM_BASE_TURNOS + SGM_ENDPOINTS.BUSCAR_TRABAJADOR,
    {
      busqueda: busqueda,
      cta_autoid: String(ids.CTA_AUTOID), // string, not int
      esReemplazo: 2,
    }
  );
}

export async function sgmGuardarTipoTurno(tipoTurno: string, idCelda: string) {
  const ids = getSgmIds();
  return sgmFetch(
    SGM_BASE_TURNOS + SGM_ENDPOINTS.GUARDAR_TURNO,
    {
      tipoTurno: tipoTurno,
      id: String(idCelda),
      uxs: ids.UXS,
    },
    true
  );
}

export async function sgmEliminarTurno(idCelda: string) {
  return sgmFetch(
    SGM_BASE_TURNOS + SGM_ENDPOINTS.ELIMINAR_TURNO,
    { id: String(idCelda) },
    true
  );
}

export async function sgmAgregarTrabajadorPDS(params: {
  rut: string;
  nombre: string;
  jornada: string;
  desde: string;
  hasta: string;
  pds: number;
  dotacion?: string;
  numerador?: string;
  denominador?: string;
  horas?: number;
  turnosSemana?: Record<string, string>;
}) {
  const ids = getSgmIds();
  const ts = params.turnosSemana || {};
  return sgmFetch(
    SGM_BASE_TURNOS + SGM_ENDPOINTS.AGREGAR_TRABAJADOR_PDS,
    {
      trabajadors: [{
        rut: params.rut,
        nombre: params.nombre,
        jornada: params.jornada,
        desde: params.desde,
        hasta: params.hasta,
        cta_autoid: ids.CTA_AUTOID,
        pds: params.pds,
        dotacion: params.dotacion || '1',
        numerador: params.numerador || '1',
        denominador: params.denominador || '1',
        horas: params.horas || 7.5,
        uxs: ids.UXS,
      }],
      lunes: ts.lunes || 'AM',
      martes: ts.martes || 'AM',
      miercoles: ts.miercoles || 'AM',
      jueves: ts.jueves || 'AM',
      viernes: ts.viernes || 'AM',
      sabado: ts.sabado || 'AM',
      domingo: ts.domingo || 'DL',
    },
    true
  );
}

export async function sgmSalidaSala(params: {
  rutTrabajador: string;
  fechaHasta: string;
  pds: number;
  motivo: number;
  observacion?: string;
  rutReemplazo?: string;
}) {
  const ids = getSgmIds();
  return sgmFetch(
    SGM_BASE_TURNOS + SGM_ENDPOINTS.SALIDA_SALA,
    {
      rutTrabajador: params.rutTrabajador,
      rutTrabajadorReemplazo: params.rutReemplazo || '',
      fechaHasta: params.fechaHasta,
      cuenta: ids.CTA_AUTOID,
      pds: params.pds,
      motivo: params.motivo,
      observacion: params.observacion || '',
    },
    true
  );
}

export async function sgmPdsPorPersona(
  rut: string,
  fechaDesde: string,
  fechaHasta: string
) {
  const ids = getSgmIds();
  return sgmFetch<Array<{ 'ID PDS': number; CODIGO: string; 'NOMBRE PDS': string }>>(
    SGM_BASE_TURNOS + SGM_ENDPOINTS.PDS_POR_PERSONA,
    {
      rutTrabajador: rut,
      fechaDesde: fechaDesde,
      fechaHasta: fechaHasta,
      cuenta: String(ids.CTA_AUTOID), // string
    }
  );
}

export async function sgmInsertarReemplazo(params: {
  rutTrabajador: string;
  rutReemplazo?: string;
  fechaDesde: string;
  fechaHasta: string;
  pds: number;
  tipoReemplazo: string;
}) {
  const ids = getSgmIds();
  return sgmFetch(
    SGM_BASE_TURNOS + SGM_ENDPOINTS.INSERTAR_REEMPLAZO,
    {
      rempl: [{
        rutTrabajador: params.rutTrabajador,
        rutTrabajadorReemplazo: params.rutReemplazo || '',
        fechaDesde: params.fechaDesde,
        fechaHasta: params.fechaHasta,
        cuenta: ids.CTA_AUTOID,
        pds: params.pds,
        uxs: ids.UXS,
      }],
      tipoRemplazo: params.tipoReemplazo,
    },
    true
  );
}
