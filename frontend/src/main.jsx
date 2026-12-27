import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ConnectionNotice } from './InstallApp.jsx'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
    .catch(() => console.warn('SpendWise offline screen unavailable.'))
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ConnectionNotice />
    <App />
  </StrictMode>,
)
