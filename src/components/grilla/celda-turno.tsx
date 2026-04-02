'use client';

import { useState, useRef, useEffect } from 'react';
import { TURNOS_VALIDOS, COLORES_TURNO, COLORES_ESTADO } from '@/lib/config';

interface CeldaTurnoProps {
  turno: string;
  estado: string;
  idCelda: string;
  isEditing: boolean;
  isChanged: boolean;
  isDeleted: boolean;
  onStartEdit: () => void;
  onSave: (nuevoTurno: string) => void;
  onCancel: () => void;
  onDelete: () => void;
  onNavigate: (direction: 'up' | 'down' | 'left' | 'right') => void;
}

export function CeldaTurno({
  turno, estado, idCelda, isEditing, isChanged, isDeleted,
  onStartEdit, onSave, onCancel, onDelete, onNavigate,
}: CeldaTurnoProps) {
  const [inputValue, setInputValue] = useState('');
  const [shaking, setShaking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      setInputValue('');
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onCancel();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      onNavigate(e.shiftKey ? 'left' : 'right');
      return;
    }
    if (e.key === 'ArrowUp') { e.preventDefault(); onNavigate('up'); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); onNavigate('down'); return; }
    if (e.key === 'ArrowLeft' && inputValue === '') { e.preventDefault(); onNavigate('left'); return; }
    if (e.key === 'ArrowRight' && inputValue === '') { e.preventDefault(); onNavigate('right'); return; }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase().slice(0, 2);
    setInputValue(val);

    if (val.length === 2) {
      if (TURNOS_VALIDOS.includes(val as typeof TURNOS_VALIDOS[number])) {
        onSave(val);
      } else {
        setShaking(true);
        setTimeout(() => { setShaking(false); setInputValue(''); }, 300);
      }
    }
  };

  // Background color
  let bgColor = 'bg-white';
  if (isDeleted) bgColor = 'bg-red-50';
  else if (isChanged) bgColor = 'bg-yellow-50';
  else if (estado === 'V') bgColor = 'bg-orange-50';
  else if (estado === 'L') bgColor = 'bg-yellow-50';
  else if (estado === 'A') bgColor = 'bg-red-50';

  // Border
  let borderClass = 'border-gray-200';
  if (isEditing) borderClass = 'border-blue-500 ring-2 ring-blue-200';
  else if (isChanged) borderClass = 'border-yellow-400';

  const turnoColor = COLORES_TURNO[turno] || '#999';

  if (!idCelda && !turno) {
    return <td className="border border-gray-200 px-1 py-1 text-center text-xs text-gray-300">-</td>;
  }

  return (
    <td
      className={`border ${borderClass} ${bgColor} px-1 py-1 text-center relative cursor-pointer group min-w-[48px]`}
      onClick={() => { if (!isEditing && idCelda) onStartEdit(); }}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={onCancel}
          className={`w-full text-center text-sm font-bold bg-transparent outline-none uppercase ${shaking ? 'animate-shake' : ''}`}
          maxLength={2}
          placeholder={turno}
        />
      ) : (
        <>
          <span
            className={`text-sm font-bold ${isDeleted ? 'line-through opacity-50' : ''}`}
            style={{ color: isDeleted ? '#999' : turnoColor }}
          >
            {turno || '-'}
          </span>
          {estado && estado !== 'P' && estado !== 'F' && (
            <span
              className="absolute top-0 right-0 text-[9px] font-bold px-0.5 rounded-bl"
              style={{ backgroundColor: COLORES_ESTADO[estado] || 'transparent', color: estado === 'L' ? '#333' : '#fff' }}
            >
              {estado}
            </span>
          )}
          {/* Delete button */}
          {idCelda && turno && !isDeleted && (
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[10px] leading-none hidden group-hover:flex items-center justify-center"
            >
              &times;
            </button>
          )}
        </>
      )}
    </td>
  );
}
