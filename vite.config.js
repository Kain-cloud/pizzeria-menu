import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

// Dev-only shim for the Cloudflare Pages Function at functions/api/translate.js.
// Vite's dev server doesn't run Pages Functions, so `npm run dev` would 404 on
// /api/translate. This mirrors the Function so auto-translate works locally.
// It reads the key from .env (GEMINI_API_KEY, or the legacy VITE_GEMINI_API_KEY)
// and — being local-only — skips the Supabase auth check the real Function does.
function devTranslateApi(env) {
  return {
    name: 'dev-translate-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/translate', async (req, res, next) => {
        if (req.method !== 'POST') return next()

        const send = (status, obj) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(obj))
        }

        const key = env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY
        if (!key) return send(503, { error: 'not_configured' })

        let raw = ''
        for await (const chunk of req) raw += chunk
        let body
        try { body = JSON.parse(raw || '{}') } catch { return send(400, { error: 'invalid_json' }) }

        const { name, description = '', sourceLang = 'sq' } = body
        if (!name) return send(400, { error: 'name_required' })

        const prompt = `Translate this Albanian restaurant menu item accurately into English, Italian, and Spanish. Keep it natural and appetizing.
Return ONLY valid JSON, no markdown fences.

Source (${sourceLang}):
Name: "${name}"
Description: "${description}"

Return this exact JSON structure:\n{"en":{"name":"...","description":"..."},"it":{"name":"...","description":"..."},"es":{"name":"...","description":"..."}}`

        try {
          const r = await fetch(GEMINI_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }),
          })
          if (!r.ok) return send(502, { error: 'translation_failed' })
          const data = await r.json()
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
          const cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
          const translations = JSON.parse(cleaned)
          if (!translations.en || !translations.it || !translations.es) {
            return send(502, { error: 'translation_failed' })
          }
          return send(200, translations)
        } catch {
          return send(502, { error: 'translation_failed' })
        }
      })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), devTranslateApi(env)],
  }
})
