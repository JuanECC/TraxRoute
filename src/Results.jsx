import { AlertCircle, ArrowRight, BusFront, CheckCircle2, ChevronDown, Clock3, MapPin, Users } from 'lucide-react'
import { formatClock } from './planner.js'
import { routeColor } from './RouteMap.jsx'

import { labels } from './operations.js'

function Metric({ label, value, icon: Icon }) {
  return <div className="metric">
    <Icon size={18} />
    <div><span>{label}</span><strong>{value}</strong></div>
  </div>
}

function RouteCard({ route, splitStops, words, expanded }) {
  return <article className="route-card" style={{ '--route-color': routeColor(route.number) }}>
    <details open={expanded}>
      <summary className="route-heading">
        <div className="flex items-center gap-3">
          <span className="unit-icon"><BusFront size={19} /></span>
          <div>
            <strong className="route-unit-name">Unidad {route.number} · {route.name}</strong>
            <p>{route.occupied} de {route.capacity} {words.space} en uso</p>
          </div>
        </div>
        <dl className="route-timings">
          <div><dt>Salida de primera parada</dt><dd>{formatClock(route.departureAt)}</dd></div>
          <div><dt>Llegada</dt><dd>{formatClock(route.arrival)}</dd></div>
          <div><dt>{words.time} máximo</dt><dd>{route.maxRide} min</dd></div>
          {route.distanceMeters != null && <div><dt>Distancia por carretera</dt>
            <dd>{(route.distanceMeters / 1000).toLocaleString('es-MX', { maximumFractionDigits: 1 })} km</dd>
          </div>}
        </dl>
        <span className="itinerary-toggle">Itinerario <ChevronDown size={17} /></span>
      </summary>
      <div className="table-scroll">
        <table>
          <thead><tr><th>Parada</th><th>Recogida</th><th>{words.unit}</th><th>{words.time}</th></tr></thead>
          <tbody>{route.stops.map((stop, index) => <tr key={stop.id}>
            <td><div className="route-stop">
              <span className="stop-index">{index + 1}</span>
              <span>{stop.name}{splitStops.includes(stop.id) && <small className="split-label">Compartida</small>}</span>
            </div></td>
            <td>{formatClock(stop.pickupAt)}</td><td>{stop.passengers}</td><td>{stop.rideMinutes} min</td>
          </tr>)}</tbody>
        </table>
      </div>
      {route.segments && <details className="leg-list"><summary>Tramos por carretera</summary>
        <ul>{route.segments.map((leg,i) => <li key={leg.key}>{route.stops[i].name} → {leg.to} · {(leg.meters / 1000).toFixed(1)} km · {leg.minutes} min</li>)}</ul>
      </details>}
    </details>
  </article>
}

export function Results({ scenario, result, resultsRef, actions, onAlternative, onIncident, routeFocus, onRouteFocus, canSimulate }) {
  const words = labels(scenario)
  return <div ref={resultsRef} className="results-anchor" tabIndex={-1}>
    {!result ? null : result.status !== 'ready'
      ? <section className="panel status-panel" aria-label="Diagnóstico del plan">
        <div className="result-title"><AlertCircle size={23} /><h2>El plan requiere ajustes</h2></div>
        <ul role="status">{result.issues.map((issue, index) => <li key={index}>{issue}</li>)}</ul>
        {result.summary && <div className="metrics">
          <Metric label={words.unit} value={result.summary.passengers} icon={Users} />
          <Metric label="Capacidad compatible" value={result.summary.availableSeats} icon={BusFront} />
          <Metric label={words.space + " faltantes"} value={result.summary.shortfall} icon={AlertCircle} />
        </div>}
      </section>
      : <section className="panel results-panel" aria-labelledby="results-heading">
        <div className="panel-heading results-heading">
          <span className="section-icon result-icon"><CheckCircle2 size={20} /></span>
          <div className="grow"><h2 id="results-heading">Plan propuesto</h2></div>
          <a href="#route-map-view" className="button secondary"><MapPin size={16} /> Ver en mapa</a>
          {actions}
        </div>
        <div className="results-body">
          {result.alternatives && <div className="plan-comparison">
            <h3>Alternativas evaluadas</h3>
            <div className="table-scroll">
              <table>
                <thead><tr><th scope="col">Criterio</th><th scope="col">Unid.</th><th scope="col">Máx.</th><th scope="col">Costo</th><th scope="col">Visitas</th></tr></thead>
                <tbody>{[['fleet', 'Menos unidades'], ['time', 'Menor tiempo máximo'], ['cost', 'Menor costo por salida']].filter(([id]) => result.alternatives[id]).map(([id, title]) => {
                  const plan = result.alternatives[id]
                  const visits = plan.routes.flatMap(route => route.stops)
                  const selected = (result.selected ?? 'fleet') === id
                  return <tr key={id} className={selected ? 'selected-plan' : undefined}>
                    <th scope="row"><button type="button" aria-pressed={selected} onClick={() => onAlternative(id)}>{title}</button></th>
                    <td>{plan.routes.length}</td><td>{plan.maxRide} min</td>
                    <td>{plan.cost == null ? '—' : plan.cost.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 2, minimumFractionDigits: 0 })}</td>
                    <td>{visits.length}</td>
                  </tr>
                })}</tbody>
              </table>
            </div>
            <p className="routing-note">{new Set(result.plan.routes.flatMap(route => route.stops.map(stop => stop.id))).size} paradas distintas en el plan activo. Costos en MXN.</p>
          </div>}
          {canSimulate && <details className="incident-panel"><summary>Simular una baja de flota <ChevronDown size={16} /></summary>
            <p>Retira una unidad y recalcula. Puedes restituirla en el resultado de la simulación.</p>
            {Array.from(new Map(result.plan.routes.map(r => [r.id, r])).values(), route =>
              <button key={route.id} type="button" className="button secondary" onClick={() => onIncident(route.id)}>Retirar un {route.name}</button>)}
          </details>}
          <div className="metrics">
            <Metric label={'Total de ' + words.unit} value={result.summary.assigned} icon={Users} />
            <Metric label={words.space + " libres"} value={result.summary.freeSeats} icon={BusFront} />
            <Metric label="Llegada objetivo" value={formatClock(result.arrival)} icon={Clock3} />
          </div>
          {result.baseline && (result.selected ?? 'fleet') === 'fleet' && <div className="comparison">
            <div className="grow"><strong>{words.time} máximo</strong>
              <p>Orden de captura frente al plan propuesto, con la misma flota.</p>
              {!result.baseline.feasible && <p className="warning-text">El orden de captura excede el límite de tiempo.</p>}
            </div>
            <span>{result.baseline.maxRide} min</span><ArrowRight size={16} /><strong>{result.plan.maxRide} min</strong>
          </div>}
          <div className="itinerary-review">
            <h3>Itinerarios por unidad</h3>
            <label className="field">
              <span>Unidad en el mapa</span>
              <select value={routeFocus} onChange={event => onRouteFocus(Number(event.target.value))}>
                <option value={0}>Todas las unidades</option>
                {result.plan.routes.map(route => <option key={route.number} value={route.number}>U{route.number} · {route.name}</option>)}
              </select>
            </label>
            {result.plan.routes.filter(route => !routeFocus || route.number === routeFocus).map(route =>
              <RouteCard key={routeFocus ? "focus-" + route.number : route.number} route={route}
                splitStops={result.plan.splitStops} words={words} expanded={Boolean(routeFocus) || route.number === 1} />)}
          </div>
          {result.routing && <p className="routing-note">Horarios estimados con OSRM. Perfil de automóvil, sin tráfico en vivo. En carga, confirma gálibos, pesos y accesos antes de despachar.</p>}
        </div>
      </section>}
  </div>
}
