/* NUCLEO (compartido por los 3). Estado del jugador (g), guardado, energia, menus y mensajes.
   Cambiar algo aqui afecta a todos: avisen en el grupo antes de tocarlo.
   Campos de g: hp mhp lv xp en t gold bank w a inf it x y seen. Si agregas uno nuevo, ponlo en newG().
   Campos que se crean solos al usarse: pr (combate.js), mis (mundo.js), dr (recompensa.js). */

var $=function(i){return document.getElementById(i)};
var g,tm=0;
function newG(){return{hp:40,mhp:40,lv:1,xp:0,en:10,t:Date.now(),it:Date.now(),gold:0,bank:0,w:null,a:null,inf:0,x:7,y:7,seen:0}}
function load(){try{g=JSON.parse(localStorage.getItem('mogote1'))}catch(e){}if(!g)g=newG()}
function save(){try{localStorage.setItem('mogote1',JSON.stringify(g))}catch(e){}}
function reset(){try{localStorage.removeItem('mogote1')}catch(e){}location.reload()}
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
 $('hud').innerHTML='<span class=p>Nv '+g.lv+'</span><span class=p>Vida '+g.hp+'/'+g.mhp+'</span><span class=p>Energía '+g.en+'/10</span><span class=p>Bolsa '+g.gold+'</span>'+(g.inf>=1?'<span class=p style="color:#ff8a7a">Infamia '+Math.floor(g.inf)+(g.inf>=3?' (buscado)':'')+'</span>':'')+'<span class=p>Vista '+l+'</span>'}
setInterval(hud,1000);
function bag(){tickEn();show('<h3>Nivel '+g.lv+'</h3><div class=s>XP '+g.xp+' / '+need()+'</div><div class=bar><i style="width:'+g.xp/need()*100+'%;background:#5fb8a0"></i></div>Arma: '+itx(g.w)+'<br>Armadura: '+itx(g.a)+'<br>Ataque '+pAtk()+' &middot; Defensa '+pDef()+'<br>Bolsa: '+g.gold+' monedas (si caes, pierdes la mitad)<br>Banco: '+g.bank+' (seguro)<br>Infamia: '+Math.floor(g.inf)+'<br>Racha diaria: '+rd().s+(rdPend()?' (¡premio listo!)':'')+'<div class=g><button onclick="atr()">Personaje</button><button onclick="rdShow()">Recompensa diaria</button><button onclick="help()">Ayuda</button><button onclick="if(confirm(\'¿Borrar tu progreso?\'))reset()">Reiniciar</button><button onclick="hide()">Cerrar</button></div>')}
function help(){show('<h3>Cómo se juega</h3>Toca el mapa para caminar. Toca un enemigo, cofre, caña de azúcar o puerta para ir hasta allí y usarlo.<br><br>Con los botones de abajo giras la vista y haces zoom.<br><br>Cofres, caña y combates gastan energía. Caminar es gratis.<br><br>Guarda tus monedas en el Banco: si caes en combate pierdes la mitad de la bolsa.<br><br>Los jugadores del pueblo son simulados. Prueba a robarles y verás qué pasa con tu infamia.<br><br>Entra cada día para cobrar tu recompensa diaria y alargar tu racha.<div class=g><button onclick="hide();rdCheck()">Entendido</button></div>')}
