import { createContext, useCallback, useContext, useState } from 'react'
import Icon from './Icon'

// Lightweight toast system so every action gives visible feedback.
const ToastContext = createContext(() => {})

export function useToast() {
  return useContext(ToastContext)
}

let idCounter = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const notify = (message, tone = 'default') => {
    const id = ++idCounter
    setToasts((t) => [...t, { id, message, tone }])
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id))
    }, 2600)
  }

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 items-end">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2 px-4 py-3 rounded shadow-lg border font-body-md text-body-md animate-[toastIn_0.15s_ease-out] ${
              t.tone === 'success'
                ? 'bg-primary text-on-primary border-primary'
                : t.tone === 'error'
                  ? 'bg-error-container text-on-error-container border-error/30'
                  : 'bg-inverse-surface text-inverse-on-surface border-outline-variant/30'
            }`}
          >
            <Icon
              name={t.tone === 'success' ? 'check_circle' : t.tone === 'error' ? 'error' : 'info'}
              className="text-[18px]"
            />
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
