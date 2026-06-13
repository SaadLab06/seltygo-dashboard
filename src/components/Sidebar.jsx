import { useNavigate, useLocation } from 'react-router-dom'
import Icon from './Icon'
import { useToast } from './Toast'

// route: navigate there · toast: show "coming soon" feedback
const NAV = [
  { icon: 'dashboard', label: 'Dashboard', to: '/' },
  { icon: 'clinical_notes', label: 'Work Queue', to: '/validation' },
  { icon: 'receipt_long', label: 'Invoice History', toast: true },
  { icon: 'warning', label: 'Anomaly Reports', toast: true },
  { icon: 'settings', label: 'Settings', toast: true },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const notify = useToast()

  const handleNav = (item) => {
    if (item.to) navigate(item.to)
    else notify(`${item.label} — module disponible en version complète`)
  }

  return (
    <nav className="w-sidebar-width h-full fixed left-0 top-0 bg-surface border-r border-border-subtle flex flex-col z-20">
      <div className="p-container-padding border-b border-border-subtle flex items-center gap-3">
        <Icon name="view_in_ar" className="text-primary text-3xl" />
        <div>
          <h1 className="font-headline-lg text-headline-lg font-bold text-primary">LOGI-CORE</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant">Billing Terminal 04</p>
        </div>
      </div>

      <div className="p-4">
        <button
          data-testid="new-batch"
          onClick={() => {
            navigate('/validation')
            notify('Nouveau lot — chargement de la file de validation', 'success')
          }}
          className="w-full bg-primary-container text-on-primary h-9 font-label-caps text-label-caps uppercase rounded flex items-center justify-center gap-2 hover:bg-surface-tint transition-colors"
        >
          <Icon name="add" fill className="text-base" />
          New Batch
        </button>
      </div>

      <nav className="flex-1 px-2 py-2 space-y-1 overflow-y-auto">
        {NAV.map((item) => {
          const active = item.to && location.pathname === item.to
          return (
            <button
              key={item.label}
              onClick={() => handleNav(item)}
              className={
                active
                  ? 'w-full text-left flex items-center gap-3 px-4 py-3 rounded border-l-4 border-primary bg-secondary-container text-on-secondary-container font-bold transition-all duration-75 font-label-caps text-label-caps'
                  : 'w-full text-left flex items-center gap-3 px-4 py-3 rounded text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 font-label-caps text-label-caps'
              }
            >
              <Icon name={item.icon} fill={active} />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="p-4 border-t border-border-subtle space-y-1">
        <button
          onClick={() => notify('Support — ouverture du centre d’aide')}
          className="w-full text-left flex items-center gap-3 px-4 py-2 rounded text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 font-label-caps text-label-caps"
        >
          <Icon name="help_outline" />
          Support
        </button>
        <button
          onClick={() => notify('Déconnexion…')}
          className="w-full text-left flex items-center gap-3 px-4 py-2 rounded text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 font-label-caps text-label-caps"
        >
          <Icon name="logout" />
          Sign Out
        </button>
      </div>
    </nav>
  )
}
