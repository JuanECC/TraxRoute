import { createExample, VEHICLE_TYPES } from './scenario.js'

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

export function createIntegralDemo() {
  const scenario = operationExample('cold')
  return {
    ...scenario,
    title: 'Prueba integral · cadena de frío',
    isIntegralDemo: true,
    dockOpen: '08:00',
    maxRideTime: 120,
    catalog: scenario.catalog.map((vehicle) => ({
      ...vehicle,
      tariff: vehicle.refrigerated ? 2400 : 1500,
    })),
  }
}
