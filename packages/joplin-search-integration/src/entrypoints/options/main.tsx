import './app.css'
import { render } from 'solid-js/web'
import { initTheme } from '$lib/theme'
import App from './App'

initTheme()

render(() => <App />, document.getElementById('app')!)
