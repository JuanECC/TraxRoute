import {
  activeStops, hasCoordinates, isIntegerInRange, pairKey, requiredTimes,
  MAX_STOPS, MAX_VEHICLES_PER_TYPE, VEHICLE_TYPES,
} from './scenario.js'

function capacitySummary(scenario) {
  const passengers = scenario.stops.reduce((sum, stop) => sum + Number(stop.passengers), 0)
  const availableSeats = VEHICLE_TYPES.reduce((sum, { id, capacity }) =>
    sum + Number(scenario.fleet[id]) * capacity, 0)
  return { passengers, availableSeats, shortfall: Math.max(0, passengers - availableSeats) }
}

function allocate(stops, fleet) {
  let cursor = 0
  let passengersLeft = stops[0].passengers
  return fleet.flatMap((vehicle) => {
    let free = vehicle.capacity
    const pickups = []
    while (free > 0 && cursor < stops.length) {
      const stop = stops[cursor]
      const passengers = Math.min(free, passengersLeft)
      pickups.push({ id: stop.id, name: stop.name, passengers })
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

function evaluateFleet(fleet, order, settings, optimizeOrder) {
  const { destination, arrival, boarding, minutes, cache } = settings
  const routes = allocate(order, fleet).map(({ pickups, ...vehicle }, index) => ({
    ...vehicle,
    ...schedule(optimizeOrder ? shortestOrder(pickups, destination, minutes, cache) : pickups,
      destination, arrival, boarding, minutes),
    number: index + 1,
  }))
  const maxRide = Math.max(...routes.map((route) => route.maxRide))
  const usedSeats = routes.reduce((sum, route) => sum + route.capacity, 0)
  const occupancyByStop = new Map()
  for (const route of routes) {
    for (const stop of route.stops) {
      occupancyByStop.set(stop.id, (occupancyByStop.get(stop.id) ?? 0) + 1)
    }
  }
  return {
    routes, maxRide, usedSeats,
    splitStops: [...occupancyByStop].filter(([, count]) => count > 1).map(([id]) => id),
  }
}

function compare(a, b) {
  return a.routes.length - b.routes.length || a.maxRide - b.maxRide || a.usedSeats - b.usedSeats
}

function candidateFleets(scenario, size, passengers) {
  const [bus, van] = VEHICLE_TYPES
  const fleets = []
  for (let buses = Math.min(size, Number(scenario.fleet.bus)); buses >= 0; buses--) {
    const vans = size - buses
    if (vans > Number(scenario.fleet.van) || buses * bus.capacity + vans * van.capacity < passengers) continue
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
    issues.push('Revisa los pasajeros por parada. Ingresa enteros entre 0 y 999.')
  }
  if (VEHICLE_TYPES.some(({ id }) => !isIntegerInRange(fleet[id], 0, MAX_VEHICLES_PER_TYPE))) {
    issues.push('Indica una cantidad válida de unidades por tipo, entre 0 y 20.')
  }
  if (issues.length) return { status: 'invalid', issues }

  const summary = capacitySummary(scenario)
  const locationIssues = []
  if (!destination.name.trim() || !hasCoordinates(destination)) {
    locationIssues.push('Indica la dirección o el pin exacto del destino antes de calcular recorridos y horarios.')
  }
  const demand = activeStops(scenario).map((stop) => ({ ...stop, passengers: Number(stop.passengers) }))
  for (const stop of demand) {
    if (!stop.name.trim() || !hasCoordinates(stop)) {
      locationIssues.push('Completa el nombre y las coordenadas de ' + (stop.name.trim() || 'cada parada con pasajeros') + '.')
    }
  }
  if (summary.shortfall) {
    issues.push('Faltan ' + summary.shortfall + ' plazas. La flota disponible es insuficiente.')
  }
  if (!summary.passengers) issues.push('Agrega al menos una parada con pasajeros.')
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
  const maxAllowed = maxRideTime === '' ? Infinity : Number(maxRideTime)
  const orders = candidateOrders(demand, destination.id, settings.minutes)
  const maxUnits = Number(fleet.bus) + Number(fleet.van)

  let best
  let baseline
  for (let size = Math.ceil(summary.passengers / VEHICLE_TYPES[0].capacity); size <= maxUnits; size++) {
    for (const vehicles of candidateFleets(scenario, size, summary.passengers)) {
      for (const order of orders) {
        const result = evaluateFleet(vehicles, order, settings, true)
        if (result.maxRide <= maxAllowed && (!best || compare(result, best) < 0)) best = result
      }
    }
    if (best) {
      const baselineFleets = candidateFleets(scenario, size, summary.passengers)
        .filter((vehicles) => vehicles.filter(({ id }) => id === 'bus').length
          === best.routes.filter(({ id }) => id === 'bus').length)
      for (const vehicles of baselineFleets) {
        const result = evaluateFleet(vehicles, demand, settings, false)
        if (!baseline || compare(result, baseline) < 0) baseline = result
      }
      break
    }
  }

  if (!best) {
    return { status: 'infeasible', issues: ['Ningún plan evaluado cumple el tiempo máximo a bordo.'], summary }
  }
  return {
    status: 'ready',
    arrival: settings.arrival,
    summary: { ...summary, assigned: summary.passengers, freeSeats: best.usedSeats - summary.passengers },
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
