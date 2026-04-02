'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/hooks/use-user';
import { Loading } from '@/components/ui/loading';
import { Alert } from '@/components/ui/alert';
import { TurnoBadge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { TIPO_SOLICITUD_LABELS, MOTIVOS_SALIDA } from '@/lib/config';
import type { Solicitud } from '@/types';

export default function AprobacionesPage() {
  const { user } = useUser();
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [procesando, setProcesando] = useState<string | null>(null);
  const [rechazoModal, setRechazoModal] = useState<Solicitud | null>(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');

  const cargar = () => {
    fetch('/api/solicitudes?estado=pendiente')
      .then((r) => r.json())
      .then((data) => setSolicitudes(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { cargar(); }, []);

  if (user?.rol !== 'admin') {
    return <p className="text-gray-500 py-8 text-center">Acceso restringido a administradores.</p>;
  }

  const aprobar = async (id: string) => {
    setProcesando(id);
    setAlert(null);
    try {
      const res = await fetch(`/api/solicitudes/${id}/aprobar`, { method: 'POST' });
      const result = await res.json();
      if (!result.exito) throw new Error(result.mensaje);
      setAlert({ type: 'success', message: result.mensaje });
      cargar();
    } catch (e) {
      setAlert({ type: 'error', message: (e as Error).message });
    } finally {
      setProcesando(null);
    }
  };

  const rechazar = async () => {
    if (!rechazoModal) return;
    setProcesando(rechazoModal.id);
    setAlert(null);
    try {
      const res = await fetch(`/api/solicitudes/${rechazoModal.id}/rechazar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ motivo: motivoRechazo }),
      });
      const result = await res.json();
      if (!result.exito) throw new Error(result.mensaje);
      setAlert({ type: 'success', message: 'Solicitud rechazada.' });
      setRechazoModal(null);
      setMotivoRechazo('');
      cargar();
    } catch (e) {
      setAlert({ type: 'error', message: (e as Error).message });
    } finally {
      setProcesando(null);
    }
  };

  if (loading) return <Loading text="Cargando solicitudes pendientes..." />;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-gray-800">Aprobaciones</h1>

      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      {solicitudes.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <p className="text-gray-500">No hay solicitudes pendientes.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {solicitudes.map((sol) => (
            <div key={sol.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Header */}
              <div className="px-5 py-4 border-b border-gray-100">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-semibold text-gray-800">
                      {TIPO_SOLICITUD_LABELS[sol.tipo] || sol.tipo}
                    </span>
                    <div className="text-xs text-gray-500 mt-1 space-x-2">
                      <span>De: <strong>{sol.solicitante_nombre}</strong> ({sol.solicitante_email})</span>
                      <span>| {new Date(sol.created_at).toLocaleString('es-CL')}</span>
                    </div>
                  </div>
                  <span className="text-sm text-gray-500">{sol.cantidad_cambios} cambio(s)</span>
                </div>
              </div>

              {/* Detail */}
              <div className="px-5 py-3">
                <DetalleAprobacion solicitud={sol} />
              </div>

              {/* Actions */}
              <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
                <button
                  onClick={() => { setRechazoModal(sol); setMotivoRechazo(''); }}
                  disabled={procesando === sol.id}
                  className="px-4 py-2 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50"
                >
                  Rechazar
                </button>
                <button
                  onClick={() => aprobar(sol.id)}
                  disabled={procesando === sol.id}
                  className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50"
                >
                  {procesando === sol.id ? 'Procesando...' : 'Aprobar'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Rechazo modal */}
      <Modal open={!!rechazoModal} onClose={() => setRechazoModal(null)} title="Rechazar Solicitud">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Motivo del rechazo (opcional)</label>
            <textarea
              value={motivoRechazo}
              onChange={(e) => setMotivoRechazo(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Escribe el motivo del rechazo..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setRechazoModal(null)} className="px-4 py-2 text-sm text-gray-600">Cancelar</button>
            <button
              onClick={rechazar}
              disabled={!!procesando}
              className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-50"
            >
              {procesando ? 'Rechazando...' : 'Confirmar Rechazo'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function DetalleAprobacion({ solicitud }: { solicitud: Solicitud }) {
  const datos = solicitud.datos as Record<string, unknown>;

  if (solicitud.tipo === 'cambio_turno' || solicitud.tipo === 'correccion_inconsistencia' || solicitud.tipo === 'eliminar_turno') {
    const cambios = (datos.cambios || []) as Array<Record<string, string>>;
    if (cambios.length === 0) return <p className="text-sm text-gray-500">Sin cambios detallados.</p>;
    const isDelete = solicitud.tipo === 'eliminar_turno';

    return (
      <div className="max-h-48 overflow-auto border rounded-lg text-xs">
        <table className="w-full">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="text-left px-3 py-1.5">RUT</th>
              <th className="text-left px-3 py-1.5">Nombre</th>
              <th className="text-left px-3 py-1.5">Fecha</th>
              <th className="text-center px-3 py-1.5">Anterior</th>
              {!isDelete && <th className="text-center px-3 py-1.5">Nuevo</th>}
            </tr>
          </thead>
          <tbody>
            {cambios.slice(0, 50).map((c, i) => (
              <tr key={i} className="border-t border-gray-100">
                <td className="px-3 py-1">{c.rut}</td>
                <td className="px-3 py-1">{c.nombre}</td>
                <td className="px-3 py-1">{c.fecha}</td>
                <td className="px-3 py-1 text-center"><TurnoBadge turno={c.turnoAnterior} /></td>
                {!isDelete && <td className="px-3 py-1 text-center"><TurnoBadge turno={c.tipoTurno} /></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (solicitud.tipo === 'agregar_promotor') {
    return (
      <div className="text-sm space-y-1 text-gray-700">
        <p><strong>Promotor:</strong> {datos.nombre as string} ({datos.rut as string})</p>
        <p><strong>Tienda:</strong> {(datos.pdsNombre || datos.pds) as string}</p>
        <p><strong>Desde:</strong> {datos.desde as string} <strong>Hasta:</strong> {datos.hasta as string}</p>
        <p><strong>Jornada:</strong> {datos.jornada as string} <strong>Dotación:</strong> {(datos.numerador || '1') as string}/{(datos.denominador || '1') as string}</p>
      </div>
    );
  }

  if (solicitud.tipo === 'sacar_promotor') {
    const motivoTexto = MOTIVOS_SALIDA[datos.motivo as number] || `Código ${datos.motivo}`;
    return (
      <div className="text-sm space-y-1 text-gray-700">
        <p><strong>RUT:</strong> {datos.rutTrabajador as string} <strong>Nombre:</strong> {(datos.nombreTrabajador || '') as string}</p>
        <p><strong>Tienda:</strong> {(datos.pdsNombre || datos.pds) as string}</p>
        <p><strong>Último día:</strong> {datos.fechaHasta as string}</p>
        <p><strong>Motivo:</strong> {motivoTexto}</p>
        {datos.observacion ? <p><strong>Observación:</strong> {String(datos.observacion)}</p> : null}
      </div>
    );
  }

  return <p className="text-sm text-gray-500">Ver detalle en el JSON de la solicitud.</p>;
}
