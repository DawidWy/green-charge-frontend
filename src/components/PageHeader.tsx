import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

export function PageHeader({ title, description }: { title: string; description?: string }) {
  const { t } = useTranslation()

  useEffect(() => {
    document.title = `${title} · ${t('app.name')}`
  }, [title, t])

  return (
    <header className="page-header">
      <h1>{title}</h1>
      {description && <p className="muted">{description}</p>}
    </header>
  )
}
