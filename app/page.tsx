import PracticeApp from '@/components/PracticeApp'
import data from '@/content/sentences.json'

export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <PracticeApp sections={data.sections} />

        <footer className="mt-12 text-center text-xs text-zinc-400">
          Powered by Azure Neural TTS &amp; Pronunciation Assessment
        </footer>
      </div>
    </main>
  )
}
