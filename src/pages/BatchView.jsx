import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import TopBar from '../components/TopBar'
import StatusChip from '../components/StatusChip'
import Icon from '../components/Icon'
import Skeleton from '../components/Skeleton'
import { useToast } from '../components/Toast'
import { useUpload } from '../context/UploadContext'
import { kpis, statusTabs, batchRows, PAGE_SIZE } from '../data/batch'
import { fetchBatchRows } from '../lib/cmrApi'
import { isSupabaseConfigured } from '../lib/supabase'

const KPI_TONE = {
  error: 'bg-error-container text-on-error-container',
  secondary: 'bg-secondary-container text-on-secondary-container',
  neutral: 'bg-surface-container-high text-on-surface',
}

const PRI_DOT = {
  error: 'bg-error',
  tertiary: 'bg-tertiary',
  outline: 'bg-outline',
  primary: 'bg-primary-container',
}

export default function BatchView() {
  const navigate = useNavigate()
  const notify = useToast()
  const { refreshToken, openUpload } = useUpload()
  const [activeTab, setActiveTab] = useState('All Status')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState(isSupabaseConfigured ? [] : batchRows)
  // Skeletons only on the FIRST load — realtime refreshes shouldn't flicker.
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    let alive = true
    fetchBatchRows().then((r) => {
      if (!alive) return
      if (Array.isArray(r)) setRows(r)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [refreshToken])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      const byTab = activeTab === 'All Status' || r.status === activeTab.toLowerCase()
      const bySearch =
        !q || r.id.toLowerCase().includes(q) || r.carrier.toLowerCase().includes(q)
      return byTab && bySearch
    })
  }, [activeTab, search, rows])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * PAGE_SIZE
  const pageRows = filtered.slice(start, start + PAGE_SIZE)

  const changeTab = (tab) => {
    setActiveTab(tab)
    setPage(1)
  }
  const changeSearch = (v) => {
    setSearch(v)
    setPage(1)
  }

  const handleAction = (row) => {
    if (row.disabled) return
    navigate(`/validation?cmr=${encodeURIComponent(row.id)}`)
  }

  function ActionButton({ row }) {
    if (row.disabled) {
      return (
        <button
          disabled
          className="px-3 py-1 bg-surface border border-border-subtle rounded text-text-muted font-label-caps text-[11px] uppercase cursor-not-allowed"
        >
          {row.action}
        </button>
      )
    }
    const isPrimary = row.status === 'pending'
    return (
      <button
        onClick={() => handleAction(row)}
        className={
          isPrimary
            ? 'px-3 py-1 bg-primary-container text-on-primary rounded font-label-caps text-[11px] uppercase hover:bg-surface-tint transition-colors'
            : 'px-3 py-1 bg-surface border border-border-subtle rounded text-text-main font-label-caps text-[11px] uppercase hover:bg-surface-container-low transition-colors'
        }
      >
        {row.action}
      </button>
    )
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 3)

  return (
    <>
      <TopBar showSearch searchValue={search} onSearchChange={changeSearch} />
      <div className="flex-1 overflow-auto p-container-padding flex flex-col gap-6 bg-background">
        {/* KPI cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-surface border border-border-subtle p-4 rounded flex items-center justify-between"
                >
                  <div className="flex flex-col gap-2.5">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-8 w-20" />
                  </div>
                  <Skeleton className="h-12 w-12 rounded" />
                </div>
              ))
            : kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="bg-surface border border-border-subtle p-4 rounded flex items-center justify-between"
            >
              <div>
                <p className="font-label-caps text-label-caps text-text-muted uppercase">{kpi.label}</p>
                <p
                  className={`font-display-metric text-display-metric mt-1 ${
                    kpi.tone === 'secondary' ? 'text-primary-container' : 'text-text-main'
                  }`}
                >
                  {kpi.label === 'Pending Items' ? rows.length : kpi.value}
                </p>
              </div>
              <div className={`h-12 w-12 rounded flex items-center justify-center ${KPI_TONE[kpi.tone]}`}>
                <Icon name={kpi.icon} fill />
              </div>
            </div>
          ))}
        </div>

        {/* Data grid */}
        <div className="bg-surface border border-border-subtle rounded flex-1 flex flex-col overflow-hidden">
          {/* Filter tabs */}
          <div className="border-b border-border-subtle px-4 flex items-center h-12 bg-surface-container-lowest">
            <div className="flex space-x-1">
              {statusTabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => changeTab(tab)}
                  className={`px-4 py-1.5 font-label-caps text-label-caps uppercase rounded transition-colors ${
                    activeTab === tab
                      ? 'bg-surface-container-high text-on-surface'
                      : 'text-text-muted hover:bg-surface-container-low'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <div className="ml-auto">
              <button
                onClick={() => notify('Filtres avancés — version complète')}
                className="flex items-center gap-2 px-3 py-1.5 border border-border-subtle rounded text-text-muted hover:bg-surface-container-low font-label-caps text-label-caps uppercase"
              >
                <Icon name="filter_list" style={{ fontSize: '16px' }} />
                More Filters
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="flex-1 overflow-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-surface border-b border-border-subtle z-10">
                <tr>
                  {['Pri', 'CMR ID', 'Carrier', 'Arrival Time', 'Status'].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 font-label-caps text-label-caps text-text-muted uppercase"
                    >
                      {h}
                    </th>
                  ))}
                  <th className="px-4 py-3 font-label-caps text-label-caps text-text-muted uppercase text-right w-32">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="font-body-sm text-body-sm">
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="border-b border-border-subtle h-10">
                      <td className="px-4 py-2">
                        <Skeleton className="w-2 h-2 rounded-full" />
                      </td>
                      <td className="px-4 py-2">
                        <Skeleton className="h-3 w-36" />
                      </td>
                      <td className="px-4 py-2">
                        <Skeleton className="h-3 w-44" />
                      </td>
                      <td className="px-4 py-2">
                        <Skeleton className="h-3 w-20" />
                      </td>
                      <td className="px-4 py-2">
                        <Skeleton className="h-5 w-16 rounded" />
                      </td>
                      <td className="px-4 py-2 text-right">
                        <Skeleton className="h-6 w-16 rounded ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-text-muted">
                      {rows.length === 0 ? (
                        <div className="flex flex-col items-center gap-3">
                          <Icon name="inbox" className="text-3xl text-text-muted" />
                          <span>Aucun document dans la base.</span>
                          <button
                            onClick={openUpload}
                            className="h-9 px-5 bg-primary-container text-on-primary rounded font-label-caps text-label-caps uppercase hover:bg-surface-tint transition-colors flex items-center gap-2"
                          >
                            <Icon name="cloud_upload" className="text-[18px]" />
                            Importer un CMR
                          </button>
                        </div>
                      ) : (
                        'Aucun résultat pour ce filtre.'
                      )}
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => (
                    <tr key={row.id} className="data-table-row border-b border-border-subtle h-10">
                      <td className="px-4 py-2">
                        <div className={`w-2 h-2 rounded ${PRI_DOT[row.pri]}`} />
                      </td>
                      <td className="px-4 py-2 font-mono-data text-mono-data text-text-main">{row.id}</td>
                      <td className="px-4 py-2 font-medium">{row.carrier}</td>
                      <td className="px-4 py-2 text-text-muted">{row.time}</td>
                      <td className="px-4 py-2">
                        <StatusChip status={row.status} />
                      </td>
                      <td className="px-4 py-2 text-right">
                        <ActionButton row={row} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="border-t border-border-subtle px-4 py-2 flex items-center justify-between bg-surface-container-lowest font-body-sm text-body-sm text-text-muted">
            {loading ? (
              <Skeleton className="h-3 w-40" />
            ) : (
              <span>
                {filtered.length === 0
                  ? 'Showing 0 entries'
                  : `Showing ${start + 1} to ${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} entries`}
              </span>
            )}
            <div className="flex gap-1">
              <button
                aria-label="Previous page"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1 border border-border-subtle rounded hover:bg-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Icon name="chevron_left" style={{ fontSize: '16px' }} />
              </button>
              {pageNumbers.map((n) => (
                <button
                  key={n}
                  onClick={() => setPage(n)}
                  className={`px-2 py-1 border border-border-subtle rounded ${
                    n === safePage
                      ? 'bg-surface-container-high text-on-surface'
                      : 'hover:bg-surface-container-low'
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                aria-label="Next page"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1 border border-border-subtle rounded hover:bg-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Icon name="chevron_right" style={{ fontSize: '16px' }} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
