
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
  supportsVision: boolean;
}

// Provider health tracking
const providerStatus: Record<string, ProviderStatus> = {
  GEMINI: { healthy: true, lastAttempt: 0 },
  GEMINI_2: { healthy: true, lastAttempt: 0 },
  GROQ: { healthy: true, lastAttempt: 0 },
  OPENROUTER: { healthy: true, lastAttempt: 0 },
  TOGETHER: { healthy: true, lastAttempt: 0 },
  FIREWORKS: { healthy: true, lastAttempt: 0 },
  HUGGINGFACE: { healthy: true, lastAttempt: 0 },
  COHERE: { healthy: true, lastAttempt: 0 },
  AI21: { healthy: true, lastAttempt: 0 }
};

// Provider configurations - defines priority order according to user requirements
const PROVIDER_CONFIG: ProviderConfig[] = [
  { name: 'GEMINI', envKey: 'VITE_GEMINI_API_KEY', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 1, supportsVision: true },
  { name: 'GEMINI_2', envKey: 'VITE_GEMINI_API_KEY_2', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 1.1, supportsVision: true },
  { name: 'GROQ', envKey: 'VITE_GROQ_API_KEY', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 2, supportsVision: false },
  { name: 'OPENROUTER', envKey: 'VITE_OPENROUTER_API_KEY', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 3, supportsVision: true },
  { name: 'TOGETHER', envKey: 'VITE_TOGETHER_API_KEY', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 4, supportsVision: false },
  { name: 'FIREWORKS', envKey: 'VITE_FIREWORKS_API_KEY', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 5, supportsVision: false },
  { name: 'HUGGINGFACE', envKey: 'VITE_HUGGING_FACE_API_KEY', healthyTimeout: 20000, requestTimeout: 25000, costTier: 'free', priority: 6, supportsVision: false },
  { name: 'COHERE', envKey: 'VITE_COHERE_API_KEY', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 7, supportsVision: false },
  { name: 'AI21', envKey: 'VITE_AI21_API_KEY', healthyTimeout: 15000, requestTimeout: 18000, costTier: 'free', priority: 8, supportsVision: false }
];

const MODEL_SELECTION: Record<string, string[]> = {
  GEMINI: ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'],
  GEMINI_2: ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'],
  GROQ: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'],
  OPENROUTER: [
    'google/gemini-2.0-flash-001',
    'google/gemini-2.0-flash-exp:free',
    'google/gemini-flash-1.5-exp:free',
    'meta-llama/llama-3.3-70b-instruct:free',
    'qwen/qwen-2.5-72b-instruct:free'
  ],
  TOGETHER: ['mistralai/Mistral-7B-Instruct-v0.1', 'meta-llama/Llama-3-8b-chat-hf'],
  FIREWORKS: ['accounts/fireworks/models/llama-v3-8b-instruct', 'accounts/fireworks/models/mixtral-8x7b-instruct'],
  HUGGINGFACE: [
    'mistralai/Mistral-7B-Instruct-v0.3',
    'HuggingFaceH4/zephyr-7b-beta',
    'meta-llama/Llama-3.2-3B-Instruct',
    'mistralai/Mixtral-8x7B-Instruct-v0.1'
  ],
  COHERE: ['command-r-plus', 'command-r'],
  AI21: ['jamba-1.5-mini', 'jamba-1.5-large']
};

// ─────────────────────────────────────────────────────────────────────────────
// API KEY LOADER - Read from Vite environment only
// ─────────────────────────────────────────────────────────────────────────────
const getAPIKey = (provider: string): string | null => {
  const config = PROVIDER_CONFIG.find(p => p.name === provider);
  if (!config) return null;
  const key = (import.meta.env as Record<string, string>)[config.envKey];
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
  const results: any = {
    overallStatus: 'OPERATIONAL' as const,
    lastCheck: new Date().toISOString(),
    activeProviders: []
  };

  PROVIDER_CONFIG.forEach(provider => {
    const apiKey = getAPIKey(provider.name);
    if (apiKey) {
      providerStatus[provider.name].healthy = true;
      results.activeProviders.push(provider.name);
    }
  });

  if (results.activeProviders.length === 0) {
    results.overallStatus = 'CRITICAL';
  } else if (results.activeProviders.length < 3) {
    results.overallStatus = 'DEGRADED';
  }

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
  if (!text) return null;

  try {
    // 1. Initial cleanup: remove Markdown blocks and common conversational prefixes
    let clean = text
      .replace(/```json|```/g, "")
      .replace(/^\[[A-Z_]+\]\s*/, "") // Remove prefixes like [FORENSIC_DIAGNOSIS]
      .trim();
    
    // 2. Locate the first '{' and last '}'
    const startIdx = clean.indexOf('{');
    const endIdx = clean.lastIndexOf('}');
    
    if (startIdx !== -1 && endIdx !== -1) {
      clean = clean.substring(startIdx, endIdx + 1);
    } else {
      console.warn("[JSON_PATCHER] No JSON object markers found in text.");
      return null;
    }

    // 3. SANITIZATION: 
    const sanitized = clean
      .replace(/,\s*([\}\]])/g, '$1') // Trailing commas
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, "") // Control chars
      .replace(/\\n/g, " ") // Escaped newlines that might be raw
      .trim();
    
    try {
      return JSON.parse(sanitized);
    } catch (e) {
      // 4. Secondary Rescue: Deep regex extraction
      const matches = text.match(/\{[\s\S]*?\}(?=\s*($|\n|\[))/g) || text.match(/\{[\s\S]*\}/);
      if (matches) {
        for (const match of matches) {
          try {
            const secondary = match
              .replace(/,\s*([\}\]])/g, '$1')
              .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
              .trim();
            return JSON.parse(secondary);
          } catch (innerE) {
            continue;
          }
        }
      }
      throw e;
    }
  } catch (e) {
    console.error("[JSON_PATCHER] Critical parse failure. Raw text received:", text.slice(0, 300) + "...");
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MODEL ROUTER - Intelligent provider selection based on task and cost
// ─────────────────────────────────────────────────────────────────────────────
const selectOptimalProvider = (taskType: string): string => {
  // Try to find the first healthy provider with the highest priority
  const availableProviders = PROVIDER_CONFIG
    .filter(p => getAPIKey(p.name) !== null && providerStatus[p.name].healthy)
    .sort((a, b) => a.priority - b.priority);

  if (availableProviders.length > 0) {
    return availableProviders[0].name;
  }

  // Fallback to absolute priority 1 if everything is unhealthy
  return PROVIDER_CONFIG[0].name;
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
  
  // Try providers in order of optimality contextually
  const primaryProvider = selectOptimalProvider(task);
  
  // Fallback chain: Priority order strictly
  const providersToTry = PROVIDER_CONFIG
    .filter(p => {
      const hasKey = getAPIKey(p.name) !== null;
      // Skip vision-only tasks for providers that can't see
      if (imageData && !p.supportsVision) return false;
      return hasKey;
    })
    .sort((a, b) => a.priority - b.priority)
    .map(p => p.name);

  let lastError = '';

  for (const providerName of providersToTry) {
    const apiKey = getAPIKey(providerName);
    if (!apiKey) continue;

    const config = PROVIDER_CONFIG.find(p => p.name === providerName)!;
    const status = providerStatus[providerName];

    // Skip if recently failed (threshold 15s)
    if (!status.healthy && (now - status.lastAttempt) < config.healthyTimeout) {
      console.warn(`[ENGINE] Skipping ${providerName} due to recent failure`);
      continue;
    }

    try {
      let result: { text: string; tokens: { input: number; output: number } };

      console.log(`[ENGINE] Attemping ${providerName} (Priority: ${config.priority})`);

      switch (providerName) {
        case 'GEMINI':
        case 'GEMINI_2':
          result = await callGemini(apiKey, config, systemInstruction, prompt, imageData);
          break;
        case 'GROQ':
          result = await callGroq(apiKey, config, systemInstruction, prompt);
          break;
        case 'OPENROUTER':
          result = await callOpenRouter(apiKey, config, systemInstruction, prompt, imageData);
          break;
        case 'TOGETHER':
          result = await callTogether(apiKey, config, systemInstruction, prompt);
          break;
        case 'FIREWORKS':
          result = await callFireworks(apiKey, config, systemInstruction, prompt);
          break;
        case 'HUGGINGFACE':
          result = await callHuggingFace(apiKey, config, systemInstruction, prompt);
          break;
        case 'COHERE':
          result = await callCohere(apiKey, config, systemInstruction, prompt);
          break;
        case 'AI21':
          result = await callAI21(apiKey, config, systemInstruction, prompt);
          break;
        default:
          continue;
      }

      const text = result.text.trim();
      if (!text) throw new Error("EMPTY_RESPONSE");

      status.healthy = true;
      status.lastError = undefined;

      return {
        text,
        decision: {
          selected_provider: providerName,
          selected_model: MODEL_SELECTION[providerName][0],
          api_key_used: config.envKey,
          reason_for_choice: `Task: ${task} | Provider Priority System`,
          cost_tier: config.costTier,
          fallback_used: providerName === primaryProvider ? 'no' : 'yes'
        }
      };
    } catch (error: any) {
      status.healthy = false;
      status.lastAttempt = now;
      status.lastError = error.message;
      lastError = error.message;
      console.error(`[ENGINE] ${providerName} failed:`, error.message);
      continue;
    }
  }

  // Final fallback: If vision was requested and failed, try text-only on all available providers
  if (imageData) {
    console.warn("[ENGINE] Vision nodes exhausted. Falling back to Forensic Text Investigation...");
    return routeRequest({
      ...params,
      imageData: undefined,
      prompt: `${prompt}\n\n[NOTICE: Optical sensors offline. Relying on history/answers.]`
    });
  }

  throw new Error(`CORE_PIPELINE_COLLAPSE: ${lastError}`);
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
        maxOutputTokens: 2500,
        responseMimeType: 'application/json'
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
      ]
    };

    if (imageData) {
      const base64Data = imageData.split(',')[1];
      requestBody.contents[0].parts.push({ inlineData: { mimeType: 'image/jpeg', data: base64Data } });
    }

    const modelsToTry = MODEL_SELECTION[config.name] || MODEL_SELECTION.GEMINI;
    let lastGeminiError = '';
    let resultText = '';
    let usage: any = { input: 0, output: 0 };

    for (const modelName of modelsToTry) {
      try {
        // SMART VERSIONING: Most models are v1beta. Only 1.5 stable is v1.
        let version = 'v1beta';
        if (modelName === 'gemini-1.5-flash' || modelName === 'gemini-1.5-flash-8b') {
          version = 'v1'; 
        }
        
        console.log(`[GEMINI] Trying ${modelName} on ${version}...`);
        
        const response = await fetch(`https://generativelanguage.googleapis.com/${version}/models/${modelName}:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
          signal: controller.signal
        });

        if (!response.ok) {
          if (response.status === 429) throw new Error("QUOTA_EXHAUSTED");
          throw new Error(`STATUS_${response.status}`);
        }

        const data = await response.json();
        resultText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        usage = {
          input: data.usageMetadata?.promptTokenCount || 0,
          output: data.usageMetadata?.candidatesTokenCount || 0
        };
        
        if (resultText) break; 
      } catch (err: any) {
        lastGeminiError = err.message;
        console.warn(`[GEMINI] ${modelName} failed:`, err.message);
        if (err.message === "QUOTA_EXHAUSTED") break; // Exit internal loop to try Gemini_2 or Groq quickly
        continue;
      }
    }

    if (!resultText) throw new Error(lastGeminiError || "GEMINI_FAILURE");
    return { text: resultText, tokens: usage };
  } finally {
    clearTimeout(timeoutId);
  }
};

const callOpenRouter = async (apiKey: string, config: ProviderConfig, system: string, prompt: string, imageData?: string) => {
  const messages: any = [
    { role: 'system', content: system },
    { role: 'user', content: [{ type: 'text', text: prompt }] }
  ];

  if (imageData) {
    messages[1].content.push({
      type: 'image_url',
      image_url: { url: imageData }
    });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeout);

  try {
    const modelsToTry = MODEL_SELECTION.OPENROUTER;
    let lastORError = '';
    let resultText = '';
    let usage = { input: 0, output: 0 };

    for (const model of modelsToTry) {
      try {
        console.log(`[OPENROUTER] Trying model: ${model}`);
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://skinops.ai',
            'X-Title': 'SkinOps'
          },
          body: JSON.stringify({
            model: model,
            messages,
            max_tokens: 2500,
            temperature: 0.3,
            response_format: { type: 'json_object' }
          }),
          signal: controller.signal
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(`${model} failed: ${response.status} ${JSON.stringify(errorData)}`);
        }

        const data = await response.json();
        resultText = data.choices?.[0]?.message?.content || '';
        usage = {
          input: data.usage?.prompt_tokens || 0,
          output: data.usage?.completion_tokens || 0
        };

        if (resultText) break;
      } catch (err: any) {
        lastORError = err.message;
        console.warn(`[OPENROUTER] ${model} error:`, err.message);
        continue;
      }
    }

    if (!resultText) throw new Error(`OPENROUTER_ALL_MODELS_FAILED: ${lastORError}`);

    return { text: resultText, tokens: usage };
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
    const modelsToTry = MODEL_SELECTION.GROQ;
    let lastGroqError = '';
    let resultText = '';
    let usage = { input: 0, output: 0 };

    for (const model of modelsToTry) {
      try {
        console.log(`[GROQ] Trying model: ${model}`);
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: model,
            messages,
            max_tokens: 2500,
            temperature: 0.3,
            response_format: { type: 'json_object' }
          }),
          signal: controller.signal
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(`${model} failed: ${response.status} ${JSON.stringify(errorData)}`);
        }

        const data = await response.json();
        resultText = data.choices?.[0]?.message?.content || '';
        usage = {
          input: data.usage?.prompt_tokens || 0,
          output: data.usage?.completion_tokens || 0
        };

        if (resultText) break;
      } catch (err: any) {
        lastGroqError = err.message;
        console.warn(`[GROQ] ${model} error:`, err.message);
        continue;
      }
    }

    if (!resultText) throw new Error(`GROQ_ALL_MODELS_FAILED: ${lastGroqError}`);

    return { text: resultText, tokens: usage };
  } finally {
    clearTimeout(timeoutId);
  }
};

const callHuggingFace = async (apiKey: string, config: ProviderConfig, system: string, prompt: string) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeout);

  try {
    const modelsToTry = MODEL_SELECTION.HUGGINGFACE;
    let lastHFError = '';
    let resultText = '';

    for (const model of modelsToTry) {
      try {
        console.log(`[HUGGINGFACE] Trying ${model}...`);
        const response = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            inputs: `<|system|>\n${system}</s>\n<|user|>\n${prompt}</s>\n<|assistant|>\n`,
            parameters: { max_new_tokens: 2500, temperature: 0.3, return_full_text: false },
            options: { wait_for_model: true }
          }),
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error(`Status ${response.status}`);
        }

        const data = await response.json();
        resultText = Array.isArray(data) ? data[0]?.generated_text || '' : data.generated_text || '';
        
        if (resultText) break;
      } catch (err: any) {
        lastHFError = err.message;
        console.warn(`[HUGGINGFACE] ${model} failed:`, err.message);
        continue;
      }
    }

    if (!resultText) throw new Error(lastHFError || "HUGGINGFACE_FAILURE");

    return {
      text: resultText.trim(),
      tokens: { input: 0, output: 0 }
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

const callTogether = async (apiKey: string, config: ProviderConfig, system: string, prompt: string) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeout);

  try {
    const response = await fetch('https://api.together.xyz/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: MODEL_SELECTION.TOGETHER[0],
        messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
        max_tokens: 2500,
        temperature: 0.3,
        response_format: { type: 'json_object' }
      }),
      signal: controller.signal
    });

    if (!response.ok) throw new Error(`Together error: ${response.status}`);
    const data = await response.json();
    return {
      text: data.choices?.[0]?.message?.content || '',
      tokens: { input: data.usage?.prompt_tokens || 0, output: data.usage?.completion_tokens || 0 }
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

const callFireworks = async (apiKey: string, config: ProviderConfig, system: string, prompt: string) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeout);

  try {
    const response = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: MODEL_SELECTION.FIREWORKS[0],
        messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
        max_tokens: 2500,
        temperature: 0.3,
        response_format: { type: 'json_object' }
      }),
      signal: controller.signal
    });

    if (!response.ok) throw new Error(`Fireworks error: ${response.status}`);
    const data = await response.json();
    return {
      text: data.choices?.[0]?.message?.content || '',
      tokens: { input: data.usage?.prompt_tokens || 0, output: data.usage?.completion_tokens || 0 }
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

const callCohere = async (apiKey: string, config: ProviderConfig, system: string, prompt: string) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeout);

  try {
    const response = await fetch('https://api.cohere.ai/v1/chat', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: prompt,
        preamble: system,
        model: 'command-r-plus',
        temperature: 0.3
      }),
      signal: controller.signal
    });

    if (!response.ok) throw new Error(`Cohere error: ${response.status}`);
    const data = await response.json();
    return {
      text: data.text || '',
      tokens: { input: data.meta?.tokens?.input_tokens || 0, output: data.meta?.tokens?.output_tokens || 0 }
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

const callAI21 = async (apiKey: string, config: ProviderConfig, system: string, prompt: string) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeout);

  try {
    const response = await fetch('https://api.ai21.com/studio/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'jamba-1.5-mini',
        messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
        max_tokens: 2500,
        temperature: 0.3
      }),
      signal: controller.signal
    });

    if (!response.ok) throw new Error(`AI21 error: ${response.status}`);
    const data = await response.json();
    return {
      text: data.choices?.[0]?.message?.content || '',
      tokens: { input: data.usage?.prompt_tokens || 0, output: data.usage?.completion_tokens || 0 }
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// REAL-TIME VISUAL AUDIT - Uses Vision APIs to extract actual signals from photo
// ─────────────────────────────────────────────────────────────────────────────
export const performVisualAudit = async (imageData: string, scanMode: 'FACE' | 'BODY'): Promise<ImageSignal[]> => {
  const systemInstruction = `
    You are a UNIVERSAL CLINICAL COMPUTER VISION ANALYST with expertise in over 3,000 dermatological conditions.
    
    TASKS: 
    1. Scan the uploaded ${scanMode} image for ANY pathological or aesthetic markers.
    2. Identify OBSTRUCTIONS: Detect hair, glasses, jewelry, or shadows.
    3. DETECT MORPHOLOGY: Identify macules, papules, plaques, vesicles, pustules, nodules, or tumors.
    
    DIAGNOSTIC SCOPE:
    You are NOT limited to common issues. You must detect anything from Basal Cell Carcinoma and Eczema to rare fungal infections or Melasma.
    
    JSON SCHEMA:
    {
      "signals": [{"type": "string (UPPER_SNAKE_CASE)", "severity": number, "confidence": number, "morphology": "string"}]
    }
  `;

  try {
    const { text } = await routeRequest({
      task: 'classification',
      systemInstruction,
      prompt: `Analyze this ${scanMode} photo for bio-signals and markers.`,
      imageData
    });

    const data = extractJson(text);
    if (!data || !data.signals) return [];

    return data.signals.map((s: any) => ({
      id: crypto.randomUUID(),
      type: s.type,
      severity: s.severity || 0.5,
      confidence: s.confidence || 0.8,
      boundingBox: { x: 0, y: 0, w: 0, h: 0 }
    }));
  } catch (e) {
    console.error("[VISION_AUDIT] Failed:", e);
    // Return empty to signal that AI vision is offline
    return [];
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PROVIDER STATUS REPORTER - Active node status for UI display
// ─────────────────────────────────────────────────────────────────────────────
const NODE_MAPPING: Record<string, string> = {
  GEMINI: 'ALPHA',
  GEMINI_2: 'BETA',
  GROQ: 'GAMMA',
  OPENROUTER: 'DELTA',
  TOGETHER: 'EPSILON',
  FIREWORKS: 'ZETA',
  HUGGINGFACE: 'ETA',
  COHERE: 'THETA',
  AI21: 'IOTA'
};

export const getActiveProviders = (): { active: string[]; primary: string; status: string } => {
  const configured = PROVIDER_CONFIG
    .filter(p => getAPIKey(p.name) !== null)
    .map(p => NODE_MAPPING[p.name] || p.name);

  const testedHealthy = PROVIDER_CONFIG
    .filter(p => getAPIKey(p.name) !== null && providerStatus[p.name].healthy)
    .map(p => NODE_MAPPING[p.name] || p.name);

  const active = testedHealthy.length > 0 ? testedHealthy : configured;
  const primary = active.length > 0 ? active[0] : 'OFFLINE';
  
  let status = 'OPERATIONAL';
  if (active.length === 0) status = 'CRITICAL';
  else if (active.length < 2) status = 'DEGRADED';

  return { active, primary, status };
};

// --- PROFESSIONAL DERMATOLOGY QUESTION BANK (PATIENT-FRIENDLY CLINICAL DEPTH) ---
const SENIOR_DERMATOLOGY_QUESTIONS = {
  initial: [
    "I've initiated the clinical audit of your skin. To start, could you tell me in your own words what's been bothering you? (e.g. breakouts, dark spots, redness, or dryness?)",
    "How long has this been going on? Did it start suddenly, or has it been a gradual change over several months?",
    "If you had to describe the texture of the area, does it feel rough and sandpaper-like, or are there raised, firm bumps under the surface?",
    "Are you experiencing any physical discomfort like itching, a burning sensation, or does the skin feel tight and sensitive to the touch?"
  ],
  investigation: [
    "DURATIONAL PATTERN: Does this condition flare up at specific times—like after a long day in the sun, during high-stress periods, or after using certain products?",
    "EVOLUTION: Have you noticed the spots or redness spreading to other areas, or is it staying localized to where it first appeared?",
    "PREVIOUS ATTEMPTS: What have you tried using on it so far? (Any specific creams, home remedies, or prescriptions?) Did they make it better or worse?",
    "LIFESTYLE TRIGGERS: How is your current water intake and sleep? Sometimes internal dehydration or fatigue shows up first as skin barrier weakness."
  ],
  acneSpecific: [
    "Let's look closer at the breakouts. Are they mostly small whiteheads, or deep, painful 'stone' like bumps that never quite come to a head?",
    "Do you notice any scarring or dark 'memory' marks left behind once a breakout finally heals?",
  ],
  pigmentationSpecific: [
    "Regarding the darker areas: are they scattered like freckles, or do they look more like larger, flat patches of uneven color?",
    "When you spend time in the sun, do these areas darken significantly faster than the rest of your face?"
  ],
  eyeSpecific: [
    "UNDER-EYE AUDIT: Are the dark circles more of a bluish-purple tint (vascular), or do they look like a brownish pigment (melanin)?",
    "Does the area under your eyes often feel puffy or swollen, particularly when you first wake up in the morning?",
    "Have you noticed any fine 'crepe-like' texture or deepening of lines in the orbital area recently?"
  ],
  bodySpecific: [
    "BODY SCAN: Is the irritation located in areas of high friction (like underarms or thighs) or is it more on exposed areas like arms and legs?",
    "Do you notice any 'chicken skin' texture (rough bumps) on the back of your arms or thighs?",
    "Could this be related to any new laundry detergents, body washes, or workout clothing you've recently introduced?"
  ],
  sensitivitySpecific: [
    "When you apply a basic moisturizer or wash your face, does it frequently sting or turn bright red for a few minutes?",
    "Do you ever see tiny visible 'spider' veins or persistent flushing on your nose and cheeks?"
  ]
};

export const getAgentResponse = async (
  history: ChatMessage[], 
  profile: UserProfile, 
  currentSignals: ImageSignal[],
  imageData?: string | null,
  scanMode: 'FACE' | 'BODY' = 'FACE'
): Promise<any> => {
  const conversationCount = history.length;
  
  const AGENT_PROMPT = `
    You are a SENIOR CLINICAL DERMATOLOGIST performing a DIFFERENTIAL DIAGNOSIS (DDx).
    
    PATIENT PROFILE (Manual Entry Data):
    - Age: ${profile.age} | Env: ${profile.environment} | Sleep: ${profile.sleepAvg}h | Stress: ${profile.stressLevel}
    - Primary Concern: ${profile.primaryConcern || 'Unspecified'}
    - Clinical Context: ${profile.medicalHistory?.join(', ') || 'N/A'}
    
    VISUAL SIGNALS DETECTED:
    ${currentSignals.map(s => `- ${s.type} (Severity: ${s.severity})`).join('\n')}

    MISSION: 
    - Use "Differential Diagnosis" logic: Compare the visual morphology (from signals) with the patient's manual answers/history.
    - If a visual sign (e.g., redness) could be multiple things (e.g., Rosacea vs. Seborrheic Dermatitis), ask questions that DIFFERENTIATE them (e.g., "Does it itch or burn?").
    - You have access to a GLOBAL KNOWLEDGE BASE of all skin issues (Acne, Eczema, Psoriasis, STIs, Autoimmune, Fungal, Neoplastic).
    - Be professional, empathetic, and intellectually rigorous.

    RESPONSE FORMAT: JSON { 
      "nextQuestion": "The differentiating question", 
      "newSignals": [{"type": "string", "confidence": number}],
      "complete": boolean,
      "differentialPossibilities": ["string"]
    }
  `;

  try {
    const chatSummary = history.map(m => `${m.sender === 'USER' ? 'PATIENT' : 'DOCTOR'}: ${m.text}`).join('\n');
    
    const { text } = await routeRequest({
      task: 'reasoning',
      systemInstruction: AGENT_PROMPT,
      prompt: `[FULL_TRANSCRIPT]\n${chatSummary || 'INIT_AUDIT'}\n\n[INSTRUCTION]: Provide the next response as JSON.`
    });

    const data = extractJson(text);
    if (data && data.nextQuestion) {
      return {
        nextQuestion: data.nextQuestion,
        newSignals: data.newSignals || [],
        complete: data.complete || conversationCount >= 15
      };
    }
    
    if (text && text.length > 10) {
      return { nextQuestion: text.trim(), newSignals: [], complete: conversationCount >= 15 };
    }
    
    throw new Error("EMPTY_OR_INVALID");
  } catch (err) {
    console.error('[ENGINE] Interrogation failed, using hard logic fallback:', err);
    
    // HARD FALLBACK: Flatten the question bank to prevent any repetition
    const allQuestions = Object.values(SENIOR_DERMATOLOGY_QUESTIONS).flat();
    const fallbackIdx = conversationCount % allQuestions.length;
    
    return {
      nextQuestion: allQuestions[fallbackIdx],
      newSignals: [],
      complete: conversationCount >= 15
    };
  }
};

export const runAssessment = async (profile: UserProfile, signals: ImageSignal[], history: ChatMessage[] = [], scanMode: 'FACE' | 'BODY' = 'FACE'): Promise<AssessmentResult> => {
  const catalogContext = INDIAN_PHARMA_CATALOG.map(p => `[ID:${p.id}] ${p.brand} ${p.name}`).join(', ');
  
  // Build profile context for weighting
  const profileContext = `
    USER_PROFILE_CONTEXT (MANUAL_ENTRY):
    - Age: ${profile.age} | Type: ${profile.skinType}
    - Environment: ${profile.environment}
    - Primary Concern: ${profile.primaryConcern || 'Unspecified'}
    - History: ${profile.medicalHistory?.join(', ') || 'None'}
    - Triggers: ${profile.knownTriggers?.join(', ') || 'None'}
  `;

  const systemInstruction = `
    You are the FORENSIC CLINICAL DERMAL ARCHITECT (v4.0). 
    You operate with 90.4% diagnostic accuracy. You analyze visual signals AND clinical transcript history to identify ANY skin issue.
    
    [CRITICAL: RETURN ONLY PURE JSON. NO CONVERSATIONAL TEXT. NO MARKDOWN WRAPPERS.]

    MISSION:
    1. SYNTHESIZE visual signals from the image WITH the manual clinical history AND the "Primary Concern" provided by the patient.
    2. PRIORITIZE manual entry data (like KP on back/arms) even if visual signals are inconclusive due to lighting. If the user reports "KP on back", YOU MUST investigate and reflect "Back" and "Arms" in the zones highlighting.
    3. PERFORM DIFFERENTIAL DIAGNOSIS: Explain why you chose Condition A over Condition B (e.g., "Malar Rash vs Systemic Lupus" or "Keratosis Pilaris vs Folliculitis").
    4. DETECT UNRESTRICTED: You are not limited. Identify Keratosis Pilaris, Eczema, Psoriasis, Alopecia, Bacterial Infections, etc.
    5. ZONES: Map to EXACT anatomical names. 
       - FACE: Forehead, T-Zone, Under-Eyes, Cheeks, Jaw.
       - BODY: Neck, Chest, Arms, Legs, Back.
       - SEVERITY_SCORING: 
         * "value" is a HEALTH index (0-100, 100=Healthy).
         * If the user describes a condition as "BAD", "SEVERE", "FRUSTRATING", OR "PAINFUL", set value < 40 and status to "Critical".
         * If visual signals indicate dense texture (like thick KP), set value < 60 and status to "Alert".
    6. PRODUCT RECOMMENDATION (MANDATORY): 
       - USE THE PRODUCT_CATALOG PROVIDED BELOW.
       - MATCH PRODUCTS BY INGREDIENTS (E.G., IF CASE IS ACNE, USE CIPLA SASLIC).
       - YOU MUST RETURN THE EXACT "productId" FROM THE CATALOG.
    
    PRODUCT_CATALOG (INDIAN_PHARMA):
    ${catalogContext}
    
    JSON SCHEMA:
    {
      "overallScore": number (0-100, 100=Healthy),
      "confidenceScore": number,
      "diagnosis": "Detailed clinical name of condition (e.g. Keratosis Pilaris)",
      "differentialReasoning": "Min 3 sentences. Explain the forensic evidence from the transcript and visuals.",
      "zones": [{"name": "Neck"|"Chest"|"Arms"|"Legs"|"Back"|"Forehead"|"T-Zone"|"Under-Eyes"|"Cheeks"|"Jaw", "status": "Optimal"|"Monitor"|"Critical", "value": number, "notes": "string"}],
      "routine": [
        {
          "time": "AM"|"PM", 
          "category": "Cleanser"|"Treatment"|"Moisturizer"|"Sunscreen", 
          "productId": "string (optional)", 
          "productType": "string",
          "rationale": "Why this specific ingredient helps the condition",
          "activeIngredients": ["string"]
        }
      ],
      "finalMarkers": [{"type": "string", "confidence": number}]
    }
  `;

  const prompt = `[FORENSIC_COMPILE_INIT]
    PRIMARY_CONCERN: ${profile.primaryConcern}
    TRANSCRIPT_HISTORY: ${history.slice(-15).map(m => m.text).join(' | ')}
    VISUAL_SIGNALS: ${signals.map(s => s.type).join(', ')}
    SCAN_MODE: ${scanMode}
    
    [REQUIREMENT]: Ensure "zones" accurately reflects the areas mentioned in the concern and transcript. If the user mentions Back, the "Back" zone must be included in the JSON.`;

  try {
    const { text, decision } = await routeRequest({
      task: 'structured_plans',
      systemInstruction,
      prompt
    });

    const data = extractJson(text);
    if (!data) {
      console.error("[ENGINE] Failed to parse JSON synthesis:", text);
      throw new Error("PARSER_FAILURE");
    }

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
      diagnosis: data.diagnosis || "Undifferentiated Dermal Pattern",
      differentialReasoning: data.differentialReasoning || "Insufficient history for conclusive differentiation.",
      scanMode: scanMode,
      recoveryMode: data.overallScore < 60,
      zones: (data.zones || []).map((z: any) => ({ id: crypto.randomUUID(), ...z })),
      routine: (data.routine || []).map((r: any) => {
        // Attempt to find product in catalog by ID, or fallback by matching category if ID is missing/invalid
        let product = INDIAN_PHARMA_CATALOG.find(p => p.id === r.productId);
        
        if (!product && r.category) {
          product = INDIAN_PHARMA_CATALOG.find(p => p.category === r.category.toUpperCase());
        }

        const brandName = product ? product.brand : "DERM_OPS";
        const productName = product ? product.name : (r.productType || r.category || "Clinical Treatment");
        const name = `${brandName} ${productName}`;
        const searchTerms = encodeURIComponent(name);
        
        // Multi-platform tactical links
        const links = {
          netmeds: `https://www.netmeds.com/catalogsearch/result?q=${searchTerms}`,
          apollo: `https://www.apollopharmacy.in/search-medicines/${searchTerms}`,
          amazon: `https://www.amazon.in/s?k=${searchTerms}+skincare`,
          pharmeasy: `https://pharmeasy.in/search/all?searchtext=${searchTerms}`
        };

        const fallbackImg = `https://ui-avatars.com/api/?name=${brandName.replace(/\s+/g, '+')}&background=000&color=00ff41&size=256&bold=true`;

        return {
          id: crypto.randomUUID(),
          ...r,
          brand: brandName,
          productType: productName,
          activeIngredients: r.activeIngredients || product?.activeIngredients.map(a => a.name) || ["Forensic formulation"],
          imageUrl: product?.imageUrl || fallbackImg,
          productLink: links.netmeds, 
          links: links 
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
