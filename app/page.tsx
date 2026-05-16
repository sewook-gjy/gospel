import PracticeApp from '@/components/PracticeApp'
import sentences from '@/content/sentences.json'

export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <header className="mb-10 text-center">
          <h1 className="text-3xl font-bold text-zinc-900 mb-2">Spanish Pronunciation Practice</h1>
          <p className="text-zinc-500 text-sm">
            Listen to each sentence, then practice speaking it. Words are highlighted by accuracy.
          </p>
        </header>

        <PracticeApp sentences={sentences} />

        <footer className="mt-12 text-center text-xs text-zinc-400">
          Powered by Azure Neural TTS &amp; Pronunciation Assessment
        </footer>
      </div>
    </main>
  )
}
