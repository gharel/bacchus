import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './main.css'
import App from './App.tsx'
import { demarrerMaj } from './maj'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Hors ligne : le service worker garde l'appli (seulement dans la version construite)
if (import.meta.env.PROD) demarrerMaj({ url: `${import.meta.env.BASE_URL}sw.js` })
