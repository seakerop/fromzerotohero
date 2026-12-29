import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import LimiteError from './components/LimiteError.jsx'
import { iniciarPwa } from './pwa.js'
import './styles/base.css'
import './styles/componentes.css'
import './styles/entreno.css'
import './styles/onboarding.css'
import './styles/home.css'
import './styles/progreso.css'
import './styles/ajustes.css'

iniciarPwa()
createRoot(document.getElementById('raiz')).render(
  <LimiteError total onReintentar={() => window.location.reload()}>
    <App />
  </LimiteError>
)
