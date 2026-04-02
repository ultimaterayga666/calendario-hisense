import type { CeldaTurno, GrillaData, Promotor } from '@/types';
import {
  sgmTraerGrillaTurnos,
  sgmTraerGrillaPorRut,
  sgmGuardarTipoTurno,
  sgmEliminarTurno,
  sgmAgregarTrabajadorPDS,
  sgmSalidaSala,
  sgmBuscarTrabajador,
  sgmPdsPorPersona,
} from '@/lib/sgm/client';

export function parsearCeldaTurno(valorCrudo: string): CeldaTurno {
  if (!valorCrudo || valorCrudo === 'None' || valorCrudo === '') {
    return { turno: '', estado: '', idCelda: '', dotacion: 0, valorCrudo: '' };
  }

  if (!valorCrudo.includes('||')) {
    return { turno: valorCrudo, estado: '', idCelda: '', dotacion: 0, valorCrudo };
  }

  const partes = valorCrudo.split('||');
  return {
    turno: partes[0] || '',
    estado: partes[1] || '',
    idCelda: partes[3] || '',
    dotacion: parseFloat(partes[8]) || 0,
    valorCrudo,
  };
}

function parsearGrilla(datosCrudos: Array<Record<string, string>>): GrillaData {
  if (!datosCrudos || datosCrudos.length === 0) {
    return { promotores: [], fechas: [], cobertura: {} };
  }

  // Detect date columns (dd-mm-yyyy format)
  const fechas: string[] = [];
  const primeraFila = datosCrudos[0];
  for (const key of Object.keys(primeraFila)) {
    if (key.length === 10 && key.split('-').length === 3) {
      fechas.push(key);
    }
  }

  const promotores: Promotor[] = [];
  const cobertura: Record<string, string> = {};

  for (const fila of datosCrudos) {
    if (fila['NOMBRE PDS'] === '% Cobertura Dotación') {
      for (const fecha of fechas) {
        cobertura[fecha] = fila[fecha] || '';
      }
      continue;
    }

    const turnos: Record<string, CeldaTurno> = {};
    for (const fecha of fechas) {
      turnos[fecha] = parsearCeldaTurno(String(fila[fecha] || ''));
    }

    promotores.push({
      rut: fila['RUT'] || '',
      nombre: fila['NOMBRE'] || '',
      jornada: fila['JORNADA'] || '',
      nombrePds: fila['NOMBRE PDS'] || '',
      turnos,
    });
  }

  return { promotores, fechas, cobertura };
}

export async function obtenerGrillaTurnos(
  codigoPds: number,
  fechaDesde: string,
  fechaHasta: string
): Promise<GrillaData> {
  const datos = await sgmTraerGrillaTurnos(codigoPds, fechaDesde, fechaHasta);
  return parsearGrilla(datos || []);
}

export async function obtenerGrillaPorRut(
  rut: string,
  fechaDesde: string,
  fechaHasta: string
): Promise<GrillaData> {
  const datos = await sgmTraerGrillaPorRut(rut, fechaDesde, fechaHasta);
  return parsearGrilla(datos || []);
}

export async function aplicarCambiosTurnos(
  cambios: Array<{ idCelda: string; tipoTurno: string; rut: string; fecha: string; turnoAnterior: string }>
) {
  let exitos = 0;
  let errores = 0;
  const detalles: Array<Record<string, string>> = [];

  for (const cambio of cambios) {
    try {
      await sgmGuardarTipoTurno(cambio.tipoTurno, cambio.idCelda);
      exitos++;
      detalles.push({ rut: cambio.rut, fecha: cambio.fecha, turnoAnterior: cambio.turnoAnterior, turnoNuevo: cambio.tipoTurno, resultado: 'ok' });
    } catch (e) {
      errores++;
      detalles.push({ rut: cambio.rut, fecha: cambio.fecha, turnoAnterior: cambio.turnoAnterior, turnoNuevo: cambio.tipoTurno, resultado: 'error', error: (e as Error).message });
    }
  }

  return { exitos, errores, detalles };
}

export async function aplicarEliminacionTurnos(
  cambios: Array<{ idCelda: string; rut: string; fecha: string; turnoAnterior: string }>
) {
  let exitos = 0;
  let errores = 0;
  const detalles: Array<Record<string, string>> = [];

  for (const cambio of cambios) {
    try {
      await sgmEliminarTurno(cambio.idCelda);
      exitos++;
      detalles.push({ rut: cambio.rut, fecha: cambio.fecha, turnoAnterior: cambio.turnoAnterior, resultado: 'ok' });
    } catch (e) {
      errores++;
      detalles.push({ rut: cambio.rut, fecha: cambio.fecha, turnoAnterior: cambio.turnoAnterior, resultado: 'error', error: (e as Error).message });
    }
  }

  return { exitos, errores, detalles };
}

export async function aplicarAgregarPromotor(datos: {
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
  try {
    await sgmAgregarTrabajadorPDS(datos);
    return { exito: true, mensaje: `Promotor ${datos.nombre} agregado a tienda ${datos.pds} (${datos.desde} al ${datos.hasta})` };
  } catch (e) {
    return { exito: false, mensaje: `Error al agregar promotor: ${(e as Error).message}` };
  }
}

export async function aplicarSacarPromotor(datos: {
  rutTrabajador: string;
  fechaHasta: string;
  pds: number;
  motivo: number;
  observacion?: string;
  rutReemplazo?: string;
}) {
  try {
    const resultado = await sgmSalidaSala(datos);
    return { exito: true, mensaje: `Promotor ${datos.rutTrabajador} sacado de tienda ${datos.pds}`, detalle: resultado };
  } catch (e) {
    return { exito: false, mensaje: `Error al sacar promotor: ${(e as Error).message}` };
  }
}

export async function buscarTrabajador(busqueda: string) {
  if (!busqueda || busqueda.trim().length < 1) return [];

  const resultados = await sgmBuscarTrabajador(busqueda.trim());
  if (!resultados) return [];

  return resultados.map((t) => ({
    rut: t.rut,
    nombreCompleto: t.nombreCompleto,
    jornada: t.jornada,
    region: t.region,
    fecIngreso: t.fecIngreso,
    legajo: t.nro_leg,
  }));
}

export async function obtenerPdsPorPersona(rut: string, fechaDesde: string, fechaHasta: string) {
  return (await sgmPdsPorPersona(rut, fechaDesde, fechaHasta)) || [];
}
