import { useI18n } from '../i18n'
import type { MediaAsset, NotePyramid as NotePyramidType } from '../types'
import { getLocalNoteImageUrl } from '../localNoteImages'
import { MediaAttribution } from './MediaAttribution'

type Props = {
  pyramid: NotePyramidType
  compact?: boolean
  noteImages?: Record<string, MediaAsset>
}

const levels: Array<keyof NotePyramidType> = ['top', 'heart', 'base']

export function NotePyramid({ pyramid, compact = false, noteImages }: Props) {
  const { t } = useI18n()
  const hasLocalImages = levels.some((key) =>
    pyramid[key].some((note) => getLocalNoteImageUrl(note) !== null),
  )
  const illustrated = noteImages !== undefined || hasLocalImages
  return (
    <div
      className={`note-pyramid${compact ? ' note-pyramid--compact' : ''}${illustrated ? ' note-pyramid--illustrated' : ''}`}
    >
      {levels.map((key) => (
        <div className={`note-tier note-tier--${key}`} key={key}>
          <span className="note-tier__label">
            {t(
              key === 'top'
                ? 'notes.top'
                : key === 'heart'
                  ? 'notes.heart'
                  : 'notes.base',
            )}
          </span>
          <div className="note-tier__notes">
            {pyramid[key].length > 0
              ? pyramid[key].map((note) => {
                const image = noteImages?.[note]
                const localImageUrl = getLocalNoteImageUrl(note)
                if (!illustrated) {
                  return <span key={note}>{note}</span>
                }
                return (
                  <span className="note-card" key={note}>
                    {localImageUrl
                      ? (
                        <img
                          src={localImageUrl}
                          alt={t('notes.imageAlt', { note })}
                          loading="lazy"
                        />
                      )
                      : image
                      ? <img src={image.imageUrl} alt={image.alt} loading="lazy" />
                      : (
                        <span className="note-card__missing">
                          {noteImages === undefined
                            ? t('notes.loadingPhoto')
                            : t('notes.photoUnavailable')}
                        </span>
                      )}
                    <b>{note}</b>
                    {!localImageUrl && image && <MediaAttribution asset={image} />}
                  </span>
                )
              })
              : <span className="note-tier__empty">{t('notes.notPublished')}</span>}
          </div>
        </div>
      ))}
    </div>
  )
}
