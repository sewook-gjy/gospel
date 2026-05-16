import { NextRequest } from 'next/server'

const SPANISH_VOICE = 'es-ES-AlvaroNeural'

export async function POST(request: NextRequest) {
  const { text, rate = 1.0 } = await request.json()

  const key = process.env.AZURE_SPEECH_KEY
  const region = process.env.AZURE_SPEECH_REGION

  if (!key || !region) {
    return new Response('Azure Speech credentials not configured', { status: 500 })
  }

  const ssml = `
    <speak version="1.0" xml:lang="es-ES">
      <voice name="${SPANISH_VOICE}">
        <prosody rate="${rate}">${text}</prosody>
      </voice>
    </speak>
  `.trim()

  const ttsResponse = await fetch(
    `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
    {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-160kbitrate-mono-mp3',
        'User-Agent': 'pronunciation-app',
      },
      body: ssml,
    }
  )

  if (!ttsResponse.ok) {
    const error = await ttsResponse.text()
    return new Response(`TTS error: ${error}`, { status: ttsResponse.status })
  }

  const audioBuffer = await ttsResponse.arrayBuffer()

  return new Response(audioBuffer, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
