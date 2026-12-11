/**
 * RecordAudioStep.tsx
 * -------------------
 * Paso 3: nota de voz del operador. AudioRecorder transcribe y genera título y
 * descripción con IA; al terminar (u omitir) se pasa a la confirmación final.
 */
import React from 'react';
import { ArrowLeft } from 'lucide-react';
import AudioRecorder from '../AudioRecorder';
import type { CaptureFlow } from '../../hooks/useCaptureFlow';
import type { FullscreenPhoto } from '../../hooks/useFullscreenPhoto';
import { AppStep } from '../../types';

interface RecordAudioStepProps {
  flow: CaptureFlow;
  onOpenFullscreen: (photo: FullscreenPhoto) => void;
}

const RecordAudioStep: React.FC<RecordAudioStepProps> = ({ flow, onOpenFullscreen }) => {
  const { state, orderedPhotos, setState } = flow;

  return (
    <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-bottom-6 duration-500">
      <div className="w-full flex items-center justify-between mb-6">
        <button
          onClick={() => flow.goToStep(AppStep.PRODUCT_PHOTO)}
          className="p-3 hover:glass-panel rounded-[20px] transition-all text-slate-500"
        >
          <ArrowLeft size={22} />
        </button>
        <div className="text-center">
          <span className="text-slate-900 font-mono font-black text-[10px] bg-slate-900/10 px-3 py-1 rounded-full border border-brand-gold/30">
            UPC: {state.upcCode}
          </span>
        </div>
        <div className="w-10" />
      </div>

      <AudioRecorder
        productImage={state.productImage}
        extraPhotos={orderedPhotos.slice(1)}
        upcCode={state.upcCode}
        initialTitle={state.productTitle}
        initialDescription={state.productDescription}
        initialTranscription={state.transcription}
        onViewFullscreen={img => onOpenFullscreen({ url: img, upc: state.upcCode, title: state.productTitle })}
        onAudioProcessed={data =>
          setState(prev => ({
            ...prev,
            audioBase64: data.audioBase64,
            transcription: data.transcription,
            productTitle: data.title,
            productDescription: data.description,
            step: AppStep.REVIEW,
          }))
        }
        onSkip={() => flow.goToStep(AppStep.REVIEW)}
      />
    </div>
  );
};

export default RecordAudioStep;
