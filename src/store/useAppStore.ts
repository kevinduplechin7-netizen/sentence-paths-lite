import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { RecipeType, AppSettings } from '../types';

interface AppState {
  // Navigation State
  currentLanguageId: string | null;
  currentPathId: string | null;
  
  // Player State
  isPlaying: boolean;
  playbackSessionId: number; // Critical for aborting stale TTS
  history: number[]; // Ordinal history for Undo
  
  // Settings
  settings: AppSettings;
  
  // Actions
  setLanguage: (id: string | null) => void;
  setPath: (id: string | null) => void;
  setPlaying: (playing: boolean) => void;
  bumpSessionId: () => void; // Call on ANY interaction
  pushHistory: (ordinal: number) => void;
  popHistory: () => number | undefined;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentLanguageId: null,
      currentPathId: null,
      
      isPlaying: false,
      playbackSessionId: 0,
      history: [],
      
      settings: {
        dailyRepGoal: 100,
        dailyTokenGoal: 1000,
        dailyUniqueGoal: 20,
        ttsSpeed: 1.0,
        activeRecipe: 'T',
      },

      setLanguage: (id) => set({ currentLanguageId: id, currentPathId: null }),
      setPath: (id) => set({ currentPathId: id }),
      setPlaying: (playing) => set({ isPlaying: playing }),
      
      bumpSessionId: () => set((state) => ({ 
        playbackSessionId: state.playbackSessionId + 1,
        isPlaying: false // Safety: bumping session always stops current playback loop
      })),

      pushHistory: (ordinal) => set((state) => {
        const newHistory = [...state.history, ordinal].slice(-50); // Keep last 50
        return { history: newHistory };
      }),

      popHistory: () => {
        const state = get();
        if (state.history.length === 0) return undefined;
        const prev = state.history[state.history.length - 1];
        set({ history: state.history.slice(0, -1) });
        return prev;
      },

      updateSettings: (newSettings) => set((state) => ({
        settings: { ...state.settings, ...newSettings }
      })),
    }),
    {
      name: 'app-storage',
      partialize: (state) => ({ 
        currentLanguageId: state.currentLanguageId,
        currentPathId: state.currentPathId,
        settings: state.settings 
      }),
    }
  )
);