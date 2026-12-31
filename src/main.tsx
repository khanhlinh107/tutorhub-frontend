import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppProviders } from './app/AppProviders'
import './styles/index.css'
// After the base styles, because they refine them.
import './styles/shell.css'
import './styles/schedule.css'
import './styles/attendance.css'
import './styles/tuition.css'
import './styles/payments.css'
import './styles/learning.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders />
  </StrictMode>,
)
