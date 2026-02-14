
// --- CONFIGURATION SCHEMA ---

// Vite environment variables (prefixed with VITE_ to be exposed to client)
const getEnv = (key: string): string => {
  // Use import.meta.env for Vite apps
  const value = (import.meta.env as Record<string, string>)[`VITE_${key}`];
  if (!value) {
    console.error(`CONFIGURATION ERROR — KEY NOT FOUND IN ENV: ${key}. Please add to .env.local`);
  }
  return value || '';
};

export const ENV_CONFIG = {
  API_ENDPOINT: (import.meta.env as Record<string, string>)['VITE_API_BASE_URL'] || 'http://localhost:8000/api/v1',
  IS_PROD: (import.meta.env as Record<string, string>)['MODE'] === 'production',
  GEMINI_MODEL: 'gemini-3-flash-preview',
  // Feature Flags
  ENABLE_SIMULATOR: true,
  ENABLE_INDIAN_CATALOG: true,
  STRICT_MODE: true, // Enforce medical disclaimers
};

export const ML_INFERENCE_CONFIG = {
  model: ENV_CONFIG.GEMINI_MODEL,
  temperature: 0.2, // Low temp for deterministic, clinical output
  topK: 40,
  topP: 0.95,
  maxOutputTokens: 2048,
  thinkingConfig: { thinkingBudget: 1024 },
};

export const FIREBASE_CONFIG = {
  apiKey: getEnv('NEXT_PUBLIC_FIREBASE_API_KEY'),
  authDomain: getEnv('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN'),
  projectId: getEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID'),
  storageBucket: getEnv('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: getEnv('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'),
  appId: getEnv('NEXT_PUBLIC_FIREBASE_APP_ID'),
  measurementId: getEnv('NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID'),
};

export const SERVICE_KEYS = {
  OPENROUTER: getEnv('OPENROUTER_API_KEY'),
  HUGGING_FACE: getEnv('HUGGING_FACE_API_KEY'),
  GROQ: getEnv('GROQ_API_KEY'),
};

export const getHeaders = (token?: string) => ({
  'Content-Type': 'application/json',
  'Authorization': token ? `Bearer ${token}` : '',
  'X-Client-Version': '1.0.0-SKINOPS',
});
