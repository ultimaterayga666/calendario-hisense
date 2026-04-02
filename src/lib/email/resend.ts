import { Resend } from 'resend';
import { TIPO_SOLICITUD_LABELS, COLORES_TURNO, ESTADOS } from '@/lib/config';
import type { Solicitud, UserProfile } from '@/types';

function getResend() {
  return new Resend(process.env.RESEND_API_KEY);
}

function badgeTurno(turno: string): string {
  const color = COLORES_TURNO[turno] || '#999';
  return `<span style="display:inline-block;padding:2px 10px;border-radius:4px;color:white;background:${color};font-weight:bold;font-size:12px;">${turno || '-'}</span>`;
}

function formatDetalle(tipo: string, datos: Record<string, unknown>): string {
  if (tipo === 'cambio_turno' || tipo === 'correccion_inconsistencia') {
    const cambios = (datos.cambios || []) as Array<Record<string, string>>;
    if (cambios.length === 0) return '<p>Sin cambios detallados.</p>';

    let html = '<table style="width:100%;border-collapse:collapse;font-size:13px;"><tr style="background:#f5f5f5;"><th style="padding:8px;border:1px solid #ddd;">RUT</th><th style="padding:8px;border:1px solid #ddd;">Fecha</th><th style="padding:8px;border:1px solid #ddd;text-align:center;">Anterior</th><th style="padding:8px;border:1px solid #ddd;text-align:center;">Nuevo</th></tr>';
    const max = Math.min(cambios.length, 50);
    for (let i = 0; i < max; i++) {
      const c = cambios[i];
      html += `<tr><td style="padding:6px;border:1px solid #ddd;">${c.rut || ''}</td><td style="padding:6px;border:1px solid #ddd;">${c.fecha || ''}</td><td style="padding:6px;border:1px solid #ddd;text-align:center;">${badgeTurno(c.turnoAnterior)}</td><td style="padding:6px;border:1px solid #ddd;text-align:center;">${badgeTurno(c.tipoTurno)}</td></tr>`;
    }
    if (cambios.length > 50) html += `<tr><td colspan="4" style="padding:8px;text-align:center;color:#999;">... y ${cambios.length - 50} cambios más</td></tr>`;
    return html + '</table>';
  }

  if (tipo === 'eliminar_turno') {
    const cambios = (datos.cambios || []) as Array<Record<string, string>>;
    if (cambios.length === 0) return '<p>Sin turnos a eliminar.</p>';
    let html = '<table style="width:100%;border-collapse:collapse;font-size:13px;"><tr style="background:#f5f5f5;"><th style="padding:8px;border:1px solid #ddd;">Promotor</th><th style="padding:8px;border:1px solid #ddd;">Fecha</th><th style="padding:8px;border:1px solid #ddd;text-align:center;">Turno</th></tr>';
    const max = Math.min(cambios.length, 50);
    for (let i = 0; i < max; i++) {
      const c = cambios[i];
      html += `<tr><td style="padding:6px;border:1px solid #ddd;">${c.nombre || c.rut || ''}</td><td style="padding:6px;border:1px solid #ddd;">${c.fecha || ''}</td><td style="padding:6px;border:1px solid #ddd;text-align:center;">${badgeTurno(c.turnoAnterior)}</td></tr>`;
    }
    return html + '</table>';
  }

  if (tipo === 'agregar_promotor') {
    return `<table style="width:100%;font-size:13px;"><tr><td style="padding:6px;font-weight:bold;">Promotor:</td><td>${datos.nombre} (${datos.rut})</td></tr><tr><td style="padding:6px;font-weight:bold;">Tienda:</td><td>${datos.pdsNombre || datos.pds}</td></tr><tr><td style="padding:6px;font-weight:bold;">Desde:</td><td>${datos.desde}</td></tr><tr><td style="padding:6px;font-weight:bold;">Hasta:</td><td>${datos.hasta}</td></tr></table>`;
  }

  if (tipo === 'sacar_promotor') {
    return `<table style="width:100%;font-size:13px;"><tr><td style="padding:6px;font-weight:bold;">RUT:</td><td>${datos.rutTrabajador}</td></tr><tr><td style="padding:6px;font-weight:bold;">Tienda:</td><td>${datos.pdsNombre || datos.pds}</td></tr><tr><td style="padding:6px;font-weight:bold;">Último día:</td><td>${datos.fechaHasta}</td></tr></table>`;
  }

  return '<p>Ver detalle en la aplicación.</p>';
}

export async function enviarEmailNuevaSolicitud(solicitud: Solicitud, usuario: UserProfile) {
  const resend = getResend();
  const tipoTexto = TIPO_SOLICITUD_LABELS[solicitud.tipo] || solicitud.tipo;
  const detalle = formatDetalle(solicitud.tipo, solicitud.datos);

  const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
    <div style="background:#1565C0;color:white;padding:20px;border-radius:8px 8px 0 0;">
      <h2 style="margin:0;">Nueva Solicitud de ${tipoTexto}</h2>
    </div>
    <div style="padding:20px;border:1px solid #e0e0e0;border-top:none;">
      <p><strong>Solicitante:</strong> ${usuario.nombre} (${usuario.email})</p>
      <p><strong>Tipo:</strong> ${tipoTexto}</p>
      <p><strong>Cambios:</strong> ${solicitud.cantidad_cambios || 1}</p>
      ${solicitud.tiendas ? `<p><strong>Tienda(s):</strong> ${solicitud.tiendas}</p>` : ''}
      <hr style="border:none;border-top:1px solid #e0e0e0;margin:16px 0;">
      <h3 style="margin-top:0;">Detalle de cambios</h3>
      ${detalle}
      <hr style="border:none;border-top:1px solid #e0e0e0;margin:16px 0;">
      <p style="text-align:center;color:#666;">Ingresa a la aplicación para aprobar o rechazar esta solicitud.</p>
    </div>
  </div>`;

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'noreply@example.com',
    to: ['renzo.arostica@cygnus.cl', 'jorge.besnier@cygnus.cl'],
    subject: `[Calendario] Nueva solicitud de ${tipoTexto} - ${usuario.nombre}`,
    html,
  });
}

export async function enviarEmailResolucion(solicitud: Solicitud, estado: string, motivo?: string) {
  const resend = getResend();
  const esAprobada = estado === ESTADOS.APROBADA;
  const color = esAprobada ? '#4CAF50' : '#F44336';
  const icono = esAprobada ? '&#10004;' : '&#10008;';
  const tipoTexto = TIPO_SOLICITUD_LABELS[solicitud.tipo] || solicitud.tipo;

  const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
    <div style="background:${color};color:white;padding:20px;border-radius:8px 8px 0 0;">
      <h2 style="margin:0;">${icono} Solicitud ${estado.charAt(0).toUpperCase() + estado.slice(1)}</h2>
    </div>
    <div style="padding:20px;border:1px solid #e0e0e0;border-top:none;">
      <p>Tu solicitud de <strong>${tipoTexto}</strong> ha sido <strong>${estado}</strong>.</p>
      <p><strong>Fecha solicitud:</strong> ${solicitud.created_at}</p>
      ${motivo ? `<p><strong>Motivo:</strong> ${motivo}</p>` : ''}
    </div>
  </div>`;

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'noreply@example.com',
    to: [solicitud.solicitante_email],
    subject: `[Calendario] Solicitud ${estado} - ${tipoTexto}`,
    html,
  });
}
