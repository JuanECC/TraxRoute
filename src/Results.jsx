import { AlertCircle, ArrowRight, BusFront, CheckCircle2, Clock3, Users } from 'lucide-react'
import { formatClock } from './planner.js'
import { routeColor } from './RouteMap.jsx'

function Metric({ label, value, icon: Icon }) {
  return <div className="metric">
    <Icon size={18} />
    <div><span>{label}</span><strong>{value}</strong></div>
  </div>
}

function RouteCard({ route, splitStops }) {
  return <article className="route-card" style={{ '--route-color': routeColor(route.number) }}>
    <div className="route-heading">
      <div className="flex items-center gap-3">
        <span className="unit-icon"><BusFront size={19} /></span>
        <div>
          <h3>Unidad {route.number} · {route.name}</h3>
          <p>{route.occupied} de {route.capacity} plazas ocupadas</p>
        </div>
      </div>
      <dl className="route-timings">
        <div><dt>Salida de primera parada</dt><dd>{formatClock(route.departureAt)}</dd></div>
        <div><dt>Llegada</dt><dd>{formatClock(route.arrival)}</dd></div>
        <div><dt>Máximo a bordo</dt><dd>{route.maxRide} min</dd></div>
        {route.distanceMeters != null && <div><dt>Distancia por carretera</dt>
          <dd>{(route.distanceMeters / 1000).toLocaleString('es-MX', { maximumFractionDigits: 1 })} km</dd>
        </div>}
      </dl>
    </div>
    <div className="table-scroll">
      <table>
        <thead><tr><th>Parada</th><th>Recogida</th><th>Pasajeros</th><th>Tiempo a bordo</th></tr></thead>
        <tbody>{route.stops.map((stop, index) => <tr key={stop.id}>
          <td><div className="route-stop">
            <span className="stop-index">{index + 1}</span>
            <span>{stop.name}{splitStops.includes(stop.id) && <small className="split-label">Compartida</small>}</span>
          </div></td>
          <td>{formatClock(stop.pickupAt)}</td><td>{stop.passengers}</td><td>{stop.rideMinutes} min</td>
        </tr>)}</tbody>
      </table>
    </div>
  </article>
}

export function Results({ result, resultsRef, actions }) {
  return <div ref={resultsRef} className="results-anchor" tabIndex={-1}>
    {!result ? null : result.status !== 'ready'
      ? <section className="panel status-panel" aria-label="Diagnóstico del plan">
        <div className="result-title"><AlertCircle size={23} /><h2>El plan requiere ajustes</h2></div>
        <ul role="status">{result.issues.map((issue, index) => <li key={index}>{issue}</li>)}</ul>
        {result.summary && <div className="metrics">
          <Metric label="Pasajeros" value={result.summary.passengers} icon={Users} />
          <Metric label="Plazas disponibles" value={result.summary.availableSeats} icon={BusFront} />
          <Metric label="Plazas faltantes" value={result.summary.shortfall} icon={AlertCircle} />
        </div>}
      </section>
      : <section className="panel results-panel" aria-labelledby="results-heading">
        <div className="panel-heading results-heading">
          <span className="section-icon result-icon"><CheckCircle2 size={20} /></span>
          <div className="grow"><h2 id="results-heading">Plan propuesto</h2><p>Se priorizan menos unidades y luego menor tiempo máximo a bordo.</p></div>
          {actions}
        </div>
        <div className="results-body">
          {result.routing && <p className="routing-note">Horarios estimados con OSRM. Perfil de automóvil, sin tráfico en vivo.</p>}
          <div className="metrics">
            <Metric label="Pasajeros asignados" value={result.summary.assigned} icon={Users} />
            <Metric label="Plazas libres en el plan" value={result.summary.freeSeats} icon={BusFront} />
            <Metric label="Llegada objetivo" value={formatClock(result.arrival)} icon={Clock3} />
          </div>
          {result.baseline && <div className="comparison">
            <div className="grow"><strong>Máximo a bordo</strong>
              <p>Orden de captura frente al plan propuesto, con la misma flota.</p>
              {!result.baseline.feasible && <p className="warning-text">El orden de captura excede el límite a bordo.</p>}
            </div>
            <span>{result.baseline.maxRide} min</span><ArrowRight size={16} /><strong>{result.plan.maxRide} min</strong>
          </div>}
          {result.plan.routes.map((route) => <RouteCard key={route.number} route={route} splitStops={result.plan.splitStops} />)}
        </div>
      </section>}
  </div>
}
