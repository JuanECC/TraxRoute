# TraxRoute

TraxRoute ayuda a quienes coordinan el transporte de personal a preparar y evaluar rutas de recogida con criterios comunes. Es un prototipo del **Eje 1, Planeación de rutas**, del Bécalos Traxión Tech Challenge de DEV.F, Bécalos y Fundación Traxión.

## Qué resuelve

El coordinador captura una operación con uno o varios puntos de ascenso y un destino. La aplicación comprueba si la flota alcanza, propone un reparto de pasajeros, calcula las horas de recogida y muestra qué grupos comparten una parada entre unidades. También compara el tiempo máximo a bordo del plan propuesto con el orden de captura, usando la misma combinación de tipos de vehículo.

El escenario del kickoff es un ejemplo editable. También se puede crear un caso desde cero para otra planta, turno, distribución de pasajeros o disponibilidad de flota.

## Arranque local

Requiere Node.js 20.19+ en la rama 20, o Node.js 22.12 o posterior. Usa React, Vite, JavaScript, Tailwind CSS y React Leaflet. El mapa base usa mosaicos de OpenStreetMap y muestra su atribución.

```sh
npm ci
npm run dev
```

Abre la dirección local que indica Vite. Para probar la compilación de producción:

```sh
npm test
npm run build
npm run preview
```

## Cómo usarlo

En escritorio, la captura queda a la izquierda y el plan aparece debajo del mapa. En móvil, la captura, el mapa y el plan se leen en ese orden. Los recorridos conservan el mismo color de unidad en el mapa y en las tablas.

1. Elige **Cargar caso de ejemplo** o captura tu propio destino, turno, paradas y unidades. Las coordenadas se pueden ingresar directamente o seleccionar en el mapa.
2. En **Fuente de tiempos**, selecciona **Por carretera (OSRM)** o **Matriz manual**. En modo manual, captura los minutos de cada tramo dirigido. Al mover un punto, recaptura los tiempos que lo conectan.
3. Elige **Generar plan**. Revisa el mapa, la comparación con el orden de captura y las tablas por unidad. El modo vial muestra la distancia de cada unidad y dibuja el recorrido por carretera. Los horarios usan formato de 24 horas.
4. Con Firebase configurado, elige **Guardar plan**. Ve a **Planes guardados** para recuperar la captura y el resultado.

### Escenarios de verificación

| Cambio | Resultado esperado |
|---|---|
| Cargar el ejemplo y generar | 52 pasajeros, dos unidades, tres plazas libres y llegada objetivo a las 05:50. |
| Cambiar la disponibilidad de vans a cero | La flota es insuficiente por 12 plazas. |
| Borrar una coordenada de destino | Se solicita el punto exacto. Se conserva el diagnóstico de capacidad y quedan pendientes los recorridos y horarios. |
| Mover una parada en modo manual y generar | Aparece la matriz con los tiempos que se deben recapturar. |
| Mover una parada en modo vial con la configuración predeterminada | Se pide configurar una instancia OSRM propia. Los puntos nuevos quedan excluidos del servicio público. |
| Ejecutar sin variables de Firebase | El modo demo genera planes. El botón de guardado aparece deshabilitado. |
| Bloquear los mosaicos del mapa | Se conservan los recorridos, los horarios y las tablas. |

## Método de planeación

El motor se encuentra en `src/planner.js`. Valida ubicación, disponibilidad, capacidad, tiempos y, cuando se configura, el límite de tiempo a bordo. Combina autobuses de 40 plazas con vans de 15. Para cada combinación prueba llenar primero los autobuses y primero las vans. En cada orden candidato de paradas asigna pasajeros consecutivamente hasta completar la unidad, con la posibilidad de repartir una parada.

Con hasta seis paradas prueba todas sus permutaciones para generar repartos. Con siete a doce usa órdenes de captura, cercanía al destino, demanda y vecino más cercano, junto con sus inversos. Una vez repartidos los pasajeros, también compara órdenes para cada vehículo. Es una búsqueda acotada sobre los repartos que genera el método. No garantiza encontrar el óptimo global entre todos los repartos posibles.

Los horarios se calculan hacia atrás desde la hora del turno menos el margen. El tiempo máximo a bordo se mide desde el inicio del ascenso de cada grupo hasta la llegada al destino. La salida mostrada es desde el primer punto de ascenso. El modelo no incluye el desplazamiento del vehículo desde un patio o base.

Entre los planes evaluados que cumplen las restricciones, se elige el de menos unidades, luego el de menor tiempo máximo a bordo y, como último desempate, el de menos plazas asignadas. La referencia con el orden de captura usa los mismos tipos y cantidades de unidades y respeta la secuencia de las paradas capturadas.

## Ruteo por carretera

TraxRoute consulta [OSRM](https://project-osrm.org/docs/v26.6.1/http) para obtener una matriz dirigida de duraciones con `table`. El motor convierte los segundos a minutos completos redondeando hacia arriba. Después consulta `route` para obtener la distancia y la geometría de las unidades seleccionadas. Leaflet dibuja esa geometría sobre OpenStreetMap. Si OSRM reporta un tramo inaccesible o falla la consulta, se muestra el motivo y el modo manual queda disponible.

El [servidor público de demostración de FOSSGIS](https://routing.openstreetmap.de/about.html) funciona sin clave y solo se consulta con las coordenadas ya incluidas en el ejemplo. Para operar con tus propias ubicaciones, copia `.env.example` a `.env.local` y configura `VITE_OSRM_URL` con la URL base de una [instancia propia de OSRM](https://github.com/Project-OSRM/osrm-backend#using-docker). Debe cubrir la región y permitir solicitudes desde el origen de TraxRoute. Reinicia Vite o recompila la app. Si TraxRoute se sirve por HTTPS, la instancia debe estar disponible por HTTPS.

## Guardado en Firebase

1. Crea un proyecto en Firebase y registra una aplicación web.
2. En **Authentication → Sign-in method**, habilita el proveedor **Anónimo**.
3. Crea una base de datos en **Cloud Firestore**. Publica el contenido de `firestore.rules` desde la consola, o ejecuta `firebase deploy --only firestore:rules --project ID_DEL_PROYECTO` con Firebase CLI autenticado.
4. Copia `.env.example` como `.env.local`, copia los cuatro valores de configuración web de Firebase y reinicia Vite. En un despliegue, configura las variables antes de compilar.
5. Genera un plan, guárdalo y recarga la página con el mismo navegador para comprobar que aparece en **Planes guardados**.

Se guardan hasta 20 planes recientes en la lista, bajo `/users/{uid}/plans/{planId}`. Las reglas limitan el acceso al UID de la sesión. La recuperación depende de conservar la sesión anónima en el mismo navegador. El modo demo funciona sin crear un proyecto Firebase.

## Impacto esperado y límites

El equipo puede aplicar las mismas reglas a distintos turnos, detectar faltantes antes de autorizar un traslado y explicar qué cambió entre dos planes. El prototipo no mide ahorros reales.

Las ubicaciones del ejemplo y su matriz manual son de demostración. Las líneas punteadas corresponden al modo manual. OSRM usa la red vial disponible en OpenStreetMap y un perfil de automóvil. Para una operación de transporte de personal, valida restricciones de altura, peso y acceso de los autobuses, así como cierres temporales y tráfico en vivo. Admite un destino por escenario, hasta 12 paradas y hasta 20 unidades por tipo. La comparación emplea los tiempos ingresados, cuya calidad determina el resultado.

La [bitácora de IA](BITACORA-IA.md) registra los prompts, el motivo de uso y las correcciones del equipo.

El [plan operativo](PLAN-OPERATIVO.md) describe cómo evolucionar la beta hacia un piloto de planeación con un plan vigente, alternativas y aprobación de versiones. La interfaz usa el verde lima y los grises de Traxión como referencia visual.
