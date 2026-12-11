/**
 * processingStages.ts
 * -------------------
 * Textos de la pantalla de espera mientras se procesa algo (lectura del UPC,
 * foto de estudio, guardado o inicio de sesión). Según el paso y los segundos
 * transcurridos devuelve la etapa, el título, el subtítulo y el % de la barra.
 *
 * Es solo presentación: el avance real lo decide cada proceso; esto da al
 * operador una referencia tranquila de en qué va.
 */
import { AppStep } from '../types';
import { PRODUCT_PHOTO_SIZE } from '../services/imageProcessor';

export interface ProcessingStageInfo {
  badge: string;
  title: string;
  subtitle: string;
  progress: number;
}

export function getProcessingStageInfo(step: AppStep | null, elapsedSeconds: number, message: string): ProcessingStageInfo {
  if (step === AppStep.SCAN_UPC) {
    if (elapsedSeconds < 2) {
      return {
        badge: 'Etapa 1 de 3',
        title: 'Detectando código de barras...',
        subtitle: 'Enfocando y leyendo la nitidez del código en la imagen.',
        progress: 35,
      };
    }
    if (elapsedSeconds < 4) {
      return {
        badge: 'Etapa 2 de 3',
        title: 'Descifrando dígitos UPC...',
        subtitle: 'Extrayendo con IA el número exacto del producto.',
        progress: 70,
      };
    }
    return {
      badge: 'Etapa 3 de 3',
      title: 'Verificando en catálogo...',
      subtitle: 'Comprobando que no esté registrado previamente para evitar duplicados.',
      progress: 92,
    };
  }

  if (step === AppStep.PRODUCT_PHOTO) {
    if (elapsedSeconds < 2) {
      return {
        badge: 'Etapa 1 de 4',
        title: 'Analizando silueta del producto...',
        subtitle: 'Detectando bordes, contornos y detalles con inteligencia artificial.',
        progress: 25,
      };
    }
    if (elapsedSeconds < 4) {
      return {
        badge: 'Etapa 2 de 4',
        title: 'Creando fondo blanco puro...',
        subtitle: 'Eliminando sombras y objetos de fondo para estilo catálogo web.',
        progress: 55,
      };
    }
    if (elapsedSeconds < 7) {
      return {
        badge: 'Etapa 3 de 4',
        title: 'Centrando e iluminando...',
        subtitle: 'Ajustando escala al 80% y balanceando luces profesionales Full HD.',
        progress: 80,
      };
    }
    return {
      badge: 'Etapa 4 de 4',
      title: `Perfeccionando imagen ${PRODUCT_PHOTO_SIZE}x${PRODUCT_PHOTO_SIZE} px...`,
      subtitle: 'Casi listo. Asegurando el estándar óptimo de la tienda.',
      progress: 92,
    };
  }

  return {
    badge: 'Guardando',
    title: message || 'Procesando información...',
    subtitle: 'Sincronizando de forma segura en el sistema.',
    progress: Math.min(85, 30 + elapsedSeconds * 15),
  };
}
