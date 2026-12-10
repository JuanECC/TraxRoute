# Bitácora de IA de TraxRoute

## 1. Explorar formas de resolver el eje

**Prompt real**

> bien, piens ahora en como resolverias el problema presentado en el pdf, no solo una forma sino varias. sin revolver con los demas ejes.

**Por qué se usó.** Comparar enfoques técnicos de planeación antes de decidir qué construir dentro del Eje 1.

**Corrección del equipo.** La primera respuesta centró la demo y el razonamiento en el traslado de Chalco. El equipo pidió ampliar el problema a otras operaciones de transporte de personal.

## 2. Explorar el producto más allá del ejemplo

**Prompt real**

> no enfoquemos la solucion solo al ejemplo que pusieron ahi. sino q piensa en diferntes opciones. vaya.

**Por qué se usó.** Distinguir las decisiones del coordinador que podrían apoyarse con el software. Surgieron opciones de generación, validación, selección de puntos de ascenso, comparación y replaneación.

**Corrección aplicada.** Se conservó el caso del kickoff como escenario editable. La captura admite casos propios y el generador compara su propuesta con el orden de captura usando las mismas reglas.

## 3. Implementar la primera versión

**Prompt real, fragmento del texto pegado**

> Empieza a desarrollar TraxRoute en el repositorio actual. Trabaja sobre los archivos y entrega una primera versión ejecutable.

**Por qué se usó.** Convertir la propuesta en un flujo que se pueda recorrer y probar. El texto completo especificó la captura, el mapa, el motor independiente, el guardado y los escenarios de aceptación.

**Corrección aplicada.** La regla de invalidación de la matriz pasó a eliminar los tramos asociados a un punto cuando cambia su ubicación. Se agregó una prueba para comprobar que conserva los demás tramos. El guardado usa una sesión anónima y una ruta de Firestore por propietario. La escritura y recuperación en un proyecto real quedan pendientes de configurar y verificar.

## 4. Rediseñar el panel de planeación

**Prompt real**

> comienza a mejorar el diseno utuilizando esa skill

**Por qué se usó.** Aplicar `frontend-design` para definir la paleta, la tipografía y la composición antes de editar la interfaz de TraxRoute.

**Corrección aplicada.** Se agruparon las secciones de captura y se colocaron los horarios debajo del mapa. La inspección móvil detectó que algunos horarios se partían entre líneas. Se ajustaron las columnas para conservar la lectura de la hora.

**Verificación.** Se ejecutaron las pruebas del motor y la compilación. En navegador se verificaron el escenario de ejemplo, la falta de capacidad y de destino, el cambio de ubicación y el mapa sin mosaicos en 1440 y 390 píxeles.

## 5. Orientar la beta a una operación real

**Prompt real, fragmento**

> esto no es nada funcional para traxion. [https://traxion.global/es/](https://traxion.global/es/) entra en la web y analizala. bien en base a ello. y a nuestro eje haz un plan para realizar el proyecto mas robusto vaya. ademas quisiera usar la paleta de colores que usa traxion o una similar.

**Por qué se usó.** Distinguir qué resuelve la beta y qué necesita un coordinador para preparar, revisar y entregar un plan de transporte de personal.

**Corrección aplicada.** La beta se centraba en generar una ruta de ejemplo. El plan operativo prioriza importar una ruta vigente y compararla con alternativas que se puedan revisar y aprobar. Se ajustó la interfaz con el verde y los grises identificados en la hoja de estilos pública de Traxión.

**Verificación.** Se contrastó el alcance con las páginas públicas de Movilidad de Personas, LiPU y Traxi. El plan distingue los criterios de prueba de los resultados que aún requieren un piloto.

## 6. Calcular recorridos por carretera

**Prompt real, fragmento**

> quisiera que se calculen por carreteras disponibles y haga un calculo, que herramienta pudso utilizar. gratuita, instalala y usala para mejorar la presiocion de mapeo deacuerdo al mapa

**Por qué se usó.** Reemplazar los segmentos rectos y los tiempos de ejemplo con estimaciones obtenidas de la red vial.

**Corrección aplicada.** Se integraron la matriz dirigida y la geometría de OSRM. El modo manual conserva su trazado esquemático y se identifica con líneas punteadas. El servidor público recibe únicamente los puntos de demostración que ya están en el código. Las ubicaciones propias requieren una instancia configurada para el proyecto.

**Verificación.** Se comprobaron el redondeo de tiempos por sentido, el diagnóstico de tramos inaccesibles y que la configuración predeterminada bloquea ubicaciones propias antes de enviar una solicitud.

En Playwright, el ejemplo consultó el servicio vial y mostró dos recorridos en escritorio y móvil. Las distancias devueltas fueron 74.5 y 72.1 km.

## Escenarios de operación, alternativas y mapa por unidad

**Prompt real (fragmento).** «ademas en el mapa mostrar simbologias reelevantes y calcular mejores tiempos por carreteras estaria bien, haz lo que mencionaste antes y lo q te propongo.»

**Uso de IA.** Codex implementó los escenarios de personas, recolección refrigerada y paquetería, la comparación bajo restricciones, la simulación de baja y el desglose vial. Se usó para reutilizar el motor entre operaciones y verificar que el mapa y el horario correspondieran a la misma alternativa.

**Correcciones.** El equipo señaló la poca legibilidad del recorrido y pidió cubrir actividades adicionales de Traxión. Durante la verificación, Codex corrigió el encuadre al redimensionar el mapa y la restauración completa de escenarios entre pestañas. No se registró validación operativa de Traxión.

**Verificación.** Compilación con Vite y 14 pruebas del motor y del adaptador vial. Con Playwright se generó el ejemplo refrigerado con OSRM y se comprobó el diagnóstico de baja y restitución en modo manual. Se seleccionó una alternativa de paquetería y se comprobó el mapa por unidad en escritorio y móvil. En la consulta vial ficticia se observaron 9 tarimas, 2 unidades, 3 visitas y un máximo estimado de 95 minutos frente a 112 del orden de captura. Son estimaciones del ejemplo.

## Selector de casos precargados

**Prompt real (fragmento).** «que me deje elegir entre caso de ejemplo y el caso para probar todo lo que se implemento»

**Uso de IA.** Codex incorporó el selector y preparó datos ficticios de cadena de frío con cita, límite de tránsito y tarifas para probar el flujo de planeación.

**Corrección del equipo.** El equipo pidió separar la demo integral del ejemplo existente. No se registraron ajustes del equipo a las cifras de demostración.

**Verificación.** Pasaron la compilación y 15 pruebas automatizadas. En el navegador con tamaño móvil se verificaron ambos casos, cierre por teclado, cálculo con OSRM, comparación por costo, filtro por unidad, baja de un rabón y restitución.

## Jerarquía visual y despliegue de itinerarios

**Prompt real (fragmento).** «las tarjetas se despliegan dew forma rara, no hay una jerarquia ni armonia visual.»

**Uso de IA.** Codex aplicó frontend-design para reorganizar el espacio de planeación, dar ancho completo a los resultados y alinear métricas, alternativas e itinerarios.

**Corrección del equipo.** El equipo señaló problemas de jerarquía y despliegue. Codex revisó las capturas y retiró del resultado el control de guardado deshabilitado cuando Firebase no está configurado.

**Verificación.** Compilación y 15 pruebas automatizadas. En Playwright se comprobó la carga de la prueba integral, selección de alternativa, despliegue de itinerarios y acceso al mapa a 1440, 820, 390 y 320 píxeles sin desborde horizontal. Se revisó visualmente la captura móvil.

## Ejemplo inicial de Movilidad de personas

**Prompt real.** «movilidad de p[ersonas no hace nada»

**Uso de IA y corrección del equipo.** El usuario mostró el escenario inicial con cero paradas. Codex cambió el inicio para cargar el ejemplo ficticio existente de 52 personas.

**Verificación.** Compilación y 15 pruebas automatizadas. En el navegador móvil se cambió de operación, se regresó a personas y se generó el plan por OSRM sin cargar el ejemplo manualmente. Se observaron dos unidades, cinco paradas y seis visitas.

## Escenarios integrales para presentar al jurado

**Prompt real (fragmento).** «en la prueba de todas las categorias me gustaria que pusieras pruebas mas exigentes con diferentes puntos ya que en el mapa se ve un poco vacio»

**Uso de IA y corrección del equipo.** El usuario señaló la falta de puntos y de una prueba exigente en cada categoría. Codex preparó tres operaciones ficticias con ocho puntos cada una, tarifas y bajas de flota. También documentó qué medir en un piloto.

**Verificación.** Compilación y 15 pruebas automatizadas. Se verificó el cálculo con OSRM para los tres escenarios y la replaneación de paquetería tras retirar un camión. Durante la prueba, Codex movió el acceso ficticio de clasificación a una vía de la red de OSRM. Con las tarifas de demostración, el plan de menor costo en paquetería utilizó tres unidades por 3,000 MXN y un máximo estimado de 58 minutos. El de menos unidades utilizó dos por 3,200 MXN y un máximo estimado de 70 minutos. Las cifras corresponden al escenario ficticio.

## Comparación de planes junto al mapa

**Prompt real.** «haz todo lo necesario», en respuesta al análisis de la visualización de escritorio.

**Uso de IA y corrección del equipo.** El usuario pidió mejorar la vista de escritorio. Codex incorporó las vistas de configuración y comparación, una tabla de alternativas y filtros sincronizados. Tras revisar una captura, redujo el espacio de cabecera, movió la comparación y la baja por encima de las métricas y dejó el control de ubicación en el modo de edición.

**Verificación.** Pasaron la compilación y las 15 pruebas automatizadas. Con Playwright se cargó el caso de paquetería a 1366 × 768 con OSRM y a 390 × 768 con la matriz manual. Se comprobó el cambio de trazado por alternativa, el filtro de itinerario, la baja de un camión, su restitución y la ausencia de desborde horizontal. Se revisó la captura de escritorio.
