import type { CSSProperties } from 'react'

import s from './Skeleton.module.css'

interface SkeletonProps {
  /** Number of placeholder lines. */
  lines?: number
  /** Height of one block, e.g. a chart: `height="16rem"`. */
  height?: CSSProperties['height']
}

/** Pulsing placeholder shown while data loads. Hidden from screen readers (QueryState announces loading). */
export function Skeleton({ lines = 3, height }: SkeletonProps) {
  return (
    <div className={s.skeleton} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className={s.block} style={{ height, width: height ? '100%' : `${100 - (i % 3) * 15}%` }} />
      ))}
    </div>
  )
}
