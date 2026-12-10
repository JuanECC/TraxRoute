import { createExample, requiredTimes, VEHICLE_TYPES } from './scenario.js'

export const modes = {
  people: { name: 'Movilidad de personas', unit: 'pasajeros', space: 'plazas', stop: 'Puntos de ascenso', time: 'Tiempo a bordo', goal: 'Hora del turno', access: 'acceso de personal' },
  cold: { name: 'Carga refrigerada', unit: 'tarimas', space: 'tarimas', stop: 'Puntos de carga', time: 'Tiempo en tránsito', goal: 'Cita en andén', access: 'andén de recepción' },
  parcel: { name: 'Paquetería de recolección', unit: 'paquetes', space: 'paquetes', stop: 'Puntos de recolección', time: 'Tiempo en ruta', goal: 'Corte del centro logístico', access: 'acceso de recepción' },
}
export const labels = (scenario) => modes[scenario.mode] ?? modes.people
export const catalog = (scenario) => scenario.catalog ?? VEHICLE_TYPES

export function compatibleFleet(scenario) {
  return catalog(scenario).map((vehicle) => {
    let capacity = Number(vehicle.capacity)
    if (scenario.mode === 'cold') {
      const temp = Number(scenario.temperature)
      capacity = vehicle.refrigerated && temp >= Number(vehicle.minTemp) && temp <= Number(vehicle.maxTemp)
        ? Math.min(capacity, Math.floor(Number(vehicle.payloadKg) / Number(scenario.palletKg))) : 0
    }
    return { ...vehicle, capacity }
  })
}

export function operationExample(mode) {
  const example = createExample()
  if (mode === 'people') return example
  const cold = mode === 'cold'
  const quantities = cold ? [4, 3, 2] : [20, 18, 12, 10]
  return { ...example, mode, title: cold ? 'Consolidación refrigerada' : 'Recolección para el corte vespertino',
    temperature: 4, palletKg: 450, shiftTime: cold ? '08:30' : '17:00', boardingTime: cold ? 12 : 5,
    destination: { ...example.destination, name: cold ? 'Andén norte · centro de recepción' : 'Centro de clasificación' },
    stops: example.stops.slice(0, quantities.length).map((stop, i) => ({ ...stop, passengers: quantities[i] })),
    fleet: { bus: cold ? 2 : 1, van: 2 },
    catalog: cold ? [
      { id: 'bus', name: 'Rabón refrigerado', capacity: 12, payloadKg: 3600, refrigerated: true, minTemp: 0, maxTemp: 8 },
      { id: 'van', name: 'Caja seca', capacity: 14, payloadKg: 6000, refrigerated: false, minTemp: 0, maxTemp: 8 },
    ] : [{ id: 'bus', name: 'Camión de reparto', capacity: 65 }, { id: 'van', name: 'Furgón', capacity: 35 }],
  }
}

// Fictional operations at public, approximate points around the Valley of Mexico.
const demoPoints = {
  chalco: ['Chalco Centro', 19.265, -98.897],
  tlahuac: ['San Gregorio', 19.255, -98.918],
  candelaria: ['La Candelaria', 19.281, -98.928],
  catarina: ['Santa Catarina', 19.316, -98.961],
  zaragoza: ['Calzada Ignacio Zaragoza', 19.4095, -99.0694],
  pantitlan: ['Eje 1 Norte · Pantitlán', 19.4153, -99.0804],
  aragon: ['Bosque de Aragón', 19.4575, -99.0822],
  aeropuerto: ['Circuito Interior · Aeropuerto', 19.4374, -99.0914],
  ecatepec: ['Avenida Central · Ecatepec', 19.5051, -99.0368],
  lindavista: ['Avenida Politécnico · Lindavista', 19.4918, -99.1330],
  vallejo: ['Calzada Vallejo', 19.5075, -99.1521],
  laRaza: ['Circuito Interior · La Raza', 19.4675, -99.1417],
  tacuba: ['Calzada México-Tacuba', 19.4598, -99.1872],
  camarones: ['Eje 3 Norte · Camarones', 19.4799, -99.1851],
  industrial: ['Parque industrial · Cuautitlán Izcalli', 19.6594, -99.1963],
  recepcion: ['Andén de recepción · Vallejo', 19.5037, -99.1538],
  clasificacion: ['Centro de clasificación · Aragón', 19.46078, -99.081104],
}

const integralCases = {
  people: {
    title: 'Turno industrial · 112 personas', destination: 'industrial',
    pickups: { chalco: 20, tlahuac: 18, catarina: 15, zaragoza: 14, aragon: 12, ecatepec: 13, lindavista: 10, vallejo: 10 },
    fleet: { bus: 2, van: 3 }, tariffs: [2350, 850], maxRideTime: 145,
    challenge: 'Retira una van para mostrar el faltante de dos lugares, o compara cuántas visitas requiere cada alternativa.',
  },
  cold: {
    title: 'Consolidación en frío · 28 tarimas', destination: 'recepcion',
    pickups: { chalco: 4, candelaria: 4, catarina: 3, zaragoza: 4, pantitlan: 3, aeropuerto: 4, lindavista: 3, camarones: 3 },
    fleet: { bus: 4, van: 2 }, tariffs: [2400, 1500], maxRideTime: 165, dockOpen: '08:00',
    challenge: 'Retira un rabón. La caja seca sigue disponible, pero cuatro tarimas quedan sin capacidad refrigerada.',
  },
  parcel: {
    title: 'Corte vespertino · 114 paquetes', destination: 'clasificacion',
    pickups: { zaragoza: 20, pantitlan: 15, aeropuerto: 15, ecatepec: 12, vallejo: 13, laRaza: 16, tacuba: 12, camarones: 11 },
    fleet: { bus: 2, van: 3 }, tariffs: [1600, 700], maxRideTime: 140,
    challenge: 'Compara menos unidades con menor costo. Retira un camión y revisa cómo se redistribuye la recolección.',
  },
}

function demoPoint(key, id = key) {
  const [name, lat, lng] = demoPoints[key]
  return { id, name, lat, lng }
}

export function createIntegralDemo(mode) {
  const { title, destination, pickups, fleet, tariffs, maxRideTime, dockOpen, challenge } = integralCases[mode]
  const base = operationExample(mode)
  const scenario = {
    ...base,
    title, fleet, maxRideTime, challenge,
    ...(dockOpen && { dockOpen }),
    destination: demoPoint(destination, 'destination'),
    stops: Object.entries(pickups).map(([key, passengers]) => ({ ...demoPoint(key), passengers })),
    catalog: catalog(base).map((vehicle, index) => ({ ...vehicle, tariff: tariffs[index] })),
  }
  // Simulated manual inputs for demonstrations without the public routing service.
  const times = Object.fromEntries(requiredTimes(scenario).map(({ key, from, to }) => {
    const km = Math.hypot(111 * (from.lat - to.lat), 105 * (from.lng - to.lng))
    const minutes = Math.ceil(3 + km * 2.2 + (from.lng < to.lng ? 2 : 0))
    return [key, minutes]
  }))
  return { ...scenario, times }
}

export const integralDemoPoints = Object.keys(demoPoints).map((key) => demoPoint(key))
