export const MAX_STOPS = 12
export const MAX_VEHICLES_PER_TYPE = 20
export const VEHICLE_TYPES = [
  { id: 'bus', name: 'Autobús', capacity: 40 },
  { id: 'van', name: 'Van', capacity: 15 },
]

export const pairKey = (from, to) => from + '|' + to
const hasValue = (value) => String(value ?? '').trim() !== ''
export const isNumberInRange = (value, min, max) =>
  hasValue(value) && Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max
export const isIntegerInRange = (value, min, max) =>
  isNumberInRange(value, min, max) && Number.isInteger(Number(value))

export const hasCoordinates = ({ lat, lng }) =>
  isNumberInRange(lat, -90, 90) && isNumberInRange(lng, -180, 180)

export function activeStops(scenario) {
  return scenario.stops.filter(({ passengers }) => Number(passengers) > 0)
}

export function requiredTimes(scenario) {
  const stops = activeStops(scenario)
  return stops.flatMap((from) =>
    [...stops, scenario.destination].filter((to) => to.id !== from.id)
      .map((to) => ({ from, to, key: pairKey(from.id, to.id) })),
  )
}

export function updatePoint(scenario, id, changes) {
  const point = id === scenario.destination.id
    ? scenario.destination
    : scenario.stops.find((stop) => stop.id === id)
  const updated = { ...point, ...changes }
  const moved = ['lat', 'lng'].some((field) => String(point[field] ?? '').trim() !== String(updated[field] ?? '').trim()
    && (!hasValue(point[field]) || !hasValue(updated[field]) || Number(point[field]) !== Number(updated[field])))
  const times = moved
    ? Object.fromEntries(Object.entries(scenario.times).filter(([key]) => !key.split('|').includes(id)))
    : scenario.times

  return {
    ...scenario,
    times,
    destination: id === scenario.destination.id ? updated : scenario.destination,
    stops: scenario.stops.map((stop) => stop.id === id ? updated : stop),
  }
}

export function createScenario() {
  return {
    title: '',
    routingMode: 'road',
    destination: { id: 'destination', name: '', lat: '', lng: '' },
    stops: [],
    shiftTime: '06:00',
    arrivalMargin: 10,
    boardingTime: 3,
    maxRideTime: '',
    fleet: { bus: 1, van: 1 },
    times: {},
    isExample: false,
  }
}

export function createExample() {
  const destination = { id: 'destination', name: 'Planta de ejemplo · Cuautitlán Izcalli', lat: 19.6594, lng: -99.1963 }
  const stops = [
    { id: 'p1', name: 'Chalco Centro', passengers: 18, lat: 19.265, lng: -98.897 },
    { id: 'p2', name: 'San Gregorio', passengers: 13, lat: 19.255, lng: -98.918 },
    { id: 'p3', name: 'La Candelaria', passengers: 10, lat: 19.281, lng: -98.928 },
    { id: 'p4', name: 'Santa Catarina', passengers: 7, lat: 19.316, lng: -98.961 },
    { id: 'p5', name: 'San Miguel', passengers: 4, lat: 19.357, lng: -98.991 },
  ]
  const matrix = [
    [0, 9, 12, 20, 28, 75],
    [10, 0, 8, 17, 24, 69],
    [13, 8, 0, 11, 20, 63],
    [21, 17, 12, 0, 10, 54],
    [29, 24, 19, 11, 0, 48],
  ]
  const times = Object.fromEntries(stops.flatMap((from, row) =>
    [...stops, destination].flatMap((to, column) =>
      from.id === to.id ? [] : [[pairKey(from.id, to.id), matrix[row][column]]]),
  ))
  return {
    ...createScenario(), title: 'Chalco a Cuautitlán Izcalli', destination, stops, times, isExample: true,
  }
}
