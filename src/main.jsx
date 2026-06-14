import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
// Self-hosted icon font — bundled & served same-origin so ligatures resolve
// instantly (no Google Fonts round-trip, no raw "cloud_upload" text on cold load).
// Imported before index.css so our .material-symbols-outlined overrides win.
import 'material-symbols/outlined.css'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)
