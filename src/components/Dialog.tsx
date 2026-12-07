import { useEffect, useId, useRef, type ReactNode } from 'react'

import s from './Dialog.module.css'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  /** Buttons at the bottom (e.g. "Cancel" and the confirming action). */
  actions: ReactNode
}

/**
 * Modal built on the native `<dialog>`: focus trap, Escape and the inert background come from the browser.
 * Clicking the backdrop closes it too.
 */
export function Dialog({ open, onClose, title, description, actions }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={s.dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onClick={(event) => {
        // The dialog element itself only receives clicks on its backdrop.
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className={s.body}>
        <h2 id={titleId} className={s.title}>
          {title}
        </h2>
        {description && (
          <div id={descriptionId} className="muted">
            {description}
          </div>
        )}
        <div className={s.actions}>{actions}</div>
      </div>
    </dialog>
  )
}
