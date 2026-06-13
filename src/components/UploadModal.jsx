import { useRef, useState } from 'react'
import Icon from './Icon'
import { useToast } from './Toast'
import { uploadCmr } from '../lib/uploadCmr'

const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf'

function prettySize(bytes) {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`
}

export default function UploadModal({ onClose, onUploaded }) {
  const notify = useToast()
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [status, setStatus] = useState('idle') // idle | uploading | success | error
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const pick = (f) => {
    if (!f) return
    setError('')
    setStatus('idle')
    setFile(f)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    pick(e.dataTransfer.files?.[0])
  }

  const submit = async () => {
    if (!file || status === 'uploading') return
    setStatus('uploading')
    setError('')
    try {
      await uploadCmr(file)
      setStatus('success')
      notify('CMR envoyé au pipeline n8n', 'success')
      onUploaded?.()
      setTimeout(() => onClose?.(), 1800)
    } catch (e) {
      setStatus('error')
      setError(e.message || 'Échec de l’envoi')
      notify('Échec de l’envoi du CMR', 'error')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface border border-border-subtle rounded shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon name="cloud_upload" className="text-primary" />
            <span className="font-headline-md text-headline-md text-text-main">IMPORTER UN CMR</span>
          </div>
          <button
            aria-label="Fermer"
            onClick={onClose}
            className="p-1 text-text-muted hover:text-text-main rounded hover:bg-surface-container-low"
          >
            <Icon name="close" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          {status === 'success' ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <Icon name="check_circle" fill className="text-primary text-5xl" />
              <span className="font-headline-md text-headline-md text-text-main">
                Document envoyé
              </span>
              <span className="font-body-md text-body-md text-text-muted">
                Le pipeline n8n traite le CMR. Le tableau de bord se met à jour automatiquement.
              </span>
              <span className="font-label-caps text-label-caps text-primary">
                ≈ 30 secondes, pas 10 jours.
              </span>
            </div>
          ) : (
            <>
              {/* Dropzone */}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`w-full rounded border-2 border-dashed flex flex-col items-center justify-center gap-2 py-10 transition-colors ${
                  dragging
                    ? 'border-primary bg-primary/5'
                    : 'border-border-subtle hover:border-primary/50 hover:bg-surface-container-low'
                }`}
              >
                <Icon name="description" className="text-text-muted text-4xl" />
                <span className="font-body-md text-body-md text-text-main">
                  Glissez la photo du CMR ici, ou cliquez pour parcourir
                </span>
                <span className="font-body-sm text-body-sm text-text-muted">
                  JPG, PNG, WEBP ou PDF
                </span>
              </button>
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                className="hidden"
                onChange={(e) => pick(e.target.files?.[0])}
              />

              {/* Selected file */}
              {file && (
                <div className="flex items-center gap-3 border border-border-subtle rounded p-3 bg-surface-bright">
                  <Icon name="draft" className="text-primary" />
                  <div className="flex-1 min-w-0">
                    <p className="font-body-md text-body-md text-text-main truncate">{file.name}</p>
                    <p className="font-body-sm text-body-sm text-text-muted">{prettySize(file.size)}</p>
                  </div>
                  {status !== 'uploading' && (
                    <button
                      aria-label="Retirer le fichier"
                      onClick={() => setFile(null)}
                      className="p-1 text-text-muted hover:text-error rounded hover:bg-surface-container-low"
                    >
                      <Icon name="close" className="text-sm" />
                    </button>
                  )}
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 text-error font-body-sm text-body-sm">
                  <Icon name="error" className="text-[16px]" />
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {status !== 'success' && (
          <div className="px-5 py-4 border-t border-border-subtle flex justify-end gap-3">
            <button
              onClick={onClose}
              className="h-9 px-4 border border-border-subtle rounded text-text-muted font-label-caps text-label-caps uppercase hover:bg-surface-container-low transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={submit}
              disabled={!file || status === 'uploading'}
              className="h-9 px-5 bg-primary text-on-primary rounded font-label-caps text-label-caps uppercase hover:bg-surface-tint transition-colors flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {status === 'uploading' ? (
                <>
                  <Icon name="progress_activity" className="text-[18px] animate-spin" />
                  Envoi…
                </>
              ) : (
                <>
                  <Icon name="rocket_launch" className="text-[18px]" />
                  Lancer la validation
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
