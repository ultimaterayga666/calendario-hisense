import { sgmInsertarReemplazo } from '@/lib/sgm/client';
import { TIPOS_REEMPLAZO } from '@/lib/config';

async function ejecutarReemplazo(
  datos: { rutTrabajador: string; fechaDesde: string; fechaHasta: string; pds: number; rutReemplazo?: string },
  tipoReemplazo: string,
  descripcion: string
) {
  try {
    await sgmInsertarReemplazo({
      rutTrabajador: datos.rutTrabajador,
      rutReemplazo: datos.rutReemplazo || '',
      fechaDesde: datos.fechaDesde,
      fechaHasta: datos.fechaHasta,
      pds: datos.pds,
      tipoReemplazo,
    });

    return {
      exito: true,
      mensaje: `${descripcion} registrada correctamente para RUT ${datos.rutTrabajador} (${datos.fechaDesde} al ${datos.fechaHasta})`,
    };
  } catch (e) {
    return { exito: false, mensaje: `Error al registrar ${descripcion}: ${(e as Error).message}` };
  }
}

export async function aplicarVacaciones(datos: { rutTrabajador: string; fechaDesde: string; fechaHasta: string; pds: number; rutReemplazo?: string }) {
  return ejecutarReemplazo(datos, TIPOS_REEMPLAZO.VACACIONES, 'Vacaciones');
}

export async function aplicarLicencia(datos: { rutTrabajador: string; fechaDesde: string; fechaHasta: string; pds: number; rutReemplazo?: string }) {
  return ejecutarReemplazo(datos, TIPOS_REEMPLAZO.LICENCIA, 'Licencia');
}

export async function aplicarReemplazo(datos: { rutTrabajador: string; fechaDesde: string; fechaHasta: string; pds: number; rutReemplazo?: string; tipoReemplazo?: string }) {
  const tipo = datos.tipoReemplazo || TIPOS_REEMPLAZO.VACACIONES;
  return ejecutarReemplazo(datos, tipo, 'Reemplazo');
}
