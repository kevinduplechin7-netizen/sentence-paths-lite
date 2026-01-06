import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { db } from '../db/db';
import { buildRecipeSteps } from '../utils/ttsRecipes';
import { useLiveQuery } from 'dexie-react-hooks';

// Helper to wait safely
const wait = (ms: number, signal: AbortSignal) => 
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => resolve(), ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('Aborted'));
    });
  });

export function usePlayback() {
  const { 
    currentPathId, currentLanguageId, isPlaying, playbackSessionId, 
    settings, bumpSessionId, setPlaying, setPath, pushHistory 
  } = useAppStore();

  const currentPath = useLiveQuery(
    () => currentPathId ? db.paths.get(currentPathId) : undefined,
    [currentPathId]
  );
  
  const currentLang = useLiveQuery(
    () => currentLanguageId ? db.languages.get(currentLanguageId) : undefined,
    [currentLanguageId]
  );

  const abortControllerRef = useRef<AbortController | null>(null);

  // Stop everything function
  const stop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    window.speechSynthesis.cancel();
  }, []);

  // Main playback loop
  const runLoop = useCallback(async () => {
    if (!currentPath || !currentLang || !isPlaying) return;
    
    // Create new abort controller for this session
    stop();
    const ac = new AbortController();
    abortControllerRef.current = ac;
    const signal = ac.signal;

    try {
      const sentence = await db.sentences
        .where('[pathId+ordinal]')
        .equals([currentPath.id, currentPath.currentOrdinal])
        .first();

      if (!sentence) {
        setPlaying(false);
        return;
      }

      // 1. Determine steps
      const steps = buildRecipeSteps(settings.activeRecipe, sentence);

      // 2. Execute Steps
      for (const step of steps) {
        if (signal.aborted) throw new Error('Aborted');

        if (step.type === 'wait') {
          await wait((step.delayMs || 500) / settings.ttsSpeed, signal);
        } else if (step.type === 'speak' && step.text) {
          await new Promise<void>((resolve, reject) => {
            const u = new SpeechSynthesisUtterance(step.text!);
            // Simple lang selection - in real app, match voice to Lang code
            u.lang = step.lang === 'target' ? currentLang.code : 'en-US';
            u.rate = settings.ttsSpeed;
            
            u.onend = () => resolve();
            u.onerror = (e) => reject(e);
            
            // Check abort before speaking
            if (signal.aborted) {
              reject(new Error('Aborted'));
              return;
            }
            window.speechSynthesis.speak(u);
          });
        }
      }

      // 3. Update Stats (Reps, Tokens, Unique)
      const dateKey = new Date().toISOString().split('T')[0];
      await db.transaction('rw', db.stats, db.seenWords, async () => {
        let daily = await db.stats.where('[date+pathId]').equals([dateKey, currentPath.id]).first();
        if (!daily) {
           await db.stats.add({
             date: dateKey, pathId: currentPath.id,
             reps: 0, tokens: 0, uniqueWords: 0,
             manualReps: 0, manualTokens: 0, manualUniqueOffset: 0
           });
           daily = await db.stats.where('[date+pathId]').equals([dateKey, currentPath.id]).first();
        }
        if (daily) {
          // Update Reps
          await db.stats.update(daily.id!, { reps: daily.reps + 1 });
          
          // Update Tokens
          await db.stats.update(daily.id!, { tokens: daily.tokens + sentence.tokens });

          // Update Unique Words (Check set)
          // Simple tokenizer for demonstration
          const words = sentence.target.toLowerCase().split(/[\s,.!?]+/).filter(w => w.length > 1);
          let newUnique = 0;
          for (const w of words) {
            const exists = await db.seenWords.where('[languageId+word]').equals([currentLang.id, w]).count();
            if (exists === 0) {
              await db.seenWords.add({ languageId: currentLang.id, word: w });
              newUnique++;
            }
          }
          if (newUnique > 0) {
            await db.stats.update(daily.id!, { uniqueWords: daily.uniqueWords + newUnique });
          }
        }
      });

      // 4. Advance
      if (signal.aborted) throw new Error('Aborted');
      
      // Push current to history before moving
      pushHistory(currentPath.currentOrdinal);
      
      const nextOrdinal = currentPath.currentOrdinal + 1;
      if (nextOrdinal < currentPath.totalSentences) {
        await db.paths.update(currentPath.id, { currentOrdinal: nextOrdinal });
        // Recursive call to loop
        runLoop(); 
      } else {
        setPlaying(false);
      }

    } catch (e: any) {
      if (e.message !== 'Aborted') {
        console.error("Playback error", e);
        setPlaying(false);
      }
    }
  }, [currentPath, currentLang, isPlaying, settings, pushHistory, setPlaying]);

  // Trigger loop when playing state is true
  useEffect(() => {
    if (isPlaying) {
      runLoop();
    } else {
      stop();
    }
    return () => stop();
  }, [isPlaying, playbackSessionId]); // SessionID change forces restart/stop

  return {
    togglePlay: () => {
      if (isPlaying) {
        bumpSessionId(); // Stops it
      } else {
        // Just start
        setPlaying(true);
      }
    },
    goBack: async () => {
      const prev = useAppStore.getState().popHistory();
      if (prev !== undefined && currentPath) {
        bumpSessionId(); // Stop audio immediately
        await db.paths.update(currentPath.id, { currentOrdinal: prev });
        // Don't auto restart, let user decide or restart if was playing? 
        // Spec says "Back (Undo)". Usually safest to pause.
      }
    },
    jumpTo: async (ordinal: number) => {
      if (!currentPath) return;
      bumpSessionId(); // Stop audio
      
      // Update DB
      await db.paths.update(currentPath.id, { currentOrdinal: ordinal });
      
      // If we were playing, we want to restart playing from new spot
      // But bumpSessionId set playing to false. 
      // We can optionally restart:
      setPlaying(true); 
    }
  };
}