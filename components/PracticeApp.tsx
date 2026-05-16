'use client'

import { useState } from 'react'
import SentenceSection from './SentenceSection'
import type { Sentence } from '@/lib/pronunciation'

interface Props {
  sentences: Sentence[]
}

export default function PracticeApp({ sentences }: Props) {
  const [activeIndex, setActiveIndex] = useState(0)

  return (
    <div className="space-y-3">
      {sentences.map((sentence, index) => (
        <SentenceSection
          key={sentence.id}
          sentence={sentence}
          index={index}
          isActive={activeIndex === index}
          onActivate={() => setActiveIndex(index)}
        />
      ))}
    </div>
  )
}
