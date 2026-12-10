import { activeStops, createExample, pairKey, requiredTimes } from './scenario.js'
import { integralDemoPoints } from './operations.js'

const demoEndpoint = 'https://routing.openstreetmap.de/routed-car'
const privateEndpoint = import.meta.env?.VITE_OSRM_URL?.trim().replace(/\/+$/, '')
export const usesDemoRouter = !privateEndpoint || privateEndpoint === demoEndpoint
const demo = createExample()
const coordinate = ({ lng, lat }) => Number(lng) + ',' + Number(lat)
const demoCoordinates = new Set([...demo.stops, demo.destination, ...integralDemoPoints].map(coordinate))
const cache = new Map()
let queue = Promise.resolve()
let nextRequestAt = 0

export class RoutingError extends Error {}

function request(service, points, options, signal) {
  const locations = points.map(coordinate)
  if (usesDemoRouter && !locations.every((location) => demoCoordinates.has(location))) {
    throw new RoutingError('Para rutear ubicaciones propias, configura una instancia OSRM del proyecto o usa la matriz manual.')
  }
  const query = new URLSearchParams({ generate_hints: 'false', radiuses: points.map(() => '150').join(';'), ...options })
  const url = (privateEndpoint || demoEndpoint) + '/' + service + '/v1/driving/' + locations.join(';') + '?' + query
  const pending = queue.then(async () => {
    signal.throwIfAborted()
    const entry = cache.get(url)
    if (entry && entry.expires > Date.now()) return entry.data

    const wait = nextRequestAt - performance.now()
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
    signal.throwIfAborted()
    nextRequestAt = performance.now() + 1050
    const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) })
    if (response.status === 429) throw new RoutingError('El servicio vial está ocupado. Vuelve a intentar en un momento.')
    const data = await response.json()
    if (['NoSegment', 'NoTable', 'NoRoute'].includes(data.code)) {
      throw new RoutingError('OSRM no encontró un recorrido vial. Revisa que los pines estén junto a una vía accesible.')
    }
    if (!response.ok || data.code !== 'Ok') throw new RoutingError('OSRM no pudo calcular este recorrido. Intenta nuevamente.')
    if (cache.size >= 64) cache.delete(cache.keys().next().value)
    cache.set(url, { data, expires: Date.now() + 300000 })
    return data
  })
  queue = pending.catch(() => {})
  return pending
}

export function parseRoadTimes(scenario, points, durations) {
  const indices = new Map(points.map(({ id }, index) => [id, index]))
  return Object.fromEntries(requiredTimes(scenario).map(({ from, to, key }) => {
    const seconds = durations?.[indices.get(from.id)]?.[indices.get(to.id)]
    if (!Number.isFinite(seconds) || seconds < 0) {
      throw new RoutingError('No hay un tramo vial de «' + from.name + '» a «' + to.name + '». Revisa los pines.')
    }
    const minutes = Math.max(1, Math.ceil(seconds / 60))
    if (minutes > 1440) throw new RoutingError('El tramo de «' + from.name + '» a «' + to.name + '» supera 24 horas.')
    return [key, minutes]
  }))
}

export async function getRoadTimes(scenario, signal) {
  const points = [...activeStops(scenario), scenario.destination]
  const data = await request('table', points, { annotations: 'duration' }, signal)
  return parseRoadTimes(scenario, points, data.durations)
}

export async function attachRoadGeometry(plan, scenario, signal) {
  const locations = new Map(scenario.stops.map((stop) => [stop.id, stop]))
  const routes = []
  for (const route of plan.routes) {
    const points = [...route.stops.map((stop) => locations.get(stop.id)), scenario.destination]
    const data = await request('route', points, {
      geometries: 'polyline6', overview: 'full', steps: 'false', continue_straight: 'false',
    }, signal)
    const path = data.routes?.[0]
    if (!path?.geometry || !Number.isFinite(path.distance) || path.distance < 0) {
      throw new RoutingError('OSRM no devolvió el recorrido completo para la unidad ' + route.number + '.')
    }
    const segments = roadSegments(points, path.legs)
    routes.push({ ...route, roadPolyline: path.geometry, distanceMeters: path.distance, segments })
  }
  return { ...plan, routes }
}

export function roadSegments(points, legs) {
  if (legs?.length !== points.length - 1) throw new RoutingError('OSRM devolvió un recorrido incompleto.')
  return legs.map((leg, i) => {
    if (!Number.isFinite(leg.duration) || leg.duration < 0 || !Number.isFinite(leg.distance) || leg.distance < 0)
      throw new RoutingError('Falta una duración o distancia vial.')
    return { key: pairKey(points[i].id, points[i + 1].id), to: points[i + 1].name,
      minutes: Math.max(1, Math.ceil(leg.duration / 60)), meters: leg.distance }
  })
}
