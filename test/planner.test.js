import assert from 'node:assert/strict'
import test from 'node:test'
import { formatClock, planScenario } from '../src/planner.js'
import { createExample, pairKey, updatePoint } from '../src/scenario.js'

test('el caso del kickoff asigna 52 pasajeros en dos unidades con 3 plazas libres', () => {
  const scenario = createExample()
  const result = planScenario(scenario)
  assert.equal(result.status, 'ready')
  assert.equal(result.summary.assigned, 52)
  assert.equal(result.summary.freeSeats, 3)
  assert.equal(result.plan.routes.length, 2)
  assert.equal(result.arrival, 350)
  for (const route of result.plan.routes) {
    assert.ok(route.occupied <= route.capacity)
    route.stops.forEach((stop, i) => {
      const next = route.stops[i + 1]
      assert.equal(stop.pickupAt + scenario.boardingTime
        + scenario.times[pairKey(stop.id, next?.id ?? scenario.destination.id)], next?.pickupAt ?? route.arrival)
      assert.equal(stop.rideMinutes, route.arrival - stop.pickupAt)
    })
  }
  for (const stop of scenario.stops) {
    const allocated = result.plan.routes.flatMap((route) => route.stops).filter(({ id }) => id === stop.id)
    assert.equal(allocated.reduce((sum, pickup) => sum + pickup.passengers, 0), stop.passengers)
  }
  assert.ok(result.plan.maxRide <= result.baseline.maxRide)
})

test('solo un autobús tiene un faltante de 12 plazas', () => {
  const scenario = createExample()
  scenario.fleet.van = 0
  const result = planScenario(scenario)
  assert.equal(result.status, 'insufficient')
  assert.equal(result.summary.shortfall, 12)
  assert.equal(result.plan, undefined)
})

test('sin ubicación exacta del destino solo se conserva la capacidad', () => {
  const scenario = updatePoint(createExample(), 'destination', { lat: '' })
  const result = planScenario(scenario)
  assert.equal(result.status, 'incomplete')
  assert.equal(result.summary.availableSeats, 55)
  assert.equal(result.arrival, undefined)
  assert.match(result.issues.join(' '), /pin exacto/)
})

test('una ubicación movida invalida los tiempos asociados y conserva los demás', () => {
  const scenario = updatePoint(createExample(), 'p1', { lat: 19.299 })
  assert.equal(scenario.times[pairKey('p1', 'destination')], undefined)
  assert.equal(scenario.times[pairKey('p2', 'p1')], undefined)
  assert.equal(scenario.times[pairKey('p2', 'destination')], 69)
  assert.match(planScenario(scenario).issues.join(' '), /9 tiempos pendientes/)
})

test('el motor conserva la demanda de una parada repartida entre autobús y van', () => {
  const scenario = createExample()
  scenario.stops = [{ ...scenario.stops[0], passengers: 52 }]
  const result = planScenario(scenario)
  assert.equal(result.status, 'ready')
  assert.deepEqual(result.plan.splitStops, ['p1'])
  assert.deepEqual(result.plan.routes.map(({ occupied }) => occupied).sort((a, b) => a - b), [12, 40])
})

test('un límite a bordo puede invalidar todos los planes evaluados', () => {
  const scenario = { ...createExample(), maxRideTime: 10 }
  assert.equal(planScenario(scenario).status, 'infeasible')
})

test('las recogidas antes de medianoche llevan día anterior', () => {
  const scenario = { ...createExample(), shiftTime: '00:20' }
  const result = planScenario(scenario)
  assert.match(formatClock(result.plan.routes[0].pickupAt), /día anterior/)
})

import { createIntegralDemo, operationExample } from '../src/operations.js'
import { verifyPlan } from '../src/planner.js'

test('la refrigeración y el peso limitan las tarimas por unidad', () => {
  const scenario = operationExample('cold')
  const result = planScenario(scenario)
  assert.deepEqual(result.plan.routes.map(r => [r.name, r.capacity]), Array(2).fill(['Rabón refrigerado', 8]))
  scenario.fleet.bus = 1
  assert.equal(planScenario(scenario).summary.shortfall, 1)
  scenario.temperature = -10
  assert.equal(planScenario(scenario).summary.shortfall, 9)
})

test('el corte de paquetería permite comparar flota y tiempo y auditar la asignación', () => {
  const scenario = operationExample('parcel')
  const result = planScenario(scenario)
  assert.equal(result.plan.routes.length, 1)
  assert.ok(result.alternatives.time.maxRide < result.plan.maxRide)
  result.plan.routes[0].stops[0].pickupAt++
  assert.throws(() => verifyPlan(scenario, result.plan, result.arrival))
})

test('compara tarifas capturadas y comprueba la apertura de recepción', () => {
  const scenario = operationExample('parcel')
  scenario.catalog[0].tariff = 500
  assert.equal(planScenario(scenario).alternatives.cost, undefined)
  scenario.catalog[1].tariff = 100
  assert.equal(planScenario(scenario).alternatives.cost.cost, 200)
  assert.equal(planScenario({ ...operationExample('cold'), dockOpen:'08:25' }).status, 'incomplete')
})

test('las pruebas integrales tienen ocho puntos y responden a la baja de la flota', () => {
  for (const [mode, demand, vehicle, shortfall] of [
    ['people', 112, 'van', 2], ['cold', 28, 'bus', 4], ['parcel', 114, 'bus', 0],
  ]) {
    const demo = createIntegralDemo(mode)
    const result = planScenario(demo)
    assert.equal(demo.stops.length, 8)
    assert.equal(result.status, 'ready')
    assert.equal(result.summary.assigned, demand)
    const incident = planScenario({ ...demo, fleet: { ...demo.fleet, [vehicle]: demo.fleet[vehicle] - 1 } })
    assert.equal(incident.summary.shortfall, shortfall)
    if (mode === 'cold') {
      assert.equal(result.plan.routes.length, 4)
      assert.equal(result.alternatives.cost.cost, 9600)
      assert.ok(result.plan.routes.every(route => route.id === 'bus' && route.occupied <= 8))
    }
    if (mode === 'parcel') {
      assert.equal(incident.status, 'ready')
      assert.ok(result.alternatives.cost.cost < result.plan.cost)
      assert.ok(result.alternatives.time.maxRide < result.plan.maxRide)
    }
  }
})
