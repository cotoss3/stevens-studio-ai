/**
 * App.tsx
 * -------
 * Raíz de la aplicación Stevens Studio AI. Solo decide qué pantalla mostrar:
 *  - login: formulario de acceso (components/auth/LoginScreen).
 *  - scanner: flujo de catalogación del operador (components/capture/CaptureScreen).
 *  - dashboard: panel de administración, solo admins (components/admin/AdminDashboard).
 *
 * La sesión y la URL las maneja useSession; el producto en curso, useCaptureFlow.
 * Toda la lógica de negocio vive en hooks/ y services/.
 */
import React, { useCallback } from 'react';
import AdminDashboard from './components/admin/AdminDashboard';
import LoginScreen from './components/auth/LoginScreen';
import CaptureScreen from './components/capture/CaptureScreen';
import StepIndicator from './components/capture/StepIndicator';
import OperatorLayout from './components/layout/OperatorLayout';
import { useCaptureFlow } from './hooks/useCaptureFlow';
import { useSession } from './hooks/useSession';
import { AppStep } from './types';

const App: React.FC = () => {
  const flow = useCaptureFlow();
  const { goToStep, reset } = flow;
  const enterScanner = useCallback(() => goToStep(AppStep.SCAN_UPC), [goToStep]);
  const session = useSession(enterScanner, reset);

  if (session.view === 'dashboard' && session.user) {
    return <AdminDashboard user={session.user} onGoToScanner={session.goToScanner} onLogout={session.logout} />;
  }

  const isScanner = session.view === 'scanner';

  return (
    <OperatorLayout
      user={session.user}
      isAdmin={session.isAdmin}
      onGoToDashboard={session.goToDashboard}
      onLogout={session.logout}
      aboveCard={isScanner ? <StepIndicator step={flow.state.step} /> : null}
    >
      {isScanner ? (
        <CaptureScreen flow={flow} user={session.user} />
      ) : (
        <LoginScreen
          isLoggingIn={session.isLoggingIn}
          loginMessage={session.loginMessage}
          error={session.loginError}
          onDismissError={session.clearLoginError}
          onLogin={session.login}
        />
      )}
    </OperatorLayout>
  );
};

export default App;
