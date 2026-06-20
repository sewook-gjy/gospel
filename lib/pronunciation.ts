export interface Scripture {
  ref: string
  korean: string
  english: string
  spanish: string
}

export interface Sentence {
  id: number
  itemTitle?: string
  itemTitleEn?: string
  korean: string
  english: string
  spanish: string
  scripture?: Scripture
}

export interface Section {
  id: string
  title: string
  titleEn: string
  items: Sentence[]
}

export interface WordResult {
  word: string
  score: number
}

export interface PronunciationResult {
  accuracyScore: number
  fluencyScore: number
  completenessScore: number
  pronunciationScore: number
  words: WordResult[]
}

export function scoreToColorClass(score: number): string {
  if (score >= 80) return 'bg-green-200 text-green-900'
  if (score >= 50) return 'bg-amber-200 text-amber-900'
  return 'bg-red-200 text-red-900'
}

function normalize(word: string): string {
  return word.toLowerCase().replace(/[¿?¡!.,;:'"«»]/g, '')
}

// Maps Azure's word-level scores back onto the original sentence words.
// Returns one entry per original word; score is null if Azure didn't recognize it.
export function alignScores(
  originalSentence: string,
  azureWords: WordResult[]
): { word: string; score: number | null }[] {
  const scoreMap = new Map<string, number>()
  for (const w of azureWords) {
    scoreMap.set(normalize(w.word), w.score)
  }

  return originalSentence.split(' ').map((word) => ({
    word,
    score: scoreMap.get(normalize(word)) ?? null,
  }))
}
