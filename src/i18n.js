import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import HttpBackend from 'i18next-http-backend';

// UI locale code is 'al' (folder: public/locales/al).
// DB dish translations use key 'sq' — see mapping in menuFilter/App search.
const stored = localStorage.getItem('lang');
const initialLng = stored === 'sq' ? 'al' : stored || 'al';

i18n
  .use(HttpBackend)
  .use(initReactI18next)
  .init({
    backend: { loadPath: '/locales/{{lng}}/translation.json' },
    lng: initialLng,
    fallbackLng: 'al',
    interpolation: { escapeValue: false },
  });

i18n.on('languageChanged', (lng) => {
  localStorage.setItem('lang', lng);
});

export default i18n;
