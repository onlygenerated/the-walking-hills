import { createRoot } from 'react-dom/client'
import '@fontsource/alegreya/latin-700.css'
import '@fontsource/barlow-condensed/latin-600.css'
import './styles/index.css'
import { App } from './App'
import { Lab } from './lab/Lab'
// The gear lab is a page of its own at ?lab, and scrolls like any web page.
const lab = new URLSearchParams(location.search).has('lab')
function fit() {
  const s = Math.min(
    document.documentElement.clientWidth / 360,
    document.documentElement.clientHeight / 640,
    1.65,
  )
  document.documentElement.style.setProperty('--zoom', String(s))
}
if (!lab) {
  fit()
  window.addEventListener('resize', fit)
}
createRoot(document.getElementById('root')!).render(lab ? <Lab /> : <App />)
