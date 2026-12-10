import { useRef, useState } from 'react'
import { FolderInput, Route, Save } from 'lucide-react'
import { createExample, createScenario, updatePoint } from './scenario.js'
import { planScenario } from './planner.js'
import { RouteMap } from './RouteMap.jsx'
import { ScenarioForm } from './ScenarioForm.jsx'
import { Results } from './Results.jsx'
import { CloudPlans } from './CloudPlans.jsx'
import { cloudEnabled, listPlans, savePlan } from './storage.js'

export default function App() {
  const [scenario, setScenario] = useState(createScenario)
  const [result, setResult] = useState(null)
  const [selecting, setSelecting] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState('')
  const [showSaved, setShowSaved] = useState(false)
  const [saved, setSaved] = useState({ plans: [], loading: false, failure: false })
  const mapRef = useRef(null)
  const matrixRef = useRef(null)
  const resultsRef = useRef(null)

  function editScenario(update) {
    setScenario((current) => typeof update === 'function' ? update(current) : { ...current, ...update })
    setResult(null)
    setSaveFeedback('')
  }

  function loadExample() {
    editScenario(createExample())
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

  function generate() {
    setSaveFeedback('')
    const next = planScenario(scenario)
    setResult(next)
    if (next.issues?.some((issue) => issue.includes('matriz'))) matrixRef.current.open = true
    requestAnimationFrame(() => {
      resultsRef.current?.focus({ preventScroll: true })
      resultsRef.current?.scrollIntoView({ block: 'start' })
    })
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
    setScenario(stored.scenario)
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
          <p>Prepara las recogidas de personal para el próximo turno.</p>
        </div>
        <div className="workspace-actions">
          <button className="button secondary" type="button" onClick={loadExample}><FolderInput size={18} /> Cargar caso de ejemplo</button>
          <button className="button primary" type="button" onClick={generate}>Generar plan</button>
        </div>
      </div>
      <CloudPlans onToggle={toggleSaved} open={showSaved} {...saved} onLoad={loadSaved} />
      {scenario.isExample && <p className="example-notice" role="status">
        <strong>Caso ficticio.</strong> Las ubicaciones y los tiempos de traslado del ejemplo son simulados.
      </p>}
      <div className="planning-grid">
        <ScenarioForm scenario={scenario} onChange={editScenario} onPoint={editPoint} onSelect={selectPoint}
          onAdd={addStop} onRemove={removeStop} matrixRef={matrixRef} />
        <div className="map-column">
          <div ref={mapRef} className="map-focus">
            <RouteMap scenario={scenario} selecting={selecting} onSelect={setSelecting} onPick={pickPoint} plan={result?.plan} />
          </div>
          <Results result={result} resultsRef={resultsRef} actions={<>
            <button type="button" className="button primary" onClick={persist} disabled={!cloudEnabled || saving} aria-describedby="save-status">
              <Save size={17} />{saving ? 'Guardando…' : 'Guardar plan'}
            </button>
            <p id="save-status" className="save-status" role="status">{cloudEnabled ? saveFeedback : 'Configura Firebase para guardar el plan.'}</p>
          </>} />
        </div>
      </div>
    </main>
  </>
}
