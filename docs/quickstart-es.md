# Editor de partidas guardadas de The Settlers II Gold Edition y Return to the Roots

[Guía con capturas de pantalla](https://hylmarj.github.io/settlers2-savegame-editor/es/guide/)

**Antes de editar una partida, haz una copia de seguridad de toda la carpeta SAVE.**

[Abre el editor en español](https://hylmarj.github.io/settlers2-savegame-editor/es/) o descarga `Settlers-II-Editor-vX.Y.Z.html` desde la sección **Assets** de [la última versión](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest) y ábrelo en el navegador. `X.Y.Z` indica el número de versión. El archivo funciona sin conexión. Si el editor aparece en otro idioma, elige **Español** en el menú superior. Al cambiar de idioma conservas el edificio seleccionado, los valores que estabas escribiendo y el historial de cambios.

Los archivos permanecen en tu dispositivo. Si cierras la pestaña sin descargar una copia, perderás los cambios. **Probar un ejemplo** te permite practicar con datos ficticios. El ejemplo no admite descargas.

![Primeros pasos](images/welcome-es.jpg)

## Return to the Roots (.sav)

El editor admite archivos .sav de RttR con versión interna 9, 14 o 15. En los puertos, almacenes y cuarteles generales también puedes cambiar el número de trabajadores de cada oficio. Los recursos y oficios adicionales dependen de los complementos activos.

1. Guarda la partida, sal del juego y haz una copia de seguridad fuera de la carpeta `SAVE`. Arrastra el archivo `.sav` al editor o pulsa **Abrir partida**. El editor reconoce el juego. Comprueba el juego, el jugador y las coordenadas del edificio.
2. Cambia la cantidad de tablones en un puerto. Si hay 20 y quedan 18 disponibles, al introducir 25 quedarán 23 disponibles. Los dos tablones reservados seguirán reservados. El total del jugador aumentará en cinco. Las expediciones en curso y las unidades fuera del almacén se mantienen intactas.
3. Revisa los cambios, confirma que tienes una copia de seguridad y descarga el archivo. Comprueba la descarga. Guarda el nuevo archivo `.sav` junto al original con un nombre distinto y ábrelo en la versión correspondiente de RttR. Revisa las existencias del edificio y el total del jugador. Guarda la partida y vuelve a cargarla. Si algo falla, recupera la copia de seguridad. Cambiar la extensión no convierte un archivo DAT en SAV ni al revés.

![Puerto de RttR tras modificar los tablones. Total 25, disponibles 23, mínimo 2.](images/rttr-es.jpg)

En la barra del edificio, pulsa **Oficios civiles** para ir a la lista de profesiones. La **Carne** procede de la carnicería y el **Jamón** de la granja de cerdos.

El mínimo protege las existencias reservadas y a los soldados que ya llevan armadura. Se aplica tanto a cambios individuales como a cambios en grupo. Si hay una unidad de madera y dos tablones reservados, la cantidad mínima que puedes asignar a todo el grupo es 2.

Si eres el único jugador humano, el editor selecciona primero tu cuartel general. Si lo has perdido, abre tu primer almacén o puerto disponible. En una partida individual, el editor te avisa si cambias las existencias de jugadores controlados por el ordenador, aunque no seas el primer jugador. Si juegan varias personas, el resumen muestra los nombres de todos los jugadores afectados.

Si ya no tienes cuartel general, almacén ni puerto, el editor puede seleccionar un edificio de otro jugador. Comprueba a quién pertenece antes de cambiar las existencias.

El puerto aparece en la lista cuando termina su construcción. El punto portuario indica dónde se puede construir un puerto. En el astillero se construyen barcos.

Para `Island.sav`, el editor propone el nombre `Island-edited.sav`. Conserva ambos archivos y carga la copia modificada en la misma versión de RttR.

Al reanudar la partida, RttR 0.9.5 aumenta o reduce poco a poco el número de ayudantes de cada almacén hasta llegar a 100.

En ambos juegos, si un jugador tiene varios cuarteles generales, cada uno tiene su propio número y sus propias existencias. Comprueba el jugador y las coordenadas. Descarga todos los cambios en un solo archivo.

## Edificios militares

Al abrir la partida verás los almacenes. Pasa a Edificios militares y filtra el mapa por jugador, tipo o estado. Las plazas libres ya descuentan las reservas. Los dos mapas comparten el historial de cambios. Todo se descarga en un solo archivo.

Elige un rango y confirma el cambio. Las flechas por sí solas no modifican la guarnición. Revisa los edificios y las restricciones antes de aplicar cambios en grupo. Puedes deshacer todo el grupo en un paso.

En Gold deja al menos un soldado en cada edificio ocupado. Al desactivar las entregas se cancelan los pedidos pendientes de envío. Las monedas que ya están en camino llegarán a su destino.

Algunos controles están bloqueados por pedidos, el estado de los soldados o eventos en curso. Al cargar la partida, el juego puede enviar soldados de vuelta al almacén según los ajustes militares.

En RttR debe quedar al menos un soldado en cada edificio ocupado. Solo puedes editar soldados sanos sin misión. Una moneda en camino ocupa una plaza y bloquea el control de entregas hasta que llegue.

**Capacidad de la torre de vigilancia.** En ambos juegos caben 6 soldados y 4 monedas. Si hay dos plazas reservadas y una moneda en camino, en la torre puede haber como máximo 4 soldados (4/6) y 3 monedas (3/4). Sin reservas ni pedidos, los límites son 6/6 y 4/4. Algunos controles pueden seguir bloqueados.

### Edición en lote

Elige un jugador y una acción. Solo se incluyen los edificios que coinciden con los filtros del mapa. Si eliges a todos los jugadores, incluyes a tus rivales. Revisa cuántos edificios y soldados se verán afectados antes de confirmar.

En una casa de guardia hay un soldado y dos plazas libres. Si cubres las plazas con generales, tendrás un soldado y dos generales. Si solo cambias el rango del soldado original, tendrás un general. Deshacer revierte todo el lote.

Se omiten los edificios con restricciones. Con Leather Economy, las armaduras de reserva se cuentan aparte de las que llevan los soldados.

**Armaduras de reserva** · El juego equipa a los soldados. Los que llevan armadura conservan su rango y no se pueden retirar. El pedido reserva espacio y bloquea el ajuste de entrega de armaduras hasta que llegue.

![Una fortaleza con dos soldados y tres monedas en RttR.](images/military-es.jpg)

## Gold Edition para DOS 1.51 (.DAT)

En Gold puedes cambiar las cantidades disponibles de 24 oficios y de burros de carga en el edificio elegido. Quienes ya tienen un puesto lo conservan. Las cantidades pueden variar al reanudar la partida.

En Gold, la edición de existencias modifica el edificio seleccionado sin recalcular todas las estadísticas globales del jugador.

1. Guarda la partida, sal del juego y copia toda la carpeta `SAVE` en un lugar seguro. Guarda la copia de seguridad aparte.
2. Pulsa **Abrir partida**. Elige `TRANS900.DAT` para la primera posición de guardado o `TRANS901.DAT` para la segunda. También puedes pulsar **Abrir carpeta** y seleccionar la carpeta `SAVE` para elegir una partida de la lista.
3. Pulsa el número del edificio en el mapa o elígelo en la lista. Comprueba el jugador y las coordenadas. El editor identifica al jugador 1 como **Tú** y a los demás como **Rival**, independientemente de las alianzas. Los colores pueden diferir de los del juego.
4. Introduce cantidades enteras sin espacios. Por edificio de almacenamiento, el editor admite de 0 a 30 000 unidades de cada recurso y de 0 a 9999 soldados de cada rango. Puedes modificar varios edificios en una misma sesión. Las unidades desplegadas en el mapa quedan intactas.
5. En **Cambios**, despliega cada edificio y revisa las cantidades y el jugador al que pertenecen. **Ir a la primera cantidad incorrecta** te lleva al campo correspondiente aunque hayas cerrado el grupo de cambios. Marca la casilla de la copia de seguridad y pulsa **Descargar**.
6. Comprueba que el archivo esté en tu carpeta de descargas. Solo entonces pulsa **Confirmar descarga**. Si falta, pulsa **Volver a descargar**. Si falla el nuevo intento, la confirmación anterior sigue siendo válida para el mismo contenido. Si modificas más cantidades, descarga y confirma una copia nueva.
7. Comprueba el **Archivo de origen**. Los archivos `TRANS901(1).DAT` y `TRANS901.DAT` pueden contener partidas distintas. En la carpeta `SAVE` del juego, sustituye únicamente el archivo TRANS de la partida elegida. Usa exactamente el **Nombre del archivo para DOS** que indica el editor. Quita el sufijo `(2)` o similar si el navegador lo ha añadido. Conserva los demás archivos de esa misma partida.
8. En el juego, pulsa F1 y carga la misma posición. Si algo no coincide, sal del juego y restaura la carpeta completa desde la copia de seguridad.

### Soldados disponibles y defensores del cuartel general

En Gold, la segunda página del libro del cuartel general muestra los soldados disponibles y la tercera, la reserva. Si cambias la cantidad de un rango a un número positivo, el editor también completa la reserva de ese rango hasta la cifra fijada en el juego. Si falta un defensor e introduces 100, tendrás 100 soldados disponibles y un defensor más. La reserva se mantiene intacta si introduces 0 o dejas el rango sin modificar.

En **Cambios** verás los defensores añadidos por separado. Cuentan para el aumento total del ejército del jugador. El aviso del edificio se basa en los cinco campos del inventario. Al reanudar la partida, el juego puede enviar soldados a otros edificios.

### Cómo comprobar el resultado en el juego

En la versión 1.1.3 se comprobó que el juego cargaba los cambios del cuartel general y otros almacenes. Conviene verificar también qué ocurre al guardar en otra posición y volver a cargar la partida.

Prepara dos copias de trabajo a partir de la misma copia de seguridad. En la primera, añade una tabla a un almacén secundario. En la segunda, añade un general a ese mismo almacén. Anota el jugador, las coordenadas, las cantidades iniciales, la posición de guardado y el nombre del archivo TRANS. En cada copia sustituye solo el TRANS correspondiente.

Carga cada partida con F1 y comprueba el almacén, el cuartel general y los edificios rivales. Busca también al general en la reserva y en las guarniciones. Guarda en una posición libre, vuelve a cargarla y abre el nuevo archivo TRANS en el editor. Compara los edificios por jugador y coordenadas, ya que el número del marcador puede cambiar al guardar. Anota los resultados en la [tabla de comprobación](verification.md#dos-151-acceptance-record). Si no puedes explicar alguna diferencia, restaura la copia de seguridad completa.

![Mapa de edificios con el inventario del cuartel general, las cantidades editables y el resumen de cambios.](images/editor-es.jpg)

## Buscar existencias

En Buscar existencias, elige un jugador y busca un artículo o selecciónalo en la lista. Cada fila corresponde a un edificio. Los botones con el signo más aumentan la cantidad actual. Solo se restauran las cantidades del artículo elegido en las filas visibles. Puedes deshacer la restauración en un paso.

![Tablas en el cuartel general y los almacenes del jugador seleccionado.](images/finder-es.jpg)

## Cuándo aparece el aviso del ejército

El editor comprueba dos cifras distintas.

- **Por edificio de almacenamiento.** Aparece un aviso si el nuevo total de soldados supera los 1000 y además es mayor que el original. Pasar de 990 a 1010 activa el aviso. Bajar de 1200 a 1100 no lo activa.
- **Por jugador.** El aviso aparece si el aumento neto entre todos sus edificios supera los 1000 soldados. Añadir 600 en cada uno de dos almacenes del mismo jugador suma 1200 y activa el aviso. Un aumento de exactamente 1000 no lo activa. Si trasladas 600 soldados de un almacén a otro del mismo jugador, la variación neta es cero y la fila desaparece.

La sección **Cambios** y el botón de descarga muestran el aviso por jugador. Desplázate por la lista de cambios para ver los jugadores afectados. Si una cantidad de soldados es incorrecta, verás **Error** en vez de la variación neta de ese jugador.

El aviso permite descargar la copia. No se conoce el límite exacto que admite el juego. Prueba primero con cambios pequeños.

## Cómo trabajar con varios edificios

- Para saltarte el mapa y la lista, usa Tab después de los controles de zoom. Al llegar a **Saltar al inventario**, pulsa Intro para ir al primer rango militar o Tab para continuar por el mapa. Los lectores de pantalla anuncian el número del marcador y la cantidad inicial de cada campo. Si hay un error, primero oirás la explicación.
- **Deshacer** revierte la última edición aunque hayas cambiado de jugador o de edificio. Dentro de un campo, Ctrl+Z usa el historial del navegador. Al cambiar de edificio se crean campos nuevos.
- **Restaurar cantidades iniciales** solo restablece el inventario seleccionado. También puedes deshacer esta acción.
- En **Edición por grupos**, **Fijar** sustituye las cantidades y **Sumar** las aumenta. Si sumas 10 a cada uno de los cinco rangos, tendrás 50 soldados disponibles más. En Gold pueden sumarse además nuevos defensores del cuartel general. Después de sumar, revisa el edificio y los totales. El campo se vacía si la operación se aplica y conserva la cantidad si hay que corregirla.
- Puedes ampliar el mapa hasta el 400 % y desplazarlo con el dedo o con las flechas cuando tenga el foco. Si giras la pantalla o cambias de idioma, el edificio seleccionado sigue visible en la lista.
- Si intentas cerrar o sustituir una partida con cambios sin confirmar, el editor te pedirá que confirmes si quieres descartarlos. Al cerrar la pestaña, el navegador decide si muestra un aviso. El editor no guarda borradores en el disco.

## Si el archivo no se abre

- **S900** sirve para la primera posición si contiene datos TRANS válidos. La copia se descarga como `TRANS900.DAT`.
- **MAILS900.DAT** contiene mensajes. Para editar el inventario, abre `TRANS900.DAT`. Cambiar el nombre del archivo MAILS no cambia su contenido.
- **ZIP**. Descomprime el archivo antes de elegir la carpeta. El editor solo examina los archivos del nivel seleccionado, sin mezclar las copias guardadas en subcarpetas.
- **Copias indistinguibles**. Dos archivos con el mismo nombre, tamaño y fecha de modificación pueden contener partidas diferentes. Abre la copia deseada por separado. Los demás archivos que se puedan distinguir seguirán en la lista.
- **Edificios ausentes**. El editor omite los registros si no puede verificar el vínculo entre el edificio, la bandera y el inventario. Si varios edificios tienen las mismas coordenadas, los omite todos. Si el número de edificios ocupados no coincide con los datos de la partida, rechaza el archivo.

Consulta el historial en **Ayuda** o en la [página de versiones](changelog.html#es).

## Para desarrolladores

Instala Node.js 24 y abre en VS Code la carpeta que contiene `package.json`. Ejecuta `npm run setup` una vez y usa `npm start` en las siguientes ocasiones. Si PowerShell bloquea el script de npm, usa `npm.cmd run setup`.

Con `npm run build` se genera el archivo autónomo `dist/Settlers-II-Gold-editor.html`. Para ejecutar las comprobaciones, instala Git y ejecuta `npm ci`, `npm run browsers` y `npm run check`. Consulta la [guía de arquitectura](architecture.md) si quieres ampliar el editor.
