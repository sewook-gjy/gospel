'use client'

import { useRef, useState } from 'react'
import WordHighlight from './WordHighlight'
import { alignScores } from '@/lib/pronunciation'
import type { PronunciationResult, Sentence } from '@/lib/pronunciation'
import wordTranslations from '@/content/word-translations.json'

function lookupTranslation(word: string): string | undefined {
  const key = word.toLowerCase().replace(/[¿?¡!.,;:'"«»]/g, '')
  return (wordTranslations as Record<string, string>)[key]
}

type GuideLang = 'korean' | 'english'
type PracticeLang = 'spanish' | 'english'

interface Props {
  sentence: Sentence
  guideLang: GuideLang
  practiceLang: PracticeLang
  isActive: boolean
  onActivate: () => void
}

type RecordingState = 'idle' | 'recording' | 'processing'

interface AzureWord {
  Word: string
  PronunciationAssessment?: {
    AccuracyScore: number
    ErrorType: string
  }
}

interface AzureNBest {
  Words: AzureWord[]
}

const SPEEDS = [0.5, 0.75, 1.0] as const
type Speed = (typeof SPEEDS)[number]

export default function SentenceSection({ sentence, guideLang, practiceLang, isActive, onActivate }: Props) {
  const practiceText = practiceLang === 'spanish' ? sentence.spanish : sentence.english
  const speechLang = practiceLang === 'spanish' ? 'es-ES' : 'en-US'

  const [recordingState, setRecordingState] = useState<RecordingState>('idle')
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>(0.75)
  const [result, setResult] = useState<PronunciationResult | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioBlobUrlCache = useRef<Partial<Record<Speed, string>>>({})
  const prevPracticeLangRef = useRef(practiceLang)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognizerRef = useRef<any>(null)

  if (prevPracticeLangRef.current !== practiceLang) {
    prevPracticeLangRef.current = practiceLang
    audioBlobUrlCache.current = {}
    setResult(null)
  }

  async function handlePlay() {
    if (isPlaying) {
      audioRef.current?.pause()
      setIsPlaying(false)
      return
    }

    setIsPlaying(true)
    try {
      // Cache per speed — Azure generates natural-sounding audio at each rate
      if (!audioBlobUrlCache.current[speed]) {
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: practiceText, rate: speed, lang: practiceLang }),
        })
        if (!response.ok) throw new Error('TTS failed')
        audioBlobUrlCache.current[speed] = URL.createObjectURL(await response.blob())
      }

      const audio = new Audio(audioBlobUrlCache.current[speed])
      audioRef.current = audio

      audio.onended = () => setIsPlaying(false)
      audio.onerror = () => setIsPlaying(false)

      await audio.play()
    } catch {
      setIsPlaying(false)
    }
  }

  function handleSpeedChange(s: Speed) {
    setSpeed(s)
  }

  async function handleRecord() {
    // Second click while recording → stop and process
    if (recordingState === 'recording') {
      setRecordingState('processing')
      recognizerRef.current?.stopContinuousRecognitionAsync()
      return
    }

    if (recordingState !== 'idle') return

    setRecordingState('recording')
    setResult(null)

    try {
      const { token, region } = await fetch('/api/speech-token').then((r) => r.json())

      const {
        SpeechConfig,
        AudioConfig,
        SpeechRecognizer,
        PronunciationAssessmentConfig,
        PronunciationAssessmentGradingSystem,
        PronunciationAssessmentGranularity,
        PronunciationAssessmentResult,
        ResultReason,
      } = await import('microsoft-cognitiveservices-speech-sdk')

      const speechConfig = SpeechConfig.fromAuthorizationToken(token, region)
      speechConfig.speechRecognitionLanguage = speechLang

      const pronunciationConfig = new PronunciationAssessmentConfig(
        practiceText,
        PronunciationAssessmentGradingSystem.HundredMark,
        PronunciationAssessmentGranularity.Word,
        true
      )

      const audioConfig = AudioConfig.fromDefaultMicrophoneInput()
      const recognizer = new SpeechRecognizer(speechConfig, audioConfig)
      pronunciationConfig.applyTo(recognizer)
      recognizerRef.current = recognizer

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      function processResult(sdkResult: any) {
        if (sdkResult.reason !== ResultReason.RecognizedSpeech) return

        try {
          const assessment = PronunciationAssessmentResult.fromResult(sdkResult)

          let words: { word: string; score: number }[] = []
          // privJson is not exposed in the public type but is present at runtime
          const privJson = sdkResult.privJson as string | undefined
          if (privJson) {
            const json = JSON.parse(privJson) as { NBest: AzureNBest[] }
            const nbest = json.NBest?.[0]
            if (nbest?.Words) {
              words = nbest.Words.filter((w) => w.Word?.trim()).map((w) => ({
                word: w.Word,
                score: w.PronunciationAssessment?.AccuracyScore ?? 0,
              }))
            }
          }

          setResult({
            accuracyScore: assessment.accuracyScore,
            fluencyScore: assessment.fluencyScore,
            completenessScore: assessment.completenessScore,
            pronunciationScore: assessment.pronunciationScore,
            words,
          })
        } catch {
          setResult(null)
        }
      }

      // Fires when Azure recognizes an utterance. We process the result then
      // immediately stop — one utterance per practice attempt is what we want.
      recognizer.recognized = (_: unknown, e: { result: unknown }) => {
        processResult(e.result)
        setRecordingState('processing')
        recognizer.stopContinuousRecognitionAsync()
      }

      recognizer.sessionStopped = () => {
        recognizer.close()
        recognizerRef.current = null
        setRecordingState('idle')
      }

      recognizer.canceled = () => {
        recognizer.close()
        recognizerRef.current = null
        setRecordingState('idle')
      }

      await recognizer.startContinuousRecognitionAsync()
    } catch {
      setRecordingState('idle')
    }
  }

  const overallScore = result?.pronunciationScore ?? null

  return (
    <div
      className={`border rounded-2xl overflow-hidden transition-all duration-300 ${
        isActive ? 'border-blue-300 shadow-lg shadow-blue-50' : 'border-zinc-200 hover:border-zinc-300'
      }`}
    >
      {/* Header — always visible, shows Korean for easy scanning */}
      <button
        className={`w-full flex items-center gap-4 px-6 py-4 text-left transition-colors ${
          isActive ? 'bg-blue-50' : 'bg-white hover:bg-zinc-50'
        }`}
        onClick={onActivate}
      >
        {sentence.itemTitle && (
          <span
            className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${
              isActive ? 'bg-blue-600 text-white' : 'bg-zinc-100 text-zinc-600'
            }`}
          >
            {guideLang === 'korean' ? sentence.itemTitle : (sentence.itemTitleEn ?? sentence.itemTitle)}
          </span>
        )}

        <span className="flex-1 min-w-0">
          <span className="block text-sm font-medium text-zinc-800 truncate">
            {guideLang === 'korean' ? sentence.korean : sentence.english}
          </span>
          {!isActive && (
            <span className="block text-xs text-zinc-400 truncate mt-0.5">{sentence.spanish}</span>
          )}
        </span>

        {overallScore !== null && (
          <span
            className={`shrink-0 text-sm font-semibold px-2 py-0.5 rounded-full ${
              overallScore >= 80
                ? 'bg-green-100 text-green-700'
                : overallScore >= 50
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-red-100 text-red-700'
            }`}
          >
            {Math.round(overallScore)}
          </span>
        )}

        <svg
          className={`shrink-0 w-4 h-4 text-zinc-400 transition-transform duration-200 ${isActive ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Expanded content */}
      {isActive && (
        <div className="px-6 pb-6 pt-3 bg-white space-y-5 border-t border-zinc-100">

          {/* Spanish — practice target, prominently at top */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-500 mb-2">
              {practiceLang === 'spanish' ? 'Español' : 'English'} · Practice
            </p>
            <div className="text-xl font-medium text-zinc-900 leading-relaxed flex flex-wrap gap-x-1 gap-y-1.5">
              {(result ? alignScores(practiceText, result.words) : practiceText.split(' ').map((word) => ({ word, score: null }))).map(
                ({ word, score }, i) => (
                  <WordHighlight
                    key={i}
                    word={word}
                    score={score}
                    translation={lookupTranslation(word)}
                    speed={speed}
                  />
                )
              )}
            </div>
          </div>

          {/* Guide language reference */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              {guideLang === 'korean' ? '한국어' : 'English'}
            </p>
            <p className="text-sm text-zinc-500">
              {guideLang === 'korean' ? sentence.korean : sentence.english}
            </p>
          </div>

          {/* Scripture reference */}
          {sentence.scripture && (
            <div className="border-l-2 border-zinc-200 pl-3">
              <p className="text-xs font-semibold text-zinc-400 mb-1">{sentence.scripture.ref}</p>
              <p className="text-xs text-zinc-400 italic">
                {guideLang === 'korean' ? sentence.scripture.korean : sentence.scripture.english}
              </p>
              {practiceLang === 'spanish' && (
                <p className="text-xs text-zinc-400 italic mt-1">{sentence.scripture.spanish}</p>
              )}
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center gap-3 pt-1 flex-wrap">
            <button
              onClick={handlePlay}
              disabled={recordingState !== 'idle'}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {isPlaying ? (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <rect x="6" y="4" width="4" height="16" />
                    <rect x="14" y="4" width="4" height="16" />
                  </svg>
                  Stop
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Listen
                </>
              )}
            </button>

            <button
              onClick={handleRecord}
              disabled={recordingState === 'processing' || isPlaying}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors disabled:cursor-not-allowed ${
                recordingState === 'recording'
                  ? 'bg-red-500 text-white animate-pulse'
                  : recordingState === 'processing'
                    ? 'bg-zinc-100 text-zinc-400'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 disabled:opacity-40'
              }`}
            >
              {recordingState === 'recording' ? (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                    <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
                  </svg>
                  Recording…
                </>
              ) : recordingState === 'processing' ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Analyzing…
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                    <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
                  </svg>
                  Practice
                </>
              )}
            </button>

            {/* Speed selector */}
            <div className="flex items-center gap-1 ml-auto">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSpeedChange(s)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                    speed === s
                      ? 'bg-zinc-800 text-white'
                      : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'
                  }`}
                >
                  {s === 1 ? '1×' : `${s}×`}
                </button>
              ))}
            </div>
          </div>

          {/* Score breakdown */}
          {result && (
            <>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: 'Overall', value: result.pronunciationScore },
                  { label: 'Accuracy', value: result.accuracyScore },
                  { label: 'Fluency', value: result.fluencyScore },
                  { label: 'Complete', value: result.completenessScore },
                ].map(({ label, value }) => (
                  <div key={label} className="text-center p-2 rounded-xl bg-zinc-50">
                    <div
                      className={`text-xl font-bold ${
                        value >= 80 ? 'text-green-600' : value >= 50 ? 'text-amber-600' : 'text-red-600'
                      }`}
                    >
                      {Math.round(value)}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">{label}</div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-4 text-xs text-zinc-400">
                <span className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 rounded-sm bg-green-200" /> Good (≥80)
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 rounded-sm bg-amber-200" /> Fair (50–79)
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 rounded-sm bg-red-200" /> Needs work (&lt;50)
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
