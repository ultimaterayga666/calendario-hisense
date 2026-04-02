'use client';

import { useState } from 'react';
import { BuscadorPromotor } from '@/components/buscadores/buscador-promotor';
import { BuscadorPds } from '@/components/buscadores/buscador-pds';
import { Alert } from '@/components/ui/alert';
import { MOTIVOS_SALIDA, TURNOS_VALIDOS } from '@/lib/config';
import type { TrabajadorBusqueda, PuntoDeVenta, PdsPersona } from '@/types';

export default function GestionPromotoresPage() {
  const [tab, setTab] = useState<'agregar' | 'sacar'>('agregar');

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-gray-800">Gestión de Promotores</h1>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('agregar')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'agregar' ? 'bg-[var(--color-primary)] text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          Agregar a Tienda
        </button>
        <button
          onClick={() => setTab('sacar')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'sacar' ? 'bg-red-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          Sacar de Tienda
        </button>
      </div>

      {tab === 'agregar' ? <TabAgregar /> : <TabSacar />}
    </div>
  );
}

function TabAgregar() {
  const [promotor, setPromotor] = useState<TrabajadorBusqueda | null>(null);
  const [pds, setPds] = useState<PuntoDeVenta | null>(null);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [dotacion, setDotacion] = useState('1');
  const [horas, setHoras] = useState('7.5');
  const [turnos, setTurnos] = useState({ lunes: 'AM', martes: 'AM', miercoles: 'AM', jueves: 'AM', viernes: 'AM', sabado: 'AM', domingo: 'DL' });
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleDotacion = (val: string) => {
    setDotacion(val);
    setHoras(String(7.5 * parseFloat(val || '1')));
  };

  const enviar = async () => {
    if (!promotor || !pds || !desde || !hasta) {
      setAlert({ type: 'error', message: 'Completa todos los campos' });
      return;
    }
    setLoading(true);
    setAlert(null);
    try {
      const res = await fetch('/api/solicitudes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'agregar_promotor',
          datos: {
            rut: promotor.rut,
            nombre: promotor.nombreCompleto,
            jornada: promotor.jornada,
            desde, hasta,
            pds: parseInt(pds.codigo, 10),
            pdsNombre: pds.descripcion,
            dotacion, numerador: dotacion, denominador: '1',
            horas: parseFloat(horas),
            turnosSemana: turnos,
            tienda: pds.descripcion,
          },
        }),
      });
      const result = await res.json();
      if (!result.exito) throw new Error(result.mensaje);
      setAlert({ type: 'success', message: result.mensaje });
      setPromotor(null);
      setPds(null);
    } catch (e) {
      setAlert({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };

  const dias = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;
  const diasLabel = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4 max-w-2xl">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Promotor</label>
        <BuscadorPromotor value={promotor} onChange={setPromotor} />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Punto de Venta</label>
        <BuscadorPds fechaDesde={desde || new Date().toISOString().split('T')[0]} fechaHasta={hasta || new Date().toISOString().split('T')[0]} value={pds} onChange={setPds} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Desde</label>
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Hasta</label>
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Dotación</label>
          <select value={dotacion} onChange={(e) => handleDotacion(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="1">1.0 (completa)</option>
            <option value="0.5">0.5 (media)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Horas</label>
          <input type="text" value={horas} readOnly className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Turnos semanales</label>
        <div className="grid grid-cols-7 gap-2">
          {dias.map((dia, i) => (
            <div key={dia} className="text-center">
              <div className="text-xs text-gray-500 mb-1">{diasLabel[i]}</div>
              <select
                value={turnos[dia]}
                onChange={(e) => setTurnos({ ...turnos, [dia]: e.target.value })}
                className="w-full px-1 py-1.5 border border-gray-300 rounded text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {TURNOS_VALIDOS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={enviar}
        disabled={loading}
        className="w-full py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white rounded-lg text-sm font-medium disabled:opacity-50"
      >
        {loading ? 'Enviando...' : 'Enviar Solicitud'}
      </button>
    </div>
  );
}

function TabSacar() {
  const [promotor, setPromotor] = useState<TrabajadorBusqueda | null>(null);
  const [fechaHasta, setFechaHasta] = useState('');
  const [tiendas, setTiendas] = useState<PdsPersona[]>([]);
  const [pdsSeleccionado, setPdsSeleccionado] = useState('');
  const [motivo, setMotivo] = useState('606');
  const [observacion, setObservacion] = useState('');
  const [reemplazo, setReemplazo] = useState<TrabajadorBusqueda | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingTiendas, setLoadingTiendas] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const cargarTiendas = async () => {
    if (!promotor || !fechaHasta) return;
    setLoadingTiendas(true);
    try {
      const res = await fetch('/api/sgm/pds-persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rut: promotor.rut, fechaDesde: fechaHasta, fechaHasta }),
      });
      const data = await res.json();
      setTiendas(Array.isArray(data) ? data : []);
    } catch {
      setTiendas([]);
    } finally {
      setLoadingTiendas(false);
    }
  };

  const enviar = async () => {
    if (!promotor || !pdsSeleccionado || !fechaHasta) {
      setAlert({ type: 'error', message: 'Completa todos los campos' });
      return;
    }
    setLoading(true);
    setAlert(null);

    const tiendaInfo = tiendas.find((t) => String(t['ID PDS']) === pdsSeleccionado);

    try {
      const res = await fetch('/api/solicitudes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'sacar_promotor',
          datos: {
            rutTrabajador: promotor.rut,
            nombreTrabajador: promotor.nombreCompleto,
            fechaHasta,
            pds: parseInt(pdsSeleccionado, 10),
            pdsNombre: tiendaInfo?.['NOMBRE PDS'] || pdsSeleccionado,
            motivo: parseInt(motivo, 10),
            observacion,
            rutReemplazo: reemplazo?.rut || '',
            tienda: tiendaInfo?.['NOMBRE PDS'] || '',
          },
        }),
      });
      const result = await res.json();
      if (!result.exito) throw new Error(result.mensaje);
      setAlert({ type: 'success', message: result.mensaje });
      setPromotor(null);
      setTiendas([]);
    } catch (e) {
      setAlert({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4 max-w-2xl">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Promotor</label>
        <BuscadorPromotor value={promotor} onChange={(t) => { setPromotor(t); setTiendas([]); setPdsSeleccionado(''); }} />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Último día trabajado</label>
        <div className="flex gap-2">
          <input type="date" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <button onClick={cargarTiendas} disabled={!promotor || !fechaHasta || loadingTiendas} className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg disabled:opacity-50">
            {loadingTiendas ? 'Cargando...' : 'Buscar tiendas'}
          </button>
        </div>
      </div>

      {tiendas.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tienda a sacar</label>
          <select value={pdsSeleccionado} onChange={(e) => setPdsSeleccionado(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Seleccionar tienda...</option>
            {tiendas.map((t) => (
              <option key={t['ID PDS']} value={String(t['ID PDS'])}>{t['NOMBRE PDS']} ({t.CODIGO})</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Motivo de salida</label>
        <select value={motivo} onChange={(e) => setMotivo(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          {Object.entries(MOTIVOS_SALIDA).map(([code, label]) => (
            <option key={code} value={code}>{label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Reemplazo (opcional)</label>
        <BuscadorPromotor value={reemplazo} onChange={setReemplazo} />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Observación (opcional)</label>
        <input type="text" value={observacion} onChange={(e) => setObservacion(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Observación..." />
      </div>

      <button
        onClick={enviar}
        disabled={loading || !pdsSeleccionado}
        className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
      >
        {loading ? 'Enviando...' : 'Enviar Solicitud de Salida'}
      </button>
    </div>
  );
}
