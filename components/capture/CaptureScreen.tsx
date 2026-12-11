/**
 * CaptureScreen.tsx
 * -----------------
 * Contenido de la tarjeta del operador durante la catalogación: pantalla de
 * espera, modales (UPC y duplicado), aviso de error, el paso actual y el visor
 * a pantalla completa. Conecta los pasos con useUpcScan,
 * useProductPhotoCapture, useProcessingTimer y useFullscreenPhoto.
 */
import React from 'react';
import { createPortal } from 'react-dom';
import ProcessingOverlay from './ProcessingOverlay';
import UpcModal from './UpcModal';
import DuplicateUpcModal from './DuplicateUpcModal';
import CaptureErrorBanner from './CaptureErrorBanner';
import ScanUpcStep from './ScanUpcStep';
import ProductPhotoStep from './ProductPhotoStep';
import RecordAudioStep from './RecordAudioStep';
import ReviewStep from './ReviewStep';
import FullscreenPhotoModal from '../FullscreenPhotoModal';
import { useUpcScan } from '../../hooks/useUpcScan';
import { useProductPhotoCapture } from '../../hooks/useProductPhotoCapture';
import { useProcessingTimer } from '../../hooks/useProcessingTimer';
import { useFullscreenPhoto } from '../../hooks/useFullscreenPhoto';
import type { CaptureFlow } from '../../hooks/useCaptureFlow';
import { AppStep, type User } from '../../types';

interface CaptureScreenProps {
  flow: CaptureFlow;
  user: User | null;
}

const CaptureScreen: React.FC<CaptureScreenProps> = ({ flow, user }) => {
  const scan = useUpcScan(flow);
  const photos = useProductPhotoCapture(flow);
  const fullscreen = useFullscreenPhoto();
  const elapsed = useProcessingTimer(flow.state.isProcessing);
  const { state, photoSlot, rawPhotos } = flow;
  const openManualUpc = () => scan.openModal('manual', '', 'manual');
  const hasRawPhoto = Boolean(rawPhotos[photoSlot]);

  /** Aprobar desde pantalla completa: si falta la Foto 2 se pasa a ella; si no, al audio. */
  const approveFullscreenPhoto = () => {
    fullscreen.close();
    if (state.step === AppStep.PRODUCT_PHOTO && photoSlot === 1 && !state.productImage2) {
      flow.setPhotoSlot(2);
      return;
    }
    flow.goToStep(AppStep.RECORD_AUDIO);
  };

  const retakeFullscreenPhoto = () => {
    fullscreen.close();
    flow.removePhoto(photoSlot);
  };

  return (
    <>
      {state.isProcessing && (
        <ProcessingOverlay
          step={state.step}
          elapsedSeconds={elapsed}
          message={flow.processingMessage}
          onManualUpc={scan.switchToManual}
          onCancel={flow.cancelProcessing}
          onUseDirectPhoto={hasRawPhoto ? photos.applyDirectPhoto : undefined}
        />
      )}

      <UpcModal scan={scan} upcImage={state.upcImage} />

      {scan.duplicateUpc ? (
        <DuplicateUpcModal upc={scan.duplicateUpc} onScanAnother={scan.scanAnother} />
      ) : (
        state.error && (
          <CaptureErrorBanner
            message={state.error}
            onDismiss={flow.clearError}
            onManualUpc={state.step === AppStep.SCAN_UPC && !state.isProcessing ? openManualUpc : undefined}
            onRetryAi={
              state.step === AppStep.PRODUCT_PHOTO && hasRawPhoto && !state.isProcessing ? photos.retryWithAi : undefined
            }
            onUseDirectPhoto={
              state.step === AppStep.PRODUCT_PHOTO && hasRawPhoto && !state.isProcessing ? photos.applyDirectPhoto : undefined
            }
          />
        )
      )}

      {state.step === AppStep.SCAN_UPC && (
        <ScanUpcStep
          cameraKey={flow.cameraKey}
          isCameraActive={!state.isProcessing && !scan.modal.isOpen && !scan.duplicateUpc}
          onCapture={scan.captureUpc}
          onManualUpc={openManualUpc}
        />
      )}
      {state.step === AppStep.PRODUCT_PHOTO && (
        <ProductPhotoStep
          flow={flow}
          photos={photos}
          onEditUpc={() => scan.openModal('edit', state.upcCode || '', 'manual')}
          onOpenFullscreen={fullscreen.open}
        />
      )}
      {state.step === AppStep.RECORD_AUDIO && <RecordAudioStep flow={flow} onOpenFullscreen={fullscreen.open} />}
      {state.step === AppStep.REVIEW && state.productImage && (
        <ReviewStep flow={flow} user={user} onOpenFullscreen={fullscreen.open} />
      )}

      {/* Portal: la tarjeta usa backdrop-filter, que recortaría un modal fixed dentro de ella */}
      {createPortal(
        <FullscreenPhotoModal
          isOpen={fullscreen.isOpen}
          onClose={fullscreen.close}
          imageUrl={fullscreen.photo?.url || null}
          upcCode={fullscreen.photo?.upc || state.upcCode}
          title={fullscreen.photo?.title || state.productTitle}
          downloadName={fullscreen.photo?.fileName}
          showApprovalControls={fullscreen.photo?.showApproval || false}
          onApprove={approveFullscreenPhoto}
          onRetake={retakeFullscreenPhoto}
        />,
        document.body,
      )}
    </>
  );
};

export default CaptureScreen;
