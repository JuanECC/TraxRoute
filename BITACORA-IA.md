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
