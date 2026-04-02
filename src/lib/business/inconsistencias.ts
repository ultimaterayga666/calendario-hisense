import type { Promotor, Inconsistencia, DiaInvalido, ResultadoInconsistencias } from '@/types';
import { sgmListarPDS } from '@/lib/sgm/client';
import { obtenerGrillaTurnos } from './turnos';

export async function analizarInconsistencias(
  fechaDesde: string,
  fechaHasta: string
): Promise<ResultadoInconsistencias> {
  // 1. Get all stores
  const pdsLista = await sgmListarPDS(fechaDesde, fechaHasta);
  if (!pdsLista || pdsLista.length === 0) {
    return {
      inconsistencias: [],
      resumen: { totalPromotores: 0, totalInconsistencias: 0, tiendasAnalizadas: 0, totalTiendas: 0, erroresDescarga: 0 },
      fechas: [],
    };
  }

  // 2. Download all grids
  const todosPromotores: Promotor[] = [];
  let fechas: string[] = [];
  let tiendasProcesadas = 0;
  let erroresDescarga = 0;

  for (const pds of pdsLista) {
    try {
      const grilla = await obtenerGrillaTurnos(parseInt(pds.codigo, 10), fechaDesde, fechaHasta);
      if (grilla.promotores.length > 0) {
        todosPromotores.push(...grilla.promotores);
        if (fechas.length === 0) fechas = grilla.fechas;
      }
      tiendasProcesadas++;
    } catch {
      erroresDescarga++;
    }
  }

  if (todosPromotores.length === 0) {
    return {
      inconsistencias: [],
      resumen: { totalPromotores: 0, totalInconsistencias: 0, tiendasAnalizadas: tiendasProcesadas, totalTiendas: pdsLista.length, erroresDescarga },
      fechas,
    };
  }

  // 3. Group by RUT
  const porRut: Record<string, Promotor[]> = {};
  for (const p of todosPromotores) {
    if (!porRut[p.rut]) porRut[p.rut] = [];
    porRut[p.rut].push(p);
  }

  // 4. Check only RUTs with multiple stores
  const inconsistencias: Inconsistencia[] = [];
  let totalInconsistencias = 0;

  for (const [rut, filas] of Object.entries(porRut)) {
    if (filas.length < 2) continue;

    const diasInvalidos = verificarRut(filas, fechas);

    if (diasInvalidos.length > 0) {
      inconsistencias.push({
        rut,
        nombre: filas[0].nombre,
        jornada: filas[0].jornada,
        cantidadTiendas: filas.length,
        tiendas: filas.map((f) => f.nombrePds),
        diasInvalidos,
        totalInconsistencias: diasInvalidos.length,
        filas,
      });
      totalInconsistencias += diasInvalidos.length;
    }
  }

  inconsistencias.sort((a, b) => b.totalInconsistencias - a.totalInconsistencias);

  return {
    inconsistencias,
    resumen: {
      totalPromotores: inconsistencias.length,
      totalInconsistencias,
      tiendasAnalizadas: tiendasProcesadas,
      totalTiendas: pdsLista.length,
      erroresDescarga,
    },
    fechas,
  };
}

function verificarRut(filas: Promotor[], fechas: string[]): DiaInvalido[] {
  const diasInvalidos: DiaInvalido[] = [];

  for (const fecha of fechas) {
    const turnosPorTienda = filas.map((f) => {
      const celda = f.turnos[fecha] || { turno: '', idCelda: '' };
      return { tienda: f.nombrePds, turno: celda.turno || '', idCelda: celda.idCelda || '' };
    });

    let countAM = 0, countDL = 0, countNT = 0;
    for (const t of turnosPorTienda) {
      if (t.turno === 'AM') countAM++;
      else if (t.turno === 'DL') countDL++;
      else if (t.turno === 'NT') countNT++;
    }

    const total = turnosPorTienda.length;
    let tipo: DiaInvalido['tipo'] | '' = '';
    let detalle = '';

    if (countAM > 1) {
      tipo = 'DOBLE_AM';
      detalle = `${countAM} tiendas con AM`;
    } else if (countAM > 0 && countDL > 0) {
      tipo = 'AM_CON_DL';
      detalle = 'AM y DL en el mismo día';
    } else if (countDL > 0 && countNT > 0) {
      tipo = 'DL_NO_GLOBAL';
      detalle = `${countDL} DL + ${countNT} NT (debería ser todo DL)`;
    } else if (countNT === total && total > 0) {
      tipo = 'TODO_NT';
      detalle = `Todo NT en ${total} tiendas (debería ser todo DL)`;
    }

    if (tipo) {
      diasInvalidos.push({ fecha, tipo, detalle, turnos: turnosPorTienda });
    }
  }

  return diasInvalidos;
}
