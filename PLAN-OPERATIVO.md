# Plan operativo de TraxRoute

## Para qué serviría

Un coordinador parte del plan que actualmente opera una planta, duplica un escenario y mide el impacto de un turno nuevo, una unidad indisponible o un cambio en la demanda. El supervisor compara las alternativas, revisa las restricciones y aprueba una versión que se puede compartir con despacho. El piloto se centra en transporte de personal industrial y escenarios de planeación del Eje 1.

Traxión ofrece transporte empresarial e industrial y diseño de rutas. LiPU publica soluciones de generación de rutas por escenarios y asignación de recursos. Traxi publica funciones de monitoreo y comparación entre lo planeado y lo ejecutado. La propuesta de TraxRoute es facilitar la revisión de decisiones de planeación: importar el plan vigente, probar cambios, explicar incumplimientos y exportar una versión aprobada. La utilidad específica y el encaje con los procesos actuales deben validarse con un coordinador. [Movilidad de Personas](https://traxion.global/es/servicios/movilidad-personas) · [Tecnología LiPU](https://traxion.global/lipu/tecnologia) · [Traxi](https://traxion.global/es/traxi)

## Brechas de la beta

La beta usa una matriz de tiempos simulados, asigna cantidades por tipo de vehículo y compara con el orden de captura. La siguiente versión necesita un plan vigente importable, tramos viales reproducibles, unidades identificables, ventanas horarias y un historial de decisiones. Firebase ya está previsto en la beta para guardar planes personales. El piloto requiere validar el guardado real y aplicar permisos compartidos por equipo y planta.

## Entregas

| Orden | Entrega | Criterio de aceptación |
|---|---|---|
| 1 | Importar y validar el plan vigente | La plantilla CSV trae planta, turno, paradas, demanda agregada y unidades. Los errores indican fila y campo. La importación válida se guarda como línea base y se puede duplicar para probar cambios. |
| 2 | Calcular tiempos por vialidad | Un adaptador obtiene duración, distancia y geometría mediante un proveedor de ruteo. Cada resultado identifica fuente y fecha de cálculo. Un tramo faltante o inaccesible bloquea la propuesta y se explica en pantalla. |
| 3 | Comparar y replanificar | El motor respeta el cupo por unidad, la disponibilidad por turno, las ventanas de llegada y el máximo a bordo. Puede conservar paradas fijas. Ante una baja de flota reporta las rutas afectadas y propone alternativas o explica por qué no hay una solución válida. |
| 4 | Revisar, aprobar y exportar | Un supervisor puede aprobar una versión con autor, fecha, reglas y justificación. La exportación identifica la versión y contiene horarios, paradas, unidades y ocupación. Un plan aprobado permanece disponible al crear una nueva revisión. |
| 5 | Ejecutar un piloto controlado | Resolver tres escenarios con datos anonimizados de una planta y dos turnos. Verificar con un coordinador que las rutas, horarios y restricciones se pueden revisar y exportar. Evaluar solapamientos antes de reutilizar una unidad entre turnos. |

## Decisiones de implementación

- Mantener el motor JavaScript separado de React, Firebase y el mapa. El motor recibe demanda, flota, restricciones, matriz y línea base como entradas.
- Resolver el ruteo detrás de un adaptador. Guardar unidades, origen y versión de la matriz. La estimación de tráfico depende de la cobertura y de los datos que se validen para el piloto.
- Modelar operación, planta, turno, punto de ascenso, unidad, escenario y versión de plan. Usar demanda agregada por parada y evitar nombres o domicilios de pasajeros en los archivos de prueba.
- Ante alternativas factibles, comparar unidades requeridas, kilómetros, percentil 90 del tiempo a bordo y cambios respecto al plan vigente. Priorizar las reglas duras. Acordar con operación el orden de los demás criterios y registrar ese orden con cada versión.
- Probar permisos de coordinador y supervisor, versionado y concurrencia antes de usar el flujo con un equipo real.

## Cómo medir si ayuda

Para cada escenario guardar la línea base y la propuesta, evaluadas con los mismos datos y restricciones. Medir tiempo de preparación, pasajeros sin asignar, incumplimientos de horario, unidades, kilómetros estimados y tiempo a bordo. Registrar por separado los cambios previstos y los resultados observados si el piloto llega a operar. La primera entrega de ingeniería será el flujo de importación, diagnóstico y comparación con una línea base.
