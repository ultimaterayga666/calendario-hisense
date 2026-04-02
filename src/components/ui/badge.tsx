import { COLORES_TURNO } from '@/lib/config';

const ESTADO_STYLES: Record<string, string> = {
  pendiente: 'bg-yellow-100 text-yellow-800',
  aprobada: 'bg-green-100 text-green-800',
  rechazada: 'bg-red-100 text-red-800',
};

export function EstadoBadge({ estado }: { estado: string }) {
  return (
    <span className={`inline-block text-xs px-2.5 py-1 rounded-full font-medium ${ESTADO_STYLES[estado] || 'bg-gray-100 text-gray-700'}`}>
      {estado.charAt(0).toUpperCase() + estado.slice(1)}
    </span>
  );
}

export function TurnoBadge({ turno, size = 'sm' }: { turno: string; size?: 'sm' | 'md' }) {
  const color = COLORES_TURNO[turno] || '#999';
  const sizeClass = size === 'md' ? 'text-sm px-3 py-1' : 'text-xs px-2 py-0.5';

  return (
    <span
      className={`inline-block rounded font-bold text-white ${sizeClass}`}
      style={{ backgroundColor: color }}
    >
      {turno || '-'}
    </span>
  );
}
