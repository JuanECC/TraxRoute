import { usesDemoRouter } from './roadRouting.js'
import { BusFront, ChevronDown, Clock3, MapPin, Plus, Settings2, Trash2 } from 'lucide-react'
import { hasCoordinates, isIntegerInRange, MAX_STOPS, requiredTimes, VEHICLE_TYPES } from './scenario.js'

function Field({ label, ...input }) {
  return <label className="field">
    <span>{label}</span>
    <input {...input} />
  </label>
}

function PointFields({ point, label, onPoint, onSelect }) {
  return <details className="point-details">
    <summary><MapPin size={15} />{hasCoordinates(point) ? 'Coordenadas del punto' : 'Indicar ubicación exacta'}<ChevronDown size={15} /></summary>
    <div className="coordinate-fields">
      <div className="field-grid">
        <Field label="Latitud" aria-label={'Latitud de ' + label} type="number" step="any"
          value={point.lat} onChange={(event) => onPoint(point.id, { lat: event.target.value })} />
        <Field label="Longitud" aria-label={'Longitud de ' + label} type="number" step="any"
          value={point.lng} onChange={(event) => onPoint(point.id, { lng: event.target.value })} />
      </div>
      <button type="button" className="text-button" onClick={() => onSelect(point.id)}><MapPin size={15} /> Elegir en el mapa</button>
    </div>
  </details>
}

export function TimeMatrix({ scenario, onChange, matrixRef }) {
  const legs = requiredTimes(scenario)
  const missing = legs.filter(({ key }) => !isIntegerInRange(scenario.times[key], 1, 1440)).length
  return <details className="panel matrix-panel" ref={matrixRef}>
    <summary className="panel-heading">
      <span className="section-icon"><Settings2 size={19} /></span>
      <span className="grow">
        <strong>Matriz de tiempos</strong>
        <small>{missing ? missing + ' tiempos pendientes' : legs.length ? legs.length + ' trayectos capturados' : 'Minutos de traslado entre puntos'}</small>
      </span>
      <ChevronDown size={18} />
    </summary>
    <div className="matrix-body">
      <p>Captura los minutos de ida en el sentido indicado. Al cambiar una ubicación, se borran los tiempos asociados al punto.</p>
      {!legs.length ? <p>Agrega una parada con pasajeros para capturar sus tiempos.</p> :
        <div className="table-scroll"><table>
          <thead><tr><th>Desde</th><th>Hasta</th><th>Minutos</th></tr></thead>
          <tbody>{legs.map(({ from, to, key }) => <tr key={key}>
            <td>{from.name || 'Parada sin nombre'}</td>
            <td>{to.name || (to.id === scenario.destination.id ? 'Destino' : 'Parada sin nombre')}</td>
            <td><input type="number" min="1" max="1440" step="1"
              aria-label={'Minutos de ' + (from.name || from.id) + ' a ' + (to.name || to.id)}
              value={scenario.times[key] ?? ''}
              onChange={(event) => onChange({ times: { ...scenario.times, [key]: event.target.value } })} /></td>
          </tr>)}</tbody>
        </table></div>}
    </div>
  </details>
}

export function ScenarioForm({ scenario, onChange, onPoint, onSelect, onAdd, onRemove, matrixRef }) {
  const { destination, stops, fleet } = scenario
  const edit = (key) => (event) => onChange({ [key]: event.target.value })
  const passengers = stops.reduce((total, stop) => total + (Number(stop.passengers) || 0), 0)

  return <div className="scenario-form">
    <section className="panel" aria-labelledby="scenario-heading">
      <div className="panel-heading">
        <span className="section-icon"><Clock3 size={20} /></span>
        <div><h2 id="scenario-heading">Destino y turno</h2><p>Define dónde y a qué hora debe llegar el personal.</p></div>
      </div>
      <div className="form-body stacked">
        <Field label="Nombre del plan" value={scenario.title} onChange={edit('title')}
          maxLength={120} placeholder="Ej. Turno matutino · Planta Norte" />
        <Field label="Destino" value={destination.name} maxLength={120} placeholder="Nombre o dirección del destino"
          onChange={(event) => onPoint(destination.id, { name: event.target.value })} />
        <PointFields point={destination} label="destino" onPoint={onPoint} onSelect={onSelect} />
        <div className="field-grid">
          <Field label="Hora del turno" type="time" value={scenario.shiftTime} onChange={edit('shiftTime')} />
          <Field label="Margen de llegada (min)" type="number" min="0" max="180"
            value={scenario.arrivalMargin} onChange={edit('arrivalMargin')} />
          <Field label="Tiempo de ascenso (min)" type="number" min="0" max="60"
            value={scenario.boardingTime} onChange={edit('boardingTime')} />
          <Field label="Límite a bordo (min)" type="number" min="1" max="1440"
            value={scenario.maxRideTime} onChange={edit('maxRideTime')} placeholder="Opcional" />
        </div>
      </div>
    </section>

    <section className="panel" aria-labelledby="stops-heading">
      <div className="panel-heading">
        <span className="section-icon"><MapPin size={20} /></span>
        <div className="grow"><h2 id="stops-heading">Puntos de ascenso</h2>
          <p>{stops.length} {stops.length === 1 ? 'parada' : 'paradas'} · {passengers} pasajeros</p></div>
        <button type="button" className="button secondary compact" onClick={onAdd} disabled={stops.length >= MAX_STOPS}>
          <Plus size={16} /> Agregar
        </button>
      </div>
      <div className="form-body stops">
        {!stops.length && <p className="empty-text">Agrega las paradas y el número de personas que suben en cada una.</p>}
        {stops.map((stop, i) => <div className="stop" key={stop.id}>
          <div className="stop-fields">
            <Field label={'Parada ' + (i + 1)} value={stop.name} maxLength={100} placeholder="Nombre"
              onChange={(event) => onPoint(stop.id, { name: event.target.value })} />
            <Field label="Pasajeros" aria-label={'Pasajeros en parada ' + (i + 1)} type="number" min="0" max="999"
              value={stop.passengers} onChange={(event) => onPoint(stop.id, { passengers: event.target.value })} />
            <button type="button" className="icon-button remove" aria-label={'Eliminar parada ' + (i + 1)}
              onClick={() => onRemove(stop.id)}><Trash2 size={18} /></button>
          </div>
          <PointFields point={stop} label={'parada ' + (i + 1)} onPoint={onPoint} onSelect={onSelect} />
        </div>)}
      </div>
    </section>

    <section className="panel" aria-labelledby="fleet-heading">
      <div className="panel-heading">
        <span className="section-icon"><BusFront size={20} /></span>
        <div><h2 id="fleet-heading">Flota disponible</h2><p>Indica cuántas unidades puedes asignar a este turno.</p></div>
      </div>
      <div className="form-body field-grid">
        {VEHICLE_TYPES.map(({ id, name, capacity }) => <Field key={id}
          label={name + ' · ' + capacity + ' plazas'} type="number" min="0" max="20" value={fleet[id]}
          onChange={(event) => onChange({ fleet: { ...fleet, [id]: event.target.value } })} />)}
      </div>
    </section>

    <section className="panel" aria-labelledby="routing-heading">
      <div className="panel-heading">
        <span className="section-icon"><Settings2 size={20} /></span>
        <div><h2 id="routing-heading">Tiempos de traslado</h2></div>
      </div>
      <div className="form-body">
        <label className="field">
          <span>Fuente de tiempos</span>
          <select value={scenario.routingMode ?? 'manual'} onChange={(event) => onChange({ routingMode: event.target.value })}>
            <option value="road">Por carretera (OSRM)</option>
            <option value="manual">Matriz manual</option>
          </select>
        </label>
        {usesDemoRouter && scenario.routingMode === 'road' && <p className="routing-note mt-2">
          Para calcular con puntos propios, configura una instancia OSRM del proyecto.
        </p>}
      </div>
    </section>
    {scenario.routingMode !== 'road' && <TimeMatrix scenario={scenario} onChange={onChange} matrixRef={matrixRef} />}
  </div>
}
