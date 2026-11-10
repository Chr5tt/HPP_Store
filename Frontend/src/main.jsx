import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './App.css' // Pastikan App.css (berisi CSS login) diimport di sini
import AuthWrapper from './AuthWrapper.jsx' // Import pembungkus baru

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthWrapper />
  </StrictMode>,
)