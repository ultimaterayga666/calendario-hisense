'use client';

import { useState, useEffect } from 'react';
import type { PuntoDeVenta } from '@/types';

interface BuscadorPdsProps {
  fechaDesde: string;
  fechaHasta: string;
  value: PuntoDeVenta | null;
  onChange: (pds: PuntoDeVenta | null) => void;
  disabled?: boolean;
}

export function BuscadorPds({ fechaDesde, fechaHasta, value, onChange, disabled }: BuscadorPdsProps) {
  const [opciones, setOpciones] = useState<PuntoDeVenta[]>([]);
  const [filtro, setFiltro] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!fechaDesde || !fechaHasta) return;
    setLoading(true);
    fetch('/api/sgm/pds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fechaDesde, fechaHasta }),
    })
      .then((r) => r.json())
      .then((data) => setOpciones(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, [fechaDesde, fechaHasta]);

  const filtradas = filtro
    ? opciones.filter((p) => p.descripcion.toLowerCase().includes(filtro.toLowerCase()))
    : opciones;

  if (value) {
    return (
      <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-sm">
        <span className="truncate flex-1 text-blue-800 font-medium">{value.descripcion}</span>
        <button
          onClick={() => onChange(null)}
          className="text-blue-400 hover:text-blue-600 shrink-0"
        >
          &times;
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={filtro}
        onChange={(e) => { setFiltro(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder={loading ? 'Cargando tiendas...' : 'Buscar punto de venta...'}
        disabled={disabled || loading}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
      />
      {open && filtradas.length > 0 && (
        <div className="absolute z-30 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
          {filtradas.map((pds) => (
            <button
              key={pds.codigo}
              type="button"
              onClick={() => { onChange(pds); setFiltro(''); setOpen(false); }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 transition-colors"
            >
              {pds.descripcion}
            </button>
          ))}
        </div>
      )}
      {open && (
        <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
      )}
    </div>
  );
}
