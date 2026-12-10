import { useRef, useState } from 'react'
import { FolderInput, Route, Save } from 'lucide-react'
import { updatePoint } from './scenario.js'
import { createIntegralDemo, modes, operationExample } from './operations.js'
import { planScenario, validateScenario } from './planner.js'
import { attachRoadGeometry, getRoadTimes, RoutingError, usesDemoRouter } from './roadRouting.js'
import { RouteMap } from './RouteMap.jsx'
import { ScenarioForm } from './ScenarioForm.jsx'
import { Results } from './Results.jsx'
import { CloudPlans } from './CloudPlans.jsx'
import { cloudEnabled, listPlans, savePlan } from './storage.js'

export default function App() {
  const [scenario, setScenario] = useState(() => operationExample('people'))
  const [result, setResult] = useState(null)
  const [selecting, setSelecting] = useState(null)
  const [routing, setRouting] = useState(false)
  const routingRequest = useRef(null)
  const [reserve, setReserve] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState('')
  const [showSaved, setShowSaved] = useState(false)
  const [saved, setSaved] = useState({ plans: [], loading: false, failure: false })
  const drafts = useRef({})
  const mapRef = useRef(null)
  const examplePickerRef = useRef(null)
  const matrixRef = useRef(null)
  const resultsRef = useRef(null)

  function cancelRouting() {
    routingRequest.current?.abort()
    routingRequest.current = null
    setRouting(false)
  }

  function editScenario(update) {
    cancelRouting()
    setReserve(null)
    setScenario((current) => typeof update === 'function' ? update(current) : { ...current, ...update })
    setResult(null)
    setSaveFeedback('')
  }

  function loadExample(integral = false) {
    const next = integral ? createIntegralDemo() : operationExample(scenario.mode ?? 'people')
    if ((next.mode ?? 'people') !== (scenario.mode ?? 'people')) {
      drafts.current[scenario.mode ?? 'people'] = scenario
    }
    editScenario(() => next)
    examplePickerRef.current.open = false
    examplePickerRef.current.querySelector('summary').focus()
    setSelecting(null)
    if (matrixRef.current) matrixRef.current.open = false
  }

  function editPoint(id, changes) {
    editScenario((current) => updatePoint(current, id, changes))
  }

  function selectPoint(id) {
    setSelecting(id)
    if (id) mapRef.current?.scrollIntoView({ block: 'nearest' })
  }

  function pickPoint(id, { lat, lng }) {
    editPoint(id, { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) })
    setSelecting(null)
  }

  function addStop() {
    editScenario((current) => ({
      ...current,
      stops: [...current.stops, { id: crypto.randomUUID(), name: '', passengers: '', lat: '', lng: '' }],
    }))
  }

  function removeStop(id) {
    editScenario((current) => ({
      ...current,
      stops: current.stops.filter((stop) => stop.id !== id),
      times: Object.fromEntries(Object.entries(current.times).filter(([key]) => !key.split('|').includes(id))),
    }))
    if (id === selecting) setSelecting(null)
  }

  function showResult(next) {
    setResult(next)
    if (next.issues?.some((issue) => issue.includes('matriz'))) matrixRef.current?.setAttribute('open', '')
    requestAnimationFrame(() => {
      resultsRef.current?.focus({ preventScroll: true })
      resultsRef.current?.scrollIntoView({ block: 'start' })
    })
  }

  async function generate(input = scenario) {
    const scenario = input
    cancelRouting()
    setSaveFeedback('')
    if (scenario.routingMode !== 'road') {
      showResult(planScenario(scenario))
      return
    }

    const validation = validateScenario(scenario)
    if (validation.status !== 'valid') {
      showResult(validation)
      return
    }

    const controller = new AbortController()
    const { signal } = controller
    routingRequest.current = controller
    setResult(null)
    setRouting(true)
    try {
      const times = await getRoadTimes(scenario, signal)
      let next
      // Table selects candidates. Route confirms the durations along the drawn geometry.
      for (let attempt = 0; attempt < 4; attempt++) {
        const planned = planScenario({ ...scenario, times })
        if (planned.status !== 'ready') { next = planned; break }
        const alternatives = {}
        const geometries = new Map()
        for (const [criterion, plan] of Object.entries(planned.alternatives)) {
          if (!geometries.has(plan)) geometries.set(plan, await attachRoadGeometry(plan, scenario, signal))
          alternatives[criterion] = geometries.get(plan)
        }
        const confirmed = new Map()
        for (const route of [...geometries.values()].flatMap(plan => plan.routes)) {
          for (const leg of route.segments) {
            if (confirmed.has(leg.key) && confirmed.get(leg.key) !== leg.minutes)
              throw new RoutingError('El tiempo de un tramo cambia según la maniobra de paso. Confirma el acceso o usa tiempos manuales.')
            confirmed.set(leg.key, leg.minutes)
          }
        }
        if ([...confirmed].every(([key, minutes]) => times[key] === minutes)) {
          next = { ...planned, plan: alternatives.fleet, alternatives,
            routing: { source: usesDemoRouter ? 'OSRM / FOSSGIS' : 'OSRM', calculatedAt: new Date().toISOString(), times } }
          break
        }
        Object.assign(times, Object.fromEntries(confirmed))
      }
      if (!next) throw new RoutingError('El servicio vial devolvió tiempos variables. Revisa los accesos o usa la matriz manual.')
      if (!signal.aborted) showResult(next)
    } catch (error) {
      if (!signal.aborted) {
        const issue = error instanceof RoutingError ? error.message
          : 'No se pudo consultar OSRM. Revisa tu conexión, vuelve a intentar o selecciona tiempos manuales.'
        showResult({ status: 'routing-error', issues: [issue], summary: validation.summary })
      }
    } finally {
      if (routingRequest.current === controller) {
        routingRequest.current = null
        setRouting(false)
      }
    }
  }

  async function refreshSaved() {
    setSaved({ plans: [], loading: true, failure: false })
    try {
      setSaved({ plans: await listPlans(), loading: false, failure: false })
    } catch {
      setSaved({ plans: [], loading: false, failure: true })
    }
  }

  function toggleSaved() {
    setShowSaved(!showSaved)
    if (!showSaved && !saved.loading) void refreshSaved()
  }

  function loadSaved(stored) {
    cancelRouting()
    setReserve(null)
    setScenario({ ...stored.scenario, routingMode: stored.scenario.routingMode ?? 'manual' })
    setResult(stored.result)
    setSelecting(null)
    setSaveFeedback('')
    setShowSaved(false)
    if (matrixRef.current) matrixRef.current.open = false
  }

  async function persist() {
    setSaving(true)
    setSaveFeedback('')
    try {
      await savePlan(scenario, result)
      setSaveFeedback('Plan guardado en la nube.')
      if (showSaved) await refreshSaved()
    } catch {
      setSaveFeedback('No se pudo guardar el plan. Comprueba la conexión y la configuración de Firebase.')
    } finally {
      setSaving(false)
    }
  }

  return <>
    <header className="app-header">
      <div className="shell header-content">
        <div className="brand"><span className="brand-icon"><Route size={22} /></span>TraxRoute</div>
        <span className="header-caption">Bécalos Traxión Tech Challenge</span>
      </div>
    </header>
    <main className="shell workspace">
      <div className="workspace-heading">
        <div>
          <h1>Planeación de rutas</h1>

        </div>
        <div className="workspace-actions">
          <details className="example-picker" ref={examplePickerRef} onKeyDown={(event) => {
            if (event.key === 'Escape' && event.currentTarget.open) {
              event.currentTarget.open = false
              event.currentTarget.querySelector('summary').focus()
            }
          }}>
            <summary className="button secondary"><FolderInput size={18} /> Cargar caso de ejemplo</summary>
            <div className="panel example-options">
              <button type="button" onClick={() => loadExample()}>
                <strong>Caso de ejemplo</strong>
                <small>Datos de la operación seleccionada</small>
              </button>
              <button type="button" onClick={() => loadExample(true)}>
                <strong>Prueba integral</strong>
                <small>Carga refrigerada con tarifas, cita y simulación de baja</small>
              </button>
            </div>
          </details>
          <button className="button primary" type="button" onClick={() => generate()} disabled={routing}>Generar plan</button>
        </div>
      </div>
      <nav className="mode-bar" aria-label="Casos de operación">{Object.entries(modes).map(([id, mode]) =>
        <button key={id} type="button" aria-pressed={(scenario.mode ?? 'people') === id}
          onClick={() => { if ((scenario.mode ?? 'people') !== id) { drafts.current[scenario.mode ?? 'people'] = scenario; editScenario(() => drafts.current[id] ?? operationExample(id)); setSelecting(null) } }}>{mode.name}</button>)}</nav>
      <CloudPlans onToggle={toggleSaved} open={showSaved} {...saved} onLoad={loadSaved} />
      {routing && <p className="example-notice" role="status">Calculando tiempos y recorridos por carretera…</p>}
      {scenario.isExample && <p className="example-notice" role="status">
        <strong>Caso ficticio.</strong> Los puntos son de demostración. Los tiempos de la matriz manual son simulados.
      </p>}
      {scenario.isIntegralDemo && <p className="example-notice">
        <strong>Prueba integral.</strong> Genera el plan, compara flota, tiempo y costo, y selecciona una unidad en el mapa.
        Después retira un rabón en «Simular una baja de flota» y verifica qué cambia al restituirlo.
      </p>}
      <div className="planning-grid">
        <ScenarioForm scenario={scenario} onChange={editScenario} onPoint={editPoint} onSelect={selectPoint}
          onAdd={addStop} onRemove={removeStop} matrixRef={matrixRef} />
        <section className="map-column" aria-label="Vista del recorrido">
          <div ref={mapRef} id="route-map-view" className="map-focus">
            <RouteMap scenario={scenario} selecting={selecting} onSelect={setSelecting} onPick={pickPoint} plan={result?.plan} routingSource={result?.routing?.source} />
          </div>
          {result?.status === 'ready' && <a className="text-button map-plan-link" href="#results-heading">Ver comparación e itinerarios ↓</a>}
        </section>
      </div>
      <div className="plan-section">
          {reserve && !routing && <div className="comparison" role="status"><span>Baja simulada · {reserve.name}</span>
            <button type="button" className="button secondary" onClick={() => {
              const next = { ...scenario, fleet: { ...scenario.fleet, [reserve.id]: Number(scenario.fleet[reserve.id]) + 1 } }
              editScenario(next); void generate(next)
            }}>Restituir unidad y verificar plan</button></div>}
          <Results scenario={scenario} onAlternative={key => setResult(current => ({ ...current, selected: key,
            plan: current.alternatives[key], summary: { ...current.summary, freeSeats: current.alternatives[key].usedSeats - current.summary.assigned } }))}
            onIncident={id => { const next = { ...scenario, fleet: { ...scenario.fleet, [id]: Number(scenario.fleet[id]) - 1 } }; editScenario(next); setReserve({ id, name: result.plan.routes.find(r => r.id === id).name }); void generate(next) }}
            result={result} resultsRef={resultsRef} actions={cloudEnabled && <>
            <button type="button" className="button secondary" onClick={persist} disabled={saving} aria-describedby="save-status">
              <Save size={17} />{saving ? 'Guardando…' : 'Guardar plan'}
            </button>
            <p id="save-status" className="save-status" role="status">{saveFeedback}</p>
          </>} />
      </div>
    </main>
  </>
}
