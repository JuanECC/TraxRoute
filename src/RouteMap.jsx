import { useEffect, useState } from 'react'
import { divIcon } from 'leaflet'
import { labels } from './operations.js'
import { decode } from '@googlemaps/polyline-codec'
import { Crosshair, MapPin, X } from 'lucide-react'
import {
  Marker, MapContainer, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { hasCoordinates } from './scenario.js'

const mapCenter = [19.435, -99.10]
const palette = ['#005d91', '#8d430d', '#087c6b', '#a12465', '#4338ca', '#8740ad', '#516c22', '#bd3547']
export const routeColor = (number) => palette[(number - 1) % palette.length]
const position = ({ lat, lng }) => [Number(lat), Number(lng)]

function FitPoints({ coordinates, selecting }) {
  const map = useMap()
  const signature = JSON.stringify(coordinates)
  useEffect(() => {
    if (selecting) return
    const points = JSON.parse(signature)
    function fit() {
      map.invalidateSize({ pan: false })
      if (points.length) map.fitBounds(points, { padding: [36, 36], maxZoom: 14, animate: false })
      else map.setView(mapCenter, 10)
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map, signature, selecting])
  return null
}

function CapturePoint({ selecting, onPick }) {
  useMapEvents({
    click(event) {
      if (selecting) onPick(selecting, event.latlng)
    },
  })
  return null
}

export function RouteMap({ scenario, selecting, onSelect, onPick, plan, routingSource }) {
  const [tileUnavailable, setTileUnavailable] = useState(false)
  const [focus, setFocus] = useState(0)
  const words = labels(scenario)
  const { stops, destination } = scenario
  const points = [...stops, destination]
  const locations = points.filter(hasCoordinates)
  const located = new Map(locations.map((point) => [point.id, point]))
  const target = points.find(({ id }) => id === selecting)
  const routes = (plan?.routes ?? []).map((route) => {
    const coordinates = route.roadPolyline
      ? decode(route.roadPolyline, 6)
      : [...route.stops, destination].map(({ id }) => located.get(id)).filter(Boolean).map(position)
    return { ...route, coordinates }
  })

  const chosen = routes.find(r => r.number === focus)
  const visibleRoutes = chosen ? [chosen] : routes
  const visiblePoints = chosen && !selecting ? locations.filter(p => p.id === destination.id || chosen.stops.some(s => s.id === p.id)) : locations
  return (
    <section className="panel map-panel" aria-labelledby="map-heading">
      <div className="panel-heading map-heading">
        <span className="section-icon"><MapPin size={20} /></span>
        <div className="min-w-0 grow">
          <h2 id="map-heading">Mapa de rutas</h2>
          <p>{routingSource ? 'Recorridos por carretera' : plan ? 'Recorridos esquemáticos' : 'Paradas y destino'}</p>
        </div>
      </div>
      <div className="map-control">
        <label htmlFor="map-target"><Crosshair size={16} /> Ubicar en el mapa</label>
        <select id="map-target" value={selecting ?? ''} onChange={(event) => onSelect(event.target.value || null)}>
          <option value="">Selecciona un punto</option>
          <option value={destination.id}>Destino</option>
          {stops.map((stop, i) => <option key={stop.id} value={stop.id}>{stop.name || 'Parada ' + (i + 1)}</option>)}
        </select>
      </div>
      {target && <div className="map-message" role="status">
        <span>Selecciona en el mapa la ubicación de {target.id === destination.id ? 'destino' : (target.name || 'la parada')}.</span>
        <button type="button" className="icon-button" onClick={() => onSelect(null)} aria-label="Cancelar selección"><X size={17} /></button>
      </div>}
      {routes.length > 0 && <div className="map-filters" aria-label="Recorrido visible">
        <button aria-pressed={!chosen} onClick={() => setFocus(0)}>Todas las unidades</button>
        {routes.map(r => <button key={r.number} aria-pressed={chosen?.number === r.number} onClick={() => setFocus(r.number)}>U{r.number} · {r.name}</button>)}
      </div>}
      <MapContainer center={mapCenter} zoom={10} className={selecting ? 'route-map selecting' : 'route-map'} scrollWheelZoom={false}>
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          eventHandlers={{ tileerror: () => setTileUnavailable(true) }}
        />
        <FitPoints coordinates={[...visiblePoints.map(position), ...visibleRoutes.flatMap(({ coordinates }) => coordinates)]} selecting={selecting} />
        <CapturePoint selecting={selecting} onPick={onPick} />
        {visibleRoutes.map((route) => {
          return route.coordinates.length > 1 && <Polyline
            key={route.number} positions={route.coordinates}
            pathOptions={{ color: routeColor(route.number), weight: 5, opacity: 0.95, dashArray: routingSource ? (!chosen && route.number % 2 === 0 ? '9 8' : undefined) : '5 8' }}
            interactive={!selecting}
          ><Tooltip sticky>Unidad {route.number} · {route.name}</Tooltip></Polyline>
        })}
        {visiblePoints.map((point) => {
          const isDestination = point.id === destination.id
          const units = routes.filter((route) => route.stops.some(({ id }) => id === point.id))
          const color = isDestination ? '#303236' : units.length === 1 ? routeColor(units[0].number) : '#53565a'
          const sequence = chosen?.stops.findIndex(s => s.id === point.id)
          const shared = units.length > 1
          const symbol = isDestination ? '⚑' : chosen ? sequence + 1 : shared ? '⇄' : stops.indexOf(point) + 1
          const icon = divIcon({ className: 'route-pin', iconSize: [26,26], iconAnchor:[13,13],
            html: '<span style="background:' + color + '" class="' + (isDestination ? 'destination' : '') + '">' + symbol + '</span>' })
          return <Marker key={point.id} position={position(point)} icon={icon} interactive={!selecting}
            title={point.name} alt={point.name || 'Punto operativo'}>
            <Popup>
              <strong>{point.name || (isDestination ? 'Destino' : 'Parada')}</strong>
              {!isDestination && <div>{point.passengers || 0} {words.unit}</div>}
              {units.map((route) => <div key={route.number}>Unidad {route.number} · {route.stops.find(({ id }) => id === point.id).passengers} {words.unit}</div>)}
            </Popup>
          </Marker>
        })}
      </MapContainer>
      <div className="map-footer">
        <p className="symbol-key"><b>⚑</b> Destino　<b>⇄</b> Parada compartida　<b>①</b> {chosen ? 'Orden de visita' : 'Número de parada'}</p>
        {routingSource && <p>
          Ruteo <a href="https://project-osrm.org/">OSRM</a>
          {routingSource === 'OSRM / FOSSGIS' && <> vía <a href="https://routing.openstreetmap.de/about.html">FOSSGIS</a></>}
          {' · '}Datos <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
          {' · '}<a href="https://www.openstreetmap.org/fixthemap">Reportar un error del mapa</a>
        </p>}
        {tileUnavailable && <p role="status">Parte del mapa base no está disponible. Los recorridos calculados siguen visibles.</p>}
        {routes.length ? <div className="route-key">{visibleRoutes.map((route) => <span key={route.number}>
          <i style={{ background: routeColor(route.number) }} />Unidad {route.number} · {route.name}
        </span>)}</div> : <span>{locations.length ? locations.length + ' puntos ubicados' : 'Ubica el destino y las paradas para verlos aquí.'}</span>}
      </div>
    </section>
  )
}
