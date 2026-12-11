/**
 * LoginScreen.tsx
 * ---------------
 * Formulario de inicio de sesión (usuario o correo + contraseña). Muestra el
 * error de acceso y la pantalla de espera mientras se valida. La lógica de
 * autenticación vive en useSession / authService.
 */
import React, { useState } from 'react';
import CaptureErrorBanner from '../capture/CaptureErrorBanner';
import ProcessingOverlay from '../capture/ProcessingOverlay';
import { useProcessingTimer } from '../../hooks/useProcessingTimer';

interface LoginScreenProps {
  isLoggingIn: boolean;
  loginMessage: string;
  error: string | null;
  onDismissError: () => void;
  onLogin: (identifier: string, password: string) => void;
}

const INPUT_CLASS =
  'w-full px-5 py-4 bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-2xl text-sm focus:border-amber-400 focus:outline-none transition-all shadow-inner font-medium';

const LoginScreen: React.FC<LoginScreenProps> = ({ isLoggingIn, loginMessage, error, onDismissError, onLogin }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const elapsed = useProcessingTimer(isLoggingIn);

  return (
    <>
      {isLoggingIn && <ProcessingOverlay step={null} elapsedSeconds={elapsed} message={loginMessage} />}
      {error && <CaptureErrorBanner message={error} onDismiss={onDismissError} />}

      <div className="w-full max-w-md flex flex-col items-center animate-in fade-in duration-300">
        <div className="text-center mb-8">
          <div className="bg-slate-900 px-6 py-4 rounded-3xl inline-flex items-center justify-center mx-auto mb-4 border border-slate-800 shadow-xl shadow-slate-900/30">
            <img src="/stevens-logo-white.png" alt="Stevens" className="h-8 w-auto object-contain" />
          </div>
          <div className="stevens-brand-stripe rounded-full max-w-[160px] mx-auto mb-3 h-1"></div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase font-display">Inicio de Sesión</h2>
          <p className="text-slate-600 font-medium text-xs mt-1">Ingresa tus credenciales de Stevens Studio AI</p>
        </div>
        <form
          onSubmit={e => {
            e.preventDefault();
            onLogin(identifier, password);
          }}
          className="w-full space-y-4"
        >
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase mb-2 block tracking-wider">Usuario o Correo</label>
            <input
              type="text"
              value={identifier}
              onChange={e => setIdentifier(e.target.value)}
              placeholder="Admin o usuario@correo.com"
              className={INPUT_CLASS}
              required
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase mb-2 block tracking-wider">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className={INPUT_CLASS}
              required
            />
          </div>
          <button
            type="submit"
            className="w-full py-4 mt-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl transition-all active:scale-95 uppercase tracking-wider text-xs shadow-lg shadow-amber-500/20"
          >
            Ingresar
          </button>
        </form>
      </div>
    </>
  );
};

export default LoginScreen;
