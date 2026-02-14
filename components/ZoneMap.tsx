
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
    if (data) {
      if (data.status === 'Critical') return '#ff0033'; 
      if (data.status === 'Monitor') return '#ffcc00';  
      return '#00ff41'; 
    }
    if (detectedSignals.some(s => s.type.toLowerCase().includes(name.toLowerCase()))) {
      return '#00ff41';
    }
    return '#222222'; 
  };

  const Path = ({ d, name }: { d: string, name: string }) => {
    const color = getStatusColor(name);
    const isSelected = selectedZone === name;
    const isHovered = hoveredZone === name;

    return (
      <path 
        d={d}
        fill={color}
        fillOpacity={isSelected ? 0.85 : isHovered ? 0.6 : 0.25}
        stroke={isSelected || isHovered ? '#00ff41' : '#444444'}
        strokeWidth={isSelected ? 3 : isHovered ? 2 : 1}
        className="cursor-pointer transition-all duration-300"
        style={{
          filter: isSelected 
            ? 'drop-shadow(0 0 12px rgba(0, 255, 65, 0.8))' 
            : isHovered 
              ? 'drop-shadow(0 0 6px rgba(0, 255, 65, 0.4))' 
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
    <g transform={`translate(${tx}, ${ty}) scale(${s})`}>
      <Path d="M45,15 Q100,-15 155,15 L155,50 Q100,60 45,50 Z" name="Forehead" />
      <Path d="M88,50 L112,50 L120,130 Q100,145 80,130 Z" name="T-Zone" />
      <Path d="M48,57 Q65,52 78,67 L72,85 Q55,95 48,75 Z" name="Eyes" />
      <Path d="M152,57 Q135,52 122,67 L128,85 Q145,95 152,75 Z" name="Eyes" />
      <Path d="M42,57 Q65,52 82,100 L75,165 Q45,155 42,57 Z" name="Cheeks" />
      <Path d="M158,57 Q135,52 118,100 L125,165 Q155,155 158,57 Z" name="Cheeks" />
      <Path d="M75,170 Q100,190 125,170 L118,200 Q100,210 82,200 Z" name="Jaw" />
    </g>
  );

  const renderBody = (tx = 0, ty = 0, s = 1) => (
    <g transform={`translate(${tx}, ${ty}) scale(${s})`}>
      <Path d="M90,5 L110,5 L105,35 L95,35 Z" name="Neck" />
      <Path d="M60,35 L140,35 L145,115 L55,115 Z" name="Chest" />
      <Path d="M10,40 L50,35 L45,110 L5,100 Z" name="Arms" />
      <Path d="M150,35 L190,40 L195,100 L155,110 Z" name="Arms" />
      <Path d="M55,115 L98,115 L95,215 L50,215 Z" name="Legs" />
      <Path d="M102,115 L145,115 L150,215 L105,215 Z" name="Legs" />
    </g>
  );

  const hoveredData = hoveredZone ? getStatusData(hoveredZone) : null;

  return (
    <div className="relative w-full h-full flex items-center justify-center p-4 min-h-[450px]">
      <div className="absolute inset-x-0 h-1 bg-tactical-accent/30 animate-scan-beam pointer-events-none blur-[2px] z-10"></div>
      <svg viewBox="0 0 400 320" className="w-full h-full max-h-[550px] drop-shadow-[0_0_30px_rgba(0,0,0,0.8)] overflow-visible">
        {mode === 'FACE' && renderFace(100, 10, 1.4)}
        {mode === 'BODY' && renderBody(100, 20, 1.3)}
        {mode === 'BOTH' && (
          <>
            {renderFace(0, 30, 1.1)}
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
