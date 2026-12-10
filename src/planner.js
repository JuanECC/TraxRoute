import {
  activeStops, hasCoordinates, isIntegerInRange, pairKey, requiredTimes,
  MAX_STOPS, MAX_VEHICLES_PER_TYPE,
} from './scenario.js'

import { catalog, compatibleFleet, labels } from './operations.js'

function capacitySummary(scenario) {
  const passengers = scenario.stops.reduce((sum, stop) => sum + Number(stop.passengers), 0)
  const availableSeats = compatibleFleet(scenario).reduce((sum, { id, capacity }) =>
    sum + Number(scenario.fleet[id]) * capacity, 0)
  return { passengers, availableSeats, shortfall: Math.max(0, passengers - availableSeats) }
}

function allocate(stops, fleet, spread) {
  let cursor = 0
  let passengersLeft = stops[0].passengers
  let remaining = stops.reduce((sum, stop) => sum + stop.passengers, 0)
  let remainingCapacity = fleet.reduce((sum, v) => sum + v.capacity, 0)
  return fleet.flatMap((vehicle, index) => {
    remainingCapacity -= vehicle.capacity
    let free = spread ? Math.min(vehicle.capacity, Math.max(remaining - remainingCapacity, Math.ceil(remaining / (fleet.length - index)))) : vehicle.capacity
    const pickups = []
    while (free > 0 && cursor < stops.length) {
      const stop = stops[cursor]
      const passengers = Math.min(free, passengersLeft)
      pickups.push({ id: stop.id, name: stop.name, passengers })
      remaining -= passengers
      free -= passengers
      passengersLeft -= passengers
      if (passengersLeft === 0) {
        cursor += 1
        passengersLeft = stops[cursor]?.passengers ?? 0
      }
    }
    return pickups.length ? [{ ...vehicle, pickups }] : []
  })
}

function permutations(items) {
  if (items.length <= 1) return [items]
  return items.flatMap((item, index) =>
    permutations(items.filter((_, i) => i !== index)).map((rest) => [item, ...rest]),
  )
}

function candidateOrders(stops, destination, minutes) {
  if (stops.length <= 6) return permutations(stops)

  const nearestDestination = [...stops].sort((a, b) => minutes(a.id, destination) - minutes(b.id, destination))
  const demand = [...stops].sort((a, b) => b.passengers - a.passengers)
  const nearestNeighbor = stops.map((first) => {
    const remaining = stops.filter((stop) => stop.id !== first.id)
    const order = [first]
    while (remaining.length) {
      const prior = order.at(-1).id
      remaining.sort((a, b) => minutes(prior, a.id) - minutes(prior, b.id))
      order.push(remaining.shift())
    }
    return order
  })
  return [stops, nearestDestination, demand, ...nearestNeighbor]
    .flatMap((order) => [order, [...order].reverse()])
}

function shipmentDuration(order, destination, minutes) {
  return order.reduce((sum, stop, i) => sum + minutes(stop.id, order[i + 1]?.id ?? destination), 0)
}

function shortestOrder(pickups, destination, minutes, cache) {
  const key = pickups.map(({ id }) => id).sort().join('|')
  if (!cache.has(key)) {
    let best = []
    let duration = Infinity
    for (const order of candidateOrders(pickups, destination, minutes)) {
      const length = shipmentDuration(order, destination, minutes)
      if (length < duration) {
        best = order.map(({ id }) => id)
        duration = length
      }
    }
    cache.set(key, best)
  }
  const assigned = new Map(pickups.map((stop) => [stop.id, stop]))
  return cache.get(key).map((id) => assigned.get(id))
}

function schedule(order, destination, arrival, boarding, minutes) {
  let pickupAt = arrival
  const stops = [...order].reverse().map((stop, index, reversed) => {
    const nextId = index === 0 ? destination : reversed[index - 1].id
    pickupAt -= minutes(stop.id, nextId) + boarding
    return { ...stop, pickupAt, rideMinutes: arrival - pickupAt }
  }).reverse()
  return {
    stops,
    pickupAt,
    departureAt: pickupAt + boarding,
    arrival,
    maxRide: arrival - pickupAt,
    occupied: stops.reduce((sum, stop) => sum + stop.passengers, 0),
  }
}

function evaluateFleet(fleet, order, settings, optimizeOrder, spread = false) {
  const { destination, arrival, boarding, minutes, cache } = settings
  const routes = allocate(order, fleet, spread).map(({ pickups, ...vehicle }, index) => ({
    ...vehicle,
    ...schedule(optimizeOrder ? shortestOrder(pickups, destination, minutes, cache) : pickups,
      destination, arrival, boarding, minutes),
    number: index + 1,
  }))
  const maxRide = Math.max(...routes.map((route) => route.maxRide))
  const priced = routes.every(r => r.tariff != null && String(r.tariff).trim() !== '' && Number.isFinite(Number(r.tariff)))
  const cost = priced ? Math.round(routes.reduce((sum,r) => sum + Number(r.tariff), 0) * 100) / 100 : null
  const usedSeats = routes.reduce((sum, route) => sum + route.capacity, 0)
  const occupancyByStop = new Map()
  for (const route of routes) {
    for (const stop of route.stops) {
      occupancyByStop.set(stop.id, (occupancyByStop.get(stop.id) ?? 0) + 1)
    }
  }
  return {
    routes, maxRide, usedSeats, cost, visits: routes.reduce((sum, r) => sum + r.stops.length, 0),
    splitStops: [...occupancyByStop].filter(([, count]) => count > 1).map(([id]) => id),
  }
}

function compare(a, b) {
  return a.routes.length - b.routes.length || a.maxRide - b.maxRide || a.visits - b.visits || a.usedSeats - b.usedSeats
}

function candidateFleets(scenario, size, passengers) {
  const [bus, van] = compatibleFleet(scenario)
  const fleets = []
  for (let buses = Math.min(size, Number(scenario.fleet.bus)); buses >= 0; buses--) {
    const vans = size - buses
    if ((buses && !bus.capacity) || (vans && !van.capacity) || vans > Number(scenario.fleet.van) || buses * bus.capacity + vans * van.capacity < passengers) continue
    const busesFirst = [...Array(buses).fill(bus), ...Array(vans).fill(van)]
    fleets.push(busesFirst)
    if (buses && vans) fleets.push([...busesFirst].reverse())
  }
  return fleets
}

export function validateScenario(scenario) {
  const { stops, fleet, destination, shiftTime, arrivalMargin, boardingTime, maxRideTime } = scenario
  const issues = []
  if (stops.length > MAX_STOPS || stops.some(({ passengers }) => !isIntegerInRange(passengers, 0, 999))) {
    issues.push('Revisa la cantidad por parada. Ingresa enteros entre 0 y 999.')
  }
  if (catalog(scenario).some(v => v.tariff != null && v.tariff !== '' && (!Number.isFinite(Number(v.tariff)) || Number(v.tariff) < 0))) issues.push('Ingresa una tarifa válida por salida.')
  if (catalog(scenario).some(({ capacity, name }) => !name.trim() || !isIntegerInRange(capacity, 1, 9999))) issues.push('Revisa el nombre y la capacidad de cada vehículo.')
  if (scenario.mode === 'cold' && (!isIntegerInRange(scenario.palletKg, 1, 99999) || !isIntegerInRange(scenario.temperature, -60, 60) || catalog(scenario).some(v => !isIntegerInRange(v.payloadKg, 1, 999999) || (v.refrigerated && (!isIntegerInRange(v.minTemp, -60, 60) || !isIntegerInRange(v.maxTemp, -60, 60) || Number(v.minTemp) > Number(v.maxTemp)))))) issues.push('Revisa el peso por tarima, la carga útil y el intervalo térmico.')
  if (catalog(scenario).some(({ id }) => !isIntegerInRange(fleet[id], 0, MAX_VEHICLES_PER_TYPE))) {
    issues.push('Indica una cantidad válida de unidades por tipo, entre 0 y 20.')
  }
  if (issues.length) return { status: 'invalid', issues }

  const summary = capacitySummary(scenario)
  const locationIssues = []
  if (!destination.name.trim() || !hasCoordinates(destination)) {
    locationIssues.push('¿Cuál es la dirección o el pin exacto del ' + labels(scenario).access + '?')
  }
  const demand = activeStops(scenario).map((stop) => ({ ...stop, passengers: Number(stop.passengers) }))
  for (const stop of demand) {
    if (!stop.name.trim() || !hasCoordinates(stop)) {
      locationIssues.push('Completa el nombre y las coordenadas de ' + (stop.name.trim() || 'cada parada activa') + '.')
    }
  }
  if (summary.shortfall) {
    issues.push('Faltan ' + summary.shortfall + ' ' + labels(scenario).space + ' de capacidad compatible. Revisa las unidades disponibles.')
  }
  if (!summary.passengers) issues.push('Agrega al menos una parada con demanda.')
  if (issues.length || locationIssues.length) {
    return { status: summary.shortfall ? 'insufficient' : 'incomplete', issues: [...issues, ...locationIssues], summary }
  }

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(shiftTime)) issues.push('Indica una hora de entrada válida.')
  if (!isIntegerInRange(arrivalMargin, 0, 180)) issues.push('Indica un margen de llegada entre 0 y 180 minutos.')
  if (!isIntegerInRange(boardingTime, 0, 60)) issues.push('Indica un tiempo de ascenso entre 0 y 60 minutos.')
  if (maxRideTime !== '' && !isIntegerInRange(maxRideTime, 1, 1440)) {
    issues.push('Indica un límite a bordo entre 1 y 1440 minutos o deja el campo vacío.')
  }
  if (issues.length) return { status: 'incomplete', issues, summary }
  return { status: 'valid', summary, demand }
}

export function planScenario(scenario) {
  const validation = validateScenario(scenario)
  if (validation.status !== 'valid') return validation
  const { summary, demand } = validation
  const { destination, fleet, shiftTime, arrivalMargin, boardingTime, maxRideTime, times } = scenario
  const missingTimes = requiredTimes(scenario).filter(({ key }) => !isIntegerInRange(times[key], 1, 1440))
  if (missingTimes.length) {
    return { status: 'incomplete', issues: ['Completa los ' + missingTimes.length + ' tiempos pendientes de la matriz.'], summary }
  }

  const [hour, minute] = shiftTime.split(':').map(Number)
  const settings = {
    destination: destination.id,
    arrival: hour * 60 + minute - Number(arrivalMargin),
    boarding: Number(boardingTime),
    minutes: (from, to) => Number(times[pairKey(from, to)]),
    cache: new Map(),
  }
  if (scenario.dockOpen && scenario.mode === 'cold') {
    const [h, m] = scenario.dockOpen.split(':').map(Number)
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(scenario.dockOpen) || h * 60 + m > settings.arrival)
      return { status: 'incomplete', summary, issues: ['La llegada objetivo precede la apertura del andén o la hora es inválida. Confirma la ventana de recepción y el margen.'] }
  }
  const maxAllowed = maxRideTime === '' ? Infinity : Number(maxRideTime)
  const orders = candidateOrders(demand, destination.id, settings.minutes)
  const available = compatibleFleet(scenario).filter(v => v.capacity && Number(fleet[v.id]))
  const minSize = Math.ceil(summary.passengers / Math.max(...available.map(v => v.capacity)))
  const maxUnits = available.reduce((sum, v) => sum + Number(fleet[v.id]), 0)

  let best
  let cheapest
  let fastest
  let baseline
  for (let size = minSize; size <= maxUnits; size++) {
    for (const vehicles of candidateFleets(scenario, size, summary.passengers)) {
      for (const order of orders) for (const spread of [false, true]) {
        const result = evaluateFleet(vehicles, order, settings, true, spread)
        if (result.maxRide > maxAllowed) continue
        if (!best || compare(result, best) < 0) best = result
        if (result.cost != null && (!cheapest || result.cost < cheapest.cost || (result.cost === cheapest.cost && compare(result, cheapest) < 0))) cheapest = result
        if (!fastest || result.maxRide < fastest.maxRide || (result.maxRide === fastest.maxRide && compare(result, fastest) < 0)) fastest = result
      }
    }
    if (best && !baseline) {
      const baselineFleets = candidateFleets(scenario, size, summary.passengers)
        .filter((vehicles) => vehicles.filter(({ id }) => id === 'bus').length
          === best.routes.filter(({ id }) => id === 'bus').length)
      for (const vehicles of baselineFleets) {
        const result = evaluateFleet(vehicles, demand, settings, false)
        if (!baseline || compare(result, baseline) < 0) baseline = result
      }
    }
    if (best && size >= best.routes.length + 1) break
  }

  if (!best) {
    return { status: 'infeasible', issues: ['Ningún plan evaluado cumple el tiempo máximo a bordo.'], summary }
  }
  const alternatives = { fleet: best, time: fastest }
  if (available.every(v => v.tariff != null && v.tariff !== '') && cheapest) alternatives.cost = cheapest
  for (const plan of Object.values(alternatives)) verifyPlan(scenario, plan, settings.arrival)
  return {
    status: 'ready',
    arrival: settings.arrival,
    summary: { ...summary, assigned: summary.passengers, freeSeats: best.usedSeats - summary.passengers },
    alternatives,
    plan: best,
    baseline: baseline ? { ...baseline, feasible: baseline.maxRide <= maxAllowed } : null,
  }
}

export function formatClock(minutes) {
  const days = Math.floor(minutes / 1440)
  const normalized = ((minutes % 1440) + 1440) % 1440
  const hour = String(Math.floor(normalized / 60)).padStart(2, '0')
  const minute = String(normalized % 60).padStart(2, '0')
  const offset = days === -1 ? ' · día anterior' : days < -1 ? ' · ' + Math.abs(days) + ' días antes' : ''
  return hour + ':' + minute + offset
}

export function verifyPlan(scenario, plan, arrival) {
  const remaining = new Map(activeStops(scenario).map(stop => [stop.id, Number(stop.passengers)]))
  const fleet = { ...scenario.fleet }
  for (const route of plan.routes) {
    const vehicle = compatibleFleet(scenario).find(v => v.id === route.id)
    const total = route.stops.reduce((sum, stop) => sum + stop.passengers, 0)
    if (!vehicle || --fleet[route.id] < 0 || total > vehicle.capacity || total !== route.occupied || route.arrival !== arrival)
      throw new Error('Asignación incompatible con la flota o la llegada.')
    route.stops.forEach((stop, i) => {
      const next = route.stops[i + 1]
      const leg = Number(scenario.times[pairKey(stop.id, next?.id ?? scenario.destination.id)])
      if (!remaining.has(stop.id) || !Number.isInteger(stop.passengers) || stop.passengers < 1 ||
          stop.pickupAt + Number(scenario.boardingTime) + leg !== (next?.pickupAt ?? arrival) ||
          stop.rideMinutes !== arrival - stop.pickupAt || (scenario.maxRideTime !== '' && stop.rideMinutes > Number(scenario.maxRideTime)))
        throw new Error('Horario o demanda incompatible con el escenario.')
      remaining.set(stop.id, remaining.get(stop.id) - stop.passengers)
    })
  }
  if ([...remaining.values()].some(Boolean)) throw new Error('La demanda asignada difiere de la solicitada.')
}
