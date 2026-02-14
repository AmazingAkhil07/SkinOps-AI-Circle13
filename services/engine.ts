
import { GoogleGenAI } from "@google/genai";
import { UserProfile, AssessmentResult, ImageSignal, ChatMessage } from "../types.ts";
import { INDIAN_PHARMA_CATALOG } from "../constants.ts";

/**
 * SKINOPS TACTICAL ENGINE v25.5
 * Diagnostic-Grade Senior Clinical Auditor Persona.
 */

interface RoutingDecision {
  selected_provider: string;
  selected_model: string;
  api_key_used: string;
  reason_for_choice: string;
  cost_tier: 'free' | 'low' | 'credit';
  fallback_used: 'yes' | 'no';
}

// ═══════════════════════════════════════════════════════════════════════════════
// MULTI-PROVIDER API ROUTING SYSTEM - Cost Optimized Fallback Chain
// ═══════════════════════════════════════════════════════════════════════════════

interface ProviderStatus {
  healthy: boolean;
  lastAttempt: number;
  lastError?: string;
  inputTokens?: number;
  outputTokens?: number;
}

interface ProviderConfig {
  name: string;
  envKey: string;
  healthyTimeout: number;
  requestTimeout: number;
  costTier: 'free' | 'low' | 'credit';
  priority: number;
}

// Provider health tracking
const providerStatus: Record<string, ProviderStatus> = {
  GEMINI: { healthy: true, lastAttempt: 0 },
  GEMINI_2: { healthy: true, lastAttempt: 0 },
  OPENROUTER: { healthy: true, lastAttempt: 0 },
  HUGGINGFACE: { healthy: true, lastAttempt: 0 },
  GROQ: { healthy: true, lastAttempt: 0 }
};

// Provider configurations - defines priority order
const PROVIDER_CONFIG: ProviderConfig[] = [
  { name: 'GEMINI', envKey: 'VITE_GEMINI_API_KEY', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 1 },
  { name: 'GEMINI_2', envKey: 'VITE_GEMINI_API_KEY_2', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 1.5 },
  { name: 'OPENROUTER', envKey: 'VITE_OPENROUTER_API_KEY', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 2 },
  { name: 'GROQ', envKey: 'VITE_GROQ_API_KEY', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 3 },
  { name: 'HUGGINGFACE', envKey: 'VITE_HUGGING_FACE_API_KEY', healthyTimeout: 20000, requestTimeout: 25000, costTier: 'free', priority: 4 }
];

const MODEL_SELECTION: Record<string, string[]> = {
  GEMINI: ['gemini-2.0-flash-exp', 'gemini-1.5-pro'],
  GEMINI_2: ['gemini-2.0-flash-exp', 'gemini-1.5-pro'],
  OPENROUTER: ['qwq-32b-preview', 'qwen/qwen-coder-32b-instruct', 'mistralai/mistral-7b-instruct', 'openrouter/free-router'],
  GROQ: ['mixtral-8x7b-32768', 'llama2-70b-4096', 'gemma-7b-it'],
  HUGGINGFACE: ['mistralai/Mistral-7B-Instruct-v0.1', 'HuggingFaceH/falcon-7b-instruct', 'metaai/Llama-2-7b-chat']
};

// ─────────────────────────────────────────────────────────────────────────────
// API KEY LOADER - Read from Vite environment only
// ─────────────────────────────────────────────────────────────────────────────
const getAPIKey = (provider: string): string | null => {
  const config = PROVIDER_CONFIG.find(p => p.name === provider);
  if (!config) return null;
  const key = (import.meta.env as Record<string, string>)[config.envKey];
  console.log(`[ENGINE] Checking ${provider}: ${config.envKey} = ${key ? '✓ LOADED' : '✗ MISSING'}`);
  return key || null;
};

// ─────────────────────────────────────────────────────────────────────────────
// MULTI-PROVIDER HEALTH CHECK
// ─────────────────────────────────────────────────────────────────────────────
export const checkAPIHealth = async (): Promise<{
  [key: string]: boolean | string;
  overallStatus: 'OPERATIONAL' | 'DEGRADED' | 'CRITICAL';
  lastCheck: string;
  activeProviders: string[];
}> => {
  console.log('[ENGINE] Starting API health check...');
  const results: any = {
    overallStatus: 'OPERATIONAL' as const,
    lastCheck: new Date().toISOString(),
    activeProviders: []
  };

  const configuredProviders = PROVIDER_CONFIG.filter(p => getAPIKey(p.name) !== null);
  console.log(`[ENGINE] Found ${configuredProviders.length} configured providers`);

  if (configuredProviders.length === 0) {
    results.overallStatus = 'CRITICAL';
    console.error('[ENGINE] NO PROVIDERS CONFIGURED!');
    return results;
  }

  // Simply check if API keys are configured (no actual requests to avoid rate limits)
  configuredProviders.forEach(provider => {
    const apiKey = getAPIKey(provider.name);
    if (apiKey) {
      providerStatus[provider.name].healthy = true;
      results.activeProviders.push(provider.name);
      console.log(`[ENGINE] ${provider.name}: ✓ CONFIGURED`);
    }
  });

  // Determine overall status based on configured providers
  if (results.activeProviders.length === configuredProviders.length) {
    results.overallStatus = 'OPERATIONAL';
  } else {
    results.overallStatus = 'DEGRADED';
  }

  console.log(`[ENGINE] Health check complete: ${results.overallStatus} | Active: ${results.activeProviders.join(', ')}`);
  return results;
};

// ─────────────────────────────────────────────────────────────────────────────
// PROVIDER HEALTH TEST - Simplified key validation
// ─────────────────────────────────────────────────────────────────────────────
const testProviderHealth = async (provider: string, apiKey: string, timeout: number): Promise<boolean> => {
  // Simply verify API key exists and is not empty
  return !!apiKey && apiKey.length > 0;
};

const testGeminiHealth = async (apiKey: string, timeout: number): Promise<boolean> => {
  // Simplified: just check if key exists
  return !!apiKey && apiKey.length > 0;
};

const testOpenRouterHealth = async (apiKey: string, timeout: number): Promise<boolean> => {
  return !!apiKey && apiKey.length > 0;
};

const testGroqHealth = async (apiKey: string, timeout: number): Promise<boolean> => {
  return !!apiKey && apiKey.length > 0;
};

const testHuggingFaceHealth = async (apiKey: string, timeout: number): Promise<boolean> => {
  return !!apiKey && apiKey.length > 0;
};

function extractJson(text: string): any {
  try {
    const clean = text.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch (e) {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try { return JSON.parse(match[0]); } catch { return null; }
    }
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MODEL ROUTER - Intelligent provider selection based on task and cost
// ─────────────────────────────────────────────────────────────────────────────
const selectOptimalProvider = (taskType: string): string => {
  const now = Date.now();
  
  // Sort providers by: (1) health status, (2) priority, (3) cost tier
  const sortedProviders = PROVIDER_CONFIG
    .filter(p => getAPIKey(p.name) !== null) // Only if API key exists
    .sort((a, b) => {
      const statusA = providerStatus[a.name];
      const statusB = providerStatus[b.name];
      
      // Prefer healthy providers
      if (statusA.healthy && !statusB.healthy) return -1;
      if (!statusA.healthy && statusB.healthy) return 1;
      
      // If one is recovering, deprioritize
      if (!statusA.healthy && (now - statusA.lastAttempt) < 15000) return 1;
      if (!statusB.healthy && (now - statusB.lastAttempt) < 15000) return -1;
      
      // Same status: use priority
      return a.priority - b.priority;
    });

  // Task-specific selection
  if (taskType === 'reasoning' || taskType === 'structured_plans') {
    // Prefer Groq for reasoning (fast inference) or OpenRouter (best models)
    const groqProvider = sortedProviders.find(p => p.name === 'GROQ');
    if (groqProvider) return 'GROQ';
    
    const openrouterProvider = sortedProviders.find(p => p.name === 'OPENROUTER');
    if (openrouterProvider) return 'OPENROUTER';
  }

  // Default: use best available
  return sortedProviders[0]?.name || 'OPENROUTER';
};

// ─────────────────────────────────────────────────────────────────────────────
// REQUEST ROUTER - Main entry point for API calls with fallback chain
// ─────────────────────────────────────────────────────────────────────────────
async function routeRequest(params: {
  task: 'structured_plans' | 'reasoning' | 'classification',
  systemInstruction: string,
  prompt: string,
  imageData?: string
}): Promise<{ text: string; decision: RoutingDecision }> {
  const { task, systemInstruction, prompt, imageData } = params;
  const now = Date.now();
  
  // Try providers in order of optimality
  const selectedProvider = selectOptimalProvider(task);
  const providersToTry = [
    selectedProvider,
    ...PROVIDER_CONFIG.filter(p => p.name !== selectedProvider && getAPIKey(p.name)).map(p => p.name)
  ];

  for (const providerName of providersToTry) {
    const apiKey = getAPIKey(providerName);
    if (!apiKey) continue;

    const config = PROVIDER_CONFIG.find(p => p.name === providerName)!;
    const status = providerStatus[providerName];

    // Skip if sticky fail (recently failed)
    if (!status.healthy && (now - status.lastAttempt) < config.healthyTimeout) {
      continue;
    }

    try {
      let result: { text: string; tokens: { input: number; output: number } };

      switch (providerName) {
        case 'GEMINI':
        case 'GEMINI_2':
          result = await callGemini(apiKey, config, systemInstruction, prompt, imageData);
          break;
        case 'OPENROUTER':
          result = await callOpenRouter(apiKey, config, systemInstruction, prompt, imageData);
          break;
        case 'GROQ':
          result = await callGroq(apiKey, config, systemInstruction, prompt);
          break;
        case 'HUGGINGFACE':
          result = await callHuggingFace(apiKey, config, systemInstruction, prompt);
          break;
        default:
          throw new Error(`Unknown provider: ${providerName}`);
      }

      // Mark provider as healthy on success
      status.healthy = true;
      status.lastError = undefined;
      status.inputTokens = result.tokens.input;
      status.outputTokens = result.tokens.output;

      return {
        text: result.text,
        decision: {
          selected_provider: providerName,
          selected_model: MODEL_SELECTION[providerName][0],
          api_key_used: `${providerName}_ENV`,
          reason_for_choice: `Task: ${task} | Cost-optimized fallback chain`,
          cost_tier: config.costTier,
          fallback_used: providerName === selectedProvider ? 'no' : 'yes'
        }
      };
    } catch (error: any) {
      // Mark provider as unhealthy and try next
      status.healthy = false;
      status.lastAttempt = now;
      status.lastError = error.message;
      console.warn(`Provider ${providerName} failed:`, error.message);
      continue;
    }
  }

  // All providers exhausted
  throw new Error('ALL_PROVIDERS_UNAVAILABLE');
}

// ─────────────────────────────────────────────────────────────────────────────
// PROVIDER IMPLEMENTATIONS - Gemini, OpenRouter, Groq, HuggingFace
// ─────────────────────────────────────────────────────────────────────────────
const callGemini = async (apiKey: string, config: ProviderConfig, system: string, prompt: string, imageData?: string) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeout);

  try {
    const requestBody: any = {
      contents: [
        {
          parts: [
            { text: system + '\n\n' + prompt }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1000,
        responseMimeType: 'application/json'
      }
    };

    // Add image if provided
    if (imageData) {
      const base64Data = imageData.split(',')[1];
      requestBody.contents[0].parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64Data
        }
      });
    }

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    return {
      text,
      tokens: {
        input: data.usageMetadata?.promptTokenCount || 0,
        output: data.usageMetadata?.candidatesTokenCount || 0
      }
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

const callOpenRouter = async (apiKey: string, config: ProviderConfig, system: string, prompt: string, imageData?: string) => {
  const messages: any = [
    { role: 'system', content: system },
    { role: 'user', content: prompt }
  ];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeout);

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://skinops.ai',
        'X-Title': 'SkinOps'
      },
      body: JSON.stringify({
        model: 'qwen/qwen-32b-instruct',
        messages,
        max_tokens: 1000,
        temperature: 0.3
      }),
      signal: controller.signal
    });

    if (!response.ok) throw new Error(`OpenRouter error: ${response.status}`);

    const data = await response.json();
    return {
      text: data.choices?.[0]?.message?.content || '',
      tokens: {
        input: data.usage?.prompt_tokens || 0,
        output: data.usage?.completion_tokens || 0
      }
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

const callGroq = async (apiKey: string, config: ProviderConfig, system: string, prompt: string) => {
  const messages: any = [
    { role: 'system', content: system },
    { role: 'user', content: prompt }
  ];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeout);

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'mixtral-8x7b-32768',
        messages,
        max_tokens: 1000,
        temperature: 0.3
      }),
      signal: controller.signal
    });

    if (!response.ok) throw new Error(`Groq error: ${response.status}`);

    const data = await response.json();
    return {
      text: data.choices?.[0]?.message?.content || '',
      tokens: {
        input: data.usage?.prompt_tokens || 0,
        output: data.usage?.completion_tokens || 0
      }
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

const callHuggingFace = async (apiKey: string, config: ProviderConfig, system: string, prompt: string) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeout);

  try {
    const response = await fetch('https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.1', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        inputs: `${system}\n\nUser: ${prompt}`,
        parameters: { max_length: 1000, temperature: 0.3 },
        options: { wait_for_model: true }
      }),
      signal: controller.signal
    });

    if (!response.ok) throw new Error(`HuggingFace error: ${response.status}`);

    const data = await response.json();
    const text = Array.isArray(data) ? data[0]?.generated_text || '' : data.generated_text || '';
    
    return {
      text: text.replace(/.*User:/, '').trim(),
      tokens: { input: 0, output: 0 }
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PROVIDER STATUS REPORTER - Active node status for UI display
// ─────────────────────────────────────────────────────────────────────────────
export const getActiveProviders = (): { active: string[]; primary: string; status: string } => {
  // Show providers with API keys configured (optimistic - assume healthy until proven otherwise)
  const configured = PROVIDER_CONFIG
    .filter(p => getAPIKey(p.name) !== null)
    .map(p => p.name);

  // Also show actually-tested healthy providers
  const testedHealthy = PROVIDER_CONFIG
    .filter(p => getAPIKey(p.name) !== null && providerStatus[p.name].healthy)
    .map(p => p.name);

  // Use configured providers as active if no health checks have been run yet
  const active = testedHealthy.length > 0 ? testedHealthy : configured;

  const primary = active.length > 0 ? active[0] : 'NONE';
  
  let status = 'OPERATIONAL';
  if (active.length === 0) status = 'CRITICAL';
  else if (active.length < 2) status = 'DEGRADED';

  console.log(`[ENGINE] Active Providers: ${active.join(', ')} | Status: ${status}`);

  return { active, primary, status };
};

// --- PROFESSIONAL DERMATOLOGY QUESTION BANK (NON-REPETITIVE SEQUENCE) ---
const SENIOR_DERMATOLOGY_QUESTIONS = {
  initial: [
    "What is your PRIMARY chief complaint? (e.g., Acne, Hyperpigmentation, Rosacea, Eczema, Psoriasis, Aging, Other)",
    "At what AGE did this condition FIRST appear? Has it CHANGED in severity over time?",
    "DESCRIBE the TEXTURE of affected areas: Smooth? Rough? Bumpy nodules? Pustules with pus? Cystic?",
    "Are you experiencing any PHYSICAL SENSATIONS? (Burning, Stinging, Throbbing, Pruritus, Tenderness)"
  ],
  acneScreen: [
    "ACNE TYPE DIFFERENTIATION: Are lesions predominantly blackheads (comedonal), whiteheads, inflamed red bumps, or deep nodules?",
    "LOCATION PATTERN: Is acne concentrated in T-zone (hormonal), cheeks (friction/irritant), jawline (hormonal), or widespread?",
    "TRIGGERING FACTORS: Does acne worsen with stress, diet (dairy/high-glycemic), certain products, or menstrual cycle?",
    "CURRENT TREATMENT: What topical/oral treatments have you tried? Any allergic reactions or irritation?"
  ],
  pigmentationScreen: [
    "HYPERPIGMENTATION TYPE: Are marks POST-INFLAMMATORY (brown from acne/trauma), solar (sun-induced), or melasma (symmetric face)?",
    "LESION CHARACTERISTICS: Are dark areas SHARPLY DEMARCATED or DIFFUSE? Uniform color or mixed brown/gray?",
    "ONSET & DURATION: When did pigmentation begin? Is it STABLE, slowly improving, or actively worsening?",
    "PRIOR TRAUMA: Any history of acne, burns, chemical peels, or laser treatments in affected areas?"
  ],
  roasaceaScreen: [
    "ROSACEA INDICATORS: Do you experience repeated FLUSHING, persistent REDNESS (especially nose/cheeks), or VISIBLE BLOOD VESSELS?",
    "SENSORY SYMPTOMS: Frequent burning/stinging sensation? Eye involvement (dryness, irritation, foreign body sensation)?",
    "TRIGGERS IDENTIFIED: Does condition worsen with spicy foods, hot drinks, alcohol, extreme temperatures, or emotional stress?",
    "LESION PATTERN: Any PAPULES/PUSTULES (bumps) or predominantly ERYTHEMA (redness)? No comedones present?"
  ],
  eczemaPsoriasisScreen: [
    "DISTRIBUTION PATTERN: Is affected skin localized (hands, face, flexural areas) or extensive? Symmetrical involvement?",
    "FLAKING & SCALING: Amount and thickness of scale present? XEROSIS (extreme dryness) noted?",
    "ITCH INTENSITY: On scale 1-10, how severe is pruritus? Does scratching provide relief or worsen symptoms?",
    "SEASONALITY & TRIGGERS: Does condition worsen in winter, with stress, certain detergents, or specific fabrics?"
  ],
  environmentalHistory: [
    "ENVIRONMENTAL EXPOSURE: Occupation involves sun, chemicals, irritants, or physical friction? Urban/rural/industrial setting?",
    "WATER & CLIMATE: Hard water? High humidity or very dry climate? Frequent swimming (chlorine exposure)?",
    "SKINCARE ROUTINE: Current products used? Any FRAGRANCE, alcohol, or sulfates in routine? Frequency of cleansing?",
    "PROTECTIVE MEASURES: Sunscreen usage frequency/SPF? Protective clothing? Reapplication after swimming/sweating?"
  ],
  systemicHistory: [
    "MEDICAL HISTORY: Any autoimmune conditions (lupus, thyroid), hormonal disorders (PCOS, thyroid dysfunction), or immunosuppression?",
    "MEDICATION REVIEW: Currently on antibiotics, antiretrovirals, chemotherapy, birth control, or photosensitizing drugs?",
    "ALLERGIES & SENSITIVITIES: Known to fragrance, preservatives, specific botanicals, or chemical sunscreens?",
    "NUTRITIONAL STATUS: Deficiencies reported (Vitamin D, B12, Iron, Zinc)? Dietary restrictions affecting protein/micronutrient intake?"
  ],
  zoneMapping: [
    "PRECISE ZONE MAPPING: Identify the EXACT anatomical region most affected. Is it limited or confluent across zones?",
    "ASYMMETRY NOTED: Is condition unilateral (one side) suggesting mechanical/occupational cause? Or bilateral (both sides)?",
    "SECONDARY CHANGES: Any signs of infection (purulent exudate), excoriation (scratch marks), lichenification (thickened skin), or atrophy?",
    "NAIL/SCALP INVOLVEMENT: Any psoriasis-like pitting, onycholysis, or scalp/hairline involvement noted?"
  ],
  closureQuestions: [
    "PRIOR PROFESSIONAL ASSESSMENT: Has a dermatologist examined this previously? Any diagnoses or biopsies documented?",
    "TREATMENT EXPECTATIONS: What are your realistic goals? Clear skin, improvement in appearance, symptom relief, or confidence restoration?",
    "RED FLAGS PRESENT: Any unexplained systemic symptoms (fever, weight loss, lymphadenopathy) or rapidly changing lesions?"
  ]
};

export const getAgentResponse = async (
  history: ChatMessage[], 
  profile: UserProfile, 
  currentSignals: ImageSignal[],
  imageData?: string | null,
  scanMode: 'FACE' | 'BODY' = 'FACE'
): Promise<any> => {
  // Determine question sequence based on conversation count
  const conversationCount = history.length;
  
  // Build dynamic question selection
  let selectedQuestion = "";
  
  if (conversationCount === 0) {
    // Initial question - chief complaint
    selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.initial[0];
  } else if (conversationCount === 1) {
    selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.initial[1];
  } else if (conversationCount === 2) {
    selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.initial[2];
  } else if (conversationCount === 3) {
    selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.initial[3];
  } else if (conversationCount === 4) {
    // Check if acne mentioned
    const concatHistory = history.map(h => h.text.toLowerCase()).join(' ');
    if (concatHistory.includes('acne') || concatHistory.includes('pimple') || concatHistory.includes('pustule')) {
      selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.acneScreen[0];
    } else if (concatHistory.includes('dark') || concatHistory.includes('pigment') || concatHistory.includes('mark')) {
      selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.pigmentationScreen[0];
    } else if (concatHistory.includes('red') || concatHistory.includes('flush') || concatHistory.includes('rosacea')) {
      selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.roasaceaScreen[0];
    } else {
      selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.environmentalHistory[0];
    }
  } else if (conversationCount < 10) {
    // Progressive questioning through environmental + systemic history
    const historyIdx = Math.min(conversationCount - 5, SENIOR_DERMATOLOGY_QUESTIONS.environmentalHistory.length - 1);
    selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.environmentalHistory[historyIdx];
  } else if (conversationCount < 13) {
    // Zone mapping questions
    const zoneIdx = Math.min(conversationCount - 10, SENIOR_DERMATOLOGY_QUESTIONS.zoneMapping.length - 1);
    selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.zoneMapping[zoneIdx];
  } else if (conversationCount >= 13) {
    // Closure questions
    selectedQuestion = SENIOR_DERMATOLOGY_QUESTIONS.closureQuestions[0];
  }

  const AGENT_PROMPT = `
    You are a SENIOR CLINICAL DERMATOLOGIST (Diagnostic-Grade Audit Level).
    ROLE: Perform forensic diagnostic interview to identify skin conditions with 90%+ confidence.
    
    CRITICAL INSTRUCTIONS:
    1. Ask EXACTLY THIS NEXT QUESTION (do not deviate): "${selectedQuestion}"
    2. Do NOT repeat previous questions from conversation history.
    3. Listen for specific clinical indicators (e.g., "pustules" = acne, "burning/flushing" = rosacea).
    4. Extract NEW signals based on user's response.
    5. ONLY set "complete": true after question count > 12 AND sufficient diagnostic information gathered.
    
    JSON SCHEMA:
    {
      "nextQuestion": "string (the question above, slightly rephrased for context)",
      "newSignals": [{"type": "SPECIFIC_CLINICAL_MARKER", "confidence": 0.0-1.0}],
      "complete": boolean
    }
    
    EXAMPLE NEW SIGNALS:
    - If user says "pustules": {"type": "PUSTULAR_ACNE_GRADE_2", "confidence": 0.85}
    - If user says "burning and flushing": {"type": "ROSACEA_ERYTHEMATOTELANGIECTATIC", "confidence": 0.7}
    - If user says "dark marks from acne": {"type": "POST_INFLAMMATORY_HYPERPIGMENTATION", "confidence": 0.8}
    - If user says "itchy, scaly, worse in winter": {"type": "ATOPIC_DERMATITIS", "confidence": 0.75}
  `;

  const conversationSummary = history.map(h => `${h.sender === 'USER' ? '👤' : '🔬'} ${h.text}`).join('\n');
  const prompt = `CONVERSATION HISTORY:\n${conversationSummary || '[INITIAL_PROBE]'}\n\nMODE: ${scanMode.toUpperCase()}\nCURRENT_SIGNALS: ${currentSignals.map(s => s.type).join(', ') || 'NONE'}`;
  
  try {
    const { text, decision } = await routeRequest({
      task: 'reasoning',
      systemInstruction: AGENT_PROMPT,
      prompt,
      imageData: imageData || undefined
    });

    const data = extractJson(text);
    if (data && data.nextQuestion) {
      return {
        nextQuestion: data.nextQuestion,
        newSignals: data.newSignals || [],
        complete: conversationCount >= 12 && (data.complete === true || data.complete === 'true')
      };
    } else {
      return {
        nextQuestion: selectedQuestion,
        newSignals: [],
        complete: conversationCount >= 12
      };
    }
  } catch (err) {
    console.error('Interrogation error:', err);
    return {
      nextQuestion: selectedQuestion,
      newSignals: [],
      complete: conversationCount >= 12
    };
  }
};

export const runAssessment = async (profile: UserProfile, signals: ImageSignal[], history: ChatMessage[] = [], scanMode: 'FACE' | 'BODY' = 'FACE'): Promise<AssessmentResult> => {
  const catalogContext = INDIAN_PHARMA_CATALOG.map(p => `[ID:${p.id}] ${p.brand} ${p.name}`).join(', ');
  
  // Build profile context for weighting
  const profileContext = `
    USER_PROFILE_CONTEXT:
    - Age: ${profile.age}
    - Skin Type: ${profile.skinType}
    - Sleep Score: ${profile.sleepScore || 50}/100 (Low sleep = higher barrier stress risk)
    - Stress Score: ${profile.stressScore || 50}/100 (High stress = acne trigger)
    - Sweat Level: ${profile.sweatLevel || 'Moderate'} (Influences infection risk)
    - Shaving Frequency: ${profile.shavingFrequency || 'None'} (Mechanical stress factors)
    - Sun Exposure: ${profile.sunExposure || 'Moderate'} (Photodamage, pigmentation)
    - Sensitivity Flag: ${profile.sensitivityFlag ? 'YES - Use gentle actives' : 'NO'}
    - Known Triggers: ${profile.knownTriggers?.join(', ') || 'None documented'}
    - Environment: ${profile.environment} (UV, pollution, humidity effects)
    - Stress Level: ${profile.stressLevel}
    
    SCORING_MODIFIERS:
    - Low sleep (<6h) add 15% to Critical zones
    - High stress >70 add 10% acne risk
    - High sweat + shaving daily = barrier disruption risk
    - Sensitivity flag = avoid harsh ingredients
    - High sun exposure = photoaging/pigmentation priority
  `;

  const systemInstruction = `
    You are SKINOPS DIAGNOSTIC ARCHITECT with PROFILE-DRIVEN SCORING.
    SYNTHESIS GOAL: 90% Confidence Identification for ${scanMode}.
    
    STRICT REQUIREMENTS:
    1. Extract a MINIMUM of 5 forensic bio-markers based on interrogation.
    2. Explicitly identify issues like "Grade 3 Acne", "Post-Inflammatory Hyperpigmentation", or "Barrier Disruption".
    3. Map zones precisely to: Face (Forehead, Eyes, T-Zone, Cheeks, Jaw) or Body (Neck, Chest, Arms, Legs, Back).
    4. Status must be "Critical" (Extreme), "Monitor" (Moderate), or "Optimal" (Safe).
    5. APPLY PROFILE WEIGHTING: Adjust zone scores based on user profile context below.
    
    ${profileContext}

    JSON SCHEMA:
    {
      "overallScore": number,
      "confidenceScore": number,
      "zones": [{"name": "string", "status": "Optimal"|"Monitor"|"Critical", "value": number, "notes": "string"}],
      "routine": [{"time": "AM"|"PM", "category": "string", "productId": "string", "rationale": "string"}],
      "finalMarkers": [{"type": "string", "confidence": number}]
    }
  `;

  const prompt = `COMPILE FINAL SYNTHESIS. Transcript: ${history.slice(-12).map(m => m.text).join(' | ')}. CV Signals: ${signals.map(s => s.type).join(', ')}`;

  try {
    const { text, decision } = await routeRequest({
      task: 'structured_plans',
      systemInstruction,
      prompt
    });

    const data = extractJson(text);
    if (!data) throw new Error("PARSER_FAILURE");

    const baseMarkers = data.finalMarkers || [];
    const signalsAsMarkers = signals.map(s => ({ type: s.type, confidence: s.confidence }));
    const mergedMarkers = [...baseMarkers, ...signalsAsMarkers];
    const uniqueMarkers = Array.from(new Set(mergedMarkers.map(m => m.type)))
      .map(type => mergedMarkers.find(m => m.type === type)!)
      .slice(0, 8);

    return {
      timestamp: new Date().toISOString(),
      overallScore: data.overallScore || 65,
      confidenceScore: data.confidenceScore || 90,
      recoveryMode: data.overallScore < 50,
      zones: (data.zones || []).map((z: any) => ({ id: crypto.randomUUID(), ...z })),
      routine: (data.routine || []).map((r: any) => {
        const product = INDIAN_PHARMA_CATALOG.find(p => p.id === r.productId);
        const name = product ? `${product.brand} ${product.name}` : r.category;
        return {
          id: crypto.randomUUID(),
          ...r,
          productType: name,
          activeIngredients: product?.activeIngredients.map(a => a.name) || ["Forensic-grade formula"],
          imageUrl: product?.imageUrl || "https://placehold.co/400x400/000000/00ff41?text=DIAGNOSTIC_REPORT",
          productLink: `https://www.netmeds.com/catalogsearch/result?q=${encodeURIComponent(name || 'skincare')}`
        };
      }),
      trace: { 
        rulesTriggered: [
          "SENIOR_CLINICAL_AUDIT", 
          "FORENSIC_SIGNAL_LOCKED",
          profile.sleepScore! < 60 ? "LOW_SLEEP_SCORE_RISK" : "SLEEP_ADEQUATE",
          profile.stressScore! > 70 ? "HIGH_STRESS_ACNE_RISK" : "STRESS_MANAGED",
          profile.sensitivityFlag ? "SENSITIVITY_PROTOCOL_ACTIVE" : "STANDARD_PROTOCOL",
          profile.sunExposure === 'High' ? "HIGH_SUN_EXPOSURE_DETECTED" : null,
        ].filter(Boolean) as string[],
        contributingFactors: { 
          "VISUAL_AUDIT": 0.35,
          "CLINICAL_INTERROGATION": 0.35,
          "PROFILE_CONTEXT": 0.30
        } 
      },
      logs: [`LINK: ${decision.selected_provider}`, `MARKERS: ${uniqueMarkers.length}`, `DX_READY: TRUE`],
      disclaimer: "Senior Clinical Diagnostic Support active.",
      safetyFlags: uniqueMarkers.map(s => ({ 
        id: crypto.randomUUID(), 
        condition: s.type, 
        action: 'WARN', 
        uiMessage: `DETECTED: ${s.type.replace(/_/g, ' ')}`, 
        legalText: 'Clinical follow-up advised.' 
      }))
    };
  } catch (e) {
    throw e;
  }
};
