/* NUBE (Supabase). Login anonimo, guardado en la nube y jugadores reales en el pueblo con Realtime.
   Sin conexion (o si Supabase no responde) el juego sigue igual: guarda en localStorage y muestra jugadores simulados.
   Tabla: public.saves (user_id, name, data jsonb, updated_at), con RLS: cada quien lee y escribe solo su fila.
   Canal 'pueblo': presence = {n lv c x y gold in} de cada jugador; broadcast = saludo, robo, pillado.
   Puntos de entrada: nubeIni() (desde index.html), nubeGuardar() (lo llama save()), enviar(evento, datos).
   OJO: hoy el cliente es la autoridad (oro, robos). Antes de abrirlo al publico hay que validar en el servidor. */

var SB_URL='https://axgkwkrqegtbzqzkjnhy.supabase.co',SB_KEY='sb_publishable_mRp_lIkNP2DrUvWZU-2tyQ_2geJ5sFD';
var sb=null,yoId=null,canal=null,online=false,tNube=0,ultimoTrack='';

function nubeIni(){
 if(!window.supabase||!supabase.createClient)return console.warn('Supabase no cargó: juego sin conexión.');
 sb=supabase.createClient(SB_URL,SB_KEY);
 sb.auth.getSession().then(function(r){return r.data.session?r:sb.auth.signInAnonymously()})
 .then(function(r){
  if(r.error)throw r.error;
  yoId=r.data.session.user.id;
  return cargarNube()})
 .then(unirse)
 .catch(function(err){console.warn('Sin conexión a Supabase:',err&&err.message||err)})}

/* the newest copy wins (g.ts is set by save()) */
function cargarNube(){
 return sb.from('saves').select('data').eq('user_id',yoId).maybeSingle().then(function(r){
  if(r.error)throw r.error;
  var nube=r.data&&r.data.data;
  if(nube&&(nube.ts||0)>(g.ts||0)){
   g=completar(nube);
   if(!dentro&&!ok(g.x,g.y)){g.x=7;g.y=7}
   try{localStorage.setItem('mogote1',JSON.stringify(g))}catch(e){}
   hud();say('Partida recuperada de la nube.')}
  else subir()})}
function subir(){if(!sb||!yoId)return;
 sb.from('saves').upsert({user_id:yoId,name:limpioNombre(g.name)||'Guajiro',data:g}).then(function(r){if(r.error)console.warn('No se pudo guardar en la nube:',r.error.message)})}
/* save() runs on every step of a path, so uploads are debounced */
function nubeGuardar(){if(!yoId)return;clearTimeout(tNube);tNube=setTimeout(subir,1500)}

function unirse(){
 canal=sb.channel('pueblo',{config:{presence:{key:yoId},broadcast:{self:false}}});
 canal.on('presence',{event:'sync'},sincronizar)
 .on('broadcast',{event:'saludo'},function(m){var p=m.payload;if(p.to!=yoId)return;say((limpioNombre(p.de)||'Alguien')+' te saluda: ¡Quiubo, asere!')})
 .on('broadcast',{event:'robo'},function(m){var p=m.payload;if(p.to!=yoId)return;
  var n=Math.min(g.gold,Math.max(0,p.s|0));g.gold-=n;save();hud();say((limpioNombre(p.de)||'Alguien')+' te robó '+n+' monedas. Guarda tu oro en el Banco.')})
 .on('broadcast',{event:'pillado'},function(m){var p=m.payload;if(p.to!=yoId)return;say('Pillaste a '+(limpioNombre(p.de)||'alguien')+' intentando robarte.')})
 .subscribe(function(estado){
  if(estado=='SUBSCRIBED'){online=true;quitarSimulados();ultimoTrack='';reportar();hud()}
  else if(estado=='CLOSED'||estado=='CHANNEL_ERROR'||estado=='TIMED_OUT')online=false})}
function enviar(ev,datos){if(!canal||!online)return;datos.de=g.name;canal.send({type:'broadcast',event:ev,payload:datos})}

/* own position and look, only when something changed */
function reportar(){if(!canal||!online)return;
 var s={n:g.name,lv:g.lv,c:g.c,x:g.x,y:g.y,gold:g.gold,in:dentro?1:0},k=JSON.stringify(s);
 if(k!=ultimoTrack){ultimoTrack=k;canal.track(s)}}
setInterval(reportar,300);

function quitarSimulados(){var EX=afuera();for(var i=EX.length-1;i>=0;i--)if(EX[i].k=='pl'&&EX[i].p.sim)EX.splice(i,1)}
/* other players come from the network: validate every field before it reaches the map */
function sincronizar(){var st=canal.presenceState(),vistos={},EX=afuera();
 for(var id in st){if(id==yoId)continue;var m=st[id][0];
  if(!m||m.in||!(m.x>=0&&m.x<48&&m.y>=0&&m.y<48)||m.x%1||m.y%1)continue;
  vistos[id]=1;
  var p={id:id,n:limpioNombre(m.n)||'Jugador',lv:Math.max(1,Math.min(50,m.lv|0)),c:/^#[0-9a-f]{6}$/i.test(m.c)?m.c:'#888888',gold:Math.max(0,m.gold|0)},
   e=EX.find(function(e){return e.k=='pl'&&e.id==id});
  if(e){e.p=p;e.x=m.x;e.y=m.y}else EX.push({k:'pl',id:id,p:p,x:m.x,y:m.y,fx:m.x,fy:m.y})}
 for(var i=EX.length-1;i>=0;i--){var e=EX[i];if(e.k=='pl'&&!e.p.sim&&!vistos[e.id])EX.splice(i,1)}}
