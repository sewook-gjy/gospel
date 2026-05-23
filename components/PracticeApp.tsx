'use client'

import { useState } from 'react'
import SentenceSection from './SentenceSection'
import type { Section } from '@/lib/pronunciation'

type GuideLang = 'korean' | 'english'
type PracticeLang = 'spanish' | 'english'

interface Props {
  sections: Section[]
}

export default function PracticeApp({ sections }: Props) {
  const [activeId, setActiveId] = useState<number | null>(null)
  const [guideLang, setGuideLang] = useState<GuideLang>('korean')
  const [practiceLang, setPracticeLang] = useState<PracticeLang>('spanish')

  const header = guideLang === 'korean'
    ? { title: '복음 전도 스페인어 연습', subtitle: '스페인어로 복음을 전할 수 있도록 듣고 따라 말하며 연습하세요.' }
    : { title: 'Gospel Evangelism in Spanish', subtitle: 'Listen and repeat to practice sharing the Gospel in Spanish.' }

  return (
    <div>
      {/* Header */}
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-bold text-zinc-900 mb-2">{header.title}</h1>
        <p className="text-zinc-500 text-sm">{header.subtitle}</p>
      </header>

      {/* Language toggles */}
      <div className="flex items-center justify-end gap-4 mb-6 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-zinc-400 text-xs">연습</span>
          <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-full">
            {(['spanish', 'english'] as PracticeLang[]).map((lang) => (
              <button
                key={lang}
                onClick={() => setPracticeLang(lang)}
                className={`px-3 py-1 rounded-full font-medium transition-colors ${
                  practiceLang === lang
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-700'
                }`}
              >
                {lang === 'spanish' ? 'Español' : 'English'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-zinc-400 text-xs">설명</span>
          <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-full">
            {(['korean', 'english'] as GuideLang[]).map((lang) => (
              <button
                key={lang}
                onClick={() => setGuideLang(lang)}
                className={`px-3 py-1 rounded-full font-medium transition-colors ${
                  guideLang === lang
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-700'
                }`}
              >
                {lang === 'korean' ? '한국어' : 'English'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-10">
        {sections.map((section) => (
          <div key={section.id}>
            <h2 className="text-lg font-bold text-zinc-800 mb-4 pb-2 border-b border-zinc-200">
              {guideLang === 'korean' ? section.title : section.titleEn}
            </h2>
            <div className="space-y-3">
              {section.items.map((sentence) => (
                <SentenceSection
                  key={sentence.id}
                  sentence={sentence}
                  guideLang={guideLang}
                  practiceLang={practiceLang}
                  isActive={activeId === sentence.id}
                  onActivate={() => setActiveId(sentence.id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
