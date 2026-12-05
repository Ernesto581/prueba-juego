/* JUGADORES Y CONSECUENCIAS (Persona 3). Jugadores del pueblo: reales (Supabase Realtime, ver nube.js) o simulados sin conexion.
   Puntos de entrada: PL (jugadores simulados), quien() (datos de un jugador por id), plm() (menu al tocar un jugador),
   saludar() y rob() (robo e infamia). Cada entidad 'pl' de E lleva id y p = {id n lv c gold sim}.
   La infamia vive en g.inf y baja sola en tickEn() (nucleo.js). */

var PL=[{id:'sim0',n:'Yoel',lv:4,c:'#e0584a',gold:120,x:6,y:7,sim:1},{id:'sim1',n:'Maykel',lv:7,c:'#4a8ae0',gold:340,x:9,y:7,sim:1},{id:'sim2',n:'Dayana',lv:3,c:'#c05ae0',gold:60,x:7,y:10,sim:1}];
function afuera(){return dentro?dentro.E:E}
function quien(id){var e=afuera().find(function(e){return e.k=='pl'&&e.id==id});return e&&e.p}
function plm(id){var p=quien(id);if(!p)return say('Ya no está aquí.');
 var a=JSON.stringify(String(id)).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
 show('<h3>'+esc(p.n)+' <span class=s>Nv '+p.lv+'</span></h3><div class=s>'+(p.sim?'Jugador simulado (sin conexión).':'Jugador conectado.')+'</div>Robar sube tu infamia. Con 3 o más, el mercado te cierra la puerta.<div class=g><button onclick="saludar('+a+')">Saludar</button><button onclick="hide();say(\'Aquí el duelo sería por turnos en vivo, ambos eligiendo a la vez.\')">Retar a duelo</button><button onclick="rob('+a+')">Intentar robar</button><button onclick="hide()">Cerrar</button></div>')}
function saludar(id){var p=quien(id);hide();if(!p)return;
 if(!p.sim&&window.enviar)enviar('saludo',{to:id});say('Saludas a '+p.n+'. ¡Quiubo, asere!')}
function rob(id){var p=quien(id);hide();if(!p)return;
 if(p.gold<1){say(p.n+' no lleva nada encima.');return}
 if(Math.random()<.45){var s=Math.min(p.gold,Math.max(5,Math.floor(p.gold*.1)));p.gold-=s;g.gold+=s;g.inf+=2;
  /* a real victim applies the loss on their own client (see nube.js) */
  if(!p.sim&&window.enviar)enviar('robo',{to:id,s:s});
  say('Le robas '+s+' monedas a '+p.n+'. Tu infamia sube.')}
 else{var l=Math.min(g.gold,5);g.gold-=l;g.inf+=1;
  if(!p.sim&&window.enviar)enviar('pillado',{to:id});
  say('Te pillan. Pierdes '+l+' monedas y ganas infamia.')}
 save();hud()}
/* simulated players wander; short interval with a per-player chance so they do not all step together */
setInterval(function(){E.forEach(function(e){if(e.k!='pl'||!e.p.sim||Math.random()>.3)return;
 var d=[[1,0],[-1,0],[0,1],[0,-1]][Math.floor(Math.random()*4)],x=e.x+d[0],y=e.y+d[1];
 if(x>0&&x<13&&y>0&&y<14&&(T(x,y)==0||T(x,y)==1)&&!at(x,y)&&!(x==g.x&&y==g.y)&&!(mv&&mv.tx==x&&mv.ty==y)){e.x=x;e.y=y}})},600);
