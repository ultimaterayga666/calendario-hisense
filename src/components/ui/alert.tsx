const STYLES = {
  success: 'bg-green-50 border-green-200 text-green-800',
  error: 'bg-red-50 border-red-200 text-red-800',
  warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800',
};

export function Alert({ type, message, onClose }: { type: keyof typeof STYLES; message: string; onClose?: () => void }) {
  return (
    <div className={`flex items-start gap-2 px-4 py-3 rounded-lg border text-sm ${STYLES[type]}`}>
      <span className="flex-1">{message}</span>
      {onClose && (
        <button onClick={onClose} className="text-current opacity-50 hover:opacity-100">&times;</button>
      )}
    </div>
  );
}
