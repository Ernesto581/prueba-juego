/* APARIENCIA: creador de personaje (al empezar) y cambio de look desde la Mochila.
   El look son indices de las paletas LOOK (mundo.js); el servidor los valida con clean_look().
   Puntos de entrada: htmlCreador() (pinta el editor), lookEdit (lo elegido), animarPrevia(), editarLook(). */

var lookEdit=null;
var FILAS=[['piel','Piel','color'],['pelo','Pelo','lista'],['cpelo','Color de pelo','color'],['camisa','Camisa','color'],['pantalon','Pantalón','color'],['sombrero','Cabeza','lista'],['accesorio','Accesorio','lista']];
/* list selectors only cycle through pieces the player owns (free ones plus purchases) */
function opcionesDe(k){var r=[];for(var i=0;i<=LOOK_MAX[k];i++)if(tienePieza(k,i,g.items))r.push(i);return r}
function vecino(k,v,d){var o=opcionesDe(k),i=o.indexOf(v);if(i<0)return o[0];return o[(i+d+o.length)%o.length]}
function lookAzar(){var o={};for(var k in LOOK_MAX){var op=opcionesDe(k);o[k]=k=='accesorio'?0:op[Math.floor(Math.random()*op.length)]}return o}
function htmlCreador(){if(!lookEdit)lookEdit=lookAzar();
 var filas=FILAS.map(function(f){var k=f[0],v=lookEdit[k];
  if(f[2]=='color')return'<div class=fila><span class=etq>'+f[1]+'</span><div class=muestras role=radiogroup aria-label="'+f[1]+'">'+
   LOOK[k].map(function(c,i){return'<button type=button role=radio aria-checked='+(i==v)+' aria-label="'+f[1]+' '+(i+1)+'" style="--c:'+c+'" onclick="elegir(\''+k+'\','+i+')"></button>'}).join('')+'</div></div>';
  if(opcionesDe(k).length<2&&k=='accesorio')return'<div class=fila><span class=etq>'+f[1]+'</span><div class=ayuda>Cómpralos en el Mercado del pueblo.</div></div>';
  return'<div class=fila><span class=etq>'+f[1]+'</span><div class=selector><button type=button aria-label="'+f[1]+' anterior" onclick="elegir(\''+k+'\','+vecino(k,v,-1)+')">‹</button><span>'+LOOK[k][v]+'</span><button type=button aria-label="'+f[1]+' siguiente" onclick="elegir(\''+k+'\','+vecino(k,v,1)+')">›</button></div></div>'}).join('');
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
/* ---------- TIENDA DE ROPA (Mercado) ----------
   Prices come from public.cosmetics; buy_cosmetic() checks gold on the server and takes it from the server copy,
   so the local base moves with it (same as a robbery) */
var catalogo=null;
function tiendaRopa(m){
 if(!catalogo)return sb.from('cosmetics').select('id,slot,idx,name,price').order('price').then(function(r){
  if(r.error)return show('<h3>Ropa y accesorios</h3>No se pudo cargar la tienda.<div class=g><button onclick="bld(\'Mercado\')">Volver</button></div>');
  catalogo=r.data;tiendaRopa(m)});
 var h=catalogo.map(function(c){var mio=(g.items||[]).indexOf(c.id)>=0;
  return'<div class=articulo><div><b>'+esc(c.name)+'</b><div class=s>'+(c.slot=='sombrero'?'Para la cabeza':'Accesorio')+'</div></div>'+
   (mio?'<span class=tuyo>Es tuyo</span>':'<button onclick="comprarRopa(\''+c.id+'\')">'+c.price+' monedas</button>')+'</div>'}).join('');
 show('<h3>Ropa y accesorios</h3><div class=s>Bolsa: '+g.gold+' monedas. Lo que compres aparece en Mochila → Apariencia.</div>'+(m?'<div style="color:#ffb02e;margin:6px 0">'+m+'</div>':'')+
  '<div class=tienda>'+h+'</div><div class=g><button onclick="editarLook()">Probármelo</button><button onclick="bld(\'Mercado\')">Volver</button></div>')}
function comprarRopa(id){
 subir().then(function(){return sb.rpc('buy_cosmetic',{p_item:id})}).then(function(r){
  if(r.error)return tiendaRopa('No se pudo comprar. Inténtalo de nuevo.');
  var d=r.data;
  if(d.error)return tiendaRopa({poor:'No te alcanza: cuesta '+d.price+' monedas y en la bolsa tienes '+g.gold+'.',owned:'Ya lo tienes.',wanted:'Doña Rosa no le vende a los buscados.',unknown:'Ese artículo ya no está.'}[d.error]||'No se pudo comprar.');
  g.gold-=d.price;baseGold-=d.price;g.items=(g.items||[]).concat([d.item]);hud();
  tiendaRopa('¡Comprado! Póntelo en Mochila → Apariencia.')})}
function guardarLook(){ocupado('Guardando…');
 sb.rpc('set_look',{p_look:lookEdit}).then(function(r){if(r.error){say('No se pudo guardar tu apariencia.');return bag()}
  g.look=r.data.look||{};hide();say('Nueva apariencia guardada.')})}
