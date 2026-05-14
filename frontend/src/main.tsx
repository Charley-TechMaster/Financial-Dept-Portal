import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/globals.css'
import App from './App'

// Apply saved theme before first paint to avoid flash of wrong theme
;(function () {
  const saved = localStorage.getItem('bfg_theme')
  const theme = saved === 'light' || saved === 'dark' ? saved : 'light'
  document.documentElement.setAttribute('data-theme', theme)
})()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)
