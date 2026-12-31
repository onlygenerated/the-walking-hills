import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource/alegreya/latin-700.css'
import '@fontsource/barlow-condensed/latin-600.css'
import './style.css'
import {Board} from './Board'
import {example,resolve} from './combat'
import scene from '../review/directions/art/mist.png'
function Demo(){
  const [b,set]=useState(example)
  return <main><Board b={b} stage={0} practice scene={scene} change={set} commit={()=>set(resolve(b))} menu={()=>set(example())}/></main>
}
createRoot(document.getElementById('root')!).render(<Demo/>)
