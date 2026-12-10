import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getRoadTimes, parseRoadTimes } from '../src/roadRouting.js'
import { createExample, pairKey } from '../src/scenario.js'

function example() {
  const scenario = createExample()
  scenario.stops = scenario.stops.slice(0, 2)
  return { scenario, points: [...scenario.stops, scenario.destination] }
}

test('redondea los segundos hacia arriba y conserva los tiempos por sentido', () => {
  const { scenario, points } = example()
  const times = parseRoadTimes(scenario, points, [[0, 61, 125], [59, 0, 120], [1, 1, 0]])
  assert.equal(times[pairKey('p1', 'p2')], 2)
  assert.equal(times[pairKey('p2', 'p1')], 1)
  assert.equal(times[pairKey('p1', 'destination')], 3)
})

test('reporta un tramo inaccesible sin convertir null en cero', () => {
  const { scenario, points } = example()
  assert.throws(() => parseRoadTimes(scenario, points, [[0, null, 120], [59, 0, 120]]), /Chalco Centro.*San Gregorio/)
})

test('bloquea ubicaciones propias antes de consultar el servidor público', async (t) => {
  const { scenario } = example()
  scenario.destination.lat -= 0.01
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('No debería llamar a fetch') })
  await assert.rejects(getRoadTimes(scenario, new AbortController().signal), /instancia OSRM del proyecto/)
  assert.equal(fetch.mock.calls.length, 0)
})

import { roadSegments } from '../src/roadRouting.js'
test('conserva el sentido, la distancia y la duración del recorrido dibujado', () => {
  const points = [{ id:'a', name:'Origen' }, { id:'b', name:'Andén' }]
  assert.deepEqual(roadSegments(points,[{ duration:125, distance:820 }]),
    [{ key:'a|b', to:'Andén', minutes:3, meters:820 }])
  assert.throws(() => roadSegments(points,[]), /incompleto/)
})
