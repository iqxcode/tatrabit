import { useEffect, useState } from 'react'
import { diskLabel, formatBytes } from '../../shared/format'
import { t } from '../../shared/i18n'
import { diskBlockReason, type DiskInfo, type Settings } from '../../shared/types'
import { errorText, Icon, Modal } from './ui'

const REFRESH_MS = 3000

export function DiskPicker(props: {
  settings: Settings
  selected: DiskInfo | null
  onPick: (d: DiskInfo) => void
  onClose: () => void
}) {
  const [disks, setDisks] = useState<DiskInfo[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let stop = false
    let timer: ReturnType<typeof setTimeout>
    const load = async (): Promise<void> => {
      try {
        const list = await window.api.listDisks()
        if (stop) return
        setDisks(list)
        setError(null)
      } catch (e) {
        if (!stop) setError(errorText(e))
      }
      if (!stop) timer = setTimeout(load, REFRESH_MS)
    }
    void load()
    return () => {
      stop = true
      clearTimeout(timer)
    }
  }, [])

  const shown = disks?.filter((d) => !diskBlockReason(d, 'read', props.settings)) ?? []
  const hidden = (disks?.length ?? 0) - shown.length

  return (
    <Modal
      title={t('pick.title')}
      onClose={props.onClose}
      footer={
        hidden > 0 && (
          <span className="hint">{t('pick.hidden', { n: hidden })}</span>
        )
      }
    >
      {error && <p className="hint">{error}</p>}
      {!disks && !error && <p className="empty">{t('pick.searching')}</p>}
      {disks && shown.length === 0 && (
        <p className="empty">{t('pick.empty')}</p>
      )}
      <ul className="disks">
        {shown.map((d) => (
          <li key={d.id}>
            <button aria-pressed={props.selected?.id === d.id} onClick={() => props.onPick(d)}>
              <Icon name="disk" size={28} />
              <span className="disk-text">
                <strong>{d.name}</strong>
                <small>
                  {[
                    diskLabel(d.id),
                    d.bus,
                    ...d.volumes.map((v) => [v.mount, v.label, v.fs].filter(Boolean).join(' '))
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </span>
              {d.system && <span className="tag">{t('pick.system')}</span>}
              {!d.system && !d.removable && <span className="tag">{t('pick.fixed')}</span>}
              {d.readOnly && <span className="tag">{t('pick.readOnly')}</span>}
              <span className="disk-size">{formatBytes(d.size)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
