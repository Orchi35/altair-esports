import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App.jsx'
import { isWinterTheme } from './utils/winterTheme.js'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import { registerVercelObservability } from './observability.js'
import { registerServiceWorker } from './services/serviceWorker.js'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
      {isWinterTheme() && <div className="winter-edges" aria-hidden="true"><div/><div/></div>}
    </ErrorBoundary>
  </StrictMode>,
)

registerVercelObservability()
registerServiceWorker()
window.dispatchEvent(new Event('altair:app-ready'))
