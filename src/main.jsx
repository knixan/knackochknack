import { createRoot } from 'react-dom/client'
import '@fontsource-variable/albert-sans'
import '@fontsource-variable/libre-caslon-condensed'
import './styles/base.css'
import './styles/site.css'
import './styles/app.css'
import { StoreProvider } from './lib/store.jsx'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<StoreProvider><App /></StoreProvider>)
