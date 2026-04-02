'use client';

import { useState, useCallback } from 'react';
import type { GrillaData, CambioTurno, CambioEliminacion } from '@/types';
import { CeldaTurno } from './celda-turno';
import { ResumenCambios } from './resumen-cambios';
import { Alert } from '@/components/ui/alert';

interface GrillaTurnosProps {
  data: GrillaData;
  mostrarSala: boolean;
  onReload: () => void;
}

type CellKey = string; // `${rowIdx}-${fechaIdx}`

export function GrillaTurnos({ data, mostrarSala, onReload }: GrillaTurnosProps) {
  const [editingCell, setEditingCell] = useState<CellKey | null>(null);
  const [cambios, setCambios] = useState<Map<string, CambioTurno>>(new Map());
  const [eliminaciones, setEliminaciones] = useState<Map<string, CambioEliminacion>>(new Map());
  const [showResumen, setShowResumen] = useState(false);
  const [sending, setSending] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const cellKey = (row: number, col: number) => `${row}-${col}`;
  const idKey = (rut: string, fecha: string) => `${rut}__${fecha}`;

  const handleSave = useCallback((rowIdx: number, fechaIdx: number, nuevoTurno: string) => {
    const promotor = data.promotores[rowIdx];
    const fecha = data.fechas[fechaIdx];
    const celda = promotor.turnos[fecha];
    if (!celda?.idCelda) return;

    const key = idKey(promotor.rut, fecha);

    // Remove from eliminaciones if was there
    setEliminaciones((prev) => { const n = new Map(prev); n.delete(key); return n; });

    if (nuevoTurno === celda.turno) {
      // Revert
      setCambios((prev) => { const n = new Map(prev); n.delete(key); return n; });
    } else {
      setCambios((prev) => new Map(prev).set(key, {
        idCelda: celda.idCelda,
        tipoTurno: nuevoTurno,
        rut: promotor.rut,
        nombre: promotor.nombre,
        fecha,
        turnoAnterior: celda.turno,
        nombrePds: promotor.nombrePds,
      }));
    }

    // Auto-advance
    const nextCol = fechaIdx + 1;
    if (nextCol < data.fechas.length) {
      setEditingCell(cellKey(rowIdx, nextCol));
    } else {
      setEditingCell(null);
    }
  }, [data]);

  const handleDelete = useCallback((rowIdx: number, fechaIdx: number) => {
    const promotor = data.promotores[rowIdx];
    const fecha = data.fechas[fechaIdx];
    const celda = promotor.turnos[fecha];
    if (!celda?.idCelda) return;

    const key = idKey(promotor.rut, fecha);

    // Remove from cambios if was there
    setCambios((prev) => { const n = new Map(prev); n.delete(key); return n; });

    setEliminaciones((prev) => {
      const n = new Map(prev);
      if (n.has(key)) {
        n.delete(key); // Toggle off
      } else {
        n.set(key, {
          idCelda: celda.idCelda,
          rut: promotor.rut,
          nombre: promotor.nombre,
          fecha,
          turnoAnterior: celda.turno,
          nombrePds: promotor.nombrePds,
        });
      }
      return n;
    });
  }, [data]);

  const handleNavigate = (rowIdx: number, fechaIdx: number, dir: 'up' | 'down' | 'left' | 'right') => {
    let r = rowIdx, c = fechaIdx;
    if (dir === 'up') r = Math.max(0, r - 1);
    if (dir === 'down') r = Math.min(data.promotores.length - 1, r + 1);
    if (dir === 'left') c = Math.max(0, c - 1);
    if (dir === 'right') c = Math.min(data.fechas.length - 1, c + 1);
    setEditingCell(cellKey(r, c));
  };

  const totalCambios = cambios.size + eliminaciones.size;

  const handleEnviar = () => {
    // Validate all changes have idCelda
    for (const c of cambios.values()) {
      if (!c.idCelda) {
        setAlert({ type: 'error', message: 'Algunos cambios no tienen ID de celda válido' });
        return;
      }
    }
    for (const e of eliminaciones.values()) {
      if (!e.idCelda) {
        setAlert({ type: 'error', message: 'Algunas eliminaciones no tienen ID de celda válido' });
        return;
      }
    }
    setShowResumen(true);
  };

  const handleConfirm = async () => {
    setSending(true);
    setAlert(null);

    try {
      // Send cambios as solicitud
      if (cambios.size > 0) {
        const res = await fetch('/api/solicitudes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tipo: 'cambio_turno',
            datos: { cambios: Array.from(cambios.values()) },
          }),
        });
        const result = await res.json();
        if (!result.exito) throw new Error(result.mensaje);
      }

      // Send eliminaciones
      if (eliminaciones.size > 0) {
        const res = await fetch('/api/solicitudes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tipo: 'eliminar_turno',
            datos: { cambios: Array.from(eliminaciones.values()) },
          }),
        });
        const result = await res.json();
        if (!result.exito) throw new Error(result.mensaje);
      }

      setAlert({ type: 'success', message: 'Solicitud enviada correctamente' });
      setCambios(new Map());
      setEliminaciones(new Map());
      setShowResumen(false);
      onReload();
    } catch (e) {
      setAlert({ type: 'error', message: (e as Error).message });
    } finally {
      setSending(false);
    }
  };

  if (data.promotores.length === 0) {
    return <p className="text-gray-500 text-sm py-8 text-center">No hay datos para mostrar.</p>;
  }

  return (
    <div className="space-y-4">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      {/* Action bar */}
      {totalCambios > 0 && (
        <div className="flex items-center justify-between bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3">
          <span className="text-sm text-yellow-800">
            <strong>{totalCambios}</strong> cambio(s) pendientes de enviar
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => { setCambios(new Map()); setEliminaciones(new Map()); }}
              className="text-sm text-gray-600 hover:text-gray-800 px-3 py-1.5"
            >
              Descartar
            </button>
            <button
              onClick={handleEnviar}
              className="text-sm bg-[var(--color-primary)] text-white px-4 py-1.5 rounded-lg font-medium hover:bg-[var(--color-primary-dark)]"
            >
              Enviar cambios
            </button>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="grilla-wrapper overflow-x-auto border border-gray-200 rounded-lg bg-white">
        <table className="text-sm border-collapse min-w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="sticky left-0 bg-gray-50 z-10 px-3 py-2 text-left font-medium text-gray-600 border-b border-r border-gray-200 min-w-[80px]">RUT</th>
              <th className="sticky left-[80px] bg-gray-50 z-10 px-3 py-2 text-left font-medium text-gray-600 border-b border-r border-gray-200 min-w-[160px]">Nombre</th>
              {mostrarSala && (
                <th className="px-3 py-2 text-left font-medium text-gray-600 border-b border-r border-gray-200 min-w-[140px]">Sala</th>
              )}
              <th className="px-2 py-2 text-center font-medium text-gray-600 border-b border-r border-gray-200 min-w-[50px]">Jornada</th>
              {data.fechas.map((fecha) => {
                const parts = fecha.split('-');
                const display = `${parts[0]}/${parts[1]}`;
                return (
                  <th key={fecha} className="px-1 py-2 text-center font-medium text-gray-600 border-b border-gray-200 min-w-[48px] text-xs">
                    {display}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {data.promotores.map((promotor, rowIdx) => (
              <tr key={`${promotor.rut}-${promotor.nombrePds}-${rowIdx}`} className="hover:bg-gray-50/50">
                <td className="sticky left-0 bg-white z-10 px-3 py-1.5 border-b border-r border-gray-200 text-xs text-gray-700 font-mono">
                  {promotor.rut}
                </td>
                <td className="sticky left-[80px] bg-white z-10 px-3 py-1.5 border-b border-r border-gray-200 text-xs font-medium text-gray-800 truncate max-w-[200px]">
                  {promotor.nombre}
                </td>
                {mostrarSala && (
                  <td className="px-3 py-1.5 border-b border-r border-gray-200 text-xs text-gray-600 truncate max-w-[180px]">
                    {promotor.nombrePds}
                  </td>
                )}
                <td className="px-2 py-1.5 border-b border-r border-gray-200 text-xs text-center text-gray-500">
                  {promotor.jornada}
                </td>
                {data.fechas.map((fecha, fechaIdx) => {
                  const celda = promotor.turnos[fecha];
                  const key = idKey(promotor.rut, fecha);
                  const cambio = cambios.get(key);
                  const isDeleted = eliminaciones.has(key);
                  const displayTurno = cambio ? cambio.tipoTurno : celda?.turno || '';

                  return (
                    <CeldaTurno
                      key={fecha}
                      turno={displayTurno}
                      estado={celda?.estado || ''}
                      idCelda={celda?.idCelda || ''}
                      isEditing={editingCell === cellKey(rowIdx, fechaIdx)}
                      isChanged={!!cambio}
                      isDeleted={isDeleted}
                      onStartEdit={() => setEditingCell(cellKey(rowIdx, fechaIdx))}
                      onSave={(v) => handleSave(rowIdx, fechaIdx, v)}
                      onCancel={() => setEditingCell(null)}
                      onDelete={() => handleDelete(rowIdx, fechaIdx)}
                      onNavigate={(dir) => handleNavigate(rowIdx, fechaIdx, dir)}
                    />
                  );
                })}
              </tr>
            ))}

            {/* Coverage row */}
            {Object.keys(data.cobertura).length > 0 && (
              <tr className="bg-gray-50 font-medium">
                <td className="sticky left-0 bg-gray-50 z-10 px-3 py-2 border-t border-r border-gray-300 text-xs" colSpan={mostrarSala ? 4 : 3}>
                  % Cobertura Dotación
                </td>
                {data.fechas.map((fecha) => (
                  <td key={fecha} className="px-1 py-2 border-t border-gray-300 text-center text-xs text-gray-600">
                    {data.cobertura[fecha] || ''}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ResumenCambios
        open={showResumen}
        onClose={() => setShowResumen(false)}
        onConfirm={handleConfirm}
        cambios={Array.from(cambios.values())}
        eliminaciones={Array.from(eliminaciones.values())}
        loading={sending}
      />
    </div>
  );
}
