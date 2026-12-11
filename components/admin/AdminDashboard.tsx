/**
 * AdminDashboard.tsx
 * ------------------
 * Pantalla completa del panel de administración (ruta /dashboard, solo admins).
 * Arma el layout (barra lateral, encabezado, avisos y barra inferior móvil) y
 * conecta cada sección con su hook de estado:
 *   Reportes → useReports · Colaboradores → useAdminUsers ·
 *   Catálogo → useAdminCatalog + usePhotoPreview ·
 *   Inventario → usePublishedCount + useUpcUpload · Configuración (solo lectura).
 */
import React, { useEffect, useState } from 'react';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';
import AdminMobileNav from './AdminMobileNav';
import AdminNotifications from './AdminNotifications';
import ReportsSection from './ReportsSection';
import UsersSection from './UsersSection';
import PhotosCatalogSection from './PhotosCatalogSection';
import PhotoPreviewModal from './PhotoPreviewModal';
import UpcInventorySection from './UpcInventorySection';
import ConfigSection from './ConfigSection';
import { useAdminStatus } from '../../hooks/useAdminStatus';
import { usePublishedCount } from '../../hooks/usePublishedCount';
import { useReports } from '../../hooks/useReports';
import { useAdminUsers } from '../../hooks/useAdminUsers';
import { useAdminCatalog } from '../../hooks/useAdminCatalog';
import { usePhotoPreview } from '../../hooks/usePhotoPreview';
import { useUpcUpload } from '../../hooks/useUpcUpload';
import type { AdminSection, User } from '../../types';

interface AdminDashboardProps {
  user: User;
  onGoToScanner: () => void;
  onLogout: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ user, onGoToScanner, onLogout }) => {
  const [section, setSection] = useState<AdminSection>('reports');
  const status = useAdminStatus();
  const published = usePublishedCount();
  const reports = useReports(status, section === 'reports');
  const users = useAdminUsers(status, section === 'users');
  const catalog = useAdminCatalog(status, section === 'photos', published.reload);
  const preview = usePhotoPreview();
  const upload = useUpcUpload(status, published.reload);

  // El total publicado se refresca al cambiar de sección (como en el panel original)
  const reloadPublished = published.reload;
  useEffect(() => {
    void reloadPublished();
  }, [section, reloadPublished]);

  const refreshCurrentSection = () => {
    const reloaders: Record<AdminSection, () => Promise<void>> = {
      reports: reports.reload,
      users: users.reload,
      photos: catalog.reload,
      upcs: published.reload,
      config: published.reload,
    };
    void reloaders[section]();
  };

  return (
    <div className="min-h-screen flex font-sans relative z-0">
      <div className="absolute inset-0 z-[-1] glass-panel pointer-events-none" />
      <AdminSidebar
        user={user}
        section={section}
        onSectionChange={setSection}
        onGoToScanner={onGoToScanner}
        onLogout={onLogout}
      />

      <div className="flex-1 flex flex-col min-h-screen overflow-y-auto pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <AdminTopbar
          section={section}
          publishedCount={published.count}
          isLoading={status.isLoading}
          onRefresh={refreshCurrentSection}
          onGoToScanner={onGoToScanner}
          onLogout={onLogout}
        />
        <AdminNotifications
          successMsg={status.successMsg}
          errorMsg={status.errorMsg}
          onDismissSuccess={() => status.setSuccessMsg(null)}
          onDismissError={() => status.setErrorMsg(null)}
        />

        {section === 'reports' && <ReportsSection reports={reports} isLoading={status.isLoading} />}
        {section === 'users' && <UsersSection users={users} currentUserId={user.id} isLoading={status.isLoading} />}
        {section === 'photos' && <PhotosCatalogSection catalog={catalog} preview={preview} isLoading={status.isLoading} />}
        {section === 'upcs' && <UpcInventorySection published={published} upload={upload} isLoading={status.isLoading} />}
        {section === 'config' && <ConfigSection user={user} />}
      </div>

      <AdminMobileNav section={section} onSectionChange={setSection} />
      <PhotoPreviewModal preview={preview} />
    </div>
  );
};

export default AdminDashboard;
