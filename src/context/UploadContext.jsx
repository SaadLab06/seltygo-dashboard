import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import UploadModal from '../components/UploadModal'
import { supabase } from '../lib/supabase'

const UploadContext = createContext({
  openUpload: () => {},
  refreshToken: 0,
  waitForResult: async () => null,
})

export const useUpload = () => useContext(UploadContext)

export function UploadProvider({ children }) {
  const [open, setOpen] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0)
  // Pending promises waiting for a specific row to land via Realtime.
  const waitersRef = useRef([])

  const openUpload = useCallback(() => setOpen(true), [])
  const closeUpload = useCallback(() => setOpen(false), [])
  const bump = useCallback(() => setRefreshToken((t) => t + 1), [])

  // Single Realtime channel: n8n writes the validated row, Supabase pushes it
  // here, and the dashboard reloads instantly — no polling/guesswork.
  useEffect(() => {
    if (!supabase) return undefined
    const channel = supabase
      .channel('cmr_documents_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'cmr_documents' },
        (payload) => {
          bump()
          const row = payload.new
          if (!row) return
          waitersRef.current = waitersRef.current.filter((w) => {
            if (w.match(row)) {
              w.resolve(row)
              return false
            }
            return true
          })
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [bump])

  // Resolve with the first row matching `match`, or null after `timeoutMs`.
  // Falls back to a single delayed bump when Realtime isn't available so the
  // queue still refreshes.
  const waitForResult = useCallback((match, timeoutMs = 35000) => {
    if (!supabase) {
      setTimeout(() => setRefreshToken((t) => t + 1), 4000)
      return Promise.resolve(null)
    }
    return new Promise((resolve) => {
      const waiter = {
        match,
        resolve: (row) => {
          clearTimeout(timer)
          resolve(row)
        },
      }
      waitersRef.current.push(waiter)
      const timer = setTimeout(() => {
        waitersRef.current = waitersRef.current.filter((w) => w !== waiter)
        resolve(null)
      }, timeoutMs)
    })
  }, [])

  // Belt-and-suspenders refresh after an upload (covers non-Realtime setups).
  const triggerRefresh = useCallback(() => {
    bump()
    setTimeout(bump, 4000)
  }, [bump])

  return (
    <UploadContext.Provider value={{ openUpload, refreshToken, waitForResult }}>
      {children}
      {open && <UploadModal onClose={closeUpload} onUploaded={triggerRefresh} />}
    </UploadContext.Provider>
  )
}
