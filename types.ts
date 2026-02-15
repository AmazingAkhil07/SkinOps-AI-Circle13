
// --- USER & AUTH SCHEMA ---
export interface UserAuth {
  uid: string;
  email: string;
  role: 'OPERATIVE' | 'ADMIN' | 'DERMATOLOGIST';
  mfaEnabled: boolean;
  lastLoginAt: string;
  sessionToken: string; // JWT
}

export interface UserProfile {
  age: number;
  skinType: 'Oily' | 'Dry' | 'Combination' | 'Sensitive' | 'Normal';
  primaryConcern: string;
  environment: 'Urban' | 'Rural' | 'Industrial';
  stressLevel: 'Low' | 'Moderate' | 'High';
  sleepAvg: number;
  sleepScore?: number; // 0-100
  sweatLevel?: 'Low' | 'Moderate' | 'High'; // New field
  sunExposure?: 'Minimal' | 'Moderate' | 'High'; // New field
  sensitivityFlag?: boolean; // New field
  shavingFrequency?: 'Daily' | 'Alternate' | 'Weekly' | 'None'; // New field
  stressScore?: number; // 0-100
  knownTriggers?: string[]; // New field
  gender: 'Male' | 'Female' | 'Other';
  fitzpatrickScale: 1 | 2 | 3 | 4 | 5 | 6;
  medicalHistory: string[];
  allergies: string[];
  dietaryLog: 'High-Glycemic' | 'Balanced' | 'Vegan' | 'Keto';
  waterIntakeLiters: number;
}

export interface ChatMessage {
  id: string;
  sender: 'SYSTEM' | 'USER';
  text: string;
  timestamp: number;
}

export interface ImageSignal {
  id: string;
  type: string;
  severity: number;
  confidence: number;
  boundingBox: { x: number; y: number; w: number; h: number };
}

export interface ProductItem {
  id: string;
  brand: string;
  name: string;
  category: 'CLEANSER' | 'TONER' | 'SERUM' | 'MOISTURIZER' | 'SPF' | 'RX_TREATMENT';
  activeIngredients: { 
    name: string; 
    concentration: string;
  }[];
  format: 'GEL' | 'CREAM' | 'LOTION' | 'FOAM' | 'SOLUTION';
  market: 'IN' | 'GLOBAL';
  priceINR: number;
  isPrescription: boolean;
  isComedogenic: boolean;
  imageUrl: string;
}

export interface RoutineStep {
  id: string;
  time: 'AM' | 'PM' | 'Any' | 'POST_WORKOUT';
  category: 'Cleanse' | 'Treat' | 'Hydrate' | 'Protect';
  productType: string;
  activeIngredients: string[];
  rationale: string;
  productId?: string;
  imageUrl?: string;
  productLink?: string;
}

export interface ProtocolStepLog {
  stepId: string;
  timestamp: number;
  completed: boolean;
}

export interface ProtocolStats {
  dailyCompletion: number;
  streak: number;
  stability: number;
  recoveryMeter: number;
  lastUpdated: string;
}

export interface SafetyTrigger {
  id: string;
  condition: string;
  action: 'WARN' | 'BLOCK' | 'MANDATORY_DERM_REFERRAL';
  uiMessage: string;
  legalText: string;
}

export interface ExplainabilityTrace {
  rulesTriggered: string[];
  contributingFactors: Record<string, number>;
}

export interface AssessmentResult {
  timestamp: string;
  overallScore: number;
  confidenceScore: number;
  diagnosis?: string;
  differentialReasoning?: string;
  scanMode?: 'FACE' | 'BODY';
  imageUrl?: string;
  zones: ZoneStatus[];
  routine: RoutineStep[];
  logs: string[];
  disclaimer: string;
  trace?: ExplainabilityTrace;
  safetyFlags?: SafetyTrigger[];
  recoveryMode?: boolean;
}

export interface VaultRecord {
  id: string;
  uid: string;
  timestamp: string;
  assessmentId: string;
  assessment: AssessmentResult;
  profileSnapshot: UserProfile;
  imageSignals: ImageSignal[];
  questionnaire?: Record<string, any>;
  ruleTriggered: string[];
  simulatorSnapshotId?: string;
  explainabilityTraceId: string;
  version: number;
  createdAt: string;
}

export interface ZoneStatus {
  id: string;
  name: string;
  status: 'Optimal' | 'Monitor' | 'Critical';
  value: number;
  notes: string;
}

export interface ShapeParameters {
  foreheadHeight: number;
  jawWidth: number;
  cheekProminence: number;
  chinProjection: number;
  faceRoundness: number;
}

export enum AppView {
  AUTH = 'AUTH',
  DASHBOARD = 'DASHBOARD'
}

export interface IngredientRule {
  ingredientA: string;
  ingredientB: string;
  interaction: 'CONFLICT' | 'NEUTRAL' | 'SYNERGY';
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  description: string;
  sourceRef: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  entityId: string;
  integrityHash: string;
}

export interface SimulatorState {
  id: string;
  timestamp: string;
  mode: 'FACE' | 'BODY';
  selectedZone: string | null;
  shapeParams: ShapeParameters;
  zones: ZoneStatus[];
}

export interface EngineLog {
  timestamp: string;
  module: string;
  event: string;
  value: string;
  trace_id: string;
}
