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
