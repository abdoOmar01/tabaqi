import { useSyncExternalStore } from 'react'

/** Hash routes: the browser and Android back buttons work without a router. */
const subscribe = (cb: () => void) => {
  addEventListener('hashchange', cb)
  return () => removeEventListener('hashchange', cb)
}
const current = () => location.hash.replace(/^#\/?/, '')

export const useRoute = () => useSyncExternalStore(subscribe, current)

export function go(route: string, replace = false) {
  if (replace) {
    history.replaceState(null, '', `#/${route}`)
    dispatchEvent(new HashChangeEvent('hashchange'))
  } else location.hash = `#/${route}`
  scrollTo(0, 0)
}
