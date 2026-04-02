'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser } from '@/hooks/use-user';

const NAV_ITEMS = [
  { href: '/calendario', label: 'Calendario', icon: '📅' },
  { href: '/solicitudes', label: 'Mis Solicitudes', icon: '📋' },
  { href: '/aprobaciones', label: 'Aprobaciones', icon: '✅', adminOnly: true },
  { href: '/gestion-promotores', label: 'Gestión Promotores', icon: '👥' },
  { href: '/inconsistencias', label: 'Inconsistencias', icon: '⚠️' },
  { href: '/historial', label: 'Historial', icon: '📜' },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { user } = useUser();

  const items = NAV_ITEMS.filter((item) => !item.adminOnly || user?.rol === 'admin');

  return (
    <>
      {/* Overlay on mobile */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:z-auto ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="h-16 flex items-center px-5 border-b border-gray-200">
          <div className="flex items-center gap-3 flex-1">
            <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] flex items-center justify-center text-white font-bold text-sm">
              H
            </div>
            <span className="font-semibold text-gray-800">Calendario Hisense</span>
          </div>
          <button onClick={onClose} className="lg:hidden text-gray-500 hover:text-gray-700 text-xl">
            &times;
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-3 space-y-1">
          {items.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-[var(--color-primary)]'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User info */}
        {user && (
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
            <div className="text-sm font-medium text-gray-800 truncate">{user.nombre}</div>
            <div className="text-xs text-gray-500 truncate">{user.email}</div>
            <div className="mt-1">
              <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${
                user.rol === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
              }`}>
                {user.rol === 'admin' ? 'Admin' : 'Supervisor'}
              </span>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
