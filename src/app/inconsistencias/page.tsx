'use client';

import { useState } from 'react';
import { Loading } from '@/components/ui/loading';
import { Alert } from '@/components/ui/alert';
import { TurnoBadge } from '@/components/ui/badge';
import type { ResultadoInconsistencias, Inconsistencia } from '@/types';

const TIPO_LABELS: Record<string, { label: string; color: string }> = {
  DOBLE_AM: { label: 'Doble AM', color: 'bg-red-100 text-red-700' },
  AM_CON_DL: { label: 'AM + DL', color: 'bg-orange-100 text-orange-700' },
  DL_NO_GLOBAL: { label: 'DL no global', color: 'bg-yellow-100 text-yellow-700' },
  TODO_NT: { label: 'Todo NT', color: 'bg-purple-100 text-purple-700' },
};

export default function InconsistenciasPage() {
  const [fechaDesde, setFechaDesde] = useState(() => new Date().toISOString().split('T')[0]);
  const [fechaHasta, setFechaHasta] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [resultado, setResultado] = useState<ResultadoInconsistencias | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const analizar = async () => {
    setLoading(true);
    setError('');
    setResultado(null);
    try {
      const res = await fetch('/api/inconsistencias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fechaDesde, fechaHasta }),
      });
      if (!res.ok) throw new Error('Error al analizar');
      setResultado(await res.json());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-gray-800">Análisis de Inconsistencias</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Desde</label>
            <input type="date" value={fechaDesde} onChange={(e) => setFechaDesde(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Hasta</label>
            <input type="date" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <button onClick={analizar} disabled={loading} className="px-6 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white rounded-lg text-sm font-medium disabled:opacity-50">
            {loading ? 'Analizando...' : 'Analizar'}
          </button>
        </div>
        {loading && <div className="mt-3 text-xs text-gray-500">Esto puede tomar unos minutos, descargando todas las tiendas...</div>}
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}

      {loading && <Loading text="Analizando inconsistencias en todas las tiendas..." />}

      {resultado && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <SummaryCard label="Promotores con inconsistencias" value={resultado.resumen.totalPromotores} />
            <SummaryCard label="Total inconsistencias" value={resultado.resumen.totalInconsistencias} />
            <SummaryCard label="Tiendas analizadas" value={`${resultado.resumen.tiendasAnalizadas}/${resultado.resumen.totalTiendas}`} />
            <SummaryCard label="Errores de descarga" value={resultado.resumen.erroresDescarga} />
          </div>

          {resultado.inconsistencias.length === 0 ? (
            <div className="bg-green-50 border border-green-200 rounded-xl p-8 text-center">
              <p className="text-green-700 font-medium">No se encontraron inconsistencias.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {resultado.inconsistencias.map((inc) => (
                <InconsistenciaCard key={inc.rut} inconsistencia={inc} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="text-2xl font-bold text-gray-800">{value}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  );
}

function InconsistenciaCard({ inconsistencia: inc }: { inconsistencia: Inconsistencia }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-5 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-gray-800">{inc.nombre}</span>
            <span className="text-xs text-gray-500 ml-2">RUT: {inc.rut} | {inc.jornada} | {inc.cantidadTiendas} tiendas</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-red-600">{inc.totalInconsistencias} problema(s)</span>
            <span className="text-gray-400">{expanded ? '▲' : '▼'}</span>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-4 border-t border-gray-100">
          <div className="mt-3 text-xs text-gray-500 mb-2">
            Tiendas: {inc.tiendas.join(', ')}
          </div>
          <div className="space-y-2">
            {inc.diasInvalidos.map((dia, i) => {
              const tipoInfo = TIPO_LABELS[dia.tipo] || { label: dia.tipo, color: 'bg-gray-100 text-gray-700' };
              return (
                <div key={i} className="flex flex-wrap items-center gap-2 text-sm py-1.5 border-b border-gray-50 last:border-0">
                  <span className="font-mono text-xs text-gray-600 min-w-[80px]">{dia.fecha}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${tipoInfo.color}`}>{tipoInfo.label}</span>
                  <span className="text-xs text-gray-500">{dia.detalle}</span>
                  <div className="flex gap-1 ml-auto">
                    {dia.turnos.map((t, j) => (
                      <div key={j} className="flex items-center gap-1 text-xs">
                        <span className="text-gray-400 truncate max-w-[100px]">{t.tienda}:</span>
                        <TurnoBadge turno={t.turno} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
