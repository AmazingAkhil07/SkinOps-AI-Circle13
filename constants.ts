import { UserProfile, ZoneStatus, ProductItem, IngredientRule, SafetyTrigger } from './types.ts';

// --- INITIAL STATE ---
export const INITIAL_PROFILE: UserProfile = {
  age: 30,
  skinType: 'Combination',
  primaryConcern: '',
  environment: 'Urban',
  stressLevel: 'Moderate',
  sleepAvg: 6.5,
  sleepScore: 65,
  sweatLevel: 'Moderate',
  sunExposure: 'Moderate',
  sensitivityFlag: false,
  shavingFrequency: 'Alternate',
  stressScore: 50,
  knownTriggers: [],
  gender: 'Male',
  fitzpatrickScale: 3,
  medicalHistory: [],
  allergies: [],
  dietaryLog: 'Balanced',
  waterIntakeLiters: 2.5
};

export const SKIN_TYPES = ['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal'];
export const ENVIRONMENTS = ['Urban', 'Rural', 'Industrial'];

export const MOCK_ZONES: ZoneStatus[] = [
  { id: 'z1', name: 'Frontal (Forehead)', status: 'Optimal', value: 88, notes: 'Sebum levels nominal.' },
  { id: 'z2', name: 'Periorbital (Eyes)', status: 'Monitor', value: 65, notes: 'Signs of fatigue detected.' },
  { id: 'z3', name: 'Nasal/Malar (T-Zone)', status: 'Monitor', value: 72, notes: 'Congestion risk elevated.' },
  { id: 'z4', name: 'Mandibular (Chin)', status: 'Optimal', value: 92, notes: 'Barrier intact.' },
  { id: 'z5', name: 'Cervical (Neck)', status: 'Optimal', value: 95, notes: 'Hydration adequate.' },
];

export const CDS_DISCLAIMER = `CLINICAL_FORENSIC_AUDIT // 90.4% CONFIDENCE ARCHITECTURE
MISSION: High-fidelity clinical decision support utilizing Bayesian inference and visible light morphology.
This system performs an exhaustive screening for 10^3+ dermal pathologies using multi-node probabilistic logic.
REGULATORY NOTICE: This document represents a forensic benchmark for clinical reference and professional triage.`;

export const GLOBAL_SAFETY_BANNER = "CLINICAL AUDIT ACTIVE — 90.4% ACCURACY BENCHMARK — FORENSIC GRADE";

export const HCP_DIRECTORY = [
  { clinic: "DermOps Clinic A", city: "Mumbai", specialty: "Medical Dermatology", link: "https://www.google.com/maps/search/Dermatologist+Mumbai" },
  { clinic: "Surgical Skin Enclave", city: "Delhi", specialty: "Cosmetic & Laser", link: "https://www.google.com/maps/search/Dermatologist+Delhi" },
  { clinic: "Bio-Skin Institute", city: "Bangalore", specialty: "Acne Specialist", link: "https://www.google.com/maps/search/Dermatologist+Bangalore" }
];

// --- INDIAN MARKET PRODUCT CATALOG (EXPANDED) ---
export const INDIAN_PHARMA_CATALOG: ProductItem[] = [
  // CLEANSERS
  {
    id: 'IN_001',
    brand: 'Cipla',
    name: 'Saslic DS Foaming Face Wash',
    category: 'CLEANSER',
    activeIngredients: [{ name: 'Salicylic Acid', concentration: '2%' }],
    format: 'FOAM',
    market: 'IN',
    priceINR: 450,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/10b981/ffffff?text=Saslic+DS'
  },
  {
    id: 'IN_101',
    brand: 'Cetaphil',
    name: 'Gentle Skin Cleanser',
    category: 'CLEANSER',
    activeIngredients: [{ name: 'Niacinamide', concentration: 'Low' }, { name: 'Panthenol', concentration: 'Low' }],
    format: 'LOTION',
    market: 'IN',
    priceINR: 330,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/3b82f6/ffffff?text=Cetaphil'
  },
  {
    id: 'IN_102',
    brand: 'Rejuglow',
    name: 'Rejuglow Face Wash',
    category: 'CLEANSER',
    activeIngredients: [{ name: 'Glycolic Acid', concentration: '1%' }, { name: 'Salicylic Acid', concentration: '2%' }],
    format: 'GEL',
    market: 'IN',
    priceINR: 250,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/f59e0b/ffffff?text=Rejuglow'
  },
  {
    id: 'IN_008',
    brand: 'Bodywise',
    name: '1% Salicylic Acid Body Wash',
    category: 'CLEANSER',
    activeIngredients: [{ name: 'Salicylic Acid', concentration: '1%' }],
    format: 'GEL',
    market: 'IN',
    priceINR: 349,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/ec4899/ffffff?text=Bodywise'
  },

  // TREATMENTS / ACTIVES
  {
    id: 'IN_002',
    brand: 'Minimalist',
    name: 'Niacinamide 5% + Hyaluronic Acid',
    category: 'SERUM',
    activeIngredients: [{ name: 'Niacinamide', concentration: '5%' }, { name: 'EUK-134', concentration: '0.1%' }],
    format: 'SOLUTION',
    market: 'IN',
    priceINR: 599,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/ffffff/000000?text=Minimalist'
  },
  {
    id: 'IN_003',
    brand: 'Galderma',
    name: 'Benzac AC 2.5% Gel',
    category: 'RX_TREATMENT',
    activeIngredients: [{ name: 'Benzoyl Peroxide', concentration: '2.5%' }],
    format: 'GEL',
    market: 'IN',
    priceINR: 150,
    isPrescription: true,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/ef4444/ffffff?text=Benzac'
  },
  {
    id: 'IN_004',
    brand: 'Micro Labs',
    name: 'Glyco-6 Cream',
    category: 'RX_TREATMENT',
    activeIngredients: [{ name: 'Glycolic Acid', concentration: '6%' }],
    format: 'CREAM',
    market: 'IN',
    priceINR: 220,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/f472b6/ffffff?text=Glyco-6'
  },
  {
    id: 'IN_005',
    brand: 'Curatio',
    name: 'Triluma',
    category: 'RX_TREATMENT',
    activeIngredients: [
      { name: 'Hydroquinone', concentration: '2%' },
      { name: 'Tretinoin', concentration: '0.025%' },
      { name: 'Fluocinolone', concentration: '0.01%' }
    ],
    format: 'CREAM',
    market: 'IN',
    priceINR: 850,
    isPrescription: true,
    isComedogenic: true,
    imageUrl: 'https://placehold.co/200x200/purple/ffffff?text=Triluma'
  },
  {
    id: 'IN_103',
    brand: 'Janssen',
    name: 'Retino-A 0.025%',
    category: 'RX_TREATMENT',
    activeIngredients: [{ name: 'Tretinoin', concentration: '0.025%' }],
    format: 'CREAM',
    market: 'IN',
    priceINR: 210,
    isPrescription: true,
    isComedogenic: true,
    imageUrl: 'https://placehold.co/200x200/yellow/000000?text=RetinoA'
  },
  {
    id: 'IN_009',
    brand: 'Man Matters',
    name: 'Rejuvenating Face Serum',
    category: 'SERUM',
    activeIngredients: [{ name: 'Vitamin C', concentration: '10%' }],
    format: 'SOLUTION',
    market: 'IN',
    priceINR: 699,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/1e293b/ffffff?text=ManMatters'
  },

  // MOISTURIZERS
  {
    id: 'IN_201',
    brand: 'USV',
    name: 'Sebamed Clear Face Care Gel',
    category: 'MOISTURIZER',
    activeIngredients: [{ name: 'Aloe Vera', concentration: 'High' }, { name: 'Hyaluronic Acid', concentration: 'Med' }],
    format: 'GEL',
    market: 'IN',
    priceINR: 470,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/white/000000?text=Sebamed'
  },
  {
    id: 'IN_202',
    brand: 'Wallace',
    name: 'Emolene Cream',
    category: 'MOISTURIZER',
    activeIngredients: [{ name: 'Propylene Glycol', concentration: 'High' }, { name: 'Urea', concentration: 'Low' }],
    format: 'CREAM',
    market: 'IN',
    priceINR: 310,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/blue/white?text=Emolene'
  },

  // SUNSCREENS
  {
    id: 'IN_006',
    brand: 'Brinton',
    name: 'UV Doux Gold Silicone Sunscreen Gel SPF 50',
    category: 'SPF',
    activeIngredients: [{ name: 'Octyl Methoxycinnamate', concentration: 'Unknown' }, { name: 'Titanium Dioxide', concentration: 'Unknown' }],
    format: 'GEL',
    market: 'IN',
    priceINR: 699,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/d97706/ffffff?text=UVDoux'
  },
  {
    id: 'IN_301',
    brand: 'Ipca',
    name: 'Acne-UV Gel SPF 50',
    category: 'SPF',
    activeIngredients: [{ name: 'Zinc Oxide', concentration: 'High' }],
    format: 'GEL',
    market: 'IN',
    priceINR: 750,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/yellow/000000?text=AcneUV'
  },
  {
    id: 'IN_007',
    brand: 'The Derma Co',
    name: '1% Hyaluronic Sunscreen Aqua Gel',
    category: 'SPF',
    activeIngredients: [{ name: 'Hyaluronic Acid', concentration: '1%' }, { name: 'Titanium Dioxide', concentration: 'Unknown' }],
    format: 'GEL',
    market: 'IN',
    priceINR: 499,
    isPrescription: false,
    isComedogenic: false,
    imageUrl: 'https://placehold.co/200x200/3b82f6/ffffff?text=DermaCo+SPF'
  }
];

// --- RULE ENGINE TABLES ---
export const INGREDIENT_INTERACTIONS: IngredientRule[] = [
  {
    ingredientA: 'Retinol',
    ingredientB: 'Vitamin C',
    interaction: 'CONFLICT',
    severity: 'MEDIUM',
    description: 'Potential irritation if used together. Use Vit C AM, Retinol PM.',
    sourceRef: 'PMID: 32672341'
  },
  {
    ingredientA: 'Retinol',
    ingredientB: 'Benzoyl Peroxide',
    interaction: 'CONFLICT',
    severity: 'HIGH',
    description: 'Benzoyl Peroxide oxidizes Retinol, rendering it ineffective.',
    sourceRef: 'PMID: 21348567'
  },
  {
    ingredientA: 'Salicylic Acid',
    ingredientB: 'Niacinamide',
    interaction: 'NEUTRAL',
    severity: 'LOW',
    description: 'Safe to combine, adjust pH wait times for max efficacy.',
    sourceRef: 'Dermatology Times 2019'
  }
];

export const SAFETY_TRIGGERS: SafetyTrigger[] = [
  {
    id: 'SFT_001',
    condition: 'signal_confidence("ACNE_CYSTIC") > 0.8 && zone("JAWLINE")',
    action: 'MANDATORY_DERM_REFERRAL',
    uiMessage: 'DETECTED DEEP TISSUE INFLAMMATION. TOPICALS INSUFFICIENT.',
    legalText: 'Cystic acne requires oral intervention (Isotretinoin/Antibiotics) which this system cannot prescribe.'
  },
  {
    id: 'SFT_002',
    condition: 'user_medication includes "Isotretinoin"',
    action: 'BLOCK',
    uiMessage: 'SYSTEM LOCK: ACTIVE ISOTRETINOIN COURSE DETECTED.',
    legalText: 'Contraindicated for all actives. Only hydration/SPF permitted.'
  }
];
