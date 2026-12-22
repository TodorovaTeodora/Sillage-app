import { useState } from 'react'
import type { CollectionStatus } from '../types'
import { CheckCircleIcon, ClockIcon, HeartIcon } from './Icons'

const collectionStatusOptions: Array<{
  status: CollectionStatus
  label: string
}> = [
  { status: 'HAVE', label: 'I have it' },
  { status: 'HAD', label: 'I had it' },
  { status: 'WANT', label: 'I want it' },
]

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
      aria-label={`Your relationship with ${fragranceName}`}
    >
      {collectionStatusOptions.map((option) => {
        const active = status === option.status
        return (
          <button
            className={`collection-selector__option collection-selector__option--${option.status.toLowerCase()}${active ? ' collection-selector__option--active' : ''}`}
            type="button"
            aria-pressed={active}
            aria-label={
              active
                ? `${fragranceName}: ${option.label}, selected. Click to remove`
                : `Mark ${fragranceName} as ${option.label}`
            }
            disabled={updating}
            key={option.status}
            onClick={() => void select(option.status)}
          >
            <StatusIcon status={option.status} active={active} />
            <span>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
