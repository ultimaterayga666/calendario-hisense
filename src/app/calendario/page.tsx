'use client';

import { useState, useCallback } from 'react';
import { BuscadorPds } from '@/components/buscadores/buscador-pds';
import { BuscadorPromotor } from '@/components/buscadores/buscador-promotor';
import { GrillaTurnos } from '@/components/grilla/grilla-turnos';
import { Loading } from '@/components/ui/loading';
import { Alert } from '@/components/ui/alert';
import type { PuntoDeVenta, TrabajadorBusqueda, GrillaData } from '@/types';

export default function CalendarioPage() {
  // Filters
  const [pds, setPds] = useState<PuntoDeVenta | null>(null);
  const [promotor, setPromotor] = useState<TrabajadorBusqueda | null>(null);
  const [fechaDesde, setFechaDesde] = useState(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });
  const [fechaHasta, setFechaHasta] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });

  // State
  const [grilla, setGrilla] = useState<GrillaData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchMode, setSearchMode] = useState<'pds' | 'promotor'>('pds');

  const cargar = useCallback(async () => {
    if (!pds && !promotor) return;
    setLoading(true);
    setError('');
    setGrilla(null);

    try {
      const body = promotor
        ? { rut: promotor.rut, fechaDesde, fechaHasta }
        : { codigoPds: parseInt(pds!.codigo, 10), fechaDesde, fechaHasta };

      const res = await fetch('/api/sgm/grilla', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error('Error al cargar grilla');
      const data = await res.json();
      setGrilla(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [pds, promotor, fechaDesde, fechaHasta]);

  const handlePdsChange = (p: PuntoDeVenta | null) => {
    setPds(p);
    if (p) { setPromotor(null); setSearchMode('pds'); }
  };

  const handlePromotorChange = (t: TrabajadorBusqueda | null) => {
    setPromotor(t);
    if (t) { setPds(null); setSearchMode('promotor'); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-gray-800">Calendario de Turnos</h1>

      {/* Filter bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_auto_auto_auto] gap-3 items-end">
          {/* PDS */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Punto de Venta</label>
            <BuscadorPds
              fechaDesde={fechaDesde}
              fechaHasta={fechaHasta}
              value={pds}
              onChange={handlePdsChange}
              disabled={!!promotor}
            />
          </div>

          <span className="text-sm text-gray-400 text-center hidden lg:block self-center">o</span>

          {/* Promotor */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Buscar Promotor</label>
            <BuscadorPromotor
              value={promotor}
              onChange={handlePromotorChange}
              disabled={!!pds}
            />
          </div>

          {/* Dates */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Desde</label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Hasta</label>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={cargar}
            disabled={loading || (!pds && !promotor)}
            className="px-6 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
          >
            Cargar
          </button>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}
      {loading && <Loading text="Cargando grilla de turnos..." />}
      {grilla && (
        <GrillaTurnos
          data={grilla}
          mostrarSala={searchMode === 'promotor'}
          onReload={cargar}
        />
      )}
    </div>
  );
}
