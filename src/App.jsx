import { useRef, useState } from 'react'
import { ArrowRight, FolderInput, Route } from 'lucide-react'
import { createExample, createScenario, updatePoint } from './scenario.js'
import { planScenario } from './planner.js'
import { RouteMap } from './RouteMap.jsx'
import { ScenarioForm } from './ScenarioForm.jsx'
import { Results } from './Results.jsx'

export default function App() {
  const [scenario, setScenario] = useState(createScenario)
  const [result, setResult] = useState(null)
  const [selecting, setSelecting] = useState(null)
  const mapRef = useRef(null)
  const matrixRef = useRef(null)
  const resultsRef = useRef(null)

  function editScenario(update) {
    setScenario((current) => typeof update === 'function' ? update(current) : { ...current, ...update })
    setResult(null)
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
    const next = planScenario(scenario)
    setResult(next)
    if (next.issues?.some((issue) => issue.includes('matriz'))) matrixRef.current.open = true
    requestAnimationFrame(() => {
      resultsRef.current?.focus({ preventScroll: true })
      resultsRef.current?.scrollIntoView({ block: 'start' })
    })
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
          <p>Organiza el transporte de personal por turno.</p>
        </div>
        <div className="workspace-actions">
          <button className="button secondary" type="button" onClick={loadExample}><FolderInput size={18} /> Cargar caso de ejemplo</button>
          <button className="button primary" type="button" onClick={generate}>Generar plan <ArrowRight size={18} /></button>
        </div>
      </div>
      {scenario.isExample && <p className="example-notice" role="status">
        <strong>Caso ficticio.</strong> Las ubicaciones y los tiempos de traslado del ejemplo son simulados.
      </p>}
      <div className="planning-grid">
        <ScenarioForm scenario={scenario} onChange={editScenario} onPoint={editPoint} onSelect={selectPoint}
          onAdd={addStop} onRemove={removeStop} matrixRef={matrixRef} />
        <div className="map-column" ref={mapRef}>
          <RouteMap scenario={scenario} selecting={selecting} onSelect={setSelecting} onPick={pickPoint} plan={result?.plan} />
        </div>
      </div>
      <Results result={result} resultsRef={resultsRef} />
    </main>
  </>
}
