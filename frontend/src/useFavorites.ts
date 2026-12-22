import { useEffect, useMemo, useState } from 'react'
import {
  ApiError,
  getCollection,
  removeFromCollection as removeCollectionItem,
  setCollectionStatus,
} from './api'
import { useAuth } from './auth-context'
import type { CollectionStatus } from './types'

const EMPTY_STATUSES = new Map<string, CollectionStatus>()

type FavoritesState = {
  owner: string
  statuses: Map<string, CollectionStatus>
}

export function useFavorites() {
  const { user, ready, openAuth, setUser } = useAuth()
  const [state, setState] = useState<FavoritesState>({
    owner: '',
    statuses: EMPTY_STATUSES,
  })

  useEffect(() => {
    if (!ready || !user) return

    const controller = new AbortController()
    getCollection(controller.signal)
      .then((entries) => setState({
        owner: user.email,
        statuses: new Map(entries.map((entry) => [entry.fragranceId, entry.status])),
      }))
      .catch((requestError: Error) => {
        if (requestError.name !== 'AbortError') {
          window.alert(requestError.message || 'Unable to load My collection')
          setState({ owner: user.email, statuses: EMPTY_STATUSES })
        }
      })
    return () => controller.abort()
  }, [ready, user])

  const statuses =
    user && state.owner === user.email ? state.statuses : EMPTY_STATUSES
  const favorites = useMemo(() => new Set(statuses.keys()), [statuses])
  const loading = !ready || Boolean(user && state.owner !== user.email)

  function requireLogin() {
    openAuth(
      'login',
      'Please log in or register before organizing fragrances in My collection.',
    )
  }

  async function setFragranceStatus(id: string, status: CollectionStatus) {
    if (!user) {
      requireLogin()
      return
    }

    try {
      await setCollectionStatus(id, status)
      setState((current) => {
        const next = new Map(
          current.owner === user.email ? current.statuses : EMPTY_STATUSES,
        )
        next.set(id, status)
        return { owner: user.email, statuses: next }
      })
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        setUser(null)
        requireLogin()
        return
      }
      window.alert(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to update this fragrance',
      )
    }
  }

  async function removeFragrance(id: string) {
    if (!user) {
      requireLogin()
      return
    }

    try {
      await removeCollectionItem(id)
      setState((current) => {
        const next = new Map(
          current.owner === user.email ? current.statuses : EMPTY_STATUSES,
        )
        next.delete(id)
        return { owner: user.email, statuses: next }
      })
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        setUser(null)
        requireLogin()
        return
      }
      window.alert(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to remove this fragrance',
      )
    }
  }

  return {
    favorites,
    loading,
    statuses,
    setFragranceStatus,
    removeFragrance,
  }
}
