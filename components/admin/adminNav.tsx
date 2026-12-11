/**
 * adminNav.tsx
 * ------------
 * Secciones del panel de administración: ícono, nombre largo (barra lateral),
 * nombre corto (barra inferior en móvil) y título del encabezado. Agregar una
 * sección nueva empieza aquí y en el tipo AdminSection de types.ts.
 */
import React from 'react';
import { Database, FileText, TrendingUp, User as UserIcon, Users } from 'lucide-react';
import type { AdminSection } from '../../types';

export interface AdminNavItem {
  key: AdminSection;
  icon: React.ReactNode;
  label: string;
  short: string;
  title: string;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { key: 'reports', icon: <TrendingUp size={18} />, label: 'Reportes', short: 'Reportes', title: 'Reportes de Actividad' },
  { key: 'users', icon: <Users size={18} />, label: 'Colaboradores', short: 'Equipo', title: 'Colaboradores' },
  { key: 'photos', icon: <FileText size={18} />, label: 'Catálogo Fotos', short: 'Fotos', title: 'Catálogo de Fotos' },
  { key: 'upcs', icon: <Database size={18} />, label: 'Inventario UPCs', short: 'UPCs', title: 'Inventario de UPCs' },
  { key: 'config', icon: <UserIcon size={18} />, label: 'Configuración', short: 'Ajustes', title: 'Configuración del Sistema' },
];
