# Mogote

RPG social isométrico para el navegador (móvil primero), ambientado en un pueblo cubano. Exploras el monte, peleas por turnos contra criaturas del folclor, haces misiones para la gente del pueblo y convives con otros jugadores, que pueden ser tus aliados o robarte la bolsa.

> Estado: **prototipo jugable**. Los demás jugadores todavía son simulados y todo se guarda en `localStorage`.

## Cómo jugarlo

Es HTML + JavaScript puro, sin dependencias ni build. Sirve la carpeta con cualquier servidor estático:

```bash
python -m http.server 8000
# abre http://localhost:8000
```

Abrir `index.html` con doble clic también funciona, pero algunos navegadores limitan `localStorage` en `file://`.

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
- **Moda cosmética** separada del equipo: sombreros, guayaberas, pañuelos, bastones. El atuendo se ve sobre el `persona()` que ya existe, así que es lo primero que ven los demás.
- **Tu casa en el pueblo**: los interiores ya están; falta que el jugador compre una, la decore con muebles (ya hay 15 tipos) y abra la puerta a las visitas.
- **Títulos y marcas visibles** sobre el nombre (ya hay títulos por enemigos derrotados): "Leyenda del Mogote", "Rey de la Taberna", "Buscado".
- **Emotes** baratos de hacer: saludar, bailar son, jugar dominó, brindar.

### Pertenencia: gente con quien estar
- **Peñas** (clanes) con su local en el pueblo, cofre común y misiones de grupo.
- **Lugares de reunión con algo que hacer**: dominó en la plaza, apuestas de gallos (sin dinero real), una pista de baile en la Taberna los fines de semana.
- **Chat de proximidad**: burbujas sobre la cabeza de los que están cerca. Rápido de leer y crea encuentros casuales.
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
| `red.js` | Persona 3 | Jugadores (hoy simulados), robo e infamia. Aquí entra el servidor. |
| `recompensa.js` | compartido | Recompensa diaria y racha (`g.dr`). |

Al publicar cambios, sube el `?v=` de los `<script>` en `index.html` para que los navegadores no usen la versión vieja en caché.

## Próximos pasos técnicos

1. **Servidor**: presencia y posición de jugadores en tiempo real, para reemplazar `PL` en `red.js`. Supabase (Postgres + Realtime + Auth) encaja bien.
2. **Guardado en la nube** de `g`, con `localStorage` como caché sin conexión.
3. **Validar en el servidor** el oro, el botín y los robos, porque hoy todo se calcula en el cliente.
4. **Rendimiento en móvil**: pintar el suelo estático en un canvas aparte y solo redibujar lo que se mueve.
