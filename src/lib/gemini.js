import { supabase } from './supabase';

/**
 * Translate a menu item's name and description into target languages.
 * Calls the server-side /api/translate Pages Function — the Gemini key
 * never reaches the browser.
 * Returns { en: { name, description }, it: { name, description }, es: { name, description } }
 */
export async function translateMenuItem(name, description, sourceLang = 'sq') {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    throw new Error('Your session expired — please log in again.');
  }

  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ name, description, sourceLang }),
  });

  if (!res.ok) {
    if (res.status === 503) {
      throw new Error("Auto-translate isn't set up yet — ask your administrator, or fill in translations manually.");
    }
    if (res.status === 401) {
      throw new Error('Your session expired — please log in again.');
    }
    throw new Error('Translation failed — please try again in a moment.');
  }

  return res.json();
}
