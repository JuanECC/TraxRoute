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

function RouteCard({ route, splitStops, words }) {
  return <article className="route-card" style={{ '--route-color': routeColor(route.number) }}>
    <details open={route.number === 1}>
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

export function Results({ scenario, result, resultsRef, actions, onAlternative, onIncident }) {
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
          <div className="grow"><h2 id="results-heading">Plan propuesto</h2><p>{scenario.title.trim() || scenario.destination.name}</p></div>
          <a href="#route-map-view" className="button secondary"><MapPin size={16} /> Ver en mapa</a>
          {actions}
        </div>
        <div className="results-body">
          <div className="metrics">
            <Metric label={'Total de ' + words.unit} value={result.summary.assigned} icon={Users} />
            <Metric label={words.space + " libres"} value={result.summary.freeSeats} icon={BusFront} />
            <Metric label="Llegada objetivo" value={formatClock(result.arrival)} icon={Clock3} />
          </div>
          {result.alternatives && <div>
            <h3>Alternativas evaluadas</h3>
            <div className="option-grid">{[['fleet','Menos unidades'], ['time','Menor tiempo máximo'], ['cost','Menor costo por salida']].filter(([id]) => result.alternatives[id]).map(([id,title]) => {
              const plan = result.alternatives[id]
              const visits = plan.routes.flatMap(r => r.stops)
              return <button type="button" key={id} aria-pressed={(result.selected ?? 'fleet') === id} onClick={() => onAlternative(id)}>
                <strong>{title}</strong><span>{plan.routes.length} unidades · {plan.maxRide} min máx.</span>
                {plan.cost != null && <span>{plan.cost.toLocaleString('es-MX', { style:'currency', currency:'MXN' })} MXN</span>}
                <small>{new Set(visits.map(s => s.id)).size} paradas de recogida · {visits.length} visitas</small>
              </button>
            })}</div>
            {result.alternatives.fleet.maxRide === result.alternatives.time.maxRide && <p>Las opciones de flota y tiempo alcanzan el mismo máximo.</p>}
          </div>}
          {result.baseline && (result.selected ?? 'fleet') === 'fleet' && <div className="comparison">
            <div className="grow"><strong>{words.time} máximo</strong>
              <p>Orden de captura frente al plan propuesto, con la misma flota.</p>
              {!result.baseline.feasible && <p className="warning-text">El orden de captura excede el límite de tiempo.</p>}
            </div>
            <span>{result.baseline.maxRide} min</span><ArrowRight size={16} /><strong>{result.plan.maxRide} min</strong>
          </div>}
          <h3 className="results-subheading">Itinerarios por unidad</h3>
          {result.plan.routes.map((route) => <RouteCard key={route.number} route={route} splitStops={result.plan.splitStops} words={words} />)}
          <details className="incident-panel"><summary>Simular una baja de flota <ChevronDown size={16} /></summary>
            <p>Retira una unidad del escenario y vuelve a calcular. Puedes restituirla en Flota disponible.</p>
            {Array.from(new Map(result.plan.routes.map(r => [r.id,r])).values(), r =>
              <button key={r.id} type="button" className="button secondary" onClick={() => onIncident(r.id)}>Retirar un {r.name}</button>)}
          </details>
          {result.routing && <p className="routing-note">Horarios estimados con OSRM. Perfil de automóvil, sin tráfico en vivo. En carga, confirma gálibos, pesos y accesos antes de despachar.</p>}
        </div>
      </section>}
  </div>
}
