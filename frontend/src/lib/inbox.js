import { api } from './api.js'
import { applyCoachChanges, PHASES } from './training.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'

// What the homelab panel left for him (exercises kept in its Corpo section). Appending is idempotent,
// so two overlapping calls (boot + coming back to the app) can't add anything twice.
export async function pullInbox() {
  const st = useStore.getState()
  if (!st.user) return
  try {
    const { changes, keys } = await api('/api/inbox')
    if (!keys?.length) return
    if (changes.length) {
      st.update(s => applyCoachChanges(s, changes))
      const ph = Object.fromEntries(PHASES)
      useUI.getState().toast('Dal pannello: ' + changes.map(c => `${c.ex.length} in ${c.name} · ${ph[c.ph]}`).join(', '))
    }
    await useStore.getState().pushState()   // the routines with them reach the server before the inbox empties
    await api('/api/inbox/ack', { method: 'POST', body: JSON.stringify({ keys }) })
  } catch (e) { /* offline: next time */ }
}
