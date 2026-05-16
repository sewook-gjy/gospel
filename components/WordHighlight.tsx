'use client'

import { useEffect, useRef, useState } from 'react'
import { scoreToColorClass } from '@/lib/pronunciation'

interface Props {
  word: string
  score: number | null
  translation?: string
  speed: number
}

export default function WordHighlight({ word, score, translation, speed }: Props) {
  const [showTooltip, setShowTooltip] = useState(false)
  const wrapperRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!showTooltip) return
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowTooltip(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showTooltip])

  async function handleClick() {
    if (!translation) return
    setShowTooltip((v) => !v)
    // Play TTS for the word at current speed
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: word.replace(/[¿?¡!.,;:]/g, ''), rate: speed }),
      })
      if (!response.ok) return
      const url = URL.createObjectURL(await response.blob())
      const audio = new Audio(url)
      audio.onended = () => URL.revokeObjectURL(url)
      await audio.play()
    } catch {
      // ignore playback errors
    }
  }

  const baseClass = 'inline-block px-1 py-0.5 rounded transition-colors'
  const colorClass = score !== null ? scoreToColorClass(score) : ''
  const interactiveClass = translation ? 'cursor-pointer hover:ring-2 hover:ring-blue-300' : ''

  return (
    <span ref={wrapperRef} className="relative inline-block">
      <span
        className={`${baseClass} ${colorClass} ${interactiveClass} ${score !== null ? 'font-medium' : ''}`}
        onClick={handleClick}
      >
        {word}
      </span>

      {showTooltip && translation && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-10 whitespace-nowrap">
          <span className="block bg-zinc-900 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg shadow-lg">
            {translation}
          </span>
          {/* Arrow */}
          <span className="block w-2 h-2 bg-zinc-900 rotate-45 mx-auto -mt-1" />
        </span>
      )}
    </span>
  )
}
