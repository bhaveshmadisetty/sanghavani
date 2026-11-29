// Sarvam AI speech-to-text and text-to-speech. Upstream error bodies are never
// passed to the browser: they can contain account details.
import { SarvamAIClient } from 'sarvamai';

export class ServiceError extends Error {
  constructor(message, status = 502, code) { super(message); this.status = status; this.code = code; }
}

const STT_MODEL = process.env.SARVAM_STT_MODEL || 'saaras:v4';
const TTS_MODEL = process.env.SARVAM_TTS_MODEL || 'bulbul:v3';
const TTS_SPEAKER = process.env.SARVAM_TTS_SPEAKER || 'shubh';
const CHAT_MODEL = process.env.SARVAM_CHAT_MODEL || 'sarvam-105b';   // sarvam-m is deprecated

export function createSarvam({ key, fetcher = fetch, timeout = 20000 }) {
  async function request(path, body, json) {
    let res;
    try {
      res = await fetcher(`https://api.sarvam.ai/${path}`, {
        method: 'POST', signal: AbortSignal.timeout(timeout),
        headers: { 'api-subscription-key': key, ...(json ? { 'Content-Type': 'application/json' } : {}) },
        body: json ? JSON.stringify(body) : body
      });
    } catch {
      throw new ServiceError('Sarvam could not be reached. Check the internet connection, or switch to the Chrome engine.', 503, 'network');
    }
    if (!res.ok) throw providerError(res.status);
    try { return await res.json(); } catch { throw new ServiceError('Sarvam returned an unreadable response.', 502, 'upstream'); }
  }

  return {
    async translate(text, source, target) {
      const result = await request('translate', { input: text, source_language_code: source,
        target_language_code: target, model: 'sarvam-translate:v1' }, true);
      if (!result?.translated_text?.trim()) throw new ServiceError('Sarvam returned an empty translation.', 502, 'upstream');
      return result.translated_text;
    },
    async transcribe(audio, type, locale) {
      const ext = type.includes('ogg') ? 'ogg' : type.includes('wav') ? 'wav' : type.includes('mp4') ? 'm4a' : type.includes('mpeg') ? 'mp3' : 'webm';
      const client = new SarvamAIClient({ apiSubscriptionKey: key, fetch: fetcher, timeoutInSeconds: timeout / 1000, maxRetries: 0 });
      let r;
      try {
        r = await client.speechToText.transcribe({
          file: new File([audio], `turn.${ext}`, { type }),
          model: STT_MODEL, language_code: locale, mode: 'transcribe'
        });
      } catch (error) {
        throw providerError(error.statusCode);
      }
      if (typeof r?.transcript !== 'string') throw new ServiceError('Sarvam returned no transcript.', 502, 'upstream');
      if (!r.transcript.trim()) throw new ServiceError('Sarvam returned no words for this recording. You can retry or type your reply.', 422, 'no-speech');
      return { text: r.transcript.slice(0, 1500) };
    },
    /** One chat turn; reasoning blocks are stripped so only the answer comes back. */
    async chat(system, user, { maxTokens = 700, json = false } = {}) {
      const r = await request('v1/chat/completions', {
        model: CHAT_MODEL, temperature: 0.2, max_tokens: maxTokens,
        ...(json ? { response_format: { type: 'json_object' }, reasoning_effort: null } : {}),
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }]
      }, true);
      const raw = r?.choices?.[0]?.message?.content;
      const text = typeof raw === 'string' ? raw.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim() : '';
      if (!text || (json && r.choices[0].finish_reason === 'length')) throw new ServiceError('Sarvam returned no complete answer.', 502, 'no-answer');
      return json ? text : text.slice(0, 1500);
    },
    async synthesize(text, locale) {
      const r = await request('text-to-speech', {
        text, target_language_code: locale, model: TTS_MODEL, speaker: TTS_SPEAKER, pace: 0.9,
        output_audio_codec: 'wav', speech_sample_rate: 22050
      }, true);
      const audio = Array.isArray(r.audios) ? r.audios[0] : null;
      if (typeof audio !== 'string' || !/^[A-Za-z0-9+/=\r\n]+$/.test(audio) || audio.length > 6_000_000) {
        throw new ServiceError('Sarvam returned no usable audio. The text is still on screen.', 502, 'upstream');
      }
      return audio.replace(/\s/g, '');
    }
  };
}

function providerError(status) {
  if (!status) return new ServiceError('Sarvam could not be reached. Check the internet connection, or switch to the Chrome engine.', 503, 'network');
  if (status === 401 || status === 403) return new ServiceError('The Sarvam key was rejected. Check it in Voice settings.', 503, 'bad-key');
  if (status === 429) return new ServiceError('Sarvam is busy or out of credit. Wait a moment or switch to the Chrome engine.', 503, 'rate');
  return new ServiceError('Sarvam could not process this turn. Try a shorter sentence.', 502, 'upstream');
}
