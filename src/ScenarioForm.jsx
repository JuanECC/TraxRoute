import { usesDemoRouter } from './roadRouting.js'
import { BusFront, ChevronDown, Clock3, MapPin, Plus, Settings2, Trash2 } from 'lucide-react'
import { hasCoordinates, isIntegerInRange, MAX_STOPS, requiredTimes } from './scenario.js'

import { labels, catalog, compatibleFleet } from './operations.js'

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
      {!legs.length ? <p>Agrega una parada activa para capturar sus tiempos.</p> :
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
  const words = labels(scenario)
  const cold = scenario.mode === 'cold'
  function editVehicle(id, changes) {
    onChange({ catalog: catalog(scenario).map(v => v.id === id ? { ...v, ...changes } : v) })
  }
  const edit = (key) => (event) => onChange({ [key]: event.target.value })
  const availableUnits = catalog(scenario).reduce((total, vehicle) => total + (Number(fleet[vehicle.id]) || 0), 0)
  const passengers = stops.reduce((total, stop) => total + (Number(stop.passengers) || 0), 0)

  return <div className="scenario-form">
    <details className="panel config-group" open>
      <summary className="panel-heading">
        <span className="section-icon"><Clock3 size={20} /></span>
        <div><h2 id="scenario-heading">Destino y horario</h2><p>{destination.name || "Destino pendiente"} · {scenario.shiftTime || "Hora pendiente"}</p></div>
        <ChevronDown className="config-chevron" size={18} />
      </summary>
      <div className="form-body stacked">
        <Field label="Nombre del plan" value={scenario.title} onChange={edit('title')}
          maxLength={120} placeholder="Ej. Turno matutino · Planta Norte" />
        <Field label="Destino" value={destination.name} maxLength={120} placeholder="Nombre o dirección del destino"
          onChange={(event) => onPoint(destination.id, { name: event.target.value })} />
        <PointFields point={destination} label="destino" onPoint={onPoint} onSelect={onSelect} />
        <div className="field-grid">
          {cold && <Field label="Apertura del andén" type="time" value={scenario.dockOpen ?? ''} onChange={edit('dockOpen')} />}
          <Field label={words.goal} type="time" value={scenario.shiftTime} onChange={edit('shiftTime')} />
          <Field label="Margen de llegada (min)" type="number" min="0" max="180"
            value={scenario.arrivalMargin} onChange={edit('arrivalMargin')} />
          <Field label="Servicio por parada (min)" type="number" min="0" max="60"
            value={scenario.boardingTime} onChange={edit('boardingTime')} />
          <Field label={words.time + " máximo (min)"} type="number" min="1" max="1440"
            value={scenario.maxRideTime} onChange={edit('maxRideTime')} placeholder="Opcional" />
        </div>
      </div>
    </details>

    <details className="panel config-group">
      <summary className="panel-heading">
        <span className="section-icon"><MapPin size={20} /></span>
        <div className="grow"><h2 id="stops-heading">{words.stop}</h2>
          <p>{stops.length} {stops.length === 1 ? 'parada' : 'paradas'} · {passengers} {words.unit}</p></div>
        <ChevronDown className="config-chevron" size={18} />
      </summary>
      <div className="form-body stops">
        <button type="button" className="button secondary compact" onClick={onAdd} disabled={stops.length >= MAX_STOPS}>
          <Plus size={16} /> Agregar
        </button>
        {!stops.length && <p className="empty-text">Agrega las paradas y la cantidad que se recoge en cada una.</p>}
        {stops.map((stop, i) => <div className="stop" key={stop.id}>
          <div className="stop-fields">
            <Field label={'Parada ' + (i + 1)} value={stop.name} maxLength={100} placeholder="Nombre"
              onChange={(event) => onPoint(stop.id, { name: event.target.value })} />
            <Field label={words.unit} aria-label={words.unit + ' en parada ' + (i + 1)} type="number" min="0" max="999"
              value={stop.passengers} onChange={(event) => onPoint(stop.id, { passengers: event.target.value })} />
            <button type="button" className="icon-button remove" aria-label={'Eliminar parada ' + (i + 1)}
              onClick={() => onRemove(stop.id)}><Trash2 size={18} /></button>
          </div>
          <PointFields point={stop} label={'parada ' + (i + 1)} onPoint={onPoint} onSelect={onSelect} />
        </div>)}
      </div>
    </details>

    <details className="panel config-group">
      <summary className="panel-heading">
        <span className="section-icon"><BusFront size={20} /></span>
        <div><h2 id="fleet-heading">Flota disponible</h2><p>{availableUnits} unidades capturadas</p></div>
        <ChevronDown className="config-chevron" size={18} />
      </summary>
      <div className="form-body stacked">
        {cold && <div className="field-grid">
          <Field label="Peso uniforme por tarima (kg)" type="number" value={scenario.palletKg} onChange={edit('palletKg')} />
          <Field label="Temperatura requerida (°C)" type="number" value={scenario.temperature} onChange={edit('temperature')} />
        </div>}
        {catalog(scenario).map((v, index) => <fieldset key={v.id} className="stop">
          <legend>{v.name || 'Tipo de unidad'}</legend>
          <div className="field-grid">
            <Field label="Tipo de vehículo" value={v.name} onChange={e => editVehicle(v.id, { name: e.target.value })} />
            <Field label="Unidades disponibles" type="number" min="0" max="20" value={fleet[v.id]}
              onChange={e => onChange({ fleet: { ...fleet, [v.id]: e.target.value } })} />
            <Field label={'Capacidad en ' + words.space} type="number" min="1" value={v.capacity}
              onChange={e => editVehicle(v.id, { capacity: e.target.value })} />
            <Field label="Tarifa por salida (MXN)" placeholder="Opcional" type="number" min="0" step=".01" value={v.tariff ?? ''}
              onChange={e => editVehicle(v.id, { tariff:e.target.value })} />
            {cold && <Field label="Carga útil (kg)" type="number" value={v.payloadKg} onChange={e => editVehicle(v.id, { payloadKg: e.target.value })} />}
          </div>
          {cold && <>
            <label><input className="inline-check" type="checkbox" checked={v.refrigerated} onChange={e => editVehicle(v.id, { refrigerated: e.target.checked })} /> Refrigeración disponible</label>
            {v.refrigerated && <div className="field-grid">{[['minTemp','Mínima (°C)'], ['maxTemp','Máxima (°C)']].map(([key,label]) =>
              <Field key={key} label={label} type="number" value={v[key]} onChange={e => editVehicle(v.id, { [key]: e.target.value })} />)}</div>}
            <small>{compatibleFleet(scenario)[index].capacity || 0} tarimas compatibles por unidad con este peso y temperatura.</small>
          </>}
        </fieldset>)}
      </div>
    </details>

    <details className="panel config-group">
      <summary className="panel-heading">
        <span className="section-icon"><Settings2 size={20} /></span>
        <div><h2 id="routing-heading">Tiempos de traslado</h2><p>{scenario.routingMode === "road" ? "Por carretera (OSRM)" : "Matriz manual"}</p></div>
        <ChevronDown className="config-chevron" size={18} />
      </summary>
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
    </details>
    {scenario.routingMode !== 'road' && <TimeMatrix scenario={scenario} onChange={onChange} matrixRef={matrixRef} />}
  </div>
}
