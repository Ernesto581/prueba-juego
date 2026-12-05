/* JUGADORES Y CONSECUENCIAS (Persona 3). Hoy los jugadores son simulados (PL). Aqui va el futuro servidor.
   Puntos de entrada: PL (lista de jugadores), plm() (menu al tocar un jugador), rob() (robo e infamia),
   y el intervalo que los hace caminar por el pueblo. La infamia vive en g.inf y baja sola en tickEn() (nucleo.js). */

var PL=[{n:'Yoel',lv:4,c:'#e0584a',gold:120,x:6,y:7},{n:'Maykel',lv:7,c:'#4a8ae0',gold:340,x:9,y:7},{n:'Dayana',lv:3,c:'#c05ae0',gold:60,x:7,y:10}];
function plm(i){var p=PL[i];show('<h3>'+p.n+' <span class=s>Nv '+p.lv+'</span></h3><div class=s>Jugador simulado. En el juego real sería una persona conectada.</div>Robar sube tu infamia. Con 3 o más, el mercado te cierra la puerta.<div class=g><button onclick="hide();say(\'¡Quiubo, asere!\')">Saludar</button><button onclick="hide();say(\'Aquí el duelo sería por turnos en vivo, ambos eligiendo a la vez.\')">Retar a duelo</button><button onclick="rob('+i+')">Intentar robar</button><button onclick="hide()">Cerrar</button></div>')}
function rob(i){var p=PL[i];hide();
 if(p.gold<1){say(p.n+' no lleva nada encima.');return}
 if(Math.random()<.45){var s=Math.min(p.gold,Math.max(5,Math.floor(p.gold*.1)));p.gold-=s;g.gold+=s;g.inf+=2;say('Le robas '+s+' monedas. Tu infamia sube.')}
 else{var l=Math.min(g.gold,5);g.gold-=l;g.inf+=1;say('Te pillan. Pierdes '+l+' monedas y ganas infamia.')}
 save();hud()}
/* short interval with a per-player chance, so simulated players do not all step together */
setInterval(function(){E.forEach(function(e){if(e.k!='pl'||Math.random()>.3)return;
 var d=[[1,0],[-1,0],[0,1],[0,-1]][Math.floor(Math.random()*4)],x=e.x+d[0],y=e.y+d[1];
 if(x>0&&x<13&&y>0&&y<14&&(T(x,y)==0||T(x,y)==1)&&!at(x,y)&&!(x==g.x&&y==g.y)&&!(mv&&mv.tx==x&&mv.ty==y)){e.x=x;e.y=y}})},600);
