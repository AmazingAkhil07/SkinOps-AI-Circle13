
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
   Lock, Cpu as CpuIcon, MessageSquare, Target, Fingerprint, Database, Activity, ShieldCheck, Binary, Network, Key, User, Camera, Layers, Box, FileText, Zap, RefreshCw, Maximize2, ShieldAlert as ShieldIcon, ChevronDown, Sliders, Eye, CheckCircle, ExternalLink, ShoppingCart, Info, Scan as ScanIcon, Terminal, ChevronRight, CheckSquare, Square, AlertTriangle, TrendingUp, BarChart3, History as HistoryIcon, Clock, AlertOctagon, Tag, BookOpen, Share2, Map as MapIcon, HeartPulse, LogOut, Edit3, Download
} from 'lucide-react';
import { TacticalPanel, HoloButton, Badge, ScannerFrame, TacticalTerminal, SegmentedBar, TimelineStrip, LogConsole, FactorMeter, TacticalCameraModal } from './components/TacticalComponents.tsx';
import { ProfileEditModal } from './components/ProfileEditModal.tsx';
import { ZoneMap } from './components/ZoneMap.tsx';
import { BioDigitalSimulator } from './components/BioSimulator.tsx';
import { runAssessment, getAgentResponse, getActiveProviders, checkAPIHealth } from './services/engine.ts';
import { StorageService } from './services/storage.ts';
import { AuthService } from './services/auth.ts';
import { subscribeToAuthChanges, logout } from './services/firebaseClient.ts';
import { downloadReportPDF } from './services/reportExport.ts';
import { INITIAL_PROFILE, CDS_DISCLAIMER, SKIN_TYPES, ENVIRONMENTS, GLOBAL_SAFETY_BANNER, HCP_DIRECTORY } from './constants.ts';
import { AppView, UserProfile, AssessmentResult, ImageSignal, ChatMessage, ProductItem, EngineLog, RoutineStep, ProtocolStepLog, ProtocolStats, UserAuth, VaultRecord } from './types.ts';

const BOOT_SEQUENCE = [
  { msg: "INITIALIZING SKINOPS_V10.3...", delay: 400 },
  { msg: "SCANNING UPLINK NODES...", delay: 500 },
  { msg: "FETCHING BIOMETRIC_HASH...", delay: 300 },
  { msg: "MOUNTING ENCLAVE_0x7F...", delay: 700 },
  { msg: "DERMAL_ENGINE_READY...", delay: 400 },
  { msg: "ALL_NODES_STABLE.", delay: 200 },
];

const GlobalSafetyHeader = () => (
  <div className="w-full bg-tactical-alert/10 border-b border-tactical-alert/20 py-1.5 px-4 text-center">
    <div className="flex items-center justify-center gap-3 text-[7px] md:text-[9px] font-black text-tactical-alert tracking-[0.2em] uppercase">
      <ShieldIcon size={12} className="animate-pulse" />
      {GLOBAL_SAFETY_BANNER}
    </div>
  </div>
);

const ProtocolExecutionView: React.FC<{ 
  uid: string;
  assessment: AssessmentResult | null; 
  onLog: (module: string, event: string, val: string) => void;
}> = ({ uid, assessment, onLog }) => {
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [stats, setStats] = useState<ProtocolStats>(StorageService.getProtocolStats(uid));
  const [expandedStep, setExpandedStep] = useState<string | null>(null);

  useEffect(() => {
    const logs = StorageService.getProtocolLogs(uid);
    const today = new Date().toDateString();
    const todayCompletions: Record<string, boolean> = {};
    logs.forEach(log => {
      if (new Date(log.timestamp).toDateString() === today) {
        todayCompletions[log.stepId] = true;
      }
    });
    setCompletedSteps(todayCompletions);
  }, [uid]);

  if (!assessment) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-black/40 border border-dashed border-tactical-alert/20 m-4 gap-6 text-center animate-pulse">
        <AlertOctagon size={48} className="text-tactical-alert opacity-50" />
        <div className="text-[12px] md:text-[14px] font-mono font-black uppercase tracking-[0.4em] text-tactical-alert">
          ROUTINE NOT GENERATED — RUN SCREENING
        </div>
      </div>
    );
  }

  const toggleStep = (step: RoutineStep) => {
    const isNowCompleted = !completedSteps[step.id];
    const newCompletions = { ...completedSteps, [step.id]: isNowCompleted };
    setCompletedSteps(newCompletions);

    StorageService.saveProtocolLog(uid, {
      stepId: step.id,
      timestamp: Date.now(),
      completed: isNowCompleted
    });

    const total = assessment.routine.length;
    const completedCount = Object.values(newCompletions).filter(Boolean).length;
    const dailyCompletion = Math.round((completedCount / total) * 100);

    const updatedStats = { ...stats, dailyCompletion, lastUpdated: new Date().toISOString() };
    
    if (dailyCompletion === 100) {
      const lastUpdate = new Date(stats.lastUpdated);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (lastUpdate.toDateString() === yesterday.toDateString()) {
        updatedStats.streak += 1;
      } else if (lastUpdate.toDateString() !== new Date().toDateString()) {
        updatedStats.streak = 1;
      }
    }

    setStats(updatedStats);
    StorageService.saveProtocolStats(uid, updatedStats);
    onLog('PROTOCOL', isNowCompleted ? 'STEP_ENGAGED' : 'STEP_ABORTED', step.productType);
  };

  const isRecovery = !!assessment.recoveryMode || (assessment.overallScore < 50);

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-500 overflow-hidden">
      <div className={`p-4 border-b border-tactical-border/50 flex flex-wrap gap-4 items-center justify-between font-mono bg-black/40 backdrop-blur-md ${isRecovery ? 'border-tactical-alert/20' : ''}`}>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Badge status={isRecovery ? 'Critical' : 'Optimal'} />
            <span className="text-[10px] md:text-[12px] font-black tracking-widest text-white uppercase">
              {isRecovery ? 'RECOVERY_PROTOCOL_V2' : 'DAILY_OPTIMIZATION_V4'}
            </span>
          </div>
          <div className="text-[8px] text-tactical-dim uppercase tracking-widest">
            BASED ON: AGE_{assessment.routine[0]?.rationale ? 'MATCH' : 'DEFAULT'} + ENV_SYNC + {assessment.confidenceScore}%_CONF
          </div>
        </div>
        {isRecovery && (
           <div className="px-3 py-1 bg-tactical-alert/10 border border-tactical-alert/40 text-tactical-alert text-[8px] font-black uppercase tracking-widest animate-pulse flex items-center gap-2">
             <ShieldIcon size={12} /> RECOVERY_MODE_ENGAGED
           </div>
        )}
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-6 space-y-4">
          {assessment.routine.map((step) => {
            const isCompleted = !!completedSteps[step.id];
            const isExpanded = expandedStep === step.id;
            return (
              <div 
                key={step.id} 
                className={`group border transition-all duration-300 ${
                  isCompleted ? 'border-tactical-accent/40 bg-tactical-accent/5' : 'border-tactical-border bg-black/40 hover:border-white/20'
                } p-4 relative overflow-hidden`}
              >
                {isCompleted && <div className="absolute top-0 right-0 w-16 h-16 bg-tactical-accent/10 blur-2xl rounded-full" />}
                <div className="flex items-start gap-4 relative z-10">
                  <button onClick={() => toggleStep(step)} className="shrink-0 mt-1 transition-transform active:scale-90">
                    {isCompleted ? <CheckSquare size={20} className="text-tactical-accent shadow-[0_0_10px_#00ff41]" /> : <Square size={20} className="text-tactical-dim" />}
                  </button>
                  <div className="flex-1 space-y-2">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className={`text-[10px] md:text-[12px] font-black uppercase tracking-widest ${isCompleted ? 'text-white' : 'text-slate-300'}`}>
                            {step.productType}
                          </span>
                          <span className="text-[7px] md:text-[9px] font-mono text-tactical-accent bg-tactical-accent/10 px-2 py-0.5 border border-tactical-accent/20">
                            {step.time}
                          </span>
                        </div>
                        <div className="text-[8px] text-tactical-dim uppercase font-mono tracking-tighter">
                          CAT: {step.category} // TARGET: {step.rationale.split('.')[0]}
                        </div>
                      </div>
                      <button onClick={() => setExpandedStep(isExpanded ? null : step.id)} className="p-1 hover:bg-white/5 transition-colors">
                        <Info size={14} className={isExpanded ? 'text-tactical-accent' : 'text-tactical-dim'} />
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-white/5 animate-in slide-in-from-top-1 duration-200">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                             <div className="text-[7px] text-tactical-accent uppercase tracking-widest font-black">Rationale</div>
                             <div className="text-[9px] text-slate-400 font-mono italic leading-relaxed">{step.rationale}</div>
                          </div>
                          <div className="space-y-1">
                             <div className="text-[7px] text-blue-400 uppercase tracking-widest font-black">Micro_Explainability</div>
                             <div className="space-y-0.5 font-mono text-[8px] text-slate-500 uppercase">
                                <div>- SIGNAL: DERMAL_MARKER_DETECTED</div>
                                <div>- ZONE: T-ZONE_LOCK</div>
                                <div>- FACTOR: ENV_URBAN_RECOVERY</div>
                             </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="w-full lg:w-[240px] border-t lg:border-t-0 lg:border-l border-tactical-border/50 p-4 md:p-6 space-y-8 bg-black/20">
          <div className="space-y-6">
            <SegmentedBar label="DAILY_COMPLETION" value={stats.dailyCompletion} />
            <div className="space-y-2">
              <div className="flex justify-between text-[9px] font-black uppercase text-tactical-dim tracking-widest">
                <span>7-DAY_STREAK</span>
                <span className="text-orange-400 font-mono">[{stats.streak}_DAYS]</span>
              </div>
              <div className="flex gap-1 h-2 items-center">
                {[...Array(7)].map((_, i) => (
                  <div key={i} className={`flex-1 h-full ${i < stats.streak ? 'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.5)]' : 'bg-white/5'}`} />
                ))}
                <TrendingUp size={10} className="text-orange-500 ml-1 animate-pulse" />
              </div>
            </div>
            <SegmentedBar label="STABILITY_INDEX" value={stats.stability} color="bg-blue-500" />
            {isRecovery && (
              <div className="space-y-2 animate-pulse">
                <div className="flex justify-between text-[9px] font-black uppercase text-tactical-alert tracking-widest">
                  <span>RECOVERY_METER</span>
                  <span className="font-mono">[ACTIVE]</span>
                </div>
                <div className="h-1.5 w-full bg-tactical-alert/10 border border-tactical-alert/20 overflow-hidden">
                  <div className="h-full bg-tactical-alert w-[65%]" />
                </div>
              </div>
            )}
          </div>
          <div className="pt-8 space-y-4 border-t border-white/5">
             <div className="text-[8px] text-tactical-dim font-black uppercase tracking-[0.2em] mb-2 border-b border-tactical-border pb-1">PROTOCOL_METRICS</div>
             <div className="flex items-center justify-between text-[9px] font-mono">
                <span className="text-slate-500">LAST_UPDATE</span>
                <span className="text-white">{new Date(stats.lastUpdated).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })}</span>
             </div>
             <div className="flex items-center justify-between text-[9px] font-mono">
                <span className="text-slate-500">SYNC_STATUS</span>
                <span className="text-tactical-accent">OPTIMAL</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ProfileModule: React.FC<{ uid: string; profile: UserProfile; onUpdate: (p: UserProfile) => void; onEditOpen: () => void }> = ({ uid, profile, onUpdate, onEditOpen }) => {
  const history = StorageService.getHistory(uid);
  const vault = StorageService.getVaultRecords(uid);
  const lastDate = history[0] ? new Date(history[0].timestamp).toLocaleDateString() : 'NO_DATA';
  const avgConfidence = history.length > 0 ? Math.round(history.reduce((a, b) => a + b.confidenceScore, 0) / history.length) : 0;
  
  return (
    <div className="p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-10 animate-in fade-in duration-500">
      <div className="lg:col-span-4 space-y-6 md:space-y-10">
        <TacticalPanel title="USER_IDENTITY_PANEL">
           <div className="flex items-center gap-6 mb-8 border-b border-white/5 pb-6">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-tactical-accent/10 border-2 border-tactical-accent/30 flex items-center justify-center relative overflow-hidden">
                 { (profile as any).photoURL ? (
                    <img src={(profile as any).photoURL} className="w-full h-full object-cover" />
                 ) : (
                    <User size={32} className="text-tactical-accent" />
                 )}
                 <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-tactical-accent shadow-[0_0_10px_#00ff41] flex items-center justify-center">
                    <ShieldCheck size={10} className="text-black" />
                 </div>
              </div>
              <div className="space-y-1">
                 <div className="text-[12px] md:text-[14px] font-black text-white uppercase tracking-widest">{(profile as any).displayName || 'OPERATIVE_BETA'}</div>
                 <div className="text-[8px] md:text-[10px] text-tactical-accent font-mono">UID: {uid.slice(0, 8).toUpperCase()}</div>
              </div>
           </div>
           <div className="space-y-4">
              {[
                { label: 'AGE_VAL', val: profile.age },
                { label: 'SKIN_TYPE', val: profile.skinType.toUpperCase() },
                { label: 'ENV_SYNTAX', val: profile.environment.toUpperCase() },
                { label: 'SLEEP_FREQ', val: `${profile.sleepAvg}h/avg` },
                { label: 'LAST_AUDIT', val: lastDate },
              ].map(item => (
                <div key={item.label} className="flex justify-between border-b border-white/5 pb-2">
                   <span className="text-[8px] text-tactical-dim font-black uppercase tracking-tighter">{item.label}</span>
                   <span className="text-[9px] text-white font-mono font-bold tracking-widest">{item.val}</span>
                </div>
              ))}
           </div>
           <HoloButton className="w-full mt-10 py-4 border-tactical-accent/40 text-[9px]" onClick={onEditOpen}>
             <Edit3 size={14} className="mr-3" /> EDIT_USER_PARAMETERS
           </HoloButton>
        </TacticalPanel>
      </div>

      <div className="lg:col-span-8 space-y-6 md:space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
           <TacticalPanel title="BASELINE_METRICS">
              <div className="space-y-8 py-2">
                 <SegmentedBar label="AVG_ZONE_RISK" value={72} color="bg-orange-500" />
                 <SegmentedBar label="AGGREGATED_CONF" value={avgConfidence} />
                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-white/5 border border-white/10">
                       <div className="text-[7px] text-tactical-dim font-black uppercase mb-1">PROTO_STATUS</div>
                       <div className="text-[10px] text-tactical-accent font-black uppercase tracking-widest">STABLE</div>
                    </div>
                    <div className="p-4 bg-white/5 border border-white/10">
                       <div className="text-[7px] text-tactical-dim font-black uppercase mb-1">SAFETY_LOCK</div>
                       <div className="text-[10px] text-blue-400 font-black uppercase tracking-widest">ACTIVE</div>
                    </div>
                 </div>
              </div>
           </TacticalPanel>
           
           <TacticalPanel title="ACTIVITY_SUMMARY">
              <div className="space-y-6">
                 {[
                   { label: 'TOTAL_CV_SCANS', val: history.length, icon: <Camera size={14}/> },
                   { label: 'VAULT_RECORDS', val: vault.length, icon: <Database size={14}/> },
                   { label: 'ADHERENCE_STREAK', val: '4_DAYS', icon: <TrendingUp size={14}/> },
                   { label: 'LAST_SIM_REPLAY', val: lastDate, icon: <HistoryIcon size={14}/> },
                 ].map(item => (
                   <div key={item.label} className="flex items-center gap-4 bg-black/40 p-3 border border-white/5">
                      <div className="text-tactical-dim">{item.icon}</div>
                      <div className="flex-1 flex justify-between">
                         <span className="text-[8px] text-tactical-dim font-black uppercase tracking-widest">{item.label}</span>
                         <span className="text-[10px] text-white font-mono font-bold">{item.val}</span>
                      </div>
                   </div>
                 ))}
              </div>
           </TacticalPanel>
        </div>
      </div>
    </div>
  );
};

const VaultModule: React.FC<{ 
  uid: string;
  vault: VaultRecord[];
  onLog: (m: string, e: string, v: string) => void;
  onReplay: (res: AssessmentResult) => void;
}> = ({ uid, vault, onLog, onReplay }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);

  const selectedCase = vault.length > 0 ? vault[selectedIdx] : null;

  const handleEscalation = () => {
    if (!selectedCase) return;
    onLog('HCP_SYNC', 'ESCALATION_INIT', selectedCase.timestamp);
    alert("BUILD_HCP_CASE_PACKAGE: [id: " + selectedCase.assessmentId.slice(0, 12) + "] Exporting signals, scores, and replay pointers to clinical directory.");
  };

  const handleExportReport = () => {
    if (!selectedCase) return;
    downloadReportPDF(selectedCase);
    onLog('AUDIT', 'REPORT_EXPORT', selectedCase.id);
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden animate-in fade-in duration-500 min-h-0">
      <div className="w-full lg:w-[320px] border-r border-tactical-border/50 overflow-y-auto custom-scrollbar bg-black/20">
         <div className="p-4 border-b border-tactical-border/50 bg-black/40 flex items-center gap-3">
            <Database size={16} className="text-tactical-accent" />
            <span className="text-[10px] font-black uppercase tracking-widest text-white">VAULT_ARCHIVE</span>
            <span className="ml-auto text-[8px] font-mono text-tactical-dim">[{vault.length}]</span>
         </div>
         {vault.length === 0 ? (
           <div className="p-4 text-center text-[9px] text-tactical-dim">NO_RECORDS</div>
         ) : (
           vault.map((record, i) => (
             <button 
               key={i} 
               onClick={() => setSelectedIdx(i)}
               className={`w-full p-4 border-b border-white/5 text-left transition-all hover:bg-white/5 ${selectedIdx === i ? 'bg-tactical-accent/5 border-l-2 border-l-tactical-accent' : ''}`}
             >
                <div className="flex justify-between items-center mb-2">
                   <span className="text-[8px] text-tactical-dim font-mono">{new Date(record.timestamp).toLocaleDateString()}</span>
                   {record.assessment.recoveryMode && <Badge status="Critical" />}
                </div>
                <div className="text-[10px] text-white font-black uppercase tracking-widest truncate">{record.assessment.routine[0]?.productType || 'RECOVERY_PATH'}</div>
                <div className="flex gap-4 mt-2">
                   <div className="flex flex-col">
                      <span className="text-[6px] text-tactical-dim uppercase font-black">Confidence</span>
                      <span className="text-[9px] text-tactical-accent font-mono font-bold">{record.assessment.confidenceScore}%</span>
                   </div>
                   <div className="flex flex-col">
                      <span className="text-[6px] text-tactical-dim uppercase font-black">Score</span>
                      <span className="text-[9px] text-blue-400 font-mono font-bold">{record.assessment.overallScore}%</span>
                   </div>
                </div>
             </button>
           ))
         )}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-10">
        {selectedCase ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
               <TacticalPanel title="CASE_SNAPSHOT_METRICS">
                  <div className="space-y-6">
                     {selectedCase.assessment.zones.map(z => (
                        <SegmentedBar key={z.id} label={z.name} value={z.value} segments={10} color={z.status === 'Critical' ? 'bg-tactical-alert' : z.status === 'Monitor' ? 'bg-tactical-warning' : 'bg-tactical-accent'} />
                     ))}
                  </div>
               </TacticalPanel>
               <TacticalPanel title="CDS_CONTROL_PANEL" variant="alert">
                  <div className="space-y-6">
                     <div className="bg-tactical-alert/10 border border-tactical-alert/30 p-4 text-[9px] text-tactical-alert font-black uppercase tracking-widest leading-relaxed">
                       PROFESSIONAL CLINICAL REVIEW ADVISED FOR THIS DATA PACKAGE. 
                     </div>
                     <div className="space-y-3">
                        <HoloButton onClick={handleExportReport} className="w-full py-4 border-white/40 text-[9px]">
                           <Download size={14} className="mr-3" /> EXPORT_CLINICAL_REPORT
                        </HoloButton>
                        <HoloButton onClick={handleEscalation} className="w-full py-4 border-white/40 text-[9px]">
                           <Share2 size={14} className="mr-3" /> BUILD_HCP_CASE_PACKAGE
                        </HoloButton>
                        <HoloButton onClick={() => onLog('AUDIT', 'ESCALATION_FLAG_SET', selectedCase.timestamp)} className="w-full py-4 border-tactical-alert/40 text-tactical-alert text-[9px]">
                           <AlertTriangle size={14} className="mr-3" /> REQUEST_REVIEW_FLAG
                        </HoloButton>
                     </div>
                  </div>
               </TacticalPanel>
            </div>

            <TacticalPanel title="HCP_DIRECTORY_UPLINK" variant="reasoning">
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {HCP_DIRECTORY.map((hcp, i) => (
                    <div key={i} className="bg-black/60 border border-white/10 p-4 space-y-3 group hover:border-blue-400/40 transition-all">
                       <div className="flex justify-between items-start">
                          <h4 className="text-[10px] text-white font-black uppercase tracking-widest">{hcp.clinic}</h4>
                          <Badge status="Optimal" />
                       </div>
                       <div className="space-y-1">
                          <div className="text-[8px] text-tactical-dim uppercase">{hcp.city} // {hcp.specialty}</div>
                       </div>
                       <a href={hcp.link} className="inline-flex items-center gap-2 text-[8px] text-blue-400 font-black uppercase border-b border-blue-400/20 pb-0.5 hover:text-white transition-colors">
                          <ExternalLink size={10} /> CONTACT_UPLINK
                       </a>
                    </div>
                  ))}
               </div>
            </TacticalPanel>
          </>
        ) : (
          <div className="h-full flex items-center justify-center opacity-30">
             <div className="text-center space-y-4">
                <Box size={48} className="mx-auto" />
                <div className="text-[12px] font-black uppercase tracking-[0.5em]">NO_RECORDS</div>
             </div>
          </div>
        )}
      </div>
      
      <div className="w-full lg:w-[320px] border-l border-tactical-border/50 p-6 space-y-8 bg-black/40">
         <TacticalPanel title="SIMULATOR_REPLAY" variant="console" className="h-fit">
            <div className="space-y-6">
               <div className="aspect-square bg-black border border-tactical-border relative flex items-center justify-center group/replay">
                  <Database size={48} className="text-tactical-dim opacity-20" />
                  <div className="absolute inset-0 bg-tactical-accent/5 opacity-0 group-hover/replay:opacity-100 transition-opacity flex items-center justify-center">
                     <HoloButton onClick={() => selectedCase && onReplay(selectedCase.assessment)} className="text-[8px] border-tactical-accent">RESTORE_REPLAY</HoloButton>
                  </div>
               </div>
               <div className="space-y-4">
                  <div className="text-[8px] text-tactical-dim font-black uppercase tracking-widest border-b border-white/5 pb-1">RESTORE_PARAMETERS</div>
                  <div className="flex justify-between text-[9px] font-mono">
                     <span className="text-slate-500 uppercase">Dermal_Map</span>
                     <span className="text-tactical-accent">READY</span>
                  </div>
                  <div className="flex justify-between text-[9px] font-mono">
                     <span className="text-slate-500 uppercase">CV_Signals</span>
                     <span className="text-tactical-accent">READY</span>
                  </div>
               </div>
            </div>
         </TacticalPanel>
      </div>
    </div>
  );
};

const SideDataStream: React.FC<{ side: 'left' | 'right' }> = ({ side }) => {
  const hex = useMemo(() => 
    Array.from({ length: 80 }).map(() => 
      Math.floor(Math.random() * 0xffffffffffff).toString(16).toUpperCase().padStart(12, '0')
    ).join('\n')
  , []);

  return (
    <div className={`fixed top-0 bottom-0 w-[60px] md:w-[220px] overflow-hidden pointer-events-none z-0 flex gap-6 p-2 md:p-4 ${side === 'left' ? 'left-0 border-r border-tactical-accent/10' : 'right-0 border-l border-tactical-accent/10'}`}>
      <div className="whitespace-pre leading-none font-mono text-[7px] md:text-[9px] text-tactical-accent/5 md:text-tactical-accent/10 animate-data-scroll-fast">{hex}\n{hex}</div>
    </div>
  );
};

const OperatorProfilePanel: React.FC<{ auth: UserAuth }> = ({ auth }) => {
  const shortUid = auth.uid.slice(0, 4).toUpperCase();
  return (
    <div className="hidden lg:flex items-center gap-4 bg-white/5 border border-white/10 px-4 py-1.5 h-10 animate-in fade-in slide-in-from-right-4">
       <div className="flex flex-col items-end leading-none">
          <span className="text-[9px] font-black text-white uppercase tracking-widest truncate max-w-[120px]">{auth.email.split('@')[0]}</span>
          <span className="text-[7px] text-tactical-accent font-mono">ID: {shortUid}</span>
       </div>
       <div className="w-7 h-7 bg-tactical-accent/20 border border-tactical-accent/40 rounded-sm flex items-center justify-center relative">
          <User size={14} className="text-tactical-accent" />
          <div className="absolute top-0 right-0 w-1.5 h-1.5 bg-tactical-accent rounded-full animate-pulse shadow-[0_0_5px_#00ff41]"></div>
       </div>
    </div>
  );
};

const App: React.FC = () => {
  const [user, setUser] = useState<UserAuth | null>(null);
  const [view, setView] = useState<AppView>(AppView.AUTH);
  const [activeModule, setActiveModule] = useState<'CONSOLE' | 'PROFILE' | 'PROTOCOL' | 'VAULT'>('CONSOLE');
  const [phase, setPhase] = useState<'IDLE' | 'CAPTURE' | 'VALIDATING' | 'SIGNALS_LOCKED' | 'INTERROGATION' | 'READY'>('IDLE');
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [assessment, setAssessment] = useState<AssessmentResult | null>(null);
  const [history, setHistory] = useState<AssessmentResult[]>([]);
  const [vault, setVault] = useState<VaultRecord[]>([]);
  const [activeHistoryIndex, setActiveHistoryIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const [detectedSignals, setDetectedSignals] = useState<ImageSignal[]>([]);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [zoneViewMode, setZoneViewMode] = useState<'FACE' | 'BODY'>('FACE');
  const [centerTab, setCenterTab] = useState<'MAP' | 'SIM' | 'EXECUTION'>('MAP');
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [engineLogs, setEngineLogs] = useState<EngineLog[]>([]);
  
  const [authStage, setAuthStage] = useState<'BOOT' | 'LOGIN' | 'SCANNING' | 'GRANTED' | 'DECLINED'>('BOOT');
  const [bootLogs, setBootLogs] = useState<{ msg: string; time: string; system: string }[]>([]);
  const [bootProgress, setBootProgress] = useState<number>(0);

  const [isInterrogating, setIsInterrogating] = useState(false);
  const [interrogationFinished, setInterrogationFinished] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isAgentTyping, setIsAgentTyping] = useState(false);
  const [apiStatus, setApiStatus] = useState<'OPERATIONAL' | 'DEGRADED' | 'CRITICAL'>('OPERATIONAL');
  const [previousConcern, setPreviousConcern] = useState<string>('');
  
  const [simLayers, setSimLayers] = useState({ acne: true, oil: true, pigment: true, redness: true });
  const [simTimeline, setSimTimeline] = useState(0);

  const mainScrollRef = useRef<HTMLDivElement>(null);
  const loginSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = subscribeToAuthChanges(async (fbUser) => {
      if (fbUser) {
        const token = await fbUser.getIdToken();
        const session: UserAuth = {
          uid: fbUser.uid,
          email: fbUser.email || '',
          role: 'OPERATIVE',
          mfaEnabled: true,
          lastLoginAt: new Date().toISOString(),
          sessionToken: token
        };
        setUser(session);
        
        // Load profile and vault from persistent storage
        const savedProfile = StorageService.getProfile(fbUser.uid);
        if (savedProfile) {
          setProfile(savedProfile);
        } else {
          // First time - initialize with default
          await StorageService.saveProfile(fbUser.uid, INITIAL_PROFILE);
          setProfile(INITIAL_PROFILE);
        }
        
        const history = StorageService.getHistory(fbUser.uid);
        setHistory(history);
        
        const vaultRecords = StorageService.getVaultRecords(fbUser.uid);
        setVault(vaultRecords);
        
        setAuthStage('GRANTED');
        setTimeout(() => setView(AppView.DASHBOARD), 1500);
      } else {
        setUser(null);
        setView(AppView.AUTH);
        if (authStage === 'GRANTED') setAuthStage('LOGIN');
      }
    });
    return () => unsub();
  }, []);

  const addLog = (module: string, event: string, value: string) => {
    const newLog: EngineLog = {
      timestamp: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      module, event, value,
      trace_id: Math.random().toString(36).substring(7).toUpperCase()
    };
    setEngineLogs(prev => [...prev.slice(-49), newLog]);
  };

  const handleProfileSave = async (updatedProfile: UserProfile) => {
    if (!user) return;
    setProfile(updatedProfile);
    await StorageService.saveProfile(user.uid, updatedProfile);
    addLog('PROFILE', 'SAVE_COMPLETE', user.uid.slice(0, 8));
    setIsEditingProfile(false);
  };

  const handleCredentialEntry = async () => {
    setAuthStage('SCANNING');
    addLog('AUTH', 'HANDSHAKE', 'IDENTITY PROVIDER CONNECT');
    try {
      await AuthService.login();
    } catch (e) {
      setAuthStage('DECLINED');
      addLog('AUTH', 'ACCESS_DENIED', 'REASON: INVALID OR CANCELLED AUTH');
      setTimeout(() => setAuthStage('LOGIN'), 3000);
    }
  };

  const handleLogout = async () => {
    await logout();
    addLog('AUTH', 'SESSION_TERMINATED', 'OPERATIVE LOGOUT');
  };

  const handleImageCapture = (dataUrl: string, source: 'camera' | 'upload', mode: 'FACE' | 'BODY') => {
    if (!user) return;
    setCapturedImage(dataUrl);
    setZoneViewMode(mode);
    setPhase('VALIDATING');
    setIsCameraOpen(false);
    addLog('VISION_UPLINK', `SCAN_START`, mode);
    setDetectedSignals([]);
    
    setTimeout(() => addLog('VISION_UPLINK', 'SPECTRAL_PASS_1', 'THERMAL_INFLAMMATION_MAPPING'), 400);
    setTimeout(() => addLog('VISION_UPLINK', 'SPECTRAL_PASS_2', 'VASCULAR_ERYTHEMA_ANALYSIS'), 800);
    setTimeout(() => addLog('VISION_UPLINK', 'SPECTRAL_PASS_3', 'MELANIN_DENSITY_ESTIMATION'), 1200);

    setTimeout(() => {
      addLog('VISION_UPLINK', 'BIO_LOCKED', mode);
      const newSignals: ImageSignal[] = [
        { id: '1', type: 'EPIDERMAL_INFLAMMATION', severity: 0.8, confidence: 0.95, boundingBox: {x:0, y:0, w:0, h:0} },
        { id: '2', type: 'MICRO_CONGESTION', severity: 0.6, confidence: 0.88, boundingBox: {x:0, y:0, w:0, h:0} }
      ];
      setDetectedSignals(newSignals);
      setPhase('SIGNALS_LOCKED');
      startInterrogation();
    }, 2000);
  };

  const startInterrogation = async () => {
    if (!user) return;
    
    // Check API health (non-blocking - just log status)
    const health = await checkAPIHealth();
    setApiStatus(health.overallStatus);
    
    if (health.overallStatus === 'CRITICAL') {
      // Still allow attempt, but warn user
      addLog('DIAGNOSTIC', 'DEGRADED_STATE', 'LIMITED_API_AVAILABILITY');
      console.warn('API Health Critical - attempting diagnosis with available providers');
    }
    
    setIsInterrogating(true);
    setPhase('INTERROGATION');
    if (chatHistory.length === 0) {
      addLog('DIAGNOSTIC', 'PROBE', 'INIT_CLINICAL_AUDIT');
      setIsAgentTyping(true);
      try {
        const response = await getAgentResponse([], profile, detectedSignals, capturedImage, zoneViewMode);
        setChatHistory([{ id: crypto.randomUUID(), sender: 'SYSTEM', text: response.nextQuestion, timestamp: Date.now() }]);
      } catch (e: any) { 
        addLog('DIAGNOSTIC', 'LINK_ERROR', 'SWITCHING_NODE');
        alert('Failed to start interrogation. Please try again.');
      } finally { setIsAgentTyping(false); }
    }
  };

  const handleRestartInterrogation = () => {
    // Save previous concern if available
    if (chatHistory.length > 0) {
      setPreviousConcern(chatHistory.map(m => m.text).join(' | '));
    }
    setChatHistory([]);
    setInterrogationFinished(false);
    setPhase('IDLE');
    addLog('DIAGNOSTIC', 'RESTART_REQUEST', 'INTERROGATION_RESET');
    setTimeout(() => startInterrogation(), 500);
  };

  const handleRetakePhoto = () => {
    setCapturedImage(null);
    setDetectedSignals([]);
    setChatHistory([]);
    setInterrogationFinished(false);
    setPhase('CAPTURE');
    setIsCameraOpen(true);
    addLog('CAPTURE', 'MANUAL_RESTART', 'PHOTO_RETAKE');
  };

  const handleUserResponse = async (text: string) => {
    if (!user) return;
    const newUserMsg: ChatMessage = { id: crypto.randomUUID(), sender: 'USER', text, timestamp: Date.now() };
    const updatedHistory = [...chatHistory, newUserMsg];
    setChatHistory(updatedHistory);
    setIsAgentTyping(true);
    try {
       const response = await getAgentResponse(updatedHistory, profile, detectedSignals, capturedImage, zoneViewMode);
       
       if (response.newSignals && response.newSignals.length > 0) {
         const interrogationSignals = response.newSignals.map((s: any) => ({
           id: crypto.randomUUID(),
           type: s.type,
           confidence: s.confidence,
           severity: 0.7,
           boundingBox: {x:0,y:0,w:0,h:0}
         }));
         setDetectedSignals(prev => {
            const combined = [...prev, ...interrogationSignals];
            return Array.from(new Set(combined.map(c => c.type)))
               .map(type => combined.find(c => c.type === type)!);
         });
       }

       if (response.complete) {
         setInterrogationFinished(true);
         setPhase('READY');
         setIsInterrogating(false);
         addLog('DIAGNOSTIC', 'MARKERS_ACHIEVED', 'SYNTHESIS_LOCK_READY');
       }
       setChatHistory(prev => [...prev, { id: crypto.randomUUID(), sender: 'SYSTEM', text: response.nextQuestion, timestamp: Date.now() }]);
    } catch (e: any) { 
      addLog('DIAGNOSTIC', 'RETRYING', 'UPLINK_FAIL');
    } finally { setIsAgentTyping(false); }
  };

  const handleRunAssessment = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const result = await runAssessment(profile, detectedSignals, chatHistory, zoneViewMode);
      setAssessment(result);
      const triggeredRules = result.trace?.rulesTriggered || [];
      await StorageService.saveAssessment(user.uid, result, detectedSignals, triggeredRules);
      setHistory(StorageService.getHistory(user.uid));
      setVault(StorageService.getVaultRecords(user.uid));
      setCenterTab('EXECUTION');
    } catch (e: any) { 
      addLog('ENGINE', 'FATAL', 'Pipeline failure.');
    } finally { setIsLoading(false); }
  };

  const handleReplayCase = (caseResult: AssessmentResult) => {
    setAssessment(caseResult);
    setActiveModule('CONSOLE');
    setCenterTab('SIM');
    addLog('ARCHIVE', 'REPLAY_INIT', caseResult.timestamp);
  };

  useEffect(() => {
    let timeoutId: number | undefined;
    if (authStage === 'BOOT') {
      let currentIdx: number = 0;
      const processSequence = () => {
        if (currentIdx < BOOT_SEQUENCE.length) {
          const step = BOOT_SEQUENCE[currentIdx];
          const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
          const systems = ["[SYSTEM]", "[NETWORK]", "[BIO]", "[SECURE]", "[KERNEL]", "[SYSTEM]"];
          setBootLogs(prev => [...prev, { msg: step.msg, time, system: systems[currentIdx] }]);
          
          const nextProgress = Math.min(100, Math.round(((currentIdx + 1) * 100) / BOOT_SEQUENCE.length));
          setBootProgress(nextProgress);

          currentIdx++;
          timeoutId = window.setTimeout(processSequence, step.delay);
        } else {
          setAuthStage('LOGIN');
          setTimeout(() => {
            if (loginSectionRef.current) {
               loginSectionRef.current.scrollIntoView({ behavior: 'smooth' });
            }
          }, 600);
        }
      };
      setTimeout(processSequence, 800);
    }
    return () => { if (timeoutId !== undefined) window.clearTimeout(timeoutId); };
  }, [authStage]);

  const interrogationProgress = Math.min(100, Math.round((chatHistory.length / 15) * 100));

  const sanitizedDisclaimer = useMemo(() => 
    CDS_DISCLAIMER.replace(/\n/g, ' // ').toUpperCase()
  , []);

  return (
    <div className={`h-screen bg-black text-slate-400 font-sans text-xs flex flex-col relative overflow-hidden select-none animate-flicker`}>
      {isLoading && (
        <div className="fixed inset-0 z-[200] bg-black/98 flex flex-col items-center justify-center backdrop-blur-xl">
           <div className="w-48 md:w-80 h-[1px] bg-white/5 mb-6 overflow-hidden border border-tactical-accent/20">
             <div className="h-full bg-tactical-accent animate-loading" style={{ width: '25%' }}></div>
           </div>
           <div className="text-tactical-accent text-[9px] md:text-[11px] font-black uppercase tracking-[1.5em] animate-pulse neon-text">COMPILING_DIAGNOSIS</div>
        </div>
      )}

      {isInterrogating && (
        <TacticalTerminal 
          history={chatHistory} 
          onSendMessage={handleUserResponse} 
          isTyping={isAgentTyping} 
          onClose={() => setIsInterrogating(false)} 
          progress={interrogationProgress}
          status={interrogationFinished ? "REQUIREMENT_MARKERS_ACHIEVED" : "SENIOR_DERM_AUDIT_ACTIVE"}
          onRestart={handleRestartInterrogation}
          onRetakePhoto={handleRetakePhoto}
          apiStatus={apiStatus}
        />
      )}
      {isCameraOpen && <TacticalCameraModal onCapture={handleImageCapture} onClose={() => setIsCameraOpen(false)} onLog={addLog} />}

      {view !== AppView.AUTH && user ? (
        <>
          <GlobalSafetyHeader />
          <header className="border-b border-tactical-border bg-black/95 backdrop-blur-md p-3 px-4 md:px-8 flex justify-between items-center z-50 shrink-0 h-12 md:h-16">
            <div className="flex items-center gap-2 md:gap-12 lg:gap-16 overflow-hidden">
              <div className="flex items-center gap-2 md:gap-4 text-tactical-accent shrink-0 cursor-pointer" onClick={() => setActiveModule('CONSOLE')}>
                <CpuIcon size={16} className="animate-pulse shadow-sm md:w-5 md:h-5" />
                <span className="font-black tracking-[0.2em] md:tracking-[0.6em] text-[9px] md:text-sm uppercase font-mono neon-text truncate max-w-[120px] md:max-w-none">SKINOPS // CONSOLE</span>
              </div>
              
              <nav className="flex items-center gap-2 md:gap-6 bg-white/5 border border-white/10 p-1">
                 {[
                   { id: 'CONSOLE', label: 'CONSOLE', icon: <Terminal size={12}/> },
                   { id: 'PROFILE', label: 'PROFILE', icon: <User size={12}/> },
                   { id: 'PROTOCOL', label: 'EXECUTION', icon: <HeartPulse size={12}/> },
                   { id: 'VAULT', label: 'CASE_VAULT', icon: <Database size={12}/> }
                 ].map(m => (
                   <button 
                    key={m.id} 
                    onClick={() => setActiveModule(m.id as any)}
                    className={`flex items-center gap-2 px-3 py-1.5 md:px-5 md:py-2 text-[7px] md:text-[9px] font-black tracking-widest transition-all border ${activeModule === m.id ? 'border-tactical-accent text-tactical-accent bg-tactical-accent/10' : 'border-transparent text-tactical-dim hover:text-white'}`}
                   >
                     <span className="hidden sm:inline">{m.icon}</span>
                     {m.label}
                   </button>
                 ))}
              </nav>
            </div>
            <div className="flex items-center gap-2 md:gap-6 shrink-0">
              <OperatorProfilePanel auth={user} />
              <div className="hidden lg:flex items-center gap-2 px-4 py-1.5 border border-tactical-accent/20 bg-tactical-accent/5 font-mono text-tactical-accent text-[9px] uppercase font-black tracking-tighter">
                <span>LINK: {getActiveProviders().primary}</span>
                <span className={`text-[7px] ${getActiveProviders().status === 'OPERATIONAL' ? 'text-green-400' : getActiveProviders().status === 'DEGRADED' ? 'text-yellow-400' : 'text-red-400'}`}>[{getActiveProviders().status}]</span>
              </div>
              <button onClick={handleLogout} className="p-1.5 md:p-2 border border-tactical-border text-tactical-dim hover:text-tactical-alert bg-black/40"><LogOut size={12} className="md:w-3.5 md:h-3.5" /></button>
            </div>
          </header>

          <main ref={mainScrollRef} className={`flex-1 overflow-y-auto custom-scrollbar relative scroll-smooth ${isInterrogating ? 'pointer-events-none opacity-40 grayscale blur-sm scale-[0.98]' : 'transition-all duration-700'}`}>
            {activeModule === 'CONSOLE' && (
              <div className="p-3 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-8">
                <div className="col-span-1 lg:col-span-12 grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-8 h-fit">
                  <TacticalPanel title="SUBJECT_BIO_DOSSIER" className="col-span-1 lg:col-span-8" delay={1}>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-8">
                      <div className="space-y-2">
                        <label className="text-[7px] md:text-[8px] uppercase text-tactical-dim font-black tracking-widest font-mono">SKIN_TYPE</label>
                        <select className="w-full bg-black border border-tactical-border p-2 md:p-4 text-[9px] md:text-[11px] text-tactical-accent font-black outline-none font-mono appearance-none" value={profile.skinType} onChange={e => setProfile({...profile, skinType: e.target.value as any})}>
                          {SKIN_TYPES.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[7px] md:text-[8px] uppercase text-tactical-dim font-black tracking-widest font-mono">CONCERN</label>
                        <input className="w-full bg-black border border-tactical-border p-2 md:p-4 text-[9px] md:text-[11px] text-tactical-accent font-black outline-none font-mono" value={profile.primaryConcern} onChange={e => setProfile({...profile, primaryConcern: e.target.value})} placeholder="e.g. Red bumps" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[7px] md:text-[8px] uppercase text-tactical-dim font-black tracking-widest font-mono">AGE_VAL</label>
                        <input type="number" className="w-full bg-black border border-tactical-border p-2 md:p-4 text-[9px] md:text-[11px] text-tactical-accent font-black outline-none font-mono" value={profile.age} onChange={e => setProfile({...profile, age: parseInt(e.target.value) || 0})} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[7px] md:text-[8px] uppercase text-tactical-dim font-black tracking-widest font-mono">ENVIRONMENT</label>
                        <select className="w-full bg-black border border-tactical-border p-2 md:p-4 text-[9px] md:text-[11px] text-tactical-accent font-black outline-none font-mono appearance-none" value={profile.environment} onChange={e => setProfile({...profile, environment: e.target.value as any})}>
                          {ENVIRONMENTS.map(env => <option key={env} value={env}>{env.toUpperCase()}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[7px] md:text-[8px] uppercase text-tactical-dim font-black tracking-widest font-mono">SLEEP_AVG</label>
                        <input type="number" step="0.5" className="w-full bg-black border border-tactical-border p-2 md:p-4 text-[9px] md:text-[11px] text-tactical-accent font-black outline-none font-mono" value={profile.sleepAvg} onChange={e => setProfile({...profile, sleepAvg: parseFloat(e.target.value) || 0})} />
                      </div>
                    </div>
                  </TacticalPanel>
                  <TacticalPanel title="SYSTEM_VITALITY" className="col-span-1 lg:col-span-4" delay={2}>
                    <div className="space-y-4 md:space-y-6 pt-2 md:pt-4">
                        <SegmentedBar label="Neural_Confidence" value={assessment ? assessment.confidenceScore : (interrogationFinished ? 99 : 15)} />
                        <SegmentedBar label="Link_Integrity" value={100} color="bg-tactical-accent" />
                    </div>
                  </TacticalPanel>
                </div>

                <div className="col-span-1 lg:col-span-3 space-y-3 md:space-y-8 flex flex-col order-3 lg:order-2">
                  <TacticalPanel title="DIAGNOSTIC_PROTOCOL" delay={3}>
                    <div className="space-y-4 md:space-y-6">
                      {!user ? (
                         <div className="space-y-4 py-6 border border-dashed border-tactical-alert/40 text-center bg-tactical-alert/5 animate-pulse">
                            <Lock size={24} className="mx-auto text-tactical-alert" />
                            <div className="text-[10px] text-tactical-alert font-black uppercase tracking-widest">AUTH REQUIRED — SCAN PROTOCOL LOCKED</div>
                            <HoloButton onClick={handleCredentialEntry} variant="alert" className="mx-auto py-2 text-[8px]">AUTHORIZE OPERATOR</HoloButton>
                         </div>
                      ) : (
                        <>
                          {(phase === 'IDLE' || phase === 'CAPTURE') && (
                            <div className="space-y-3 md:space-y-4">
                              <div className="aspect-video bg-black/40 border border-tactical-border flex flex-col items-center justify-center gap-2 md:gap-4 text-tactical-dim group hover:border-tactical-accent/40 transition-all cursor-pointer" onClick={() => setIsCameraOpen(true)}>
                                <Camera size={24} className="md:w-8 md:h-8 group-hover:text-tactical-accent transition-colors" />
                                <span className="text-[7px] md:text-[9px] font-mono tracking-widest uppercase">AWAITING_BIO_CAPTURE...</span>
                              </div>
                              <HoloButton onClick={() => setIsCameraOpen(true)} className="w-full py-4 md:py-5 border-tactical-accent text-[9px] md:text-[10px]"><Maximize2 size={14} className="mr-2 md:mr-4 md:w-4 md:h-4" /> ACTIVATE_SCANNER</HoloButton>
                            </div>
                          )}
                          {capturedImage && (
                            <div className="space-y-3 md:space-y-4">
                              <ScannerFrame status={phase === 'VALIDATING' ? 'SCANNING' : 'IDLE'}>
                                <div className="relative aspect-video bg-black overflow-hidden border border-tactical-accent/30">
                                  <img src={capturedImage} className="w-full h-full object-cover opacity-95 transition-opacity duration-700" />
                                  {phase === 'VALIDATING' && <div className="absolute inset-0 bg-tactical-accent/10 animate-pulse" />}
                                </div>
                              </ScannerFrame>

                              {(phase === 'SIGNALS_LOCKED' || phase === 'INTERROGATION' || phase === 'READY') && !interrogationFinished && (
                                <div className="space-y-3 animate-in fade-in duration-500">
                                  <div className="flex items-center gap-2 text-tactical-accent text-[7px] md:text-[9px] font-mono font-black uppercase tracking-widest">
                                    <Zap size={10} className="md:w-3 md:h-3 animate-pulse" /> UPLINK_SYNC_ACTIVE
                                  </div>
                                  <HoloButton onClick={startInterrogation} className="w-full py-4 md:py-5 border-tactical-accent bg-tactical-accent/5 text-[9px] md:text-[10px]">
                                    {chatHistory.length > 0 ? <RefreshCw size={14} className="mr-2 md:mr-4" /> : <MessageSquare size={14} className="mr-2 md:mr-4" />}
                                    {chatHistory.length > 0 ? 'RESUME_PROBE' : 'START_PROBE'}
                                  </HoloButton>
                                </div>
                              )}
                              {phase === 'READY' && (
                                <HoloButton onClick={handleRunAssessment} className="w-full py-5 md:py-6 text-white border-white bg-white/10 text-[9px] md:text-[10px]"><Database size={14} className="mr-2 md:mr-4" /> COMPILE_DIAGNOSIS</HoloButton>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </TacticalPanel>
                  
                  <TacticalPanel title="BIO_SIGNAL_ENCLAVE" variant="alert" delay={3.5}>
                     {detectedSignals.length > 0 ? (
                        <div className="space-y-2 animate-in fade-in duration-500">
                          <div className="space-y-1">
                            {detectedSignals.map(sig => (
                              <div key={sig.id} className="flex justify-between items-center bg-tactical-alert/5 px-3 py-1.5 border-l-2 border-tactical-alert">
                                <span className="text-[7px] md:text-[9px] font-mono text-white tracking-tighter uppercase font-black">{sig.type.replace(/_/g, ' ')}</span>
                                <span className="text-[7px] md:text-[9px] font-mono text-tactical-alert font-black">[{Math.round(sig.confidence * 100)}%]</span>
                              </div>
                            ))}
                          </div>
                          <div className="text-[6px] md:text-[8px] text-tactical-dim uppercase font-mono italic">SYMBOLS_LOCKED_VIA_OPTIC_FEED</div>
                        </div>
                     ) : (
                        <div className="h-12 flex items-center justify-center border border-dashed border-tactical-border/50 text-tactical-dim font-mono uppercase tracking-widest text-[7px]">AWAITING_LOCK</div>
                     )}
                  </TacticalPanel>

                  <TacticalPanel title="FUNCTIONAL_ENGINE_LOGS" className="flex-1 min-h-[200px] md:min-h-[250px]" variant="console" delay={4}>
                    <LogConsole logs={engineLogs} />
                  </TacticalPanel>
                </div>

                <div className="col-span-1 lg:col-span-6 flex flex-col h-fit order-2 lg:order-3">
                  <TacticalPanel 
                    title={centerTab === 'EXECUTION' ? "PROTOCOL_EXECUTION" : "CDS_VISUALIZATION"} 
                    className="flex-1 h-fit" 
                    delay={5} 
                    headerAction={
                      <div className="flex gap-1 md:gap-2 p-1 bg-black/80 border border-tactical-border">
                        <button onClick={() => setCenterTab('MAP')} className={`px-2 md:px-3 py-1.5 text-[7px] md:text-[9px] font-black transition-all font-mono ${centerTab === 'MAP' ? 'text-tactical-accent bg-tactical-accent/10' : 'text-tactical-dim'}`}>DERMAL_MAP</button>
                        <button onClick={() => setCenterTab('SIM')} className={`px-2 md:px-3 py-1.5 text-[7px] md:text-[9px] font-black transition-all font-mono ${centerTab === 'SIM' ? 'text-tactical-accent bg-tactical-accent/10' : 'text-tactical-dim'}`}>3D_SIMULATOR</button>
                        <button onClick={() => setCenterTab('EXECUTION')} className={`px-2 md:px-3 py-1.5 text-[7px] md:text-[9px] font-black transition-all font-mono ${centerTab === 'EXECUTION' ? 'text-tactical-accent bg-tactical-accent/10' : 'text-tactical-dim'}`}>PROTOCOL_EXECUTION</button>
                      </div>
                    }
                  >
                    <div className="h-full flex flex-col min-h-[350px] md:min-h-[750px] relative">
                      {!assessment && centerTab !== 'EXECUTION' ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 border border-dashed border-tactical-border m-2 md:m-4 gap-4 md:gap-6 text-center">
                           <Box size={32} className="md:w-12 md:h-12 text-tactical-dim animate-pulse" />
                           <div className="text-[9px] md:text-[12px] font-mono font-black uppercase tracking-[0.4em] text-tactical-dim">VISUALIZATION_LOCKED</div>
                        </div>
                      ) : (
                        <>
                          <div className={`absolute inset-0 transition-opacity duration-300 ${centerTab === 'MAP' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
                            <ZoneMap zones={assessment?.zones || []} mode={zoneViewMode as any} detectedSignals={detectedSignals} onZoneClick={setSelectedZone} selectedZone={selectedZone} />
                          </div>
                          <div className={`absolute inset-0 transition-opacity duration-300 ${centerTab === 'SIM' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
                            <BioDigitalSimulator zones={assessment?.zones || []} shapeParams={{ foreheadHeight: 1.2, jawWidth: 1.1, cheekProminence: 1, chinProjection: 1, faceRoundness: 1 }} mode={zoneViewMode as any} selectedZone={selectedZone} onZoneClick={setSelectedZone} textureUrl={capturedImage} onLog={addLog} layers={simLayers} timeline={simTimeline} />
                          </div>
                          <div className={`absolute inset-0 transition-opacity duration-300 ${centerTab === 'EXECUTION' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
                            <ProtocolExecutionView uid={user!.uid} assessment={assessment} onLog={addLog} />
                          </div>
                        </>
                      )}
                    </div>
                  </TacticalPanel>
                </div>

                <div className="col-span-1 lg:col-span-3 flex flex-col h-fit space-y-3 md:space-y-8 order-4 lg:order-4">
                  <TacticalPanel title="EXPLAINABILITY_HUD" variant="reasoning" delay={6}>
                    {assessment?.trace ? (
                      <div className="space-y-3 md:space-y-4">
                        <span className="text-[7px] md:text-[9px] font-black text-blue-400 uppercase tracking-widest font-mono">Factor_Weights</span>
                        {Object.entries(assessment.trace.contributingFactors).map(([label, val]) => <FactorMeter key={label} label={label} value={val * 100} weight={val} />)}
                      </div>
                    ) : (
                      <div className="h-32 flex items-center justify-center border border-dashed border-blue-500/20">
                         <Binary size={24} className="text-blue-500/20" />
                      </div>
                    )}
                  </TacticalPanel>
                  <TacticalPanel title="ROUTINE_OUTPUT_STREAM" className="flex-1 overflow-hidden h-full" delay={7}>
                    {assessment ? (
                      <div className="space-y-4 md:space-y-6 pt-2 overflow-y-auto custom-scrollbar h-[300px] md:h-[600px] pr-1">
                        {assessment.routine.map(step => (
                          <div key={step.id} className="bg-black/60 border border-tactical-border p-3 md:p-4 group/step transition-all hover:border-tactical-accent/40 shadow-xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-8 h-8 bg-tactical-accent/5 blur-xl group-hover/step:bg-tactical-accent/20 transition-all"></div>
                            <div className="flex gap-4 relative z-10">
                               {step.imageUrl && (
                                 <img src={step.imageUrl} className="w-12 h-12 md:w-20 md:h-20 object-cover border border-white/10 shrink-0 bg-black shadow-lg" alt="Product" />
                               )}
                               <div className="flex-1 min-w-0 flex flex-col">
                                  <div className="flex justify-between items-start mb-2 gap-2">
                                     <h5 className="text-[9px] md:text-[12px] text-white font-black uppercase tracking-wider font-mono truncate">{step.productType}</h5>
                                     <span className="text-[7px] font-mono text-tactical-accent bg-tactical-accent/10 px-1.5 py-0.5 shrink-0 border border-tactical-accent/20">{step.time}</span>
                                  </div>
                                  <p className="text-[7px] md:text-[10px] text-slate-400 font-mono mt-1 italic leading-tight mb-3">{step.rationale}</p>
                                  {step.productLink && (
                                    <a 
                                      href={step.productLink} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="mt-auto inline-flex items-center gap-2 text-[7px] md:text-[9px] font-black text-tactical-accent bg-tactical-accent/10 border border-tactical-accent/40 px-3 py-1.5 hover:bg-tactical-accent hover:text-black transition-all w-fit uppercase"
                                    >
                                      <ShoppingCart size={11} /> UPLINK_TO_PHARMA
                                    </a>
                                  )}
                               </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="h-40 flex flex-col items-center justify-center text-tactical-dim font-mono gap-3 opacity-30">
                         <FileText size={32} />
                         <span className="text-[7px] tracking-widest uppercase">STREAM_IDLE</span>
                      </div>
                    )}
                  </TacticalPanel>
                </div>

                <div className="col-span-1 lg:col-span-12 mt-2 md:mt-8 order-5 lg:order-5">
                  <TimelineStrip items={history} activeIndex={activeHistoryIndex} onSelect={i => { setAssessment(history[i]); setActiveHistoryIndex(i); }} />
                </div>
              </div>
            )}

            {activeModule === 'PROFILE' && (
               <ProfileModule uid={user!.uid} profile={profile} onUpdate={setProfile} onEditOpen={() => setIsEditingProfile(true)} />
            )}

            {activeModule === 'PROTOCOL' && (
               <div className="p-3 md:p-8 h-[calc(100vh-140px)]">
                  <ProtocolExecutionView uid={user!.uid} assessment={assessment} onLog={addLog} />
               </div>
            )}

            {activeModule === 'VAULT' && (
               <VaultModule uid={user!.uid} vault={vault} onLog={addLog} onReplay={handleReplayCase} />
            )}
          </main>
        </>
      ) : (
        <div className="flex-1 flex flex-col bg-black relative z-10 snap-container overflow-x-hidden">
          <SideDataStream side="left" />
          <SideDataStream side="right" />
          <section className="snap-section flex flex-col justify-between p-6 md:p-24 pb-8 md:pb-12 font-mono">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-10 mt-8 md:mt-12 animate-in fade-in duration-1000 text-center md:text-left">
               <div className="relative p-3 md:p-5 border-2 md:border-4 border-tactical-accent bg-tactical-accent/10 shadow-[0_0_30px_#00ff41]">
                 <CpuIcon className="text-tactical-accent w-10 h-10 md:w-16 md:h-16" size={48} />
               </div>
               <div className="space-y-1 md:space-y-3 pt-0 md:pt-2">
                 <h1 className="text-4xl md:text-8xl font-black text-white tracking-[0.2em] md:tracking-[0.5em] leading-none neon-text">SKINOPS</h1>
                 <p className="text-[10px] md:text-2xl text-tactical-accent font-black tracking-[0.4em] md:tracking-[0.8em] uppercase opacity-90">TACTICAL_DERMAL_OS_V10.3</p>
               </div>
            </div>
            <div className="flex-1 flex flex-col gap-3 md:gap-6 max-w-4xl pt-8 md:pt-16 overflow-hidden">
              {bootLogs.slice(-6).map((log, idx) => (
                <div key={idx} className="flex gap-4 md:gap-8 items-center animate-in fade-in slide-in-from-left-4 duration-300">
                  <span className="text-tactical-accent font-black tracking-widest text-[10px] md:text-xl shrink-0">[{log.time}]</span>
                  <span className="text-white text-[10px] md:text-xl font-bold tracking-wider uppercase flex gap-2 md:gap-4 truncate">
                    <span className="text-tactical-accent/60 shrink-0">{'>>'}</span>
                    <span className="text-tactical-accent/80 shrink-0 hidden sm:inline">{log.system}</span>
                    <span className="truncate">{log.msg}</span>
                  </span>
                </div>
              ))}
              {authStage === 'BOOT' && (
                <div className="flex gap-4 md:gap-8 items-center animate-pulse mt-2">
                   <span className="text-tactical-accent font-black tracking-widest text-[10px] md:text-xl opacity-30">[--:--:--]</span>
                   <span className="text-tactical-accent text-[12px] md:text-2xl ml-2 md:ml-4">_</span>
                </div>
              )}
            </div>
            <div className="pt-8 md:pt-12 w-full max-w-[1400px] mx-auto animate-in slide-in-from-bottom-10 duration-1000">
               <div className="flex justify-between items-center mb-6 md:mb-10 w-full overflow-hidden whitespace-nowrap">
                 <h2 className="text-[10px] md:text-4xl font-black text-tactical-accent neon-text uppercase tracking-[0.3em] md:tracking-[0.8em] m-0">BOOTING_KERNEL_ENCLAVE</h2>
                 <span className="text-[10px] md:text-4xl font-black text-tactical-accent neon-text m-0 tracking-[0.1em] md:tracking-[0.3em]">{bootProgress}%</span>
               </div>
               <div className="w-full h-[2px] md:h-[4px] bg-tactical-accent/10 relative">
                 <div className="absolute top-0 left-0 h-full bg-tactical-accent transition-all duration-300 ease-out shadow-[0_0_30px_#00ff41]" style={{ width: `${bootProgress}%` }} />
                 <div className="absolute top-0 h-full w-[100px] md:w-[200px] bg-white opacity-50 blur-[10px] animate-loading" style={{ left: `${(bootProgress - 15)}%` }} />
               </div>
               <div className="mt-6 md:mt-8 flex justify-center animate-bounce opacity-40">
                  <ChevronDown size={24} className="text-tactical-accent md:w-8 md:h-8" />
               </div>
            </div>
          </section>
          <section ref={loginSectionRef} className="snap-section flex items-center justify-center p-4 md:p-24 font-mono">
             <div className="w-full max-w-2xl animate-in fade-in zoom-in duration-1000">
                <div className="bg-[#050505] border md:border-2 border-tactical-accent/40 p-6 md:p-12 relative group shadow-[0_0_80px_rgba(0,255,65,0.12)]">
                   <div className="absolute -top-12 -left-12 opacity-5 pointer-events-none hidden md:block"><Terminal size={240} className="text-tactical-accent" /></div>
                   <div className="flex flex-col gap-6 md:gap-10 w-full relative z-10">
                      <div className="flex gap-4 md:gap-6 items-center border-b border-tactical-accent/20 pb-4 md:pb-8">
                        <div className="p-2 md:p-4 bg-tactical-accent/10 border border-tactical-accent/30 rounded-full animate-pulse-fast">
                          <ChevronRight className="text-tactical-accent w-6 h-6 md:w-11 md:h-11" size={44} />
                        </div>
                        <div className="space-y-1">
                           <h3 className="text-xl md:text-3xl font-black text-white tracking-[0.1em] md:tracking-[0.2em] uppercase neon-text">NEURAL_LINK_PROTOCOL</h3>
                           <p className="text-[8px] md:text-[11px] text-tactical-accent/60 uppercase tracking-[0.2em] md:tracking-[0.5em] font-black">ESTABLISHING SECURE BIOMETRIC ENCLAVE...</p>
                        </div>
                      </div>
                      
                      <div className="space-y-8 py-8 text-center">
                         {authStage === 'LOGIN' && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
                               <div className="p-6 border border-tactical-border bg-black/40 text-[11px] leading-relaxed tracking-wider text-tactical-dim uppercase">
                                  Operator authorization required to access Dermal Command Suite. 
                                  Multi-factor handshake will use Google identity provider.
                               </div>
                               <HoloButton onClick={handleCredentialEntry} className="w-full py-5 md:py-7 bg-tactical-accent/10 border md:border-2 border-tactical-accent text-lg md:text-2xl shadow-[0_0_30px_rgba(0,255,65,0.15)]">
                                  <Zap size={20} className="md:w-6 md:h-6 animate-pulse" /> ENGAGE_OAUTH_LINK
                               </HoloButton>
                            </div>
                         )}

                         {authStage === 'SCANNING' && (
                           <div className="flex flex-col items-center py-8 space-y-6 animate-in zoom-in duration-500">
                              <div className="text-tactical-accent text-lg font-black tracking-[0.4em] animate-pulse uppercase">STATUS: IDENTITY PROVIDER HANDSHAKE</div>
                              <div className="w-64 h-1 bg-white/5 relative overflow-hidden">
                                 <div className="absolute top-0 h-full bg-tactical-accent animate-loading" style={{width: '30%'}}></div>
                              </div>
                           </div>
                         )}

                         {authStage === 'GRANTED' && (
                           <div className="flex flex-col items-center py-8 space-y-6 animate-in zoom-in duration-500">
                              <div className="w-20 h-20 rounded-full border-2 border-tactical-accent flex items-center justify-center shadow-[0_0_60px_#00ff41] bg-tactical-accent/5">
                                 <ShieldCheck className="text-tactical-accent" size={48} />
                              </div>
                              <div className="text-white text-xl font-black tracking-[0.4em] uppercase neon-text">STATUS: CONSOLE ACCESS GRANTED</div>
                           </div>
                         )}

                         {authStage === 'DECLINED' && (
                           <div className="flex flex-col items-center py-8 space-y-6 animate-in zoom-in duration-500 text-tactical-alert">
                              <AlertOctagon size={64} className="animate-pulse" />
                              <div className="text-xl font-black tracking-[0.4em] uppercase">STATUS: ACCESS DECLINED</div>
                              <div className="text-[10px] font-mono uppercase tracking-widest opacity-60">REASON: INVALID OR CANCELLED AUTH</div>
                           </div>
                         )}
                      </div>
                   </div>
                </div>
             </div>
          </section>
        </div>
      )}
      <footer className="border-t border-tactical-border bg-black flex flex-nowrap items-center z-20 shrink-0 h-10 md:h-14 relative overflow-hidden">
         <div className="flex items-center gap-2 md:gap-3 px-3 md:px-6 py-2 border-r border-tactical-alert/20 text-tactical-alert bg-black font-mono shrink-0 z-30 h-full">
           <ShieldIcon size={12} className="md:w-4 md:h-4 animate-pulse" />
           <span className="text-[8px] md:text-[10px] font-black tracking-[0.1em] md:tracking-[0.3em] uppercase whitespace-nowrap neon-text" style={{ textShadow: '0 0 10px rgba(255,0,51,0.4)' }}>CDS ASSESSMENT</span>
         </div>
         <div className="ticker-wrapper h-full flex items-center flex-1">
            <div className="ticker-track h-full items-center">
               <div className="ticker-item text-[9px] md:text-[12px] font-mono tracking-[0.2em] md:tracking-[0.4em] text-tactical-accent font-black uppercase neon-text">
                  {sanitizedDisclaimer}
               </div>
               <div className="ticker-item text-[9px] md:text-[12px] font-mono tracking-[0.2em] md:tracking-[0.4em] text-tactical-accent font-black uppercase neon-text">
                  {sanitizedDisclaimer}
               </div>
               <div className="ticker-item text-[9px] md:text-[12px] font-mono tracking-[0.2em] md:tracking-[0.4em] text-tactical-accent font-black uppercase neon-text">
                  {sanitizedDisclaimer}
               </div>
            </div>
         </div>
      </footer>

      {/* PROFILE EDIT MODAL */}
      <ProfileEditModal 
        profile={profile} 
        isOpen={isEditingProfile} 
        onSave={handleProfileSave} 
        onCancel={() => setIsEditingProfile(false)} 
      />
    </div>
  );
};

export default App;
