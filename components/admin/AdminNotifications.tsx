/**
 * AdminNotifications.tsx
 * ----------------------
 * Avisos de éxito y error del panel admin, con botón para cerrarlos.
 */
import React from 'react';
import { AlertCircle, CheckCircle, X } from 'lucide-react';

interface AdminNotificationsProps {
  successMsg: string | null;
  errorMsg: string | null;
  onDismissSuccess: () => void;
  onDismissError: () => void;
}

const AdminNotifications: React.FC<AdminNotificationsProps> = ({ successMsg, errorMsg, onDismissSuccess, onDismissError }) => (
  <div className="px-4 md:px-8 pt-4">
    {successMsg && (
      <div className="mb-4 p-4 bg-emerald-50 border border-emerald-200 rounded-[20px] text-emerald-700 text-xs font-bold flex justify-between items-center animate-in zoom-in">
        <span className="flex items-center gap-2">
          <CheckCircle size={16} /> {successMsg}
        </span>
        <button onClick={onDismissSuccess}>
          <X size={16} />
        </button>
      </div>
    )}
    {errorMsg && (
      <div className="mb-4 p-4 bg-rose-50 border border-rose-200 rounded-[20px] text-rose-700 text-xs font-bold flex justify-between items-center animate-in zoom-in">
        <span className="flex items-center gap-2">
          <AlertCircle size={16} /> {errorMsg}
        </span>
        <button onClick={onDismissError}>
          <X size={16} />
        </button>
      </div>
    )}
  </div>
);

export default AdminNotifications;
