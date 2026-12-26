import './index.css';
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import '@fontsource-variable/manrope'
import '@fontsource/playfair-display/500.css'
import './premium.css'
import './winter.css'
import {MotionConfig} from 'framer-motion'
import {Winter} from './components/StyleRoom'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>

    <MotionConfig reducedMotion="user"><Winter/><App /></MotionConfig>
  </React.StrictMode>,
)
