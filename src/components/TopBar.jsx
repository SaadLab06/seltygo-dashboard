import { NavLink } from 'react-router-dom'
import Icon from './Icon'
import { useToast } from './Toast'

const AVATAR =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAUzvJhHpUzz6rffOyhc2Ce4GS-mXjgdn217PI-MUdy9TLW2v46pY4kXVvrA1ly7ve67XtEc2CMFeJxT7wIrnYacLU306ObKR6h1Ll5EpWPFZtnRgac8T89hOvqnfow_PCOk5g_WokGdBcQRj6bhcDZydosOnIKRvusmTyhPrM6waSW2Pl_gHBTtZRNdgy3rzsj7siwUgO0h6kyibIDqrExNu5QK9ZpYXkT-dyInl5z08L9KuV9fNo19M6Ro4_WGsHZK0RLjzVP5uP3'

function TopNavLink({ to, end, children }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        isActive
          ? 'flex items-center text-primary border-b-2 border-primary h-16 font-body-md text-body-md font-medium'
          : 'flex items-center text-on-surface-variant hover:text-primary transition-colors h-16 font-body-md text-body-md'
      }
    >
      {children}
    </NavLink>
  )
}

export default function TopBar({ showSearch = false, searchValue = '', onSearchChange }) {
  const notify = useToast()

  return (
    <header className="h-16 bg-surface border-b border-border-subtle flex justify-between items-center w-full px-container-padding z-10 shrink-0">
      <div className="flex items-center gap-6">
        <div className="font-headline-md text-headline-md font-bold text-primary tracking-widest uppercase whitespace-nowrap">
          COMMAND CENTER v2.8
        </div>
        {showSearch && (
          <div className="relative hidden lg:block">
            <Icon
              name="search"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base"
            />
            <input
              type="text"
              data-testid="batch-search"
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search CMR IDs..."
              className="pl-10 pr-4 py-1.5 border border-border-subtle rounded focus:outline-none focus:border-l-2 focus:border-l-primary text-body-sm bg-surface w-64 h-9"
            />
          </div>
        )}
        <nav className="hidden md:flex gap-6">
          <TopNavLink to="/" end>
            Batch View
          </TopNavLink>
          <TopNavLink to="/validation">Validation Mode</TopNavLink>
        </nav>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 border-r border-border-subtle pr-4">
          <button
            aria-label="Notifications"
            onClick={() => notify('3 nouvelles notifications')}
            className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded hover:bg-surface-container-low active:opacity-80"
          >
            <Icon name="notifications" />
          </button>
          <button
            aria-label="History"
            onClick={() => notify('Historique des actions')}
            className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded hover:bg-surface-container-low active:opacity-80"
          >
            <Icon name="history" />
          </button>
          <button
            aria-label="Print"
            onClick={() => notify('Préparation de l’impression…')}
            className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded hover:bg-surface-container-low active:opacity-80"
          >
            <Icon name="print" />
          </button>
        </div>
        <button
          onClick={() => notify('Tâche mise en attente')}
          className="h-9 px-4 border border-border-subtle rounded text-text-muted font-label-caps text-label-caps uppercase hover:bg-surface-container-low transition-colors whitespace-nowrap"
        >
          Hold Task
        </button>
        <button
          onClick={() => notify('Facture finalisée et envoyée', 'success')}
          className="h-9 px-4 bg-primary-container text-on-primary rounded font-label-caps text-label-caps uppercase hover:bg-surface-tint transition-colors whitespace-nowrap"
        >
          Finalize Invoice
        </button>
        <button
          aria-label="Operator profile"
          onClick={() => notify('Profil opérateur — Terminal 04')}
          className="ml-1 rounded"
        >
          <img
            src={AVATAR}
            alt="Operator Avatar"
            className="w-8 h-8 rounded border border-border-subtle object-cover"
          />
        </button>
      </div>
    </header>
  )
}
