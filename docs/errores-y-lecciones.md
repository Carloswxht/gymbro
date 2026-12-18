# Errores y lecciones (Gymbro)

Fallos que vio Carlos en real, por qué pasaron y la regla que sacamos. Antes de hacer una app nueva o una pantalla parecida, leer esto. Lo que sirva para todos los productos se lleva a las bases desde `AutonomIA-Lab` (ver «Para llevar a las bases» en `CLAUDE.md`).

## 1. Con sesión, se veía la entrada un momento (v124, 18 dic)
- **Qué vio Carlos:** ya estaba dentro, pero al abrir la app salían primero la contraseña, luego «Continuar con Google» y al final la app.
- **Por qué:** la pantalla de entrar se pinta desde el principio y solo se quitaba cuando el servidor confirmaba la sesión (1–2 s).
- **Regla:** si el móvil ya tiene una sesión guardada, **no enseñar la entrada mientras se comprueba**: solo el logo y el nombre (o una pantalla neutra) y luego la app. La entrada solo aparece si no hay sesión o si caduca. Mirarlo con la respuesta del servidor lenta (prueba `prueba-abrir.cjs`).

## 2. Al volver de otra app, el entreno cambiaba de día (v123, 17 dic)
- **Qué vio Carlos:** en día de pierna, salía a otra app, volvía y la pantalla decía Pecho.
- **Por qué:** Android cierra la pestaña por detrás y al volver la recarga desde cero. Con mala señal los datos del socio aún no habían llegado y «qué día toca» se calculaba con el orden de fábrica.
- **Regla:** todo lo que el usuario tiene **en curso** (qué día entrena, qué ha marcado, dónde estaba) se guarda en el móvil al momento y, al recargar, se sigue con eso. Nunca se recalcula con datos que quizá aún no han llegado. Probar siempre «recargar a mitad, sin señal» (prueba `prueba-volver.cjs`).

## 3. Un guardado pisó los datos del socio (v106, 21 oct)
- **Qué vio Carlos:** «Hoy toca: Empuje» cuando le tocaba Pierna y core; su orden de días había vuelto al de fábrica.
- **Por qué:** con mala señal la carga falló, la app creyó que era «la primera vez» y guardó los valores de fábrica encima de los suyos.
- **Regla:** **no guardar nada hasta tener cargados los datos del usuario** (`datosCargados`); si la carga falla, reintentar sola. Una «vista previa» no guarda nada hasta pulsar «Guardar».

## 4. Lo hecho se podía cambiar sin querer (v125, 18 dic)
- **Qué pidió Carlos:** cuando un ejercicio está en «Hecho», no se puede cambiar nada (peso, series, repeticiones, ejercicio). Para cambiarlo, se quita el «Hecho» (vuelve a «Pendiente») y entonces sí.
- **Regla:** lo que el usuario da por terminado queda **cerrado y sin lápiz**; si toca para editar, un aviso le dice cómo desbloquearlo. Mirar (vídeo, progreso, cómo hacerlo) sí se puede.

## 5. El dictado añade un punto o un espacio al correo (v100, 20 oct)
- **Regla:** todo formulario con correo quita espacios y puntos del final, y la base también (ya en las bases).

## 6. Terminar el entreno al día siguiente deja la fecha mal (15 y 18 dic)
- **Qué pasó:** Carlos terminó entrenos un día o varios después; quedaron con la fecha del día en que pulsó «Finalizar».
- **Arreglo hasta ahora:** a mano en la base, con su OK, cambiando solo la fecha.
- **Idea pendiente (no hecha):** si un entreno se finaliza otro día distinto al que se empezó, preguntar «¿Lo hiciste ayer o hoy?».
