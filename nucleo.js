/* NUCLEO (compartido por los 3). Estado del jugador (g), guardado, energia, menus y mensajes.
   Cambiar algo aqui afecta a todos: avisen en el grupo antes de tocarlo.
   Campos de g: hp mhp lv xp en t gold bank w a inf it x y seen. Si agregas uno nuevo, ponlo en newG().
   Campos que se crean solos al usarse: pr (combate.js), mis (mundo.js), dr (recompensa.js). */

var $=function(i){return document.getElementById(i)};
var g,tm=0;
var COLORES=['#e0584a','#4a8ae0','#c05ae0','#4f9a3a','#e8a040','#3ab0a0','#d05080','#8a6ad0'];
function nombreAzar(){return['Guajiro','Asere','Monte','Jutía','Palmiche','Bohío'][Math.random()*6|0]+(100+Math.random()*900|0)}
function newG(){return{hp:40,mhp:40,lv:1,xp:0,en:10,t:Date.now(),it:Date.now(),gold:0,bank:0,w:null,a:null,inf:0,x:7,y:7,seen:0,ts:0,
 name:nombreAzar(),c:COLORES[Math.random()*COLORES.length|0]}}
/* fills fields that older saves (local or cloud) do not have yet */
function completar(o){var d=newG();for(var k in d)if(o[k]===undefined)o[k]=d[k];return o}
/* the game lives on the server (nube.js): g starts as a placeholder until the player logs in */
function load(){g=newG()}
function save(){g.ts=Date.now();if(window.nubeGuardar)nubeGuardar()}
/* any text that comes from another player must go through esc() before it is put into innerHTML */
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function limpioNombre(s){s=String(s||'').replace(/[^\wáéíóúñÁÉÍÓÚÑü ]/g,'').trim().slice(0,16);return s.length>=2?s:null}
function reset(){reiniciarServidor()}
function ov(){return $('ov').style.display=='flex'}
function show(h){$('bx').innerHTML=h;$('ov').style.display='flex'}
function hide(){$('ov').style.display='none';cb=null;hud()}
function say(t){var m=$('msg').firstChild;m.textContent=t;m.style.display='inline-block';clearTimeout(tm);tm=setTimeout(function(){m.style.display='none'},3400)}
function tickEn(){var now=Date.now(),n=Math.floor((now-g.t)/30000);
 if(n>0){g.en=Math.min(10,g.en+n);g.t=g.en>=10?now:g.t+n*30000}
 g.inf=Math.max(0,g.inf-(now-g.it)/60000);g.it=now}
function useEn(n){tickEn();if(g.en<n){say('Te falta energía: necesitas '+n+'. Se recupera 1 cada 30 s, incluso con el juego cerrado.');return false}
 if(g.en>=10)g.t=Date.now();g.en-=n;save();return true}
function hud(){tickEn();var l='NESO'.charAt(rot);
 $('hud').innerHTML='<span class=p>Nv '+g.lv+'</span><span class=p>Vida '+g.hp+'/'+g.mhp+'</span><span class=p>Energía '+g.en+'/10</span><span class=p>Bolsa '+g.gold+'</span>'+(g.inf>=1?'<span class=p style="color:#ff8a7a">Infamia '+Math.floor(g.inf)+(g.inf>=3?' (buscado)':'')+'</span>':'')+'<span class=p>Vista '+l+'</span>'+
 /* connection status: green with the number of players in town, or still connecting */
 (online?'<span class=p style="color:#7fe0a8">● En línea · '+Math.max(1,conectados)+(conectados==1?' jugador':' jugadores')+'</span>':'<span class=p style="color:#ffb02e">● Conectando…</span>')}
setInterval(hud,1000);
function bag(){tickEn();show('<h3>'+esc(g.name)+' <span class=s>Nv '+g.lv+(online?' · en línea':' · conectando…')+'</span></h3><div class=s>XP '+g.xp+' / '+need()+'</div><div class=bar><i style="width:'+g.xp/need()*100+'%;background:#5fb8a0"></i></div>Arma: '+itx(g.w)+'<br>Armadura: '+itx(g.a)+'<br>Ataque '+pAtk()+' &middot; Defensa '+pDef()+'<br>Bolsa: '+g.gold+' monedas (si caes, pierdes la mitad)<br>Banco: '+g.bank+' (seguro)<br>Infamia: '+Math.floor(g.inf)+'<br>Racha diaria: '+rd().s+(rdPend()?' (¡premio listo!)':'')+'<div class=g><button onclick="atr()">Personaje</button><button onclick="rdShow()">Recompensa diaria</button><button onclick="editarLook()">Apariencia</button><button onclick="salirCuenta()">Cerrar sesión</button><button onclick="help()">Ayuda</button><button onclick="if(confirm(\'¿Borrar tu progreso?\'))reset()">Reiniciar</button><button onclick="hide()">Cerrar</button></div>')}
function help(){show('<h3>Cómo se juega</h3>Toca el mapa para caminar. Toca un enemigo, cofre, caña de azúcar o puerta para ir hasta allí y usarlo.<br><br>Con los botones de abajo giras la vista y haces zoom.<br><br>Cofres, caña y combates gastan energía. Caminar es gratis.<br><br>Guarda tus monedas en el Banco: si caes en combate pierdes la mitad de la bolsa.<br><br>Las demás personas del pueblo con nombre y nivel son jugadores reales. Puedes saludarlas o intentar robarles, pero robar sube tu infamia.<br><br>Entra cada día para cobrar tu recompensa diaria y alargar tu racha.<div class=g><button onclick="hide();rdCheck()">Entendido</button></div>')}
