import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as RNLocalize from 'react-native-localize';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {APIURL} from './helpers/Constants';

// Import translations
import en from './locales/en.json';
import fr from './locales/fr.json';
import es from './locales/es.json';
import ca from './locales/ca.json';
import zh from './locales/zh.json';
import de from './locales/de.json';
import id from './locales/id.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import hi from './locales/hi.json';
import it from './locales/it.json';
import nl from './locales/nl.json';
import pt from './locales/pt.json';
import ru from './locales/ru.json';
import tr from './locales/tr.json';

// Get device language
const getDeviceLanguage = () => {
  const locales = RNLocalize.getLocales();
  return locales[0].languageCode; // Example: "en", "fr"
};

const LANG_STORAGE_KEY = 'app_language';

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      fr: { translation: fr },
      es: { translation: es },
      ca: { translation: ca },
      zh: { translation: zh },
      de: { translation: de },
      id: { translation: id },
      ja: { translation: ja },
      ko: { translation: ko },
      hi: { translation: hi },
      it: { translation: it },
      nl: { translation: nl },
      pt: { translation: pt },
      ru: { translation: ru },
      tr: { translation: tr },
    },
    lng: getDeviceLanguage(), // Set default language
    fallbackLng: 'en', // Fallback language
    // Keys are the English text itself, which may contain ':' and '.'
    keySeparator: false,
    nsSeparator: false,
    interpolation: {
      escapeValue: false,
    },
  });

// Send the app language with every API request so the backend returns
// translated content (product/category names, statuses...). The backend reads
// it in Content_i18n::resolve_lang() via the X-Language header.
const originalFetch = global.fetch;
global.fetch = (input, init = {}) => {
  const url = typeof input === 'string' ? input : input?.url;
  if (url && url.startsWith(APIURL) && i18n.language) {
    const headers = init.headers;
    if (headers && typeof headers.set === 'function') {
      headers.set('X-Language', i18n.language);
    } else {
      init = {...init, headers: {...(headers || {}), 'X-Language': i18n.language}};
    }
  }
  return originalFetch(input, init);
};

// Restore saved language selection (if any)
(async () => {
  try {
    const saved = await AsyncStorage.getItem(LANG_STORAGE_KEY);
    const lang = String(saved || '').trim();
    if (lang) {
      await i18n.changeLanguage(lang);
    }
  } catch (e) {}
})();

export default i18n;