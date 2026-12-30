import AsyncStorage from '@react-native-async-storage/async-storage';
import {APIURL} from './Constants';
import {getAccessToken} from './Auth';
import i18n from '../i18n';

export const LANGUAGE_STORAGE_KEY = 'app_language';

export const LANGUAGE_FLAGS = {
  en: '🇺🇸',
  fr: '🇫🇷',
  es: '🇪🇸',
  ca: '🇨🇦',
  zh: '🇨🇳',
  de: '🇩🇪',
  id: '🇮🇩',
  ja: '🇯🇵',
  ko: '🇰🇷',
  hi: '🇮🇳',
  it: '🇮🇹',
  nl: '🇳🇱',
  pt: '🇵🇹',
  ru: '🇷🇺',
  ar: '🇸🇦',
  tr: '🇹🇷',
  th: '🇹🇭',
  vi: '🇻🇳',
  pl: '🇵🇱',
};

export const languageFlag = isoCode => LANGUAGE_FLAGS[isoCode] || '🌐';

/**
 * Active languages from ec_language. Works without login (the token is sent
 * only when there is one). Returns null when the request fails.
 */
export const fetchLanguages = async () => {
  const token = await getAccessToken();
  const headers = {'Content-Type': 'application/json'};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${APIURL}/api/v1/vendor/languages`, {method: 'GET', headers});
  const json = await res.json().catch(() => null);
  const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);
  if (!ok) {
    return null;
  }
  const rows = json.data && Array.isArray(json.data.languages) ? json.data.languages : [];
  return rows
    .map(l => ({
      language_id: parseInt(l.language_id, 10),
      name: String(l.name || ''),
      iso_code: String(l.iso_code || '').trim().toLowerCase(),
    }))
    .filter(l => l.language_id > 0 && l.iso_code);
};

/** Switch the app language and remember it on the device. */
export const applyLanguage = async isoCode => {
  await i18n.changeLanguage(isoCode);
  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, isoCode);
};
