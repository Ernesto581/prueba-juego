/* JUGADORES Y CONSECUENCIAS (Persona 3). Solo jugadores reales, conectados por Supabase (ver nube.js).
   Puntos de entrada: quien() (datos de un jugador por id), plm() (menu al tocar un jugador), saludar() y rob().
   Cada entidad 'pl' de E lleva id y p = {id n c lv}. El robo y la infamia los resuelve el servidor (rob_player). */

function afuera(){return dentro?dentro.E:E}
function quien(id){var e=afuera().find(function(e){return e.k=='pl'&&e.id==id});return e&&e.p}
function plm(id){var p=quien(id);if(!p)return say('Ya no está aquí.');
 var a=JSON.stringify(String(id)).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
 show('<h3>'+esc(p.n)+' <span class=s>Nv '+p.lv+'</span></h3>Robar sube tu infamia. Con 3 o más, el mercado te cierra la puerta.<div class=g><button onclick="saludar('+a+')">Saludar</button><button onclick="hide();say(\'Aquí el duelo sería por turnos en vivo, ambos eligiendo a la vez.\')">Retar a duelo</button><button onclick="rob('+a+')">Intentar robar</button><button onclick="hide()">Cerrar</button></div>')}
function saludar(id){var p=quien(id);hide();if(!p)return;saludarA(id);say('Saludas a '+p.n+'. ¡Quiubo, asere!')}
function rob(id){hide();if(!quien(id))return say('Ya no está aquí.');robarA(id)}
