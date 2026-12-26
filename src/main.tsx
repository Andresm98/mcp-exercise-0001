import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/app/estilos.css'

const raiz = document.getElementById('app')
if (!raiz) throw new Error('Falta #app en index.html')

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
