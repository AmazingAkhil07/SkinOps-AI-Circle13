
import { AssessmentResult, AuditLog, SimulatorState, ProtocolStepLog, ProtocolStats, UserProfile, VaultRecord } from '../types.ts';

const getKey = (uid: string, suffix: string) => `SKINOPS_${uid}_${suffix}`;

export const StorageService = {
  // --- PROFILE PERSISTENCE (NEW) ---
  saveProfile: async (uid: string, profile: UserProfile) => {
    localStorage.setItem(getKey(uid, 'PROFILE'), JSON.stringify(profile));
    StorageService.logAction(uid, 'PROFILE_SAVE', uid);
  },

  getProfile: (uid: string): UserProfile | null => {
    const data = localStorage.getItem(getKey(uid, 'PROFILE'));
    return data ? JSON.parse(data) : null;
  },

  // --- VAULT RECORD STORAGE (NEW) ---
  saveVaultRecord: async (uid: string, assessment: AssessmentResult, profileSnapshot: UserProfile, imageSignals: any[], rules: string[]) => {
    const record: VaultRecord = {
      id: crypto.randomUUID(),
      uid,
      timestamp: new Date().toISOString(),
      assessmentId: crypto.randomUUID(),
      assessment,
      profileSnapshot,
      imageSignals,
      ruleTriggered: rules,
      explainabilityTraceId: crypto.randomUUID(),
      version: 1,
      createdAt: new Date().toISOString()
    };

    const vault = StorageService.getVaultRecords(uid);
    const updated = [record, ...vault].slice(0, 50); // Keep last 50 records
    localStorage.setItem(getKey(uid, 'VAULT'), JSON.stringify(updated));
    StorageService.logAction(uid, 'VAULT_RECORD_SAVED', record.id);
    return record;
  },

  getVaultRecords: (uid: string): VaultRecord[] => {
    const data = localStorage.getItem(getKey(uid, 'VAULT'));
    return data ? JSON.parse(data) : [];
  },

  getVaultRecord: (uid: string, recordId: string): VaultRecord | null => {
    const records = StorageService.getVaultRecords(uid);
    return records.find(r => r.id === recordId) || null;
  },

  // --- Assessment Persistence (UPDATED) ---
  saveAssessment: async (uid: string, result: AssessmentResult, imageSignals: any[] = [], rules: string[] = []) => {
    const history = StorageService.getHistory(uid);
    const updated = [result, ...history].slice(0, 20);
    localStorage.setItem(getKey(uid, 'HISTORY'), JSON.stringify(updated));
    
    // Also save to vault for full record
    const profile = StorageService.getProfile(uid);
    if (profile) {
      await StorageService.saveVaultRecord(uid, result, profile, imageSignals, rules);
    }
    
    StorageService.logAction(uid, 'ASSESSMENT_GENERATED', result.timestamp);
  },

  getHistory: (uid: string): AssessmentResult[] => {
    const data = localStorage.getItem(getKey(uid, 'HISTORY'));
    return data ? JSON.parse(data) : [];
  },

  getLastAssessment: (uid: string): AssessmentResult | null => {
    const history = StorageService.getHistory(uid);
    return history[0] || null;
  },

  // --- Protocol Execution Persistence ---
  saveProtocolLog: (uid: string, log: ProtocolStepLog) => {
    const logs = StorageService.getProtocolLogs(uid);
    logs.push(log);
    localStorage.setItem(getKey(uid, 'PROTOCOL_LOGS'), JSON.stringify(logs));
    StorageService.logAction(uid, 'PROTOCOL_STEP_COMPLETE', log.stepId);
  },

  getProtocolLogs: (uid: string): ProtocolStepLog[] => {
    const data = localStorage.getItem(getKey(uid, 'PROTOCOL_LOGS'));
    return data ? JSON.parse(data) : [];
  },

  saveProtocolStats: (uid: string, stats: ProtocolStats) => {
    localStorage.setItem(getKey(uid, 'PROTOCOL_STATS'), JSON.stringify(stats));
  },

  getProtocolStats: (uid: string): ProtocolStats => {
    const data = localStorage.getItem(getKey(uid, 'PROTOCOL_STATS'));
    return data ? JSON.parse(data) : {
      dailyCompletion: 0,
      streak: 0,
      stability: 100,
      recoveryMeter: 0,
      lastUpdated: new Date().toISOString()
    };
  },

  // --- Simulator Persistence ---
  saveSnapshot: async (uid: string, snapshot: SimulatorState) => {
    const snaps = StorageService.getSnapshots(uid);
    const updated = [snapshot, ...snaps].slice(0, 10);
    localStorage.setItem(getKey(uid, 'SIM_SNAPSHOTS'), JSON.stringify(updated));
    StorageService.logAction(uid, 'SNAPSHOT_SAVED', snapshot.id);
  },

  getSnapshots: (uid: string): SimulatorState[] => {
    const data = localStorage.getItem(getKey(uid, 'SIM_SNAPSHOTS'));
    return data ? JSON.parse(data) : [];
  },

  // --- Audit Logging ---
  logAction: (uid: string, action: string, entityId: string, actor: string = 'OPERATIVE') => {
    const entry: AuditLog = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      actor: `${actor}_${uid.slice(0, 4)}`,
      action,
      entityId,
      integrityHash: crypto.randomUUID().split('-')[0]
    };
    
    const logs = StorageService.getAuditLogs(uid);
    logs.unshift(entry);
    localStorage.setItem(getKey(uid, 'AUDIT'), JSON.stringify(logs.slice(0, 50)));
  },

  getAuditLogs: (uid: string): AuditLog[] => {
    const data = localStorage.getItem(getKey(uid, 'AUDIT'));
    return data ? JSON.parse(data) : [];
  },
  
  clearHistory: (uid: string) => {
    localStorage.removeItem(getKey(uid, 'HISTORY'));
    localStorage.removeItem(getKey(uid, 'VAULT'));
    localStorage.removeItem(getKey(uid, 'PROTOCOL_LOGS'));
    localStorage.removeItem(getKey(uid, 'PROTOCOL_STATS'));
    localStorage.removeItem(getKey(uid, 'SIM_SNAPSHOTS'));
    StorageService.logAction(uid, 'VAULT_PURGED', 'ALL_RECORDS');
  },

  clearLogs: (uid: string) => {
    localStorage.removeItem(getKey(uid, 'AUDIT'));
  }
};
