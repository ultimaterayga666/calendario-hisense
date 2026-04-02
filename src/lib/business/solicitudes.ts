import { createAdminClient } from '@/lib/supabase/admin';
import { ESTADOS } from '@/lib/config';
import { enviarEmailNuevaSolicitud, enviarEmailResolucion } from '@/lib/email/resend';
import {
  aplicarCambiosTurnos,
  aplicarEliminacionTurnos,
  aplicarAgregarPromotor,
  aplicarSacarPromotor,
} from './turnos';
import { aplicarVacaciones, aplicarLicencia, aplicarReemplazo } from './reemplazos';
import type { UserProfile, TipoSolicitud, Solicitud } from '@/types';

type HandlerResult = { exitos?: number; errores?: number; exito?: boolean; mensaje?: string; detalles?: unknown };

const OPERACIONES_HANDLERS: Record<string, (datos: Record<string, unknown>) => Promise<HandlerResult>> = {
  cambio_turno: (d) => aplicarCambiosTurnos(d.cambios as Parameters<typeof aplicarCambiosTurnos>[0]),
  correccion_inconsistencia: (d) => aplicarCambiosTurnos(d.cambios as Parameters<typeof aplicarCambiosTurnos>[0]),
  eliminar_turno: (d) => aplicarEliminacionTurnos(d.cambios as Parameters<typeof aplicarEliminacionTurnos>[0]),
  agregar_promotor: (d) => aplicarAgregarPromotor(d as Parameters<typeof aplicarAgregarPromotor>[0]),
  sacar_promotor: (d) => aplicarSacarPromotor(d as Parameters<typeof aplicarSacarPromotor>[0]),
  vacaciones: (d) => aplicarVacaciones(d as Parameters<typeof aplicarVacaciones>[0]),
  licencia: (d) => aplicarLicencia(d as Parameters<typeof aplicarLicencia>[0]),
  reemplazo: (d) => aplicarReemplazo(d as Parameters<typeof aplicarReemplazo>[0]),
};

async function ejecutarAccionSolicitud(tipo: string, datos: Record<string, unknown>): Promise<HandlerResult> {
  const handler = OPERACIONES_HANDLERS[tipo];
  if (!handler) throw new Error(`Tipo de solicitud desconocido: ${tipo}`);
  return handler(datos);
}

export async function crearSolicitud(
  tipo: TipoSolicitud,
  datos: Record<string, unknown>,
  usuario: UserProfile
) {
  const supabase = createAdminClient();

  // If admin, apply directly
  if (usuario.rol === 'admin') {
    const resultado = await ejecutarAccionSolicitud(tipo, datos);

    const { data: solicitud, error } = await supabase
      .from('solicitudes')
      .insert({
        tipo,
        solicitante_id: usuario.id,
        solicitante_nombre: usuario.nombre,
        solicitante_email: usuario.email,
        estado: ESTADOS.APROBADA,
        datos,
        tiendas: (datos.tienda || datos.tiendas || '') as string,
        cantidad_cambios: Array.isArray(datos.cambios) ? datos.cambios.length : 1,
        fecha_resolucion: new Date().toISOString(),
        resuelto_por: usuario.id,
        resuelto_por_email: usuario.email,
      })
      .select()
      .single();

    if (error) throw error;

    await supabase.from('historial').insert({
      accion: 'aplicacion_directa',
      usuario_id: usuario.id,
      usuario_email: usuario.email,
      tipo_solicitud: tipo,
      solicitud_id: solicitud.id,
      detalle: resultado,
    });

    return {
      exito: (resultado as { exito?: boolean }).exito !== false,
      mensaje: `Cambios aplicados directamente. ${
        (resultado as { exitos?: number; errores?: number }).exitos !== undefined
          ? `${(resultado as { exitos: number }).exitos} éxitos, ${(resultado as { errores: number }).errores} errores.`
          : (resultado as { mensaje?: string }).mensaje || ''
      }`,
      solicitud,
    };
  }

  // Create pending request
  const { data: solicitud, error } = await supabase
    .from('solicitudes')
    .insert({
      tipo,
      solicitante_id: usuario.id,
      solicitante_nombre: usuario.nombre,
      solicitante_email: usuario.email,
      estado: ESTADOS.PENDIENTE,
      datos,
      tiendas: (datos.tienda || datos.tiendas || '') as string,
      cantidad_cambios: Array.isArray(datos.cambios) ? datos.cambios.length : 1,
    })
    .select()
    .single();

  if (error) throw error;

  await supabase.from('historial').insert({
    accion: 'solicitud_creada',
    usuario_id: usuario.id,
    usuario_email: usuario.email,
    tipo_solicitud: tipo,
    solicitud_id: solicitud.id,
    detalle: { cantidad_cambios: solicitud.cantidad_cambios },
  });

  // Send notification email to admins
  try {
    await enviarEmailNuevaSolicitud(solicitud as Solicitud, usuario);
  } catch {
    // Email failure should not block the request
  }

  return {
    exito: true,
    mensaje: 'Solicitud enviada correctamente. Se notificó al administrador.',
    solicitud,
  };
}

export async function aprobarSolicitud(idSolicitud: string, admin: UserProfile) {
  if (admin.rol !== 'admin') {
    return { exito: false, mensaje: 'Solo el administrador puede aprobar solicitudes' };
  }

  const supabase = createAdminClient();

  const { data: solicitud, error } = await supabase
    .from('solicitudes')
    .select('*')
    .eq('id', idSolicitud)
    .single();

  if (error || !solicitud) return { exito: false, mensaje: 'Solicitud no encontrada' };
  if (solicitud.estado !== ESTADOS.PENDIENTE) return { exito: false, mensaje: `Esta solicitud ya fue ${solicitud.estado}` };

  const resultado = await ejecutarAccionSolicitud(solicitud.tipo, solicitud.datos as Record<string, unknown>);

  await supabase
    .from('solicitudes')
    .update({
      estado: ESTADOS.APROBADA,
      fecha_resolucion: new Date().toISOString(),
      resuelto_por: admin.id,
      resuelto_por_email: admin.email,
    })
    .eq('id', idSolicitud);

  await supabase.from('historial').insert({
    accion: 'solicitud_aprobada',
    usuario_id: admin.id,
    usuario_email: admin.email,
    tipo_solicitud: solicitud.tipo,
    solicitud_id: idSolicitud,
    detalle: resultado,
  });

  try {
    await enviarEmailResolucion(solicitud as Solicitud, ESTADOS.APROBADA);
  } catch {
    // Email failure should not block
  }

  return {
    exito: true,
    mensaje: `Solicitud aprobada y cambios aplicados. ${
      (resultado as { exitos?: number; errores?: number }).exitos !== undefined
        ? `${(resultado as { exitos: number }).exitos} éxitos, ${(resultado as { errores: number }).errores} errores.`
        : ''
    }`,
  };
}

export async function rechazarSolicitud(idSolicitud: string, admin: UserProfile, motivo?: string) {
  if (admin.rol !== 'admin') {
    return { exito: false, mensaje: 'Solo el administrador puede rechazar solicitudes' };
  }

  const supabase = createAdminClient();

  const { data: solicitud, error } = await supabase
    .from('solicitudes')
    .select('*')
    .eq('id', idSolicitud)
    .single();

  if (error || !solicitud) return { exito: false, mensaje: 'Solicitud no encontrada' };
  if (solicitud.estado !== ESTADOS.PENDIENTE) return { exito: false, mensaje: `Esta solicitud ya fue ${solicitud.estado}` };

  await supabase
    .from('solicitudes')
    .update({
      estado: ESTADOS.RECHAZADA,
      fecha_resolucion: new Date().toISOString(),
      resuelto_por: admin.id,
      resuelto_por_email: admin.email,
      motivo_rechazo: motivo || null,
    })
    .eq('id', idSolicitud);

  await supabase.from('historial').insert({
    accion: 'solicitud_rechazada',
    usuario_id: admin.id,
    usuario_email: admin.email,
    tipo_solicitud: solicitud.tipo,
    solicitud_id: idSolicitud,
    detalle: { motivo: motivo || 'Sin motivo' },
  });

  try {
    await enviarEmailResolucion(solicitud as Solicitud, ESTADOS.RECHAZADA, motivo);
  } catch {
    // Email failure should not block
  }

  return { exito: true, mensaje: 'Solicitud rechazada.' };
}
