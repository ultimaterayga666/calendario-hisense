'use client';

import { useState, useEffect } from 'react';
import { useDebounce } from '@/hooks/use-debounce';
import type { TrabajadorBusqueda } from '@/types';

interface BuscadorPromotorProps {
  value: TrabajadorBusqueda | null;
  onChange: (t: TrabajadorBusqueda | null) => void;
  disabled?: boolean;
}

export function BuscadorPromotor({ value, onChange, disabled }: BuscadorPromotorProps) {
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState<TrabajadorBusqueda[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debouncedBusqueda = useDebounce(busqueda, 300);

  useEffect(() => {
    if (debouncedBusqueda.length < 1) {
      setResultados([]);
      return;
    }

    setLoading(true);
    fetch('/api/sgm/trabajador', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ busqueda: debouncedBusqueda }),
    })
      .then((r) => r.json())
      .then((data) => { setResultados(Array.isArray(data) ? data : []); setOpen(true); })
      .finally(() => setLoading(false));
  }, [debouncedBusqueda]);

  if (value) {
    return (
      <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-sm">
        <span className="truncate flex-1 text-green-800 font-medium">
          {value.nombreCompleto} ({value.rut})
        </span>
        <button
          onClick={() => onChange(null)}
          className="text-green-400 hover:text-green-600 shrink-0"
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
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        onFocus={() => { if (resultados.length > 0) setOpen(true); }}
        placeholder="Buscar promotor (nombre o RUT)..."
        disabled={disabled}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
      />
      {loading && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full" />
        </div>
      )}
      {open && resultados.length > 0 && (
        <div className="absolute z-30 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
          {resultados.map((t) => (
            <button
              key={t.rut}
              type="button"
              onClick={() => { onChange(t); setBusqueda(''); setOpen(false); }}
              className="w-full text-left px-3 py-2.5 text-sm hover:bg-green-50 transition-colors border-b border-gray-100 last:border-0"
            >
              <div className="font-medium">{t.nombreCompleto}</div>
              <div className="text-xs text-gray-500 mt-0.5">
                RUT: {t.rut} | {t.jornada} | {t.region}
              </div>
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
