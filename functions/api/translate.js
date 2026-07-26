// Cloudflare Pages Function: POST /api/translate
// Translates a menu item (Albanian source) into EN/IT/ES via Gemini.
// The Gemini key lives only here, as a Pages secret — never in the client bundle.
// Callers must be logged-in Supabase users (the admin panel session).

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const MAX_NAME_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 1000;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function isAuthorized(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;

  // Token introspection against Supabase Auth — works regardless of the
  // project's JWT signing scheme and respects revoked sessions.
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: authHeader,
    },
  });
  if (res.status === 401 || res.status === 403) return false;
  if (!res.ok) throw new Error(`auth introspection failed: ${res.status}`);
  return true;
}

export async function onRequestPost({ request, env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.GEMINI_API_KEY) {
    return json(503, { error: 'not_configured' });
  }

  try {
    if (!(await isAuthorized(request, env))) {
      return json(401, { error: 'unauthorized' });
    }
  } catch {
    return json(502, { error: 'auth_unavailable' });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'invalid_json' });
  }

  const { name, description = '', sourceLang = 'sq' } = body || {};
  if (!name || typeof name !== 'string') {
    return json(400, { error: 'name_required' });
  }
  if (name.length > MAX_NAME_LENGTH || String(description).length > MAX_DESCRIPTION_LENGTH) {
    return json(400, { error: 'input_too_long' });
  }

  const prompt = `Translate this Albanian restaurant menu item accurately into English, Italian, and Spanish. Keep it natural and appetizing.
Return ONLY valid JSON, no markdown fences.

Source (${sourceLang}):
Name: "${name}"
Description: "${description}"

Return this exact JSON structure:\n{"en":{"name":"...","description":"..."},"it":{"name":"...","description":"..."},"es":{"name":"...","description":"..."}}`;

  let geminiRes;
  try {
    geminiRes = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      }),
    });
  } catch {
    return json(502, { error: 'translation_failed' });
  }

  if (!geminiRes.ok) {
    return json(502, { error: 'translation_failed' });
  }

  const data = await geminiRes.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

  try {
    const cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    const translations = JSON.parse(cleaned);
    if (!translations.en || !translations.it || !translations.es) {
      return json(502, { error: 'translation_failed' });
    }
    return json(200, translations);
  } catch {
    return json(502, { error: 'translation_failed' });
  }
}
