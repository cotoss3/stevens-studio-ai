import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Camera as CameraIcon, RotateCw, AlertTriangle, Upload, RefreshCw, Grid, Zap } from 'lucide-react';

interface CameraProps {
  onCapture: (base64Image: string) => void;
  label: string;
  mode?: 'upc' | 'product';
  isActive?: boolean;
}

const Camera: React.FC<CameraProps> = ({ onCapture, label, mode = 'product', isActive = true }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [isFlashing, setIsFlashing] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        try {
          track.stop();
        } catch (e) {
          console.warn("Error stopping track:", e);
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStream(null);
  }, []);

  const startCamera = useCallback(async (facing: 'environment' | 'user' = facingMode) => {
    try {
      setError(null);
      stopCamera();
      const constraints: MediaStreamConstraints = { 
        video: { 
          facingMode: facing,
          width: { ideal: 3840 },
          height: { ideal: 2160 },
          // @ts-ignore: focusMode experimental constraint
          focusMode: { ideal: 'continuous' }
        },
        audio: false 
      };
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = newStream;
      setStream(newStream);
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
      }

      // Activar autofocus continuo en el track de video si el dispositivo lo soporta
      const track = newStream.getVideoTracks()[0];
      if (track) {
        try {
          const capabilities: any = track.getCapabilities ? track.getCapabilities() : {};
          if (capabilities.focusMode && capabilities.focusMode.includes('continuous')) {
            await (track as any).applyConstraints({
              advanced: [{ focusMode: 'continuous' }]
            });
          }
        } catch (e) {
          console.debug("Autofocus continuo no soportado por este dispositivo:", e);
        }
      }
    } catch (err: any) {
      console.error("Error accessing camera:", err);
      setError("No se pudo acceder a la cámara. Revisa los permisos o sube una imagen directamente.");
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    if (isActive) {
      startCamera(facingMode);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isActive, facingMode, startCamera, stopCamera]);

  const toggleCameraFacing = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
  };

  const capturePhoto = async () => {
    if (isCapturing || !videoRef.current || !canvasRef.current) return;
    setIsCapturing(true);
    // Shutter flash effect
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 200);

    try {
      // 1. Intentar captura fotográfica real a máxima resolución del sensor con ImageCapture
      const track = streamRef.current?.getVideoTracks()?.[0];
      const ImageCaptureCtor = (window as any).ImageCapture;
      if (track && ImageCaptureCtor) {
        try {
          const imageCapture = new ImageCaptureCtor(track);
          const photoBlob: Blob = await imageCapture.takePhoto();
          if (photoBlob && photoBlob.size > 0) {
            const dataUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = () => reject(new Error('Error leyendo foto capturada'));
              reader.readAsDataURL(photoBlob);
            });
            stopCamera();
            onCapture(dataUrl);
            return;
          }
        } catch (icErr) {
          console.debug('ImageCapture.takePhoto() no disponible o falló, usando frame de video:', icErr);
        }
      }

      // 2. Respaldo: capturar frame actual del video a máxima calidad
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 1920;
      canvas.height = video.videoHeight || 1080;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.96);
        stopCamera();
        onCapture(dataUrl);
      }
    } finally {
      setIsCapturing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        stopCamera();
        onCapture(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center">
      {/* Container Principal Estilo App Móvil Nativa */}
      <div className="relative w-full aspect-[3/4] sm:aspect-[4/3] bg-slate-950 rounded-3xl overflow-hidden shadow-2xl border border-slate-800/80 group">
        
        {/* EFECTO FLASH SHUTTER */}
        {isFlashing && (
          <div className="absolute inset-0 bg-white z-50 animate-pulse pointer-events-none" />
        )}

        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 p-8 text-center bg-slate-900/90 backdrop-blur-xl">
            <div className="bg-red-500/10 text-red-400 p-5 rounded-2xl mb-4 border border-red-500/20">
              <AlertTriangle size={36} />
            </div>
            <p className="font-bold text-red-400 text-sm uppercase tracking-wider mb-2">Cámara No Disponible</p>
            <p className="text-slate-400 text-xs max-w-xs mb-6 leading-relaxed">{error}</p>
            
            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
              <button 
                onClick={() => startCamera(facingMode)}
                className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <RotateCw size={16} className="text-amber-400" /> Reintentar
              </button>
              
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 px-4 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-amber-500/20"
              >
                <Upload size={16} /> Subir Imagen
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* VISTA DE VIDEO EN TIEMPO REAL */}
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />

            {/* SUPERPOSICIÓN DE GRILLA GUÍA (Si está activa) */}
            {showGrid && (
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-20">
                <div className="border-r border-b border-white"></div>
                <div className="border-r border-b border-white"></div>
                <div className="border-b border-white"></div>
                <div className="border-r border-b border-white"></div>
                <div className="border-r border-b border-white"></div>
                <div className="border-b border-white"></div>
                <div className="border-r border-white"></div>
                <div className="border-r border-white"></div>
                <div></div>
              </div>
            )}

            {/* MARCO Y VISOR ENCUADRE SEGÚN EL MODO */}
            {mode === 'upc' ? (
              // Visor Estilo Escáner de Código de Barras (100% nítido, sin blur ni oscurecimiento)
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-8">
                <div className="w-full max-w-xs h-40 border-2 border-amber-400 rounded-2xl relative bg-transparent shadow-[0_0_40px_rgba(251,191,36,0.2)] flex items-center justify-center overflow-hidden">
                  {/* Láser de Escáner Animado */}
                  <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_15px_#f59e0b] animate-[bounce_2s_infinite]" />
                  {/* Esquinas del Escáner */}
                  <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-400" />
                  <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-400" />
                  <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-400" />
                  <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-400" />
                </div>
              </div>
            ) : (
              // Visor Estilo Foto de Producto de Estudio
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-6">
                <div className="w-full h-full border-2 border-dashed border-white/40 rounded-2xl relative flex items-center justify-center">
                  <div className="w-12 h-12 border-t-2 border-l-2 border-white/60 absolute top-4 left-4 rounded-tl-lg" />
                  <div className="w-12 h-12 border-t-2 border-r-2 border-white/60 absolute top-4 right-4 rounded-tr-lg" />
                  <div className="w-12 h-12 border-b-2 border-l-2 border-white/60 absolute bottom-4 left-4 rounded-bl-lg" />
                  <div className="w-12 h-12 border-b-2 border-r-2 border-white/60 absolute bottom-4 right-4 rounded-br-lg" />
                  <div className="text-white/30 text-xs uppercase tracking-widest font-mono">Encuadre Producto</div>
                </div>
              </div>
            )}

            {/* CONTROL SUPERIOR FLOTANTE */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-auto">
              <span className="bg-slate-900/80 backdrop-blur-md text-amber-400 border border-amber-500/20 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-lg flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                {label}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowGrid(!showGrid)}
                  className={`p-2.5 rounded-full backdrop-blur-md border transition-all ${
                    showGrid ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900/80 text-white border-slate-700'
                  }`}
                  title="Conmutar grilla de encuadre"
                >
                  <Grid size={16} />
                </button>
              </div>
            </div>

              {/* BOTÓN DISPARADOR INTEGRADO EN LA ESQUINA INFERIOR DERECHA DE LA CÁMARA */}
              <div className="absolute bottom-4 right-4 z-30 pointer-events-auto">
                <button
                  type="button"
                  onClick={capturePhoto}
                  disabled={!!error || !stream}
                  className="w-16 h-16 sm:w-20 sm:h-20 bg-slate-900/90 border-4 border-amber-400 hover:border-amber-300 rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-all disabled:opacity-30 disabled:pointer-events-none group backdrop-blur-md cursor-pointer ring-4 ring-amber-400/20"
                  title="Tomar Foto (Mano Derecha)"
                >
                  <div className="w-11 h-11 sm:w-14 sm:h-14 bg-amber-400 group-hover:bg-amber-300 rounded-full flex items-center justify-center text-slate-950 shadow-lg shadow-amber-400/40 group-hover:scale-105 transition-all">
                    <CameraIcon size={24} className="sm:w-7 sm:h-7" />
                  </div>
                </button>
              </div>

              {/* MENSAJE DE INDICACIÓN EN LA PARTE INFERIOR DE LA CÁMARA */}
              <div className="absolute bottom-4 left-4 right-24 text-left pointer-events-none">
                <p className="bg-slate-950/85 text-slate-200 text-[10px] sm:text-xs px-3 py-1.5 rounded-full inline-block backdrop-blur-md border border-slate-800 shadow-md">
                  {mode === 'upc' 
                    ? 'Apunta a 15–20 cm de distancia' 
                    : 'Centra el producto con buena luz'
                  }
                </p>
              </div>
            </>
          )}
        </div>
        
        <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default Camera;
