// --- USER & AUTH ---
export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: "master" | "puskesmas" | "kader" | "parent";
  posyanduId?: string | null;
  puskesmasId?: string | null;
  createdAt: Date | string;
}

// --- ENTITAS PUSKESMAS ---
export interface Puskesmas {
  id: string;
  name: string;
  address: string;
  headName: string;
  district: string;
  createdAt: Date | string;
}

// --- MASTER DATA POSYANDU ---
export interface Posyandu {
  id: string;
  name: string;
  village: string;
  district: string;
  address: string;
  puskesmasId: string;
  createdAt: Date | string;
}

// --- DATA ANAK ---
export interface Child {
  id: string;
  name: string;
  nik: string;
  gender: "L" | "P";
  pob: string;
  dob: Date | string;

  parentName: string;
  parentId?: string | null;

  posyanduId: string;
  initialWeight: number;
  initialHeight: number;
  createdAt: Date | string;

  lastWeightStatus?: "adequate" | "inadequate" | "excess" | "unknown" | null;
  lastLengthStatus?: "adequate" | "inadequate" | "unknown" | null;
  lastMeasurementDate?: Date | string | null;

  lastWeight?: number | null;
  lastHeight?: number | null;

  // --- [Z-SCORE STANDARDS] Antropometri Kemenkes & WHO ---
  lastZScoreWFA?: number | null;
  lastZScoreHFA?: number | null;
  lastZScoreWFH?: number | null;
  lastNutritionStatus?: string | null;
  isStunted?: boolean | null;
  isWasted?: boolean | null;
}

// --- PENGUKURAN (CORE LOGIC) ---
export interface Measurement {
  id: string;
  childId: string;
  posyanduId: string;
  date: Date | string;
  ageInMonths: number;

  weight: number;
  height: number;
  headCircumference?: number | null;

  weightStatus: "adequate" | "inadequate" | "excess" | "unknown";
  lengthStatus: "adequate" | "inadequate" | "excess" | "unknown";

  weightIncrement?: number | null;
  lengthIncrement?: number | null;

  // --- [Z-SCORE ENGINE] WHO 2006 & Permenkes No. 2/2020 ---
  zScoreWFA?: number | null;
  zScoreHFA?: number | null;
  zScoreWFH?: number | null;
  zScoreHCFA?: number | null;

  wfaStatus?: "severely_underweight" | "underweight" | "normal" | "overweight_risk" | null;
  hfaStatus?: "severely_stunted" | "stunted" | "normal" | "tall" | null;
  wfhStatus?: "severely_wasted" | "wasted" | "normal" | "overweight_risk" | "overweight" | "obese" | null;
  nutritionSummary?: string | null;

  notes?: string | null;
  aiRecommendation?: any;
  createdAt: Date | string;
  createdBy: string;
}

// --- LOG INTERVENSI PUSKESMAS ---
export interface InterventionLog {
  id: string;
  childId: string;
  posyanduId: string;
  puskesmasId: string;
  type: "pmt" | "kunjungan" | "edukasi" | "rujukan";
  notes: string;
  date: Date | string;
  status: "pending" | "completed";
  createdAt: Date | string;
  createdBy: string;
}

// --- DATABASE MAKANAN LOKAL ---
export interface MasterFood {
  id: string;
  code: string;
  name: string;
  energyKJ: number;
  protein: number;
  fat: number;
  carbs: number;
  puskesmasId: string;
  createdAt: Date | string;
}
