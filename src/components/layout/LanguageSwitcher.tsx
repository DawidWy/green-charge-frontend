import { useTranslation } from 'react-i18next'

import { changeLanguage, currentLanguage, LANGUAGES } from '../../i18n'

export function LanguageSwitcher() {
  const { t } = useTranslation()
  const active = currentLanguage()

  return (
    <div className="segmented" role="group" aria-label={t('settings.language')}>
      {LANGUAGES.map((language) => (
        <button
          key={language}
          type="button"
          lang={language}
          className="segmented__option"
          aria-pressed={language === active}
          title={t(`settings.languages.${language}`)}
          onClick={() => void changeLanguage(language)}
        >
          {language.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
