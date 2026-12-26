import { useState } from 'react'
import { diskLabel, formatBytes } from '../../shared/format'
import { t } from '../../shared/i18n'
import type { DiskInfo, Settings } from '../../shared/types'
import { Modal } from './ui'

export function ConfirmWrite(props: {
  disk: DiskInfo
  settings: Settings
  onClose: () => void
  onConfirm: () => void
}) {
  const { disk, settings: s } = props
  const [text, setText] = useState('')
  // Pri pevnom disku je omyl drahší než pri USB kľúči.
  const mustType = !disk.removable
  const word = t('confirm.word')
  const partial = s.rangeStart > 0 || s.rangeEnd < 100
  return (
    <Modal
      title={t('confirm.title')}
      onClose={props.onClose}
      footer={
        <>
          <button autoFocus onClick={props.onClose}>
            {t('common.cancel')}
          </button>
          <button className="danger" disabled={mustType && text.trim().toUpperCase() !== word} onClick={props.onConfirm}>
            {t('confirm.go')}
          </button>
        </>
      }
    >
      <p>{partial ? t('confirm.range', { from: s.rangeStart, to: s.rangeEnd }) : t('confirm.whole')}</p>
      <p>
        <strong>{disk.name}</strong> ({formatBytes(disk.size)}
        {diskLabel(disk.id) && `, ${diskLabel(disk.id)}`})
      </p>
      {disk.volumes.length > 0 && (
        <p>{t('confirm.volumes', { list: disk.volumes.map((v) => `${v.mount} ${v.label}`.trim()).join(', ') })}</p>
      )}
      <p>{t('confirm.lost')}</p>
      {mustType && (
        <label className="field">
          <span>{t('confirm.type', { word })}</span>
          <input value={text} onChange={(e) => setText(e.target.value)} />
        </label>
      )}
    </Modal>
  )
}
