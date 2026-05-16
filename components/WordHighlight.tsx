'use client'

import { scoreToColorClass } from '@/lib/pronunciation'

interface Props {
  word: string
  score: number | null
}

export default function WordHighlight({ word, score }: Props) {
  if (score === null) {
    return <span className="inline-block px-1 py-0.5 rounded">{word}</span>
  }

  return (
    <span
      className={`inline-block px-1 py-0.5 rounded font-medium transition-colors ${scoreToColorClass(score)}`}
      title={`Score: ${Math.round(score)}`}
    >
      {word}
    </span>
  )
}
