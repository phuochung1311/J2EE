// Đa ngôn ngữ: Tiếng Việt (mặc định), English, 日本語.
// Bản dịch nằm ở i18n/locales/<ngôn ngữ>.json, cùng cấu trúc key. Thiếu key thì hiện bản tiếng Việt.
// Lựa chọn lưu ở localStorage (qlhs_lang); lần đầu đoán theo ngôn ngữ trình duyệt.
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import dayjs from 'dayjs'
import 'dayjs/locale/vi'
import 'dayjs/locale/en'
import 'dayjs/locale/ja'
import vi from './locales/vi.json'
import en from './locales/en.json'
import ja from './locales/ja.json'

export const LANG_KEY = 'qlhs_lang'

export const LANGUAGES = [
  { code: 'vi', label: 'Tiếng Việt', short: 'VI' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'ja', label: '日本語', short: 'JA' },
]

function applyLanguage(lng) {
  const code = LANGUAGES.some((l) => l.code === lng) ? lng : 'vi'
  document.documentElement.lang = code
  dayjs.locale(code)
  document.title = i18n.t('common.appName')
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { vi: { translation: vi }, en: { translation: en }, ja: { translation: ja } },
    fallbackLng: 'vi',
    supportedLngs: LANGUAGES.map((l) => l.code),
    load: 'languageOnly', // en-US -> en
    interpolation: { escapeValue: false }, // React đã tự escape
    detection: { order: ['localStorage', 'navigator'], lookupLocalStorage: LANG_KEY, caches: ['localStorage'] },
  })

applyLanguage(i18n.resolvedLanguage)
i18n.on('languageChanged', () => applyLanguage(i18n.resolvedLanguage))

/** Ngôn ngữ đang dùng: 'vi' | 'en' | 'ja'. */
export const currentLang = () => i18n.resolvedLanguage || 'vi'

export default i18n
