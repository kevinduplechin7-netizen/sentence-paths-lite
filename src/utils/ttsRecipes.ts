import { RecipeType, Sentence } from '../types';

interface TtsStep {
  type: 'speak' | 'wait';
  text?: string;
  lang?: 'target' | 'native';
  delayMs?: number;
}

export function buildRecipeSteps(
  recipe: RecipeType, 
  sentence: Sentence
): TtsStep[] {
  const steps: TtsStep[] = [];
  const t = sentence.target;
  const n = sentence.native;
  const gap = 400;

  switch (recipe) {
    case 'T':
      steps.push({ type: 'speak', text: t, lang: 'target' });
      break;
    case 'TT':
      steps.push({ type: 'speak', text: t, lang: 'target' });
      steps.push({ type: 'wait', delayMs: gap });
      steps.push({ type: 'speak', text: t, lang: 'target' });
      break;
    case 'NT':
      if (n) {
        steps.push({ type: 'speak', text: n, lang: 'native' });
        steps.push({ type: 'wait', delayMs: gap });
      }
      steps.push({ type: 'speak', text: t, lang: 'target' });
      break;
    case 'NTT':
      if (n) {
        steps.push({ type: 'speak', text: n, lang: 'native' });
        steps.push({ type: 'wait', delayMs: gap });
      }
      steps.push({ type: 'speak', text: t, lang: 'target' });
      steps.push({ type: 'wait', delayMs: gap });
      steps.push({ type: 'speak', text: t, lang: 'target' });
      break;
    case 'TN':
      steps.push({ type: 'speak', text: t, lang: 'target' });
      if (n) {
        steps.push({ type: 'wait', delayMs: gap });
        steps.push({ type: 'speak', text: n, lang: 'native' });
      }
      break;
    case 'TTN':
      steps.push({ type: 'speak', text: t, lang: 'target' });
      steps.push({ type: 'wait', delayMs: gap });
      steps.push({ type: 'speak', text: t, lang: 'target' });
      if (n) {
        steps.push({ type: 'wait', delayMs: gap });
        steps.push({ type: 'speak', text: n, lang: 'native' });
      }
      break;
  }
  
  // Always add a final buffer gap
  steps.push({ type: 'wait', delayMs: 600 });
  return steps;
}