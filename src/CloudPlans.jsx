import { Cloud, CloudOff, FolderOpen } from 'lucide-react'
import { cloudEnabled } from './storage.js'

export function CloudPlans({ onToggle, open, plans, loading, failure, onLoad }) {
  return <>
    <div className="cloud-strip">
      {cloudEnabled ? <span><Cloud size={17} /> Guardado en la nube</span>
        : <span><CloudOff size={17} /> Modo demo · El guardado en la nube requiere configurar Firebase.</span>}
      {cloudEnabled && <button type="button" className="button secondary compact" aria-expanded={open}
        aria-controls="saved-plans" onClick={onToggle}><FolderOpen size={17} /> Planes guardados</button>}
    </div>
    {open && <section className="panel saved-panel" id="saved-plans" aria-labelledby="saved-heading">
      <h2 id="saved-heading">Planes guardados</h2>
      {loading ? <p role="status">Cargando planes…</p>
        : failure ? <p role="alert">No se pudo recuperar la lista. Cierra el panel y vuelve a abrirlo para reintentar.</p>
        : plans.length ? <ul>{plans.map((plan) => <li key={plan.id}>
          <button type="button" className="text-button" onClick={() => onLoad(plan)}>{plan.title}</button>
        </li>)}</ul> : <p role="status">Todavía no tienes planes guardados.</p>}
    </section>}
  </>
}
