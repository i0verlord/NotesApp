import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import ThemeProvider from './context/ThemeProvider.jsx'
import ThemedClerkProvider from './components/ThemedClerkProvider.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <ThemedClerkProvider>
        <App />
      </ThemedClerkProvider>
    </ThemeProvider>
  </StrictMode>,
)
