import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { useDelayedFlag } from '../hooks/useDelayedFlag'
import { errorMessage } from '../i18n/errorMessage'
import button from '../styles/button.module.css'
import { AlertIcon } from './icons'
import s from './QueryState.module.css'
import { Skeleton } from './Skeleton'

/** After this long the backend is probably cold-starting, so say so instead of a bare skeleton. */
export const SLOW_CONNECTION_DELAY_MS = 3000

interface QueryStateProps<T> {
  query: Pick<UseQueryResult<T>, 'data' | 'error' | 'isPending' | 'isError' | 'refetch' | 'isRefetching'>
  children: (data: T) => ReactNode
  /** Treat the loaded data as empty (e.g. `data => data.length === 0`). */
  isEmpty?: (data: T) => boolean
  /** Shown when `isEmpty` returns true. Default: a generic "nothing to show". */
  empty?: ReactNode
  /** Loading placeholder shaped like the content. Default: three text lines. */
  skeleton?: ReactNode
}

/** Renders loading, error (with retry), empty or the data of a query, so every screen handles them the same way. */
export function QueryState<T>({ query, children, isEmpty, empty, skeleton }: QueryStateProps<T>) {
  const { t } = useTranslation()
  const slow = useDelayedFlag(query.isPending, SLOW_CONNECTION_DELAY_MS)

  if (query.isPending) {
    return (
      <div className={s.state} role="status" aria-live="polite" aria-busy="true">
        {slow ? (
          <div className={s.connecting}>
            <span className={s.spinner} aria-hidden="true" />
            <div>
              <p className={s.title}>{t('queryState.connecting')}</p>
              <p className="muted">{t('queryState.connectingHint')}</p>
            </div>
          </div>
        ) : (
          <span className="visually-hidden">{t('queryState.loading')}</span>
        )}
        {skeleton ?? <Skeleton />}
      </div>
    )
  }

  if (query.isError) {
    return (
      <div className={s.error} role="alert">
        <AlertIcon className={s.icon} />
        <div>
          <p className={s.title}>{t('queryState.errorTitle')}</p>
          <p className="muted">{errorMessage(query.error, t)}</p>
        </div>
        <button
          type="button"
          className={button.primary}
          onClick={() => void query.refetch()}
          disabled={query.isRefetching}
        >
          {t('queryState.retry')}
        </button>
      </div>
    )
  }

  const data = query.data as T

  if (isEmpty?.(data)) {
    return <div className={s.empty}>{empty ?? <p className="muted">{t('queryState.empty')}</p>}</div>
  }

  return <>{children(data)}</>
}
