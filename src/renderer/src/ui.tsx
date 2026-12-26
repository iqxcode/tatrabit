import { useEffect, useRef, type ReactNode } from 'react'
import { t } from '../../shared/i18n'

const PATHS = {
  disk: 'M4 14h16v5H4zM4 14l3-9h10l3 9M16.5 16.5h.01',
  mode: 'M4 8h13l-3-3M20 16H7l3 3',
  play: 'M8 5v14l11-7z',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  ok: 'M5 12.5l4.5 4.5L19 7.5',
  warn: 'M12 4L3 20h18zM12 10v4M12 17h.01',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 11v5M12 8h.01',
  close: 'M6 6l12 12M18 6L6 18'
}

export const Icon = ({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className="icon" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)

/** Natívny <dialog>: zachytí fokus aj Escape bez vlastného kódu. */
export function Modal(props: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])
  return (
    <dialog
      ref={ref}
      aria-label={props.title}
      onCancel={(e) => {
        e.preventDefault()
        props.onClose()
      }}
    >
      <header>
        <h2>{props.title}</h2>
        <button className="ghost" onClick={props.onClose} aria-label={t('common.close')}>
          <Icon name="close" size={20} />
        </button>
      </header>
      <div className="modal-body">{props.children}</div>
      {props.footer && <footer>{props.footer}</footer>}
    </dialog>
  )
}

/** Electron pridáva k chybám z IPC technický prefix. */
export const errorText = (e: unknown): string =>
  (e instanceof Error ? e.message : String(e)).replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, '')
