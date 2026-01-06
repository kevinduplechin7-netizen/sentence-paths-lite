export interface Language {
  id: string; // UUID
  name: string;
  code: string; // 'es-ES', 'ja-JP' etc.
  rtl: boolean;
}

export interface Path {
  id: string; // UUID
  languageId: string;
  title: string;
  totalSentences: number;
  currentOrdinal: number; // Last saved position
  createdAt: number;
}

export interface Sentence {
  id?: number; // Auto-increment
  pathId: string;
  ordinal: number; // 0-based index
  target: string;
  native: string;
  translit?: string;
  gloss?: string;
  tokens: number; // Approximate count
}

export type RecipeType = 
  | 'T'    // Target
  | 'TT'   // Target x2
  | 'NT'   // Native -> Target
  | 'NTT'  // Native -> Target x2
  | 'TN'   // Target -> Native
  | 'TTN'; // Target x2 -> Native

export interface AppSettings {
  dailyRepGoal: number;
  dailyTokenGoal: number;
  dailyUniqueGoal: number;
  ttsSpeed: number; // 0.5 to 2.0
  activeRecipe: RecipeType;
}

export interface DailyStats {
  id?: number; // Auto-increment
  date: string; // YYYY-MM-DD
  pathId: string;
  reps: number;
  tokens: number;
  uniqueWords: number; // Increment added
  
  // Ledger adjustments
  manualReps: number;
  manualTokens: number;
  manualUniqueOffset: number;
}

export interface SeenWord {
  id?: number;
  languageId: string;
  word: string;
}