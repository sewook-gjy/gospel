import { NextRequest } from 'next/server'

export async function GET(_request: NextRequest) {
  const key = process.env.AZURE_SPEECH_KEY
  const region = process.env.AZURE_SPEECH_REGION

  if (!key || !region) {
    return Response.json({ error: 'Azure Speech credentials not configured' }, { status: 500 })
  }

  const tokenResponse = await fetch(
    `https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
    {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  )

  if (!tokenResponse.ok) {
    return Response.json({ error: 'Failed to get speech token' }, { status: 500 })
  }

  const token = await tokenResponse.text()

  return Response.json({ token, region })
}
