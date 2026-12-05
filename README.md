# Mogote

RPG social isométrico para el navegador (móvil primero), ambientado en un pueblo cubano. Exploras el monte, peleas por turnos contra criaturas del folclor, haces misiones para la gente del pueblo y convives con otros jugadores, que pueden ser tus aliados o robarte la bolsa.

> Estado: **prototipo jugable en línea**. Para jugar hace falta una cuenta con correo verificado; el mundo no se muestra hasta entrar. La partida vive en el servidor (Supabase) y en el pueblo solo aparecen jugadores reales; los NPC siguen siendo del juego.

## Cómo jugarlo

Es HTML + JavaScript puro, sin dependencias ni build. Sirve la carpeta con cualquier servidor estático:

```bash
python -m http.server 8000
# abre http://localhost:8000
```

No lo abras con doble clic (`file://`): los enlaces de verificación necesitan una URL `http(s)`. Solo hay login con correo: Google Cloud no deja crear credenciales desde Cuba. Esa URL debe estar en **Authentication → URL Configuration** de Supabase.

## Servidor y seguridad (Supabase)

El cliente **no escribe ninguna tabla**. Solo llama funciones del servidor que validan todo:

| Función | Qué hace y qué protege |
|---|---|
| `create_player(nombre, color, look)` | Crea el personaje. El nombre es único (sin distinguir mayúsculas) y solo admite letras, números y espacios. La apariencia pasa por `clean_look()`, que solo conserva claves conocidas con valores en rango. |
| `set_look(look)` | Cambia la apariencia (gratis, desde la Mochila), con la misma validación. |
| `buy_cosmetic(id)` | Compra en la tienda de ropa: precio del catálogo `cosmetics`, oro descontado en el servidor, no se compra dos veces y no se le vende a los buscados. |
| `send_chat(texto)` | Chat local: hasta 120 caracteres, 1 mensaje por segundo y 20 por minuto; el servidor firma quién lo envía. |
| `my_game()` | Devuelve la partida guardada. Al entrar, la copia del servidor siempre manda. |
| `save_game(datos, base_oro, base_banco)` | El oro y el banco se aplican como **diferencia** desde la última base recibida, así un robo hecho en el servidor nunca se pisa. El oro crece como mucho `(4 + nivel)` por segundo desde el último guardado (con un tope), y el nivel sube como mucho uno cada 20 s. No se puede sacar del banco más de lo que hay. Atributos, talentos, equipo, vida o energía imposibles rechazan el guardado, y el cliente recarga la copia del servidor. La infamia baja como mucho 1 por minuto. |
| `rob_player(víctima)` | El robo se resuelve en el servidor: 30 s entre robos, a 3 casillas como máximo (según la posición guardada), la víctima queda protegida 2 minutos y la probabilidad la tira el servidor. La víctima se entera en su siguiente guardado. |
| `reset_game()` | Reinicia la partida del propio jugador. |

- **RLS** activado en todas las tablas. Los jugadores solo pueden leer `user_id, name, color, lv` de los demás; el oro y la partida ajena no se ven. `robberies` no tiene políticas a propósito: solo la tocan las funciones.
- **Realtime** usa el canal privado `pueblo`, al que solo entran usuarios logueados. La presencia lleva solo la posición; nombre, color y nivel se leen de la tabla, no de lo que manda cada cliente.
- Todo texto de otros jugadores se escapa (`esc()`) antes de mostrarse.

**Límites conocidos:** el combate y el botín se siguen calculando en el navegador. Los topes de arriba acotan cuánto puede ganar un tramposo, pero no lo impiden del todo; la protección completa pide mover el combate al servidor. La posición que se ve en tiempo real tampoco está verificada: es solo visual, y el robo usa la posición guardada en el servidor.

**Controles:** toca el mapa para caminar; toca un enemigo, cofre, caña, puerta o persona para ir hasta allí y usarlo. Arrastra para mover la cámara. Con un toque, **Centrar** vuelve al personaje; con dos toques, la cámara lo sigue. Los botones de abajo giran la vista y hacen zoom.

## La idea

| Pilar | Qué es hoy | Hacia dónde va |
|---|---|---|
| **Explorar** | Mapa de 48×48: pueblo, cañaveral, río, costa, monte rocoso y la boca de una cueva. Ciclo de día y noche (4 min); de noche salen más enemigos. | Cueva con mazmorras por pisos, zonas que se desbloquean por nivel y eventos de clima. |
| **Pelear** | Combate por turnos con aliento, postura rompible, estados (sangrado, veneno, aturdido…), enemigos que anuncian su intención y grupos de hasta 3. | Jefes con patrones, duelos JcJ en vivo eligiendo a la vez y peleas en grupo. |
| **Progresar** | 50 niveles, 9 atributos con rendimiento decreciente, talentos cada 5 niveles (1 de 3), habilidades, oficios y equipo con rareza. | Builds con nombre propio, *crafting* con lo que recolectas y equipo cosmético aparte del de stats. |
| **Convivir** | Jugadores simulados a los que puedes saludar o robar. Robar sube tu **infamia**, y con 3 o más el mercado te cierra la puerta. | Servidor real con presencia, chat, amistades, grupos y una economía compartida. |
| **El pueblo** | Mercado, Banco (seguro ante robos), Taberna (descanso y encargos), casas con interior y misiones en cadena con 3 vecinos. | Casas propias, negocios de jugadores y un pueblo que cambia según lo que hace la comunidad. |

## Ideas para enganchar (estilo mundo social)

Los mundos sociales retienen sobre todo por **identidad**, **pertenencia** y **algo que hacer cada día**. Estas ideas encajan con lo que ya existe:

### Identidad: tu personaje y tu casa
- ✅ **Moda cosmética** (tienda de ropa en el Mercado, compras validadas en el servidor) separada del equipo: sombreros, guayaberas, pañuelos, bastones. El atuendo se ve sobre el `persona()` que ya existe, así que es lo primero que ven los demás.
- **Tu casa en el pueblo**: los interiores ya están; falta que el jugador compre una, la decore con muebles (ya hay 15 tipos) y abra la puerta a las visitas.
- **Títulos y marcas visibles** sobre el nombre (ya hay títulos por enemigos derrotados): "Leyenda del Mogote", "Rey de la Taberna", "Buscado".
- ✅ **Gestos** (saludar, bailar, reír, aplaudir, sentarse, corazón) que ven todos. Ideas iniciales: saludar, bailar son, jugar dominó, brindar.

### Pertenencia: gente con quien estar
- **Peñas** (clanes) con su local en el pueblo, cofre común y misiones de grupo.
- **Lugares de reunión con algo que hacer**: dominó en la plaza, apuestas de gallos (sin dinero real), una pista de baile en la Taberna los fines de semana.
- ✅ **Chat de proximidad**: burbujas sobre la cabeza de los que están cerca. Rápido de leer y crea encuentros casuales.
- **Infamia como juego social**: los "buscados" aparecen en un cartel en la plaza, y cualquiera puede cobrar la recompensa en un duelo. Así robar es divertido y también arriesgado.

### Rutina: razones para volver
- **Energía que se recarga sola** (ya existe: 1 cada 30 s): hay que equilibrarla para que una sesión corta rinda.
- ✅ **Recompensa diaria y racha** (`recompensa.js`): ciclo de 7 premios (café, monedas, descanso, botín raro) y un cofre épico al séptimo día. Faltar **un** día no rompe la racha; faltar más la reinicia, pero nunca quita lo ganado. Se cobra al entrar o desde la Mochila.
- **Encargos diarios** de los vecinos, con rotación, encima de las cadenas actuales.
- **Eventos con fecha**: carnaval (cosméticos limitados), zafra (doble caña), noche de güijes (jefe en el río).
- **Temporadas** con un pase gratuito de recompensas cosméticas.

### Economía entre jugadores
- **Tienda de jugador** en el mercado: vender lo que recolectas y lo que fabricas.
- **Intercambio directo** con confirmación doble para evitar estafas.
- **Objetos raros limitados** que solo salen en eventos: crean coleccionismo y conversación.

### Para cuidar desde el principio
- Las mecánicas de rutina deben **premiar volver**, no **castigar faltar**: una racha perdida no debe borrar el progreso.
- Nada de cajas de botín con dinero real si el público incluye menores.
- Robar y hacer JcJ siempre con una opción para quien no quiere participar (zonas seguras, banco).

## Estructura del código

Cada archivo tiene un responsable y un comentario de cabecera con sus puntos de entrada.

| Archivo | Responsable | Contenido |
|---|---|---|
| `nucleo.js` | compartido | Estado del jugador (`g`), guardado, energía, HUD y ventanas. Avisar antes de tocarlo. |
| `mundo.js` | Persona 1 | Mapa, dibujo isométrico, cámara, caminar (A*), interiores, NPC, misiones en cadena, día y noche. |
| `combate.js` | Persona 2 | Enemigos, combate por turnos, botín, progresión, edificios. |
| `red.js` | Persona 3 | Menú de jugadores reales: saludar y robar. |
| `nube.js` | compartido | Pantalla de entrada y cuentas (correo con verificación), guardado en el servidor y jugadores en tiempo real. |
| `assets/fonts/` | — | Abril Fatface (título), servida desde el propio proyecto. |
| `recompensa.js` | compartido | Recompensa diaria y racha (`g.dr`). |

Al publicar cambios, sube el `?v=` de los `<script>` en `index.html` para que los navegadores no usen la versión vieja en caché.

## Próximos pasos técnicos

1. **Combate en el servidor** (Edge Function o funciones SQL), para que el botín y la XP dejen de calcularse en el cliente.
2. **CAPTCHA** en el registro (Supabase admite hCaptcha y Turnstile), contra cuentas automáticas.
3. **Rendimiento en móvil**: pintar el suelo estático en un canvas aparte y solo redibujar lo que se mueve.
