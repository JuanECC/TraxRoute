# TraxRoute

TraxRoute ayuda a quienes coordinan las recogidas de personal, carga refrigerada y paquetería a preparar y evaluar rutas de recogida con criterios comunes. Es un prototipo del **Eje 1, Planeación de rutas**, del Bécalos Traxión Tech Challenge de DEV.F, Bécalos y Fundación Traxión.

## Qué resuelve

El coordinador define puntos de recolección, un destino común y dos tipos editables de unidad por operación. El motor explica la capacidad que falta, solicita el pin del acceso cuando corresponde y calcula visitas y tiempos por grupo. Los tres ejemplos son ficticios.

| Operación | Reglas del ejemplo | Qué probar |
|---|---|---|
| Movilidad de personas | Asientos, tiempo de ascenso y turno | Retirar la van y revisar las 12 plazas faltantes. |
| Carga refrigerada | Tarimas de peso uniforme, carga útil, rango térmico y cita de andén | El rabón admite ocho tarimas de 450 kg por peso. Retirar uno deja una de nueve sin atender. La caja seca queda excluida. |
| Paquetería | Paquetes de capacidad uniforme y hora de corte en un centro | Comparar una unidad con una alternativa que reduzca el máximo en ruta. |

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

En escritorio, **Configurar** y **Comparar** comparten el panel izquierdo, junto al mapa. **Generar plan** abre la comparación. Usa sus filas para cambiar de alternativa y ver el recorrido correspondiente sin salir del panel. En pantallas estrechas, el panel y el mapa aparecen en una sola columna. **Ver en mapa** lleva al recorrido desde el resultado. El filtro de unidades del mapa está sincronizado con el itinerario mostrado. Los recorridos conservan el mismo color en ambos lugares.

1. Al abrir TraxRoute, Movilidad de personas carga el ejemplo ficticio de 52 pasajeros. Puedes generar el plan de inmediato o editar los datos. Selecciona otra operación para probar su ejemplo. Cada pestaña conserva la captura durante la sesión. Abre **Cargar caso de ejemplo** y elige **Caso de ejemplo** para cargar los datos de la operación activa, o **Prueba integral** para cargar ocho puntos de la operación activa, con tarifas ficticias, un límite de tránsito y un reto de disponibilidad. También puedes capturar tu propio destino, turno, paradas y unidades. Las coordenadas se pueden ingresar directamente o seleccionar en el mapa.
2. En **Fuente de tiempos**, selecciona **Por carretera (OSRM)** o **Matriz manual**. En modo manual, captura los minutos de cada tramo dirigido. Al mover un punto, recaptura los tiempos que lo conectan.
3. Elige **Generar plan**. Revisa el mapa, la comparación con el orden de captura y las tablas por unidad. El modo vial muestra la distancia de cada unidad y dibuja el recorrido por carretera. Los horarios usan formato de 24 horas.
4. Selecciona **Menos unidades** o **Menor tiempo máximo**. Si indicas tarifas fijas por salida para los tipos disponibles compatibles, se habilita **Menor costo por salida**. Las alternativas pueden coincidir. El mapa y las tablas siguen la selección.
5. Selecciona una unidad en el mapa para ver la secuencia numerada. La bandera indica el destino y la doble flecha identifica paradas compartidas en la vista conjunta. Abre **Tramos por carretera** para ver los kilómetros y minutos de cada tramo.
6. En **Simular una baja de flota**, retira una unidad y revisa el diagnóstico. **Restituir unidad y verificar plan** vuelve a calcular con la disponibilidad recuperada.
7. Con Firebase configurado, elige **Guardar plan**. Ve a **Planes guardados** para recuperar la captura y el resultado.

### Escenarios de verificación

| Cambio | Resultado esperado |
|---|---|
| Cargar el ejemplo y generar | 52 pasajeros, dos unidades, tres plazas libres y llegada objetivo a las 05:50. |
| Prueba integral de personas | 112 personas y ocho puntos. Retirar una van deja dos lugares sin cubrir. |
| Prueba integral de carga refrigerada | 28 tarimas y ocho puntos. Cuatro rabones de hasta ocho tarimas cada uno. Retirar un rabón deja cuatro tarimas sin capacidad compatible aunque haya cajas secas disponibles. |
| Prueba integral de paquetería | 114 paquetes y ocho puntos. Las tarifas permiten comparar menos unidades y menor costo. Retirar un camión permite recalcular con la flota restante. |
| Cambiar la disponibilidad de vans a cero | La flota es insuficiente por 12 plazas. |
| Borrar una coordenada de destino | Se solicita el punto exacto. Se conserva el diagnóstico de capacidad y quedan pendientes los recorridos y horarios. |
| Mover una parada en modo manual y generar | Aparece la matriz con los tiempos que se deben recapturar. |
| Mover una parada en modo vial con la configuración predeterminada | Se pide configurar una instancia OSRM propia. Los puntos nuevos quedan excluidos del servicio público. |
| Ejecutar sin variables de Firebase | El modo demo genera planes. El botón de guardado aparece deshabilitado. |
| Bloquear los mosaicos del mapa | Se conservan los recorridos, los horarios y las tablas. |

## Método de planeación

El motor se encuentra en `src/planner.js`. Valida ubicación, disponibilidad, capacidad, tiempos y, cuando se configura, el límite de tiempo a bordo. El catálogo dispone de dos tipos editables. En carga, la capacidad efectiva es el menor valor entre las posiciones de tarima y la carga útil dividida entre el peso uniforme por tarima, redondeado hacia abajo. Solo participan unidades con refrigeración y un intervalo térmico compatible. El motor prueba ambos órdenes de tipos de unidad y reparte la demanda por llenado y por carga balanceada.

Con hasta seis paradas prueba todas sus permutaciones para generar repartos. Con siete a doce usa órdenes de captura, cercanía al destino, demanda y vecino más cercano, junto con sus inversos. Una vez repartidos los pasajeros, también compara órdenes para cada vehículo. Es una búsqueda acotada sobre los repartos que genera el método. No garantiza encontrar el óptimo global entre todos los repartos posibles.

Los horarios se calculan hacia atrás desde la hora del turno menos el margen. El tiempo máximo a bordo se mide desde el inicio del ascenso de cada grupo hasta la llegada al destino. La salida mostrada es desde el primer punto de ascenso. El modelo no incluye el desplazamiento del vehículo desde un patio o base.

Entre los planes evaluados que cumplen las restricciones, se elige el de menos unidades, luego el de menor tiempo máximo a bordo y, después el de menos visitas y finalmente el de menor capacidad asignada. Para tiempo y costo explora hasta una unidad adicional respecto del menor número viable encontrado. Un verificador independiente revisa asignaciones, disponibilidad, capacidad, horarios y demanda. La referencia con el orden de captura usa los mismos tipos y cantidades de unidades y respeta la secuencia de las paradas capturadas.

## Ruteo por carretera

TraxRoute consulta [OSRM](https://project-osrm.org/docs/v26.6.1/http) para obtener una matriz dirigida de duraciones con `table`. El motor convierte los segundos a minutos completos redondeando hacia arriba. Después consulta `route` para obtener la distancia y la geometría de las unidades seleccionadas. El cálculo limita el ajuste del pin a la red vial a 150 metros. Contrasta las duraciones de cada tramo dibujado con la matriz y vuelve a planear si difieren. Si los tiempos no convergen, presenta un diagnóstico. Leaflet dibuja la geometría sobre OpenStreetMap. Si OSRM reporta un tramo inaccesible o falla la consulta, se muestra el motivo y el modo manual queda disponible.

El [servidor público de demostración de FOSSGIS](https://routing.openstreetmap.de/about.html) funciona sin clave y solo se consulta con las coordenadas ya incluidas en el ejemplo. Para operar con tus propias ubicaciones, copia `.env.example` a `.env.local` y configura `VITE_OSRM_URL` con la URL base de una [instancia propia de OSRM](https://github.com/Project-OSRM/osrm-backend#using-docker). Debe cubrir la región y permitir solicitudes desde el origen de TraxRoute. Reinicia Vite o recompila la app. Si TraxRoute se sirve por HTTPS, la instancia debe estar disponible por HTTPS.

## Guardado en Firebase

1. Crea un proyecto en Firebase y registra una aplicación web.
2. En **Authentication → Sign-in method**, habilita el proveedor **Anónimo**.
3. Crea una base de datos en **Cloud Firestore**. Publica el contenido de `firestore.rules` desde la consola, o ejecuta `firebase deploy --only firestore:rules --project ID_DEL_PROYECTO` con Firebase CLI autenticado.
4. Copia `.env.example` como `.env.local`, copia los cuatro valores de configuración web de Firebase y reinicia Vite. En un despliegue, configura las variables antes de compilar.
5. Genera un plan, guárdalo y recarga la página con el mismo navegador para comprobar que aparece en **Planes guardados**.

Se guardan hasta 20 planes recientes en la lista, bajo `/users/{uid}/plans/{planId}`. Las reglas limitan el acceso al UID de la sesión. La recuperación depende de conservar la sesión anónima en el mismo navegador. El modo demo funciona sin crear un proyecto Firebase.

## Cómo medir el impacto en Traxión

Un piloto puede comparar el plan actual del equipo con el plan de TraxRoute para la misma demanda, flota, tarifa y horario. Durante el piloto, registra por separado las estimaciones de planeación y los resultados observados en los despachos.

| Operación | Decisión de despacho | Métrica para el piloto |
|---|---|---|
| Personas | Anticipar faltantes de asientos y reorganizar las recogidas ante una baja. | Llegadas antes del turno, minutos máximos a bordo y tiempo para replanear. |
| Refrigerada | Verificar capacidad por peso y temperatura antes de asignar vehículos. | Tarimas pendientes al cierre, citas cumplidas e incidencias térmicas medidas en tránsito. |
| Paquetería | Decidir si una salida adicional compensa el costo o reduce el riesgo de incumplir el corte. | Costo real por paquete, paquetes recibidos antes del corte y minutos para replanear. |

Los escenarios de demostración usan demanda, costos y horarios ficticios. La matriz manual de la prueba integral contiene tiempos simulados y el modo vial estima tiempos con OSRM. Un piloto con registros de despacho permitiría comprobar los efectos sobre costo y servicio.

Las ubicaciones del ejemplo y su matriz manual son de demostración. En modo manual los trazos son rectos y esquemáticos. En la vista vial conjunta el patrón de línea ayuda a distinguir unidades que comparten carretera. OSRM usa la red vial disponible en OpenStreetMap y un perfil de automóvil. Para una operación de transporte de personal, valida restricciones de altura, peso y acceso de los autobuses, así como cierres temporales y tráfico en vivo. Admite un destino por escenario, hasta 12 paradas y hasta 20 unidades por tipo. La comparación emplea los tiempos ingresados, cuya calidad determina el resultado.

La [bitácora de IA](BITACORA-IA.md) registra los prompts, el motivo de uso y las correcciones del equipo.

El [plan operativo](PLAN-OPERATIVO.md) describe cómo evolucionar la beta hacia un piloto de planeación con un plan vigente, alternativas y aprobación de versiones. La interfaz usa el verde lima y los grises de Traxión como referencia visual.
