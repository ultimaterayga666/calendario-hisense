'use client';

import { Modal } from '@/components/ui/modal';
import { TurnoBadge } from '@/components/ui/badge';
import type { CambioTurno, CambioEliminacion } from '@/types';

interface ResumenCambiosProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  cambios: CambioTurno[];
  eliminaciones: CambioEliminacion[];
  loading: boolean;
}

export function ResumenCambios({ open, onClose, onConfirm, cambios, eliminaciones, loading }: ResumenCambiosProps) {
  const total = cambios.length + eliminaciones.length;

  return (
    <Modal open={open} onClose={onClose} title="Resumen de Cambios" maxWidth="max-w-2xl">
      <div className="space-y-4">
        <p className="text-sm text-gray-600">
          Se enviarán <strong>{total}</strong> cambio(s) para aprobación.
        </p>

        {cambios.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Cambios de turno ({cambios.length})</h4>
            <div className="max-h-60 overflow-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">Promotor</th>
                    <th className="text-left px-3 py-2 font-medium">Fecha</th>
                    <th className="text-center px-3 py-2 font-medium">Anterior</th>
                    <th className="text-center px-3 py-2 font-medium">Nuevo</th>
                  </tr>
                </thead>
                <tbody>
                  {cambios.map((c, i) => (
                    <tr key={i} className="border-t border-gray-100">
                      <td className="px-3 py-1.5">{c.nombre || c.rut}</td>
                      <td className="px-3 py-1.5">{c.fecha}</td>
                      <td className="px-3 py-1.5 text-center"><TurnoBadge turno={c.turnoAnterior} /></td>
                      <td className="px-3 py-1.5 text-center"><TurnoBadge turno={c.tipoTurno} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {eliminaciones.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-red-700 mb-2">Eliminaciones ({eliminaciones.length})</h4>
            <div className="max-h-40 overflow-auto border border-red-200 rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-red-50 sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">Promotor</th>
                    <th className="text-left px-3 py-2 font-medium">Fecha</th>
                    <th className="text-center px-3 py-2 font-medium">Turno</th>
                  </tr>
                </thead>
                <tbody>
                  {eliminaciones.map((c, i) => (
                    <tr key={i} className="border-t border-red-100">
                      <td className="px-3 py-1.5">{c.nombre || c.rut}</td>
                      <td className="px-3 py-1.5">{c.fecha}</td>
                      <td className="px-3 py-1.5 text-center"><TurnoBadge turno={c.turnoAnterior} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 text-sm bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white rounded-lg font-medium disabled:opacity-50"
          >
            {loading ? 'Enviando...' : 'Confirmar y Enviar'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
