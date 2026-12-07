import type { ReactNode } from 'react'

import { cx } from '../lib/cx'
import segmented from '../styles/segmented.module.css'

export interface ToggleOption<T> {
  value: T
  label: ReactNode
  /** Accessible name when `label` alone is not descriptive (e.g. "1 h" → "1 hour"). */
  ariaLabel?: string
}

interface ToggleGroupProps<T> {
  options: readonly ToggleOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Accessible name of the whole group. */
  label: string
  className?: string
}

/** Single-choice group of buttons (segmented control); the selected one has `aria-pressed`. */
export function ToggleGroup<T extends string | number>({ options, value, onChange, label, className }: ToggleGroupProps<T>) {
  return (
    <div className={cx(segmented.group, className)} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={segmented.option}
          aria-pressed={option.value === value}
          aria-label={option.ariaLabel}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
