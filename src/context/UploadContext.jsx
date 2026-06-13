import { createContext, useCallback, useContext, useState } from 'react'
import UploadModal from '../components/UploadModal'

const UploadContext = createContext({ openUpload: () => {}, refreshToken: 0 })

export const useUpload = () => useContext(UploadContext)

export function UploadProvider({ children }) {
  const [open, setOpen] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0)

  const openUpload = useCallback(() => setOpen(true), [])
  const closeUpload = useCallback(() => setOpen(false), [])

  // n8n inserts the validated row asynchronously — bump a few times to catch it.
  const triggerRefresh = useCallback(() => {
    setRefreshToken((t) => t + 1)
    setTimeout(() => setRefreshToken((t) => t + 1), 3500)
    setTimeout(() => setRefreshToken((t) => t + 1), 7000)
  }, [])

  return (
    <UploadContext.Provider value={{ openUpload, refreshToken }}>
      {children}
      {open && <UploadModal onClose={closeUpload} onUploaded={triggerRefresh} />}
    </UploadContext.Provider>
  )
}
