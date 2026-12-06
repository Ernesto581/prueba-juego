# Villa medieval (prototipo)

Prototipo en **pixel art 2D con Phaser 3** para probar una ambientación medieval. Vive aparte del juego principal: se abre en `/medieval/`.

## Qué tiene

- **Villa generada** con semilla fija: castillo amurallado con torre del homenaje, plaza con pozo, taberna, herrería, casas con entramado de madera y techos de teja o paja, río con puente, campos de trigo vallados y bosque.
- **Personajes y diálogos**: guardias, herrero, aldeana, monje y mercader. Algunos pasean.
- **Combate sencillo**: limos verdes y rojos en el bosque del este y del sur. Espada con golpe y retroceso, monedas al vencerlos, y los limos reaparecen solos.
- **Día y noche** (ciclo de 3 minutos): de noche las antorchas y las ventanas iluminan, y los limos se mueven más rápido.
- **Controles**: WASD o flechas para andar, Espacio o J para la espada, E para hablar. En el celular: tocar para caminar o hablar, y el botón **Atacar**.

## Cómo está hecho el arte

Todo el pixel art se **dibuja con código al arrancar** (`arte.js`): tiles de 16×16, 6 tipos de personaje con 4 direcciones y animación de caminar, limos, efectos y corazones. No hay imágenes externas ni licencias que cumplir. Para cambiar a arte dibujado a mano, se reemplazan estas funciones por hojas de sprites PNG con el mismo orden de cuadros.

| Archivo | Contenido |
|---|---|
| `arte.js` | Paleta, tiles (`T`), cuáles son sólidos (`SOLIDOS`), personajes, limos, efectos. |
| `mapa.js` | Generación de la villa en tres capas: suelo, sólido y copas de árboles. |
| `escena.js` | Escena de Phaser: jugador, NPC, combate, noche, HUD y controles. |

Phaser se carga desde un CDN con la versión fija (`3.80.1`).
