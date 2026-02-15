
import React, { useState, useEffect, useRef } from 'react';
import { X, Camera, RefreshCw, Upload, Target, Scan, ShieldAlert, Terminal as TerminalIcon, Activity, AlertOctagon, HeartPulse, Binary, Maximize2, History, Clock, Database, CheckCircle2, User, UserRound } from 'lucide-react';
import { EngineLog, ChatMessage } from '../types.ts';

export const TacticalPanel: React.FC<{ 
  children: React.ReactNode; 
  className?: string; 
  title?: string;
  headerAction?: React.ReactNode;
  delay?: number;
  variant?: 'default' | 'alert' | 'recovery' | 'reasoning' | 'console';
}> = ({ children, className = "", title, headerAction, delay = 0, variant = 'default' }) => {
  const borderColors = {
    default: 'border-tactical-border group-hover:border-tactical-accent/40',
    alert: 'border-tactical-alert/60 bg-tactical-alert/5 shadow-[inset_0_0_20px_rgba(255,0,51,0.05)]',
    recovery: 'border-tactical-warning/60 bg-tactical-warning/5 shadow-[inset_0_0_20px_rgba(255,204,0,0.05)]',
    reasoning: 'border-blue-500/40 bg-blue-500/5 shadow-[inset_0_0_20px_rgba(59,130,246,0.05)]',
    console: 'border-tactical-accent/20 bg-black shadow-[inset_0_0_20px_rgba(0,255,65,0.02)]'
  };

  const titleColors = {
    default: 'text-white',
    alert: 'text-tactical-alert',
    recovery: 'text-tactical-warning',
    reasoning: 'text-blue-400',
    console: 'text-tactical-accent/60'
  };

  return (
    <div 
      className={`relative tactical-glass group transition-all duration-700 ${borderColors[variant]} ${className} animate-in fade-in slide-in-from-bottom-4`}
      style={{ animationDelay: `${delay * 150}ms`, animationFillMode: 'forwards' }}
    >
      {title && (
        <div className="flex justify-between items-center bg-black/60 p-2 md:p-3 px-4 border-b border-tactical-border/50">
          <div className="flex items-center gap-2 md:gap-3">
             {variant === 'alert' ? <AlertOctagon size={12} className="text-tactical-alert animate-pulse" /> : 
              variant === 'recovery' ? <HeartPulse size={12} className="text-tactical-warning animate-pulse" /> :
              variant === 'reasoning' ? <Binary size={12} className="text-blue-400 animate-pulse" /> :
              variant === 'console' ? <TerminalIcon size={12} className="text-tactical-accent animate-pulse" /> :
              <Activity size={12} className="text-tactical-accent animate-pulse" />}
             <span className={`text-[8px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.4em] font-black font-mono neon-text ${titleColors[variant]}`}>{title}</span>
          </div>
          {headerAction}
        </div>
      )}
      <div className="p-3 md:p-5">
        {children}
      </div>
    </div>
  );
};

export type CameraStatus = 'CAMERA_IDLE' | 'CAMERA_REQUESTING_PERMISSION' | 'CAMERA_READY' | 'CAMERA_DENIED' | 'CAMERA_ACTIVE';

export const TacticalCameraModal: React.FC<{ 
  onCapture: (data: string, source: 'camera' | 'upload', mode: 'FACE' | 'BODY') => void, 
  onClose: () => void,
  onLog?: (module: string, event: string, val: string) => void
}> = ({ onCapture, onClose, onLog }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('CAMERA_IDLE');
  const [isInitializing, setIsInitializing] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanMode, setScanMode] = useState<'FACE' | 'BODY'>('FACE');

  const startCamera = async () => {
    setIsInitializing(true);
    setCameraStatus('CAMERA_REQUESTING_PERMISSION');
    onLog?.('IMAGE_PROC', 'CAMERA_PERMISSION_REQUESTED', `Requesting hardware handshake for ${scanMode} scan...`);
    
    try {
      const constraints = { 
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } 
      };
      const activeStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(activeStream);
      setCameraStatus('CAMERA_READY');
      onLog?.('IMAGE_PROC', 'CAMERA_READY', 'MediaStream established via CMOS node');
    } catch (err) {
      setCameraStatus('CAMERA_DENIED');
      setIsInitializing(false);
      onLog?.('IMAGE_PROC', 'CAMERA_PERMISSION_DENIED', 'Uplink rejected by host OS');
    }
  };

  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.onloadedmetadata = () => {
        videoRef.current?.play().catch(e => console.error("Video playback failed", e));
        setCameraStatus('CAMERA_ACTIVE');
        setIsInitializing(false);
        onLog?.('IMAGE_PROC', 'CAMERA_ACTIVE', 'Optic link finalized. Live preview engaged.');
      };
    }
  }, [stream, videoRef.current]);

  const handleSnap = () => {
    if (!videoRef.current || cameraStatus !== 'CAMERA_ACTIVE') return;
    setIsFlashing(true);
    onLog?.('IMAGE_PROC', 'FRAME_CAPTURED', `Latent frame buffer locked [MODE: ${scanMode}]`);
    
    setTimeout(() => {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current!.videoWidth;
      canvas.height = videoRef.current!.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(videoRef.current!, 0, 0);
      }
      onCapture(canvas.toDataURL('image/jpeg', 0.9), 'camera', scanMode);
      setIsFlashing(false);
    }, 1500);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onLog?.('IMAGE_PROC', 'IMAGE_UPLOADED', `Source: ${file.name} | MODE: ${scanMode}`);
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onCapture(event.target.result as string, 'upload', scanMode);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
        setScanProgress(p => (p + 1.2) % 100);
    }, 30);
    return () => {
        if (stream) stream.getTracks().forEach(t => t.stop());
        clearInterval(interval);
    };
  }, [stream]);

  return (
    <div className="fixed inset-0 z-[1000] bg-black/98 backdrop-blur-3xl flex flex-col items-center justify-center p-2 md:p-12 animate-in zoom-in duration-500 overflow-y-auto">
      <div className="w-full max-w-6xl flex flex-col gap-3 md:gap-4 relative my-auto">
        <div className="flex justify-between items-center bg-black/80 p-3 md:p-4 border border-tactical-accent/30 shadow-2xl">
           <div className="flex items-center gap-2 md:gap-4 text-tactical-accent font-mono text-[9px] md:text-[11px] font-black tracking-[0.2em] md:tracking-[0.5em] neon-text">
              <Scan size={14} className="md:w-4.5 md:h-4.5 animate-pulse" />
              <span>BIO_SCANNER // {scanMode}</span>
           </div>
           <button onClick={onClose} className="text-tactical-dim hover:text-tactical-alert transition-all p-1.5">
             <X size={20} className="md:w-6 md:h-6" />
           </button>
        </div>

        <div className="relative aspect-[4/3] md:aspect-video bg-[#030303] border md:border-2 border-tactical-accent/40 overflow-hidden shadow-[0_0_100px_rgba(0,255,65,0.05)] rounded-sm flex items-center justify-center">
          {isInitializing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-tactical-accent bg-black z-50">
               <RefreshCw className="animate-spin md:w-12 md:h-12" size={32} />
               <span className="text-[10px] md:text-[12px] font-mono tracking-[0.4em] md:tracking-[0.8em] uppercase animate-pulse">INITIATING_UPLINK...</span>
            </div>
          )}

          {cameraStatus === 'CAMERA_IDLE' && !isInitializing && (
            <div className="flex flex-col items-center gap-4 md:gap-6 p-6 md:p-12 text-center animate-in fade-in duration-500">
               <div className="flex gap-2 md:gap-4 p-1 bg-black/80 border border-tactical-border mb-2 md:mb-4">
                  <button 
                    onClick={() => setScanMode('FACE')} 
                    className={`flex items-center gap-2 px-3 md:px-6 py-2 md:py-3 text-[8px] md:text-[10px] font-black uppercase tracking-[0.1em] md:tracking-[0.25em] font-mono transition-all border ${scanMode === 'FACE' ? 'border-tactical-accent text-tactical-accent bg-tactical-accent/10' : 'border-transparent text-tactical-dim'}`}
                  >
                    <UserRound size={12} className="md:w-3.5 md:h-3.5" /> FACE
                  </button>
                  <button 
                    onClick={() => setScanMode('BODY')} 
                    className={`flex items-center gap-2 px-3 md:px-6 py-2 md:py-3 text-[8px] md:text-[10px] font-black uppercase tracking-[0.1em] md:tracking-[0.25em] font-mono transition-all border ${scanMode === 'BODY' ? 'border-tactical-accent text-tactical-accent bg-tactical-accent/10' : 'border-transparent text-tactical-dim'}`}
                  >
                    <User size={12} className="md:w-3.5 md:h-3.5" /> BODY
                  </button>
               </div>
               <Camera size={48} className="md:w-16 md:h-16 text-tactical-dim opacity-50" />
               <div className="space-y-1 md:space-y-2">
                 <h3 className="text-white font-mono font-black uppercase tracking-widest text-xs md:text-sm">Awaiting Imaging Protocol</h3>
                 <p className="text-tactical-dim text-[8px] md:text-[10px] uppercase tracking-tighter">Enable optic sensor to begin mapping</p>
               </div>
               <div className="flex flex-wrap justify-center gap-3 md:gap-4">
                 <HoloButton onClick={startCamera} className="px-6 md:px-10 border-tactical-accent text-[8px] md:text-[10px]">ENABLE_CAMERA</HoloButton>
                 <HoloButton onClick={() => fileInputRef.current?.click()} variant="secondary" className="px-6 md:px-10 text-[8px] md:text-[10px]">UPLOAD_IMAGE</HoloButton>
               </div>
               <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
            </div>
          )}

          {cameraStatus === 'CAMERA_DENIED' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 md:gap-8 text-tactical-alert bg-tactical-alert/5 z-50 p-6">
               <ShieldAlert size={60} className="md:w-20 md:h-20 animate-pulse" />
               <div className="text-center space-y-2 md:space-y-4 px-4 md:px-8">
                  <span className="text-sm md:text-[18px] font-black font-mono tracking-[0.4em] md:tracking-[0.6em] uppercase neon-text block">UPLINK_FAILURE</span>
                  <p className="text-[8px] md:text-[11px] text-tactical-dim uppercase max-w-md mx-auto leading-relaxed">
                    ERROR_CODE: PERMISSION_DENIED. Fallback to manual uplink required.
                  </p>
               </div>
               <HoloButton onClick={() => fileInputRef.current?.click()} variant="alert" className="text-[8px] md:text-[10px]">MANUAL_UPLOAD</HoloButton>
               <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
            </div>
          )}

          {(cameraStatus === 'CAMERA_READY' || cameraStatus === 'CAMERA_ACTIVE') && (
            <>
              <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover scale-x-[-1] ${cameraStatus === 'CAMERA_READY' ? 'opacity-0' : 'opacity-100'}`} />
              {isFlashing && <div className="absolute inset-0 bg-white z-[70] animate-in fade-in duration-75"></div>}
              <div className="absolute inset-0 pointer-events-none p-4 md:p-8 flex flex-col justify-between border-[10px] md:border-[20px] border-black/30">
                 <div className="flex justify-between">
                    <div className="w-8 h-8 md:w-12 md:h-12 border-t md:border-t-2 border-l md:border-l-2 border-tactical-accent shadow-[0_0_15px_#00ff41]"></div>
                    <div className="w-8 h-8 md:w-12 md:h-12 border-t md:border-t-2 border-r md:border-r-2 border-tactical-accent shadow-[0_0_15px_#00ff41]"></div>
                 </div>
                 <div 
                   className="absolute left-0 right-0 h-[1px] md:h-[2px] bg-tactical-accent/50 shadow-[0_0_20px_#00ff41] z-20" 
                   style={{ top: `${scanProgress}%` }}
                 ></div>
                 <div className="flex justify-between items-end">
                    <div className="w-8 h-8 md:w-12 md:h-12 border-b md:border-b-2 border-l md:border-l-2 border-tactical-accent shadow-[0_0_10px_rgba(0,255,65,0.3)]"></div>
                    <div className="w-8 h-8 md:w-12 md:h-12 border-b md:border-b-2 border-r md:border-r-2 border-tactical-accent shadow-[0_0_10px_rgba(0,255,65,0.3)]"></div>
                 </div>
                 <div className="absolute inset-0 flex items-center justify-center">
                    {scanMode === 'FACE' ? (
                      <div className="w-[60%] h-[70%] md:h-[80%] border border-tactical-accent/10 rounded-[5rem] md:rounded-[10rem] animate-pulse"></div>
                    ) : (
                      <div className="w-[40%] h-[80%] md:h-[90%] border border-tactical-accent/10 rounded-sm animate-pulse"></div>
                    )}
                 </div>
              </div>
              <div className="absolute bottom-6 md:bottom-10 left-0 right-0 flex flex-col items-center gap-4 md:gap-6 z-[80]">
                <div className="px-4 py-1 bg-black/80 border border-tactical-accent/30 text-tactical-accent font-mono text-[7px] md:text-[9px] uppercase tracking-[0.2em] md:tracking-[0.4em] animate-pulse backdrop-blur-md">
                   SENSORS_LOCK: POSITION_{scanMode}
                </div>
                <button 
                  onClick={handleSnap}
                  disabled={cameraStatus !== 'CAMERA_ACTIVE'}
                  className="group relative w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center transition-all active:scale-90 pointer-events-auto disabled:opacity-50"
                >
                   <div className="absolute inset-0 rounded-full border-2 border-tactical-accent shadow-[0_0_20px_rgba(0,255,65,0.4)] group-hover:bg-tactical-accent/10"></div>
                   <Camera size={24} className="md:w-7 md:h-7 text-tactical-accent" />
                </button>
              </div>
            </>
          )}
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
           <div className="bg-black/80 p-3 md:p-4 border border-tactical-border/50 font-mono flex flex-col gap-1">
              <span className="text-[7px] md:text-[8px] text-tactical-dim uppercase tracking-widest">Node</span>
              <span className="text-[8px] md:text-[10px] text-white font-bold uppercase truncate">{cameraStatus === 'CAMERA_ACTIVE' ? 'CMOS_PRIMARY' : 'IDLE'}</span>
           </div>
           <div className="bg-black/80 p-3 md:p-4 border border-tactical-border/50 font-mono flex flex-col gap-1 text-center">
              <span className="text-[7px] md:text-[8px] text-tactical-dim uppercase tracking-widest">Mode</span>
              <span className="text-[8px] md:text-[10px] text-tactical-accent font-bold uppercase">{scanMode}_ANALYSIS</span>
           </div>
           <div className="hidden md:flex bg-black/80 p-3 md:p-4 border border-tactical-border/50 font-mono flex flex-col gap-1 text-right">
              <span className="text-[7px] md:text-[8px] text-tactical-dim uppercase tracking-widest">Buffer</span>
              <span className="text-[8px] md:text-[10px] text-white font-bold uppercase">{stream ? 'LOCKED' : 'EMPTY'}</span>
           </div>
        </div>
      </div>
    </div>
  );
};

export const LogConsole: React.FC<{ logs: EngineLog[] }> = ({ logs }) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex-1 flex flex-col font-mono text-[7px] md:text-[9px] overflow-hidden">
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto custom-scrollbar space-y-1 pr-2"
      >
        {logs.map((log, i) => (
          <div key={i} className="flex gap-1 md:gap-2 text-tactical-accent/80 border-l border-tactical-accent/20 pl-2 animate-in fade-in slide-in-from-left-1 duration-300">
            <span className="opacity-40 shrink-0 hidden sm:inline">[{log.timestamp}]</span>
            <span className="text-blue-400 shrink-0 hidden sm:inline">{log.module.padEnd(8)}</span>
            <span className="text-white shrink-0 uppercase tracking-tighter truncate max-w-[80px] md:max-w-none">{log.event}</span>
            <span className="text-white/40 shrink-0">|</span>
            <span className="text-tactical-accent/90 truncate">{log.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const TimelineStrip: React.FC<{ 
  items: any[], 
  activeIndex: number, 
  onSelect: (i: number) => void 
}> = ({ items, activeIndex, onSelect }) => (
  <div className="flex gap-2 md:gap-4 overflow-x-auto custom-scrollbar py-2 md:py-4 px-2 bg-black/40 border-t border-tactical-border/30">
    {items.map((item, i) => (
      <button
        key={i}
        onClick={() => onSelect(i)}
        className={`shrink-0 flex flex-col gap-1 md:gap-2 p-2 md:p-3 border transition-all duration-300 min-w-[100px] md:min-w-[140px] text-left group ${
          activeIndex === i ? 'border-tactical-accent bg-tactical-accent/10 shadow-[0_0_15px_rgba(0,255,65,0.1)]' : 'border-tactical-border bg-black/40 opacity-40 hover:opacity-100'
        }`}
      >
        <div className="flex justify-between items-center text-[6px] md:text-[8px] font-black tracking-widest uppercase">
          <span className="text-tactical-dim font-mono">{new Date(item.timestamp).toLocaleDateString()}</span>
          <History size={7} className={`md:w-2.5 md:h-2.5 ${activeIndex === i ? 'text-tactical-accent' : 'text-tactical-dim'}`} />
        </div>
        <div className={`text-[7px] md:text-[9px] font-black uppercase truncate font-mono ${activeIndex === i ? 'text-white' : 'text-slate-500'}`}>
          CONF: {item.confidenceScore}%
        </div>
        <div className="text-[6px] md:text-[8px] opacity-40 truncate font-mono italic">{item.diagnosis || 'RECOVERY_PATH'}</div>
      </button>
    ))}
    {items.length === 0 && (
      <div className="flex items-center gap-2 md:gap-4 text-[7px] md:text-[10px] font-mono text-tactical-dim uppercase tracking-[0.1em] md:tracking-[0.4em] py-2 md:py-4 px-4 w-full justify-center">
        <Clock size={10} className="md:w-3.5 md:h-3.5 animate-pulse" /> NO_HISTORICAL_RECORDS_LOCATED
      </div>
    )}
  </div>
);

export const FactorMeter: React.FC<{ label: string; value: number; weight: number }> = ({ label, value, weight }) => (
  <div className="space-y-1.5 md:space-y-2 group/meter">
    <div className="flex justify-between items-end">
      <span className="text-[7px] md:text-[9px] font-black uppercase tracking-widest text-tactical-dim font-mono truncate mr-2">{label}</span>
      <span className="text-[8px] md:text-[10px] font-mono text-blue-400 font-bold">{weight.toFixed(1)}x</span>
    </div>
    <div className="h-1.5 md:h-2 w-full bg-white/5 border border-white/10 relative flex gap-0.5 p-0.5">
      {[...Array(10)].map((_, i) => (
        <div 
          key={i} 
          className={`flex-1 transition-all duration-[1000ms] ${
            i < Math.round((value / 100) * 10) ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'bg-white/5'
          }`}
          style={{ transitionDelay: `${i * 15}ms` }}
        />
      ))}
    </div>
  </div>
);

export const SegmentedBar: React.FC<{ 
  value: number; 
  max?: number; 
  segments?: number;
  color?: string;
  label?: string;
}> = ({ value, max = 100, segments = 15, color = "bg-tactical-accent", label }) => {
  const filledSegments = Math.round((value / max) * segments);
  return (
    <div className="space-y-1.5 md:space-y-2">
      <div className="flex justify-between text-[7px] md:text-[9px] uppercase font-black text-tactical-dim tracking-widest">
        <span className="truncate mr-2">{label}</span>
        <span className="text-tactical-accent font-mono neon-text shrink-0">[{value}%]</span>
      </div>
      <div className="flex gap-0.5 md:gap-1 h-1 md:h-1.5">
        {[...Array(segments)].map((_, i) => (
          <div 
            key={i} 
            className={`flex-1 transition-all duration-500 ${
              i < filledSegments ? `${color} shadow-[0_0_8px_rgba(0,255,65,0.4)]` : 'bg-white/5'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export const HoloButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'alert' }> = ({ 
  children, 
  variant = 'primary', 
  className = "", 
  ...props 
}) => {
  const variants = {
    primary: "border-tactical-accent/40 text-tactical-accent hover:border-tactical-accent hover:bg-tactical-accent/10 hover:shadow-[0_0_20px_rgba(0,255,65,0.2)]",
    secondary: "border-tactical-border text-tactical-dim hover:border-white hover:text-white hover:bg-white/5",
    alert: "border-tactical-alert/40 text-tactical-alert hover:border-tactical-alert hover:bg-tactical-alert/10"
  };

  return (
    <button 
      className={`relative px-4 md:px-6 py-2.5 md:py-3 text-[8px] md:text-[10px] font-black uppercase tracking-[0.1em] md:tracking-[0.25em] border transition-all duration-300 flex items-center justify-center gap-2 md:gap-3 font-mono disabled:opacity-20 disabled:cursor-not-allowed ${variants[variant]} ${className}`} 
      {...props}
    >
      {children}
    </button>
  );
};

export const Badge: React.FC<{ status: 'Optimal' | 'Monitor' | 'Critical' }> = ({ status }) => {
  const colors = {
    Optimal: "text-tactical-accent border-tactical-accent/30 bg-tactical-accent/5",
    Monitor: "text-tactical-warning border-tactical-warning/30 bg-tactical-warning/5",
    Critical: "text-tactical-alert border-tactical-alert/30 bg-tactical-alert/5"
  };
  return (
    <span className={`px-2 py-0.5 text-[7px] md:text-[8px] uppercase font-bold tracking-widest border font-mono ${colors[status]}`}>
      {status}
    </span>
  );
};

export const ScannerFrame: React.FC<{ children: React.ReactNode; status?: 'IDLE' | 'SCANNING' | 'GRANTED' }> = ({ children, status = 'IDLE' }) => {
  const borderColor = status === 'GRANTED' ? 'border-tactical-accent' : status === 'SCANNING' ? 'border-tactical-accent/50' : 'border-tactical-border';
  return (
    <div className={`relative p-1 border ${borderColor} transition-all duration-700 bg-black`}>
      <div className="absolute top-0 left-0 w-3 h-3 md:w-6 md:h-6 border-t border-l border-tactical-accent shadow-[0_0_10px_rgba(0,255,65,0.3)]"></div>
      <div className="absolute bottom-0 right-0 w-3 h-3 md:w-6 md:h-6 border-b border-r border-tactical-accent shadow-[0_0_10px_rgba(0,255,65,0.3)]"></div>
      {status === 'SCANNING' && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
           <div className="w-full h-[1px] bg-tactical-accent/60 absolute top-0 animate-loading blur-[1px]"></div>
        </div>
      )}
      {children}
    </div>
  );
};

export const TacticalTerminal: React.FC<{
  history: ChatMessage[];
  onSendMessage: (text: string) => void;
  isTyping?: boolean;
  onClose: () => void;
  progress?: number;
  status?: string;
  onRestart?: () => void;
  onRetakePhoto?: () => void;
  apiStatus?: 'OPERATIONAL' | 'DEGRADED' | 'CRITICAL';
}> = ({ history, onSendMessage, isTyping, onClose, progress = 0, status, onRestart, onRetakePhoto, apiStatus = 'OPERATIONAL' }) => {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, isTyping]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isTyping) {
      onSendMessage(input);
      setInput("");
    }
  };

  return (
    <div className="fixed inset-0 z-[102] bg-black/98 flex items-center justify-center p-2 md:p-4 backdrop-blur-sm">
       <div className="w-full max-w-4xl h-[90vh] md:h-[80vh] border border-tactical-border bg-tactical-panel shadow-[0_0_50px_rgba(0,0,0,1)] flex flex-col relative overflow-hidden neon-border animate-in zoom-in duration-300">
          <div className="bg-black/80 p-3 md:p-4 md:px-6 border-b border-tactical-border flex justify-between items-center">
             <div className="flex items-center gap-2 md:gap-4 text-tactical-accent font-mono text-[9px] md:text-[11px] font-bold tracking-[0.2em] md:tracking-[0.4em] neon-text">
                <TerminalIcon size={12} className="md:w-3.5 md:h-3.5" />
                <span className="truncate max-w-[150px] md:max-w-none">UPLINK_PROBE // {progress}%</span>
             </div>
             {status && (
               <div className="px-3 py-1 bg-tactical-accent/10 border border-tactical-accent/50 text-tactical-accent text-[8px] md:text-[10px] font-black uppercase tracking-widest animate-pulse font-mono">
                 {status}
               </div>
             )}
             <div className="flex items-center gap-3 md:gap-6">
                <div className="hidden sm:flex flex-col items-end gap-1">
                  <div className="text-[8px] text-tactical-dim uppercase tracking-widest font-mono">COMPLETION</div>
                  <div className="w-20 md:w-32 h-1 bg-white/5 overflow-hidden">
                    <div className="h-full bg-tactical-accent transition-all duration-500 shadow-[0_0_10px_#00ff41]" style={{ width: `${progress}%` }} />
                  </div>
                </div>
                <div className="flex items-center gap-2 md:gap-3">
                  <div className={`px-2 py-1 border text-[7px] md:text-[8px] font-black uppercase tracking-widest font-mono ${
                    apiStatus === 'OPERATIONAL' ? 'bg-green-500/10 border-green-500/50 text-green-400' :
                    apiStatus === 'DEGRADED' ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400' :
                    'bg-red-500/10 border-red-500/50 text-red-400'
                  }`}>
                    API_{apiStatus}
                  </div>
                  {onRetakePhoto && (
                    <button onClick={onRetakePhoto} className="text-tactical-dim hover:text-tactical-accent transition-colors p-1" title="Retake Photo"><Camera size={14} className="md:w-3.5 md:h-3.5" /></button>
                  )}
                  {onRestart && (
                    <button onClick={onRestart} className="text-tactical-dim hover:text-tactical-accent transition-colors p-1" title="Restart Interrogation"><RefreshCw size={14} className="md:w-3.5 md:h-3.5" /></button>
                  )}
                  <button onClick={onClose} className="text-tactical-dim hover:text-white transition-colors p-1"><X size={16} className="md:w-4.5 md:h-4.5" /></button>
                </div>
             </div>
          </div>

          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 md:p-10 space-y-4 md:space-y-8 font-mono text-[11px] md:text-[13px] custom-scrollbar" 
          >
             {history.map((msg) => (
                <div key={msg.id} className={`flex ${msg.sender === 'USER' ? 'justify-end' : 'justify-start'}`}>
                   <div className={`max-w-[90%] md:max-w-[85%] p-3 md:p-5 border ${
                      msg.sender === 'USER' 
                        ? 'bg-tactical-accent/5 border-tactical-accent/30 text-tactical-accent shadow-[0_0_15px_rgba(0,255,65,0.05)]' 
                        : 'bg-white/5 border-white/10 text-white/80'
                   } animate-in fade-in slide-in-from-bottom-1`}>
                      <div className="text-[7px] md:text-[9px] uppercase tracking-widest mb-2 md:mb-3 opacity-30 flex justify-between gap-4">
                         <span>{msg.sender === 'USER' ? 'BIO_TRANSIT' : 'COMMAND_PROC'}</span>
                         <span className="hidden sm:inline">{new Date(msg.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="leading-relaxed tracking-wide text-[10px] md:text-sm">
                         {msg.sender === 'SYSTEM' && <span className="text-tactical-accent mr-2 font-bold">{'>'}</span>}
                         {msg.text}
                      </div>
                   </div>
                </div>
             ))}
             {isTyping && (
                <div className="flex justify-start animate-in fade-in slide-in-from-left-2">
                   <div className="bg-tactical-accent/5 border border-tactical-accent/20 text-tactical-accent p-3 md:p-4 flex items-center gap-2 md:gap-4 italic shadow-[0_0_15px_rgba(0,255,65,0.05)]">
                      <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-tactical-accent animate-ping"></div>
                      <span className="text-[8px] md:text-[10px] font-black tracking-[0.2em] md:tracking-[0.5em] uppercase">Processing...</span>
                   </div>
                </div>
             )}
          </div>

          <form onSubmit={handleSubmit} className="p-4 md:p-8 bg-black/60 border-t border-tactical-border">
             <div className="flex flex-col sm:flex-row gap-4 md:gap-6">
                <div className="relative flex-1">
                   <div className="absolute left-0 top-1/2 -translate-y-1/2 text-tactical-accent opacity-50 text-[10px] md:text-sm">{'>'}</div>
                   <input 
                      type="text" 
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      disabled={isTyping}
                      placeholder={isTyping ? "WAITING..." : "QUERY..."}
                      className="w-full bg-transparent border-b border-tactical-border focus:border-tactical-accent text-tactical-accent font-mono p-2 md:p-3 pl-5 md:pl-6 focus:outline-none transition-all text-xs md:text-sm uppercase tracking-widest placeholder:opacity-10"
                      autoFocus
                   />
                </div>
                <button 
                  type="submit" 
                  disabled={!input.trim() || isTyping}
                  className="bg-tactical-accent text-black px-6 md:px-10 py-2.5 md:py-3 font-display font-black tracking-widest hover:bg-white transition-all text-[9px] md:text-[11px] shadow-[0_0_15px_rgba(0,255,65,0.2)]"
                >
                   TRANSMIT
                </button>
             </div>
          </form>
       </div>
    </div>
  );
};
