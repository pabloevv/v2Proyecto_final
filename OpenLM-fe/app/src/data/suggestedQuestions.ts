import type { AccentPalette } from '../types/index.ts';
import type { Lang } from '../i18n/translations.ts';

const SUGGESTED_QUESTIONS_EN: Record<AccentPalette, string[]> = {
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

const SUGGESTED_QUESTIONS_ES: Record<AccentPalette, string[]> = {
  legal: [
    '¿Cuántos días remotos tengo bajo la nueva política?',
    '¿Cuál es el proceso para trabajar desde otro país?',
    '¿Cuándo es nuestra ventana de auditoría SOC 2?',
    '¿Qué acciones disciplinarias existen por violaciones a la política?',
  ],
  finance: [
    '¿Cuál fue el ingreso y la tasa de crecimiento del Q4 2025?',
    '¿Cuánta reserva de efectivo (runway) tenemos?',
    '¿Cuál es el objetivo de ARR para el FY26?',
    '¿Se plantearon problemas de auditoría en 2025?',
  ],
  hr: [
    '¿Cuánta licencia parental me corresponde?',
    '¿Qué porcentaje iguala Acme en el 401(k)?',
    '¿Cuándo vencen las evaluaciones de desempeño?',
    '¿Cuál es el presupuesto de capacitación por empleado?',
  ],
  eng: [
    'Resume la arquitectura de la plataforma',
    '¿Cuál es el tamaño de fragmento (chunk) para los embeddings?',
    '¿Con qué rapidez debemos actualizar la página de estado durante un Sev0?',
    '¿Qué modelo impulsa la capa de síntesis?',
  ],
  ops: [
    '¿Qué contratos de proveedores se renuevan en el Q1?',
    '¿Cuáles son nuestras 3 principales categorías de gasto?',
    '¿Cuál es el horario de oficina?',
  ],
  marketing: [
    '¿Cuál es nuestro color de marca principal?',
    'Resume los objetivos de la campaña del Q1',
    '¿Cuál es el presupuesto de la campaña?',
  ],
};

const FALLBACK_SUGGESTIONS_EN = [
  'Summarize the uploaded documents.',
  'What are the most important points?',
  'What dates or deadlines appear in the files?',
  'What risks are identified?',
];

const FALLBACK_SUGGESTIONS_ES = [
  'Resume los documentos subidos.',
  '¿Cuáles son los puntos más importantes?',
  '¿Qué fechas o plazos aparecen en los archivos?',
  '¿Qué riesgos se identifican?',
];

export function getSuggestedQuestions(lang: Lang): Record<AccentPalette, string[]> {
  return lang === 'es' ? SUGGESTED_QUESTIONS_ES : SUGGESTED_QUESTIONS_EN;
}

export function getFallbackSuggestions(lang: Lang): string[] {
  return lang === 'es' ? FALLBACK_SUGGESTIONS_ES : FALLBACK_SUGGESTIONS_EN;
}
