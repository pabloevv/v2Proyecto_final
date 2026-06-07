import type { AccentPalette } from '../types/index.ts';

export const SUGGESTED_QUESTIONS: Record<AccentPalette, string[]> = {
  legal: [
    'How many remote days am I eligible for under the new policy?',
    "What's the process for working from another country?",
    'When is our SOC 2 audit window?',
    'What disciplinary actions exist for policy violations?',
  ],
  finance: [
    'What was Q4 2025 revenue and growth rate?',
    'How much cash runway do we have?',
    "What's the FY26 ARR target?",
    'Were any audit issues raised in 2025?',
  ],
  hr: [
    'How much parental leave do I get?',
    'What does Acme match for 401(k)?',
    'When are performance reviews due?',
    "What's the L&D budget per employee?",
  ],
  eng: [
    'Summarize the platform architecture',
    "What's the chunk size for embeddings?",
    'How fast must we update the status page during a Sev0?',
    'Which model powers the Synthesize layer?',
  ],
  ops: [
    'Which vendor contracts renew in Q1?',
    "What's our top-3 spend by category?",
    'When are office hours?',
  ],
  marketing: [
    "What's our primary brand color?",
    'Summarize the Q1 campaign goals',
    "What's the campaign budget?",
  ],
};

export const FALLBACK_SUGGESTIONS = [
  'Summarize the uploaded documents.',
  'What are the most important points?',
  'What dates or deadlines appear in the files?',
  'What risks are identified?',
];
