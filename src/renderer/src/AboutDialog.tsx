import { t } from '../../shared/i18n'
import type { AppInfo } from '../../shared/types'
import { Icon, Modal } from './ui'

export function AboutDialog(props: { info: AppInfo; onClose: () => void }) {
  const { info } = props
  return (
    <Modal title={t('top.about')} onClose={props.onClose}>
      <div>
        <h1>TatraBit</h1>
        <p>{t('about.text')}</p>
      </div>
      <dl className="facts">
        <dt>{t('about.version')}</dt>
        <dd>{info.version}</dd>
        <dt>{t('about.author')}</dt>
        <dd>{info.author}</dd>
        <dt>{t('about.license')}</dt>
        <dd>MIT</dd>
        <dt>GitHub</dt>
        <dd>
          <a
            href={info.homepage}
            onClick={(e) => {
              e.preventDefault()
              void window.api.openHomepage()
            }}
          >
            {info.homepage.replace('https://', '')}
          </a>
        </dd>
      </dl>
      <section className="notice warning">
        <h3>
          <Icon name="warn" size={20} /> {t('about.warning')}
        </h3>
        <p>{t('about.risk')}</p>
        <p>{t('about.liability')}</p>
      </section>
    </Modal>
  )
}
