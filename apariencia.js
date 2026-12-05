/* APARIENCIA: creador de personaje (al empezar) y cambio de look desde la Mochila.
   El look son indices de las paletas LOOK (mundo.js); el servidor los valida con clean_look().
   Puntos de entrada: htmlCreador() (pinta el editor), lookEdit (lo elegido), animarPrevia(), editarLook(). */

var lookEdit=null;
var FILAS=[['piel','Piel','color'],['pelo','Pelo','lista'],['cpelo','Color de pelo','color'],['camisa','Camisa','color'],['pantalon','Pantalón','color'],['sombrero','Cabeza','lista']];
function lookAzar(){var o={};for(var k in LOOK_MAX)o[k]=Math.floor(Math.random()*(LOOK_MAX[k]+1));return o}
function htmlCreador(){if(!lookEdit)lookEdit=lookAzar();
 var filas=FILAS.map(function(f){var k=f[0],v=lookEdit[k];
  if(f[2]=='color')return'<div class=fila><span class=etq>'+f[1]+'</span><div class=muestras role=radiogroup aria-label="'+f[1]+'">'+
   LOOK[k].map(function(c,i){return'<button type=button role=radio aria-checked='+(i==v)+' aria-label="'+f[1]+' '+(i+1)+'" style="--c:'+c+'" onclick="elegir(\''+k+'\','+i+')"></button>'}).join('')+'</div></div>';
  return'<div class=fila><span class=etq>'+f[1]+'</span><div class=selector><button type=button aria-label="'+f[1]+' anterior" onclick="elegir(\''+k+'\','+((v+LOOK_MAX[k])%(LOOK_MAX[k]+1))+')">‹</button><span>'+LOOK[k][v]+'</span><button type=button aria-label="'+f[1]+' siguiente" onclick="elegir(\''+k+'\','+((v+1)%(LOOK_MAX[k]+1))+')">›</button></div></div>'}).join('');
 return'<div class=creador><div class=previa><canvas id=prev aria-label="Vista previa de tu personaje" role=img></canvas><button type=button class=dado onclick="lookEdit=lookAzar();refrescarCreador()">Al azar</button></div><div class=opciones id=opciones>'+filas+'</div></div>'}
function elegir(k,v){lookEdit[k]=v;refrescarCreador()}
/* only the option rows are rebuilt, so the name field keeps its text and focus */
function refrescarCreador(){var o=$('opciones');if(!o)return;var t=document.createElement('div');t.innerHTML=htmlCreador();o.replaceWith(t.querySelector('#opciones'))}
/* the preview borrows the world's drawing helpers by swapping the global context and zoom for one frame */
function animarPrevia(){var c=$('prev');if(!c)return;
 var d=Math.min(2,devicePixelRatio||1),w=c.clientWidth||120,h=c.clientHeight||150;
 if(c.width!=w*d){c.width=w*d;c.height=h*d}
 var k=c.getContext('2d'),cx0=cx,Z0=Z,t=performance.now();
 k.setTransform(d,0,0,d,0,0);k.clearRect(0,0,w,h);
 cx=k;Z=3;
 try{elip(w/2,h-16,30,9,'#0004');persona(w/2,h-16,LOOK.camisa[lookEdit.camisa],Math.sin(t/900)>0?t/160:0,null,lookEdit)}
 finally{cx=cx0;Z=Z0}
 requestAnimationFrame(animarPrevia)}
/* from the bag: change the look any time, for free */
function editarLook(){lookEdit=lookLimpio(g.look);
 show('<div id=auth class=enjuego><h2>Tu apariencia</h2>'+htmlCreador()+'<div class=g><button class=primario id=enviar onclick="guardarLook()">Guardar</button><button class=secundario onclick="bag()">Cancelar</button></div></div>');
 requestAnimationFrame(animarPrevia)}
function guardarLook(){ocupado('Guardando…');
 sb.rpc('set_look',{p_look:lookEdit}).then(function(r){if(r.error){say('No se pudo guardar tu apariencia.');return bag()}
  g.look=r.data.look||{};hide();say('Nueva apariencia guardada.')})}
