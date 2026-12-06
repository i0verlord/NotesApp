import { ClerkProvider } from '@clerk/react'
import { clerkAppearance } from './theme.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ClerkProvider afterSignOutUrl="/" appearance={clerkAppearance}>
      <App />
    </ClerkProvider>
  </StrictMode>,
)
