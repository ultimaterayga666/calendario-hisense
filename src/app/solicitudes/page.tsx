'use client';

import { useState, useEffect } from 'react';
import { EstadoBadge, TurnoBadge } from '@/components/ui/badge';
import { Loading } from '@/components/ui/loading';
import { Modal } from '@/components/ui/modal';
import { TIPO_SOLICITUD_LABELS } from '@/lib/config';
import type { Solicitud } from '@/types';

export default function SolicitudesPage() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [detalle, setDetalle] = useState<Solicitud | null>(null);

  useEffect(() => {
    fetch('/api/solicitudes')
      .then((r) => r.json())
      .then((data) => setSolicitudes(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, []);

  const filtradas = filtroEstado
    ? solicitudes.filter((s) => s.estado === filtroEstado)
    : solicitudes;

  if (loading) return <Loading text="Cargando solicitudes..." />;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-gray-800">Mis Solicitudes</h1>

      {/* Filters */}
      <div className="flex gap-2">
        {['', 'pendiente', 'aprobada', 'rechazada'].map((estado) => (
          <button
            key={estado}
            onClick={() => setFiltroEstado(estado)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filtroEstado === estado
                ? 'bg-[var(--color-primary)] text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {estado === '' ? 'Todas' : estado.charAt(0).toUpperCase() + estado.slice(1)}
          </button>
        ))}
      </div>

      {filtradas.length === 0 ? (
        <p className="text-gray-500 text-sm py-8 text-center">No hay solicitudes.</p>
      ) : (
        <div className="space-y-3">
          {filtradas.map((sol) => (
            <div
              key={sol.id}
              onClick={() => setDetalle(sol)}
              className="bg-white rounded-xl border border-gray-200 p-4 cursor-pointer hover:border-blue-300 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm text-gray-800">
                      {TIPO_SOLICITUD_LABELS[sol.tipo] || sol.tipo}
                    </span>
                    <EstadoBadge estado={sol.estado} />
                  </div>
                  <div className="text-xs text-gray-500 space-x-3">
                    <span>{new Date(sol.created_at).toLocaleString('es-CL')}</span>
                    {sol.tiendas && <span>| {sol.tiendas}</span>}
                    <span>| {sol.cantidad_cambios} cambio(s)</span>
                  </div>
                </div>
              </div>
              {sol.estado === 'rechazada' && sol.motivo_rechazo && (
                <div className="mt-2 text-xs text-red-600 bg-red-50 px-3 py-1.5 rounded">
                  Motivo: {sol.motivo_rechazo}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Detail modal */}
      <Modal open={!!detalle} onClose={() => setDetalle(null)} title="Detalle de Solicitud" maxWidth="max-w-2xl">
        {detalle && <DetalleSolicitud solicitud={detalle} />}
      </Modal>
    </div>
  );
}

function DetalleSolicitud({ solicitud }: { solicitud: Solicitud }) {
  const datos = solicitud.datos as Record<string, unknown>;
  const cambios = (datos.cambios || []) as Array<Record<string, string>>;

  return (
    <div className="space-y-4 text-sm">
      <div className="grid grid-cols-2 gap-3">
        <div><span className="text-gray-500">Tipo:</span> <strong>{TIPO_SOLICITUD_LABELS[solicitud.tipo]}</strong></div>
        <div><span className="text-gray-500">Estado:</span> <EstadoBadge estado={solicitud.estado} /></div>
        <div><span className="text-gray-500">Fecha:</span> {new Date(solicitud.created_at).toLocaleString('es-CL')}</div>
        <div><span className="text-gray-500">Cambios:</span> {solicitud.cantidad_cambios}</div>
        {solicitud.tiendas && <div className="col-span-2"><span className="text-gray-500">Tienda(s):</span> {solicitud.tiendas}</div>}
        {solicitud.resuelto_por_email && <div className="col-span-2"><span className="text-gray-500">Resuelto por:</span> {solicitud.resuelto_por_email}</div>}
        {solicitud.motivo_rechazo && <div className="col-span-2 text-red-600"><span className="text-gray-500">Motivo rechazo:</span> {solicitud.motivo_rechazo}</div>}
      </div>

      {cambios.length > 0 && (
        <div className="max-h-60 overflow-auto border rounded-lg">
          <table className="w-full text-xs">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="text-left px-3 py-2">RUT</th>
                <th className="text-left px-3 py-2">Fecha</th>
                <th className="text-center px-3 py-2">Anterior</th>
                <th className="text-center px-3 py-2">Nuevo</th>
              </tr>
            </thead>
            <tbody>
              {cambios.map((c, i) => (
                <tr key={i} className="border-t">
                  <td className="px-3 py-1">{c.rut}</td>
                  <td className="px-3 py-1">{c.fecha}</td>
                  <td className="px-3 py-1 text-center"><TurnoBadge turno={c.turnoAnterior} /></td>
                  <td className="px-3 py-1 text-center"><TurnoBadge turno={c.tipoTurno} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
