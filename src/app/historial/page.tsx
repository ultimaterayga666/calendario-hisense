'use client';

import { useState, useEffect } from 'react';
import { Loading } from '@/components/ui/loading';
import { TIPO_SOLICITUD_LABELS } from '@/lib/config';
import type { HistorialEntry } from '@/types';

const ACCION_LABELS: Record<string, string> = {
  solicitud_creada: 'Solicitud creada',
  solicitud_aprobada: 'Solicitud aprobada',
  solicitud_rechazada: 'Solicitud rechazada',
  aplicacion_directa: 'Aplicación directa',
};

export default function HistorialPage() {
  const [historial, setHistorial] = useState<HistorialEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroTipo, setFiltroTipo] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (filtroTipo) params.set('tipo', filtroTipo);
    params.set('limit', '200');

    fetch(`/api/historial?${params}`)
      .then((r) => r.json())
      .then((data) => setHistorial(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, [filtroTipo]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-gray-800">Historial</h1>

      <div className="flex flex-wrap gap-2">
        <select
          value={filtroTipo}
          onChange={(e) => { setFiltroTipo(e.target.value); setLoading(true); }}
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Todos los tipos</option>
          {Object.entries(TIPO_SOLICITUD_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Loading text="Cargando historial..." />
      ) : historial.length === 0 ? (
        <p className="text-gray-500 text-sm py-8 text-center">No hay registros en el historial.</p>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Fecha</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Acción</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Usuario</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Tipo</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {historial.map((entry) => {
                  const detalle = entry.detalle || {};
                  let detalleText = '';
                  if ('exitos' in detalle) detalleText = `${detalle.exitos} éxitos, ${detalle.errores} errores`;
                  else if ('cantidad_cambios' in detalle) detalleText = `${detalle.cantidad_cambios} cambio(s)`;
                  else if ('motivo' in detalle) detalleText = `Motivo: ${detalle.motivo}`;
                  else if ('mensaje' in detalle) detalleText = detalle.mensaje as string;

                  return (
                    <tr key={entry.id} className="border-t border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap">
                        {new Date(entry.created_at).toLocaleString('es-CL')}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                          entry.accion.includes('aprobada') ? 'bg-green-100 text-green-700' :
                          entry.accion.includes('rechazada') ? 'bg-red-100 text-red-700' :
                          entry.accion.includes('directa') ? 'bg-purple-100 text-purple-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {ACCION_LABELS[entry.accion] || entry.accion}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-600">{entry.usuario_email}</td>
                      <td className="px-4 py-2.5 text-xs text-gray-600">{TIPO_SOLICITUD_LABELS[entry.tipo_solicitud || ''] || entry.tipo_solicitud || '-'}</td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 max-w-[200px] truncate">{detalleText || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
