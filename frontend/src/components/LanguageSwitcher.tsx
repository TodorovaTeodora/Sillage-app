import { useI18n, type Language } from '../i18n'

const options: Array<{ value: Language; label: string }> = [
  { value: 'en', label: 'EN' },
  { value: 'de', label: 'DE' },
  { value: 'fr', label: 'FR' },
  { value: 'bg', label: 'BG' },
]

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n()

  return (
    <label className="language-switcher">
      <span className="sr-only">{t('language.label')}</span>
      <select
        value={language}
        aria-label={t('language.label')}
        onChange={(event) => setLanguage(event.target.value as Language)}
      >
        {options.map((option) => (
          <option value={option.value} key={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
