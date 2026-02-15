
import React, { useState } from 'react';
import { ZoneStatus, ImageSignal } from '../types.ts';

interface ZoneMapProps {
  zones: ZoneStatus[];
  mode: 'FACE' | 'BODY' | 'BOTH';
  onZoneClick?: (zoneName: string) => void;
  selectedZone?: string | null;
  detectedSignals?: ImageSignal[];
}

export const ZoneMap: React.FC<ZoneMapProps> = ({ zones, mode, onZoneClick, selectedZone, detectedSignals = [] }) => {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  const getStatusData = (name: string) => {
    return zones.find(z => z.name.toLowerCase().includes(name.toLowerCase()));
  };

  const getStatusColor = (name: string) => {
    const data = getStatusData(name);
    if (!data) {
      if (detectedSignals.some(s => s.type.toLowerCase().includes(name.toLowerCase()))) {
        return '#ff0033'; 
      }
      return '#222222';
    }

    if (data.status === 'Optimal') return '#00ff41'; // Forensic Green

    // Severity-Based Logic (Higher Value = Healthier)
    // 0-40: Critical (Deep Red)
    // 41-60: Alert (Red)
    // 61-75: Monitor (Orange)
    // 76-89: Warning (Yellow)
    const val = data.value;
    
    if (val < 40) return '#8b0000'; // DEEP_CRITICAL_RED
    if (val < 60) return '#ff0000'; // ALERT_RED
    if (val < 75) return '#ff8800'; // MONITOR_ORANGE
    return '#ffee00'; // WARNING_YELLOW
  };

  const Path = ({ d, name, secondaryName }: { d: string, name: string, secondaryName?: string }) => {
    const data = getStatusData(name);
    const color = getStatusColor(name);
    const isSelected = selectedZone === name || (secondaryName && selectedZone === secondaryName);
    const isHovered = hoveredZone === name || (secondaryName && hoveredZone === secondaryName);

    return (
      <path 
        d={d}
        fill={color}
        fillOpacity={isSelected ? 0.95 : isHovered ? 0.8 : 0.6}
        stroke={isSelected || isHovered ? '#00ff41' : color === '#333333' ? '#444444' : color}
        strokeWidth={isSelected ? 3 : isHovered ? 2 : 1.5}
        className="cursor-pointer transition-all duration-300"
        style={{
          filter: isSelected 
            ? 'drop-shadow(0 0 15px rgba(0, 255, 65, 0.9))' 
            : data && data.status !== 'Optimal' 
              ? `drop-shadow(0 0 8px ${color})`
              : 'none',
          strokeDasharray: isHovered && !isSelected ? '4,2' : 'none'
        }}
        onMouseEnter={() => setHoveredZone(name)}
        onMouseLeave={() => setHoveredZone(null)}
        onClick={(e) => {
          e.stopPropagation();
          onZoneClick && onZoneClick(name);
        }}
      />
    );
  };

  const renderFace = (tx = 0, ty = 0, s = 1) => (
    <g transform={`translate(${tx}, ${ty}) scale(${s}) translate(-100, -110)`}>
      {/* Base Silhouette */}
      <path d="M100,220 Q40,220 40,120 Q40,10 100,10 Q160,10 160,120 Q160,220 100,220" fill="#0a0a0a" stroke="#00ff41" strokeWidth="0.5" strokeOpacity="0.2" />
      <Path d="M45,15 Q100,-15 155,15 L155,50 Q100,60 45,50 Z" name="Forehead" />
      <Path d="M88,50 L112,50 L120,130 Q100,145 80,130 Z" name="T-Zone" />
      <Path d="M48,57 Q65,52 78,67 L72,85 Q55,95 48,75 Z" name="Eyes" />
      <Path d="M152,57 Q135,52 122,67 L128,85 Q145,95 152,75 Z" name="Eyes" />
      <Path d="M52,82 Q65,80 75,85 L72,95 Q60,98 52,90 Z" name="Under-Eyes" />
      <Path d="M148,82 Q135,80 125,85 L128,95 Q140,98 148,90 Z" name="Under-Eyes" />
      <Path d="M42,57 Q65,52 82,100 L75,165 Q45,155 42,57 Z" name="Cheeks" />
      <Path d="M158,57 Q135,52 118,100 L125,165 Q155,155 158,57 Z" name="Cheeks" />
      <Path d="M75,170 Q100,190 125,170 L118,200 Q100,210 82,200 Z" name="Jaw" />
    </g>
  );

  const renderBody = (tx = 0, ty = 0, s = 1) => (
    <g transform={`translate(${tx}, ${ty}) scale(${s}) translate(-110, -115)`}>
      {/* Base Silhouette */}
      <path d="M50,40 L150,40 L165,120 L145,230 L55,230 L35,120 Z" fill="#0a0a0a" stroke="#00ff41" strokeWidth="0.5" strokeOpacity="0.2" />
      <Path d="M90,10 L110,10 L107,40 L93,40 Z" name="Neck" />
      <Path d="M60,45 L140,45 L145,115 L55,115 Z" name="Chest" />
      <Path d="M10,50 L50,45 L45,110 L5,100 Z" name="Arms" />
      <Path d="M150,45 L190,50 L195,100 L155,110 Z" name="Arms" />
      <Path d="M55,115 L98,115 L95,215 L50,215 Z" name="Legs" />
      <Path d="M102,115 L145,115 L150,215 L105,215 Z" name="Legs" />
      
      {/* Back View (Pushed further right and down to avoid header overlap) */}
      <g transform="translate(250, 60) scale(0.6)">
        <text x="50" y="-15" textAnchor="middle" fill="#00ff41" className="text-[14px] font-mono font-black" fillOpacity="0.6">POSTERIOR</text>
        <path d="M0,0 L100,0 L115,120 L85,240 L15,240 L-15,120 Z" fill="#0a0a0a" stroke="#00ff41" strokeOpacity="0.2" />
        <Path d="M0,0 L100,0 L110,80 L-10,80 Z" name="Back" />
        <Path d="M0,80 L100,80 L110,160 L-10,160 Z" name="Back" />
      </g>
    </g>
  );

  const hoveredData = hoveredZone ? getStatusData(hoveredZone) : null;

  return (
    <div className="relative w-full h-full flex items-center justify-center p-4 min-h-[450px]">
      <div className="absolute inset-x-0 h-1 bg-tactical-accent/30 animate-scan-beam pointer-events-none blur-[2px] z-10"></div>
      
      {/* Background Grid for better depth perception */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #00ff41 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>

      <svg viewBox="0 0 450 350" className="w-full h-full max-h-[550px] drop-shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-visible">
        {/* Subtle glow behind the entire map */}
        <defs>
          <radialGradient id="mapGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00ff41" stopOpacity="0.05" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="160" r="150" fill="url(#mapGlow)" pointerEvents="none" />

        {mode === 'FACE' && renderFace(150, 40, 1.4)}
        {mode === 'BODY' && renderBody(100, 40, 1.0)}
        {mode === 'BOTH' && (
          <>
            {renderFace(20, 40, 1.1)}
            {renderBody(180, 40, 1.1)}
          </>
        )}
      </svg>
      <div className="absolute top-0 left-0 flex flex-col gap-3 pointer-events-none font-mono">
        <div className="flex items-center gap-3 bg-black/90 px-4 py-2 border-l-2 border-tactical-accent shadow-2xl">
           <div className="w-2 h-2 bg-tactical-accent rounded-full animate-pulse shadow-[0_0_8px_#00ff41]"></div>
           <span className="text-[9px] text-tactical-accent font-black tracking-[0.4em] uppercase neon-text">MAP_SYNC: {mode}</span>
        </div>
        {hoveredZone && (
          <div className="animate-in slide-in-from-left-4 duration-300">
            <div className="text-[10px] text-white bg-black/95 border-l-2 border-tactical-accent px-4 py-2 mb-2 tracking-widest font-black shadow-lg">
              PROBE_LOCKED: {hoveredZone.toUpperCase()}
            </div>
            {hoveredData && (
              <div className="bg-black/95 border-l-2 border-white/20 px-4 py-2.5 space-y-2 shadow-xl backdrop-blur-md">
                <div className="flex justify-between gap-6 text-[9px] font-black tracking-widest text-tactical-dim uppercase">
                  <span>HEALTH_IDX</span>
                  <span className={hoveredData.value < 50 ? 'text-tactical-alert' : 'text-tactical-accent'}>{hoveredData.value}%</span>
                </div>
                <div className="w-40 h-1 bg-white/10 overflow-hidden border border-white/5">
                  <div className={`h-full transition-all duration-1000 ${hoveredData.value < 50 ? 'bg-tactical-alert' : 'bg-tactical-accent'}`} style={{ width: `${hoveredData.value}%` }} />
                </div>
                <div className="text-[8px] text-tactical-dim max-w-[140px] leading-relaxed uppercase font-bold italic tracking-tighter">{hoveredData.notes}</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
