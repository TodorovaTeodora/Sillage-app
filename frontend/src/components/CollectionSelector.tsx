import { useState } from 'react'
import { useI18n } from '../i18n'
import type { CollectionStatus } from '../types'
import { CheckCircleIcon, ClockIcon, HeartIcon } from './Icons'

const collectionStatuses: CollectionStatus[] = ['HAVE', 'HAD', 'WANT']

type CollectionSelectorProps = {
  fragranceName: string
  status?: CollectionStatus
  placement?: 'card' | 'visual' | 'shelf'
  onChange: (status: CollectionStatus | null) => void | Promise<void>
}

function StatusIcon({
  status,
  active,
}: {
  status: CollectionStatus
  active: boolean
}) {
  if (status === 'HAVE') return <CheckCircleIcon filled={active} />
  if (status === 'HAD') return <ClockIcon filled={active} />
  return <HeartIcon filled={active} />
}

export function CollectionSelector({
  fragranceName,
  status,
  placement = 'visual',
  onChange,
}: CollectionSelectorProps) {
  const { t } = useI18n()
  const [updating, setUpdating] = useState(false)

  async function select(nextStatus: CollectionStatus) {
    setUpdating(true)
    try {
      await onChange(status === nextStatus ? null : nextStatus)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div
      className={`collection-selector collection-selector--${placement}`}
      role="group"
      aria-label={t('collection.relationship', { name: fragranceName })}
    >
      {collectionStatuses.map((option) => {
        const label = t(
          option === 'HAVE'
            ? 'collection.have'
            : option === 'HAD'
              ? 'collection.had'
              : 'collection.want',
        )
        const active = status === option
        return (
          <button
            className={`collection-selector__option collection-selector__option--${option.toLowerCase()}${active ? ' collection-selector__option--active' : ''}`}
            type="button"
            aria-pressed={active}
            aria-label={
              active
                ? t('collection.selectedRemove', {
                  name: fragranceName,
                  status: label,
                })
                : t('collection.markAs', {
                  name: fragranceName,
                  status: label,
                })
            }
            disabled={updating}
            key={option}
            onClick={() => void select(option)}
          >
            <StatusIcon status={option} active={active} />
            <span>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
