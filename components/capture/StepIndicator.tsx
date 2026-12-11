/**
 * StepIndicator.tsx
 * -----------------
 * Indicador de los 4 pasos del flujo (UPC, fotos, audio, confirmación):
 * los pasos completados muestran un check y el actual se destaca.
 */
import React from 'react';
import { CheckCircle } from 'lucide-react';
import { AppStep } from '../../types';

const STEP_ORDER: AppStep[] = [AppStep.SCAN_UPC, AppStep.PRODUCT_PHOTO, AppStep.RECORD_AUDIO, AppStep.REVIEW];

const StepIndicator: React.FC<{ step: AppStep }> = ({ step }) => {
  const currentStep = STEP_ORDER.indexOf(step) + 1;

  return (
    <div className="w-full max-w-lg mb-4 sm:mb-8 flex items-center justify-between relative px-2 animate-in fade-in duration-300">
      <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-800 -z-10 -translate-y-1/2" />
      {STEP_ORDER.map((_, i) => {
        const s = i + 1;
        const isCurrent = currentStep === s;
        const isDone = currentStep > s;
        return (
          <div
            key={s}
            className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-black border-2 sm:border-4 transition-all duration-500 ${
              isCurrent
                ? 'bg-slate-900 border-brand-gold-light text-brand-navy scale-110 sm:scale-125 shadow-xl shadow-slate-900/10'
                : isDone
                  ? 'bg-slate-900-dark border-brand-gold text-brand-navy'
                  : 'glass-card border-white/60 text-slate-500'
            }`}
          >
            {isDone ? <CheckCircle size={14} className="sm:w-4 sm:h-4" /> : s}
          </div>
        );
      })}
    </div>
  );
};

export default StepIndicator;
