import { Routes, Route } from 'react-router-dom'
import { ToastProvider } from './components/Toast'
import { UploadProvider } from './context/UploadContext'
import Sidebar from './components/Sidebar'
import BatchView from './pages/BatchView'
import ValidationWorkspace from './pages/ValidationWorkspace'

export default function App() {
  return (
    <ToastProvider>
      <UploadProvider>
        <div className="h-full flex overflow-hidden bg-background text-on-surface">
          <Sidebar />
          <main className="flex-1 ml-sidebar-width h-full flex flex-col relative">
            <Routes>
              <Route path="/" element={<BatchView />} />
              <Route path="/validation" element={<ValidationWorkspace />} />
            </Routes>
          </main>
        </div>
      </UploadProvider>
    </ToastProvider>
  )
}
