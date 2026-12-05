/* RECOMPENSA DIARIA Y RACHA. Un premio al dia, en un ciclo de 7.
   Perdonar es parte del diseno: saltarse UN dia no rompe la racha; saltarse mas la reinicia, pero nunca se pierde nada ya ganado.
   Estado en g.dr = {dn: dia de la ultima reclamacion (numero de dia local), s: racha actual, best: mejor racha}.
   Puntos de entrada: rdCheck() (ofrece el premio si toca), rdShow() (ventana), rdClaim() (cobra). Usa loot(), give(), say() y show(). */

var RD_GRACIA=2; /* dias de distancia que aun cuentan como racha seguida (2 = se perdona un dia) */
var RD=[
 {n:'Café',d:'Energía al máximo',f:function(){tickEn();g.en=10;return'Energía al máximo.'}},
 {n:'Monedas',d:'Un puñado de monedas',f:function(){return rdOro(1)}},
 {n:'Monedas',d:'Más monedas',f:function(){return rdOro(1.5)}},
 {n:'Descanso',d:'Vida y energía al máximo',f:function(){tickEn();g.en=10;g.hp=g.mhp;return'Vida y energía al máximo.'}},
 {n:'Bolsa',d:'Bolsa de monedas',f:function(){return rdOro(2)}},
 {n:'Botín raro',d:'Equipo raro o mejor',f:function(){return give(loot(g.lv,1))}},
 {n:'Cofre del 7.º día',d:'Equipo épico o mejor y muchas monedas',f:function(){return rdOro(3)+'<br>'+give(loot(g.lv,2))}}];
function rdOro(k){var n=Math.round((10+g.lv*5)*k);g.gold+=n;return'+'+n+' monedas.'}
function rdDia(t){var d=new Date(t||Date.now());return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}
function rd(){if(!g.dr)g.dr={dn:-1,s:0,best:0};return g.dr}
function rdPend(){return rdDia()>rd().dn}
/* racha que tendrias al reclamar hoy */
function rdNext(){var r=rd(),gap=rdDia()-r.dn;return r.dn<0||gap>RD_GRACIA?1:r.s+1}
function rdShow(m){var r=rd(),pend=rdPend(),s=pend?rdNext():r.s,cur=(s-1)%7,h='';
 RD.forEach(function(x,i){var hecho=i<cur||(!pend&&i==cur),hoy=pend&&i==cur;
  h+='<div style="padding:6px;border-radius:8px;text-align:center;border:1px solid '+(hoy?'#ffd34d':'#ffffff22')+';'+(hecho?'opacity:.45':'')+'"><b>Día '+(i+1)+'</b><div class=s>'+x.n+(hecho?' ✓':'')+'</div></div>'});
 var aviso=pend&&r.dn>=0&&s==1&&r.s>1?'<div class=s style="color:#ff8a7a">Tu racha de '+r.s+' días se reinició. Lo que ganaste sigue siendo tuyo.</div>':'';
 show('<h3>Recompensa diaria</h3><div class=s>Racha: <b>'+s+'</b> '+(s==1?'día':'días')+' · Mejor: '+Math.max(r.best,s)+'</div>'+aviso+
  (m?'<div style="color:#ffb02e;margin:6px 0">'+m+'</div>':'')+
  '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px">'+h+'</div>'+
  '<div class=s style="margin-top:8px">'+(pend?'Hoy: '+RD[cur].d+'.':'Vuelve mañana por el día '+(s%7+1)+'.')+' Si faltas un día no pasa nada; si faltas dos, la racha vuelve a empezar.</div>'+
  '<div class=g>'+(pend?'<button onclick="rdClaim()">Reclamar</button>':'')+'<button onclick="hide()">Cerrar</button></div>')}
function rdClaim(){if(!rdPend())return rdShow();var r=rd(),s=rdNext(),txt=RD[(s-1)%7].f();
 r.s=s;r.dn=rdDia();r.best=Math.max(r.best,s);save();hud();rdShow(txt)}
function rdCheck(){if(g&&!ov()&&!cb&&rdPend())rdShow()}
/* si el juego queda abierto al pasar la medianoche, ofrece el premio del dia nuevo */
setInterval(rdCheck,60000);
