/* NUBE (Supabase). Cuentas, partida en el servidor y jugadores reales en el pueblo.
   El servidor manda: el cliente nunca escribe tablas. Solo llama funciones que validan todo:
     my_game()            -> partida guardada del jugador
     create_player(n, c)  -> crea el personaje (nombre unico)
     save_game(d, bg, bb) -> guarda; oro y banco van como diferencia desde la ultima base recibida, con topes por tiempo
     rob_player(id)       -> robo resuelto en el servidor (cooldown, distancia, proteccion de la victima)
     reset_game()         -> reinicia la partida
   Realtime: canal privado 'pueblo' (solo usuarios logueados). Presence lleva solo {x y in}; nombre, color y nivel se leen de la tabla.
   Puntos de entrada: nubeIni() (index.html), nubeGuardar() (lo llama save()), robarA(id), saludarA(id). */

var SB_URL='https://axgkwkrqegtbzqzkjnhy.supabase.co',SB_KEY='sb_publishable_mRp_lIkNP2DrUvWZU-2tyQ_2geJ5sFD';
var sb=null,yoId=null,canal=null,online=false,listo=false,baseGold=0,baseBank=0,enVuelo=null,pendiente=false,tNube=0,ultimoTrack='',perfiles={};
function aqui(){return location.origin+location.pathname}

/* ---------- CUENTA ---------- */
function nubeIni(){
 if(!window.supabase||!supabase.createClient)return pantalla('<h3>Sin conexión</h3>No se pudo conectar con el servidor. Revisa tu internet.<div class=g><button onclick="location.reload()">Reintentar</button></div>');
 sb=supabase.createClient(SB_URL,SB_KEY);
 sb.auth.onAuthStateChange(function(ev,s){
  if(ev=='PASSWORD_RECOVERY')return setTimeout(nuevaClave,0);
  if(ev=='SIGNED_OUT')return location.reload();
  /* auth callbacks must not await other supabase calls directly */
  if(s&&!yoId)setTimeout(function(){entrarCon(s)},0);
  else if(!s&&ev=='INITIAL_SESSION')pantallaLogin()})}
function pantalla(h){show('<div id=auth>'+h+'</div>')}
function campo(id,tipo,ph,ac){return'<input id='+id+' type='+tipo+' placeholder="'+ph+'" autocomplete='+ac+'>'}
function pantallaLogin(m,crear){
 pantalla('<h3>Mogote</h3><div class=s>'+(crear?'Crea tu cuenta para guardar tu progreso y jugar con otros.':'Entra con tu cuenta para jugar.')+'</div>'+
  (m?'<div class=aviso>'+m+'</div>':'')+
  '<button class=google onclick="conGoogle()">Continuar con Google</button>'+
  '<div class=s style="text-align:center;margin:6px 0">o con tu correo</div>'+
  campo('em','email','Correo','email')+campo('pw','password','Contraseña (mínimo 8)',crear?'new-password':'current-password')+
  (crear?campo('pw2','password','Repite la contraseña','new-password'):'')+
  '<div class=g><button onclick="'+(crear?'registrar()':'entrar()')+'">'+(crear?'Crear cuenta':'Entrar')+'</button><button onclick="pantallaLogin(null,'+!crear+')">'+(crear?'Ya tengo cuenta':'Crear cuenta')+'</button></div>'+
  (crear?'':'<button class=link onclick="olvide()">Olvidé mi contraseña</button>'))}
function val(id){var e=$(id);return e?e.value.trim():''}
function conGoogle(){sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:aqui()}}).then(function(r){if(r.error)pantallaLogin(errorTxt(r.error))})}
function registrar(){var em=val('em'),pw=$('pw').value,pw2=$('pw2').value;
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em))return pantallaLogin('Escribe un correo válido.',true);
 if(pw.length<8)return pantallaLogin('La contraseña necesita al menos 8 caracteres.',true);
 if(pw!=pw2)return pantallaLogin('Las contraseñas no coinciden.',true);
 sb.auth.signUp({email:em,password:pw,options:{emailRedirectTo:aqui()}}).then(function(r){
  if(r.error)return pantallaLogin(errorTxt(r.error),true);
  /* with email confirmation on, there is no session until the link is opened */
  if(!r.data.session)verifica(em)})}
var correoPendiente='';
function verifica(em){correoPendiente=em;pantalla('<h3>Verifica tu correo</h3>Te enviamos un enlace a <b>'+esc(em)+'</b>. Ábrelo para activar tu cuenta y vuelve aquí.<div class=s style="margin-top:6px">¿No llegó? Mira en spam o pide otro.</div><div class=g><button onclick="reenviar()">Reenviar correo</button><button onclick="pantallaLogin()">Ya lo verifiqué</button></div>')}
function reenviar(){var em=correoPendiente;if(!em)return;sb.auth.resend({type:'signup',email:em,options:{emailRedirectTo:aqui()}}).then(function(r){say(r.error?errorTxt(r.error):'Correo reenviado.')})}
function entrar(){var em=val('em'),pw=$('pw').value;if(!em||!pw)return pantallaLogin('Escribe tu correo y contraseña.');
 sb.auth.signInWithPassword({email:em,password:pw}).then(function(r){
  if(r.error){if(/confirm/i.test(r.error.message))return verifica(em);pantallaLogin(errorTxt(r.error))}})}
function olvide(){var em=val('em');if(!em)return pantallaLogin('Escribe tu correo y vuelve a tocar "Olvidé mi contraseña".');
 sb.auth.resetPasswordForEmail(em,{redirectTo:aqui()}).then(function(r){pantallaLogin(r.error?errorTxt(r.error):'Si la cuenta existe, te enviamos un enlace para cambiar la contraseña.')})}
function nuevaClave(m){pantalla('<h3>Nueva contraseña</h3>'+(m?'<div class=aviso>'+m+'</div>':'')+campo('pw','password','Nueva contraseña (mínimo 8)','new-password')+'<div class=g><button onclick="guardarClave()">Guardar</button></div>')}
function guardarClave(){var pw=$('pw').value;if(pw.length<8)return nuevaClave('Mínimo 8 caracteres.');
 sb.auth.updateUser({password:pw}).then(function(r){if(r.error)return nuevaClave(errorTxt(r.error));say('Contraseña cambiada.');if(yoId&&listo)hide()})}
function salirCuenta(){sb.auth.signOut()}
function errorTxt(e){var m=(e&&e.message)||String(e);
 if(/Invalid login/i.test(m))return'Correo o contraseña incorrectos.';
 if(/already registered/i.test(m))return'Ya existe una cuenta con ese correo.';
 if(/provider is not enabled|Unsupported provider/i.test(m))return'El acceso con Google todavía no está activado.';
 if(/rate limit|too many/i.test(m))return'Demasiados intentos. Espera unos minutos.';
 if(/password/i.test(m))return'Contraseña no válida: usa al menos 8 caracteres.';
 if(/name_taken/.test(m))return'Ese nombre ya está en uso.';
 if(/invalid_name/.test(m))return'El nombre debe tener de 2 a 16 letras, números o espacios.';
 return'Error: '+esc(m)}

/* ---------- PARTIDA EN EL SERVIDOR ---------- */
function entrarCon(s){yoId=s.user.id;
 sb.rpc('my_game').then(function(r){if(r.error)throw r.error;if(r.data)return empezar(r.data);pantallaNombre()})
 .catch(function(e){pantalla('<h3>Error</h3>'+errorTxt(e)+'<div class=g><button onclick="location.reload()">Reintentar</button></div>')})}
function pantallaNombre(m){pantalla('<h3>Tu personaje</h3><div class=s>Así te verán los demás en el pueblo. Elige bien, es único.</div>'+(m?'<div class=aviso>'+m+'</div>':'')+campo('nm','text','Nombre (2 a 16)','nickname')+'<div class=g><button onclick="crearPj()">Empezar</button><button onclick="salirCuenta()">Salir</button></div>')}
function crearPj(){var n=limpioNombre(val('nm'));if(!n)return pantallaNombre('El nombre debe tener de 2 a 16 letras, números o espacios.');
 sb.rpc('create_player',{p_name:n,p_color:g.c}).then(function(r){if(r.error)return pantallaNombre(errorTxt(r.error));empezar(r.data)})}
/* the server copy is always the truth when entering */
function adoptar(d){var data=d.data||{};g=completar(Object.assign(newG(),data));
 g.name=d.name;g.c=d.color;g.lv=d.lv;g.gold=d.gold;g.bank=d.bank;baseGold=d.gold;baseBank=d.bank;
 if(!ok(g.x,g.y)){g.x=7;g.y=7}hpMax();g.hp=Math.min(g.hp,g.mhp)}
function empezar(d){adoptar(d);listo=true;hide();hud();unirse();
 if(!g.seen){g.seen=1;save();help()}else rdCheck()}
function nubeGuardar(){if(!listo)return;clearTimeout(tNube);tNube=setTimeout(subir,1500)}
/* one request in flight at a time; gold earned while it travels is kept on top of the new base */
function subir(){if(!listo)return Promise.resolve();if(enVuelo){pendiente=true;return enVuelo}
 var sg=g.gold,sbk=g.bank;
 enVuelo=sb.rpc('save_game',{p_data:JSON.parse(JSON.stringify(g)),p_base_gold:baseGold,p_base_bank:baseBank}).then(function(r){
  enVuelo=null;
  if(r.error){console.warn('No se pudo guardar:',r.error.message);return}
  var d=r.data;
  if(d.rejected){adoptar(d);hud();say('Tu partida tenía datos imposibles y se restauró desde el servidor.');return}
  var lg=g.gold-sg,lb=g.bank-sbk;baseGold=d.gold;baseBank=d.bank;
  g.gold=Math.max(0,d.gold+lg);g.bank=Math.max(0,d.bank+lb);g.inf=Math.max(g.inf,(d.data&&d.data.inf)||0);
  var av=(d.robberies||[]).map(function(x){return x.success?x.by+' te robó '+x.amount+' monedas. Guarda tu oro en el Banco.':'Pillaste a '+x.by+' intentando robarte.'});
  if(av.length)say(av.join(' '));
  hud();
  if(pendiente){pendiente=false;nubeGuardar()}});
 return enVuelo}
/* also brings robbery notices while standing still */
setInterval(function(){if(listo)subir()},30000);
function reiniciarServidor(){sb.rpc('reset_game').then(function(){location.reload()})}

/* ---------- JUGADORES EN EL PUEBLO ---------- */
function robarA(id){
 /* the server checks distance with the saved position, so save first */
 subir().then(function(){return sb.rpc('rob_player',{p_victim:id})}).then(function(r){
  if(r.error)return say('No se pudo: '+r.error.message);
  var d=r.data,p=quien(id),n=p?p.n:'Esa persona';
  if(d.error)return say({cooldown:'Espera un poco antes de volver a robar.',too_far:'Acércate más para robar.',protected:'A '+n+' le acaban de robar. Déjalo en paz un rato.',empty:n+' no lleva nada encima.',self:'No puedes robarte a ti mismo.',not_found:'Ya no está aquí.'}[d.error]||d.error);
  /* the server already applied this change, so the base moves with it */
  if(d.success){g.gold+=d.amount;baseGold+=d.amount;say('Le robas '+d.amount+' monedas a '+n+'. Tu infamia sube.')}
  else{g.gold=Math.max(0,g.gold-d.amount);baseGold=Math.max(0,baseGold-d.amount);say('Te pillan. Pierdes '+d.amount+' monedas y ganas infamia.')}
  g.inf=d.inf;save();hud()})}
function saludarA(id){if(canal&&online)canal.send({type:'broadcast',event:'saludo',payload:{to:id,from:yoId}})}
function unirse(){
 canal=sb.channel('pueblo',{config:{private:true,presence:{key:yoId},broadcast:{self:false}}});
 canal.on('presence',{event:'sync'},sincronizar)
 .on('broadcast',{event:'saludo'},function(m){var p=m.payload||{};if(p.to!=yoId)return;var q=perfiles[p.from];say((q?q.n:'Alguien')+' te saluda: ¡Quiubo, asere!')})
 .subscribe(function(st){
  if(st=='SUBSCRIBED'){online=true;ultimoTrack='';reportar();hud()}
  else if(st=='CLOSED'||st=='CHANNEL_ERROR'||st=='TIMED_OUT'){online=false;hud()}})}
function reportar(){if(!canal||!online)return;
 var s={x:g.x,y:g.y,in:dentro?1:0},k=JSON.stringify(s);
 if(k!=ultimoTrack){ultimoTrack=k;canal.track(s)}}
setInterval(reportar,300);
/* name, color and level come from the players table (server truth), never from presence */
var pidiendo=false;
function cargarPerfiles(ids){if(pidiendo||!ids.length)return;pidiendo=true;
 sb.from('players').select('user_id,name,color,lv').in('user_id',ids).then(function(r){pidiendo=false;
  (r.data||[]).forEach(function(p){perfiles[p.user_id]={id:p.user_id,n:p.name,c:p.color,lv:p.lv,t:Date.now()}});sincronizar()})}
function sincronizar(){if(!canal)return;var st=canal.presenceState(),vistos={},faltan=[],EX=afuera();
 for(var id in st){if(id==yoId)continue;var m=st[id][0];
  if(!m||m.in||!(m.x>=0&&m.x<48&&m.y>=0&&m.y<48)||m.x%1||m.y%1)continue;
  var p=perfiles[id];if(!p||Date.now()-p.t>60000)faltan.push(id);if(!p)continue;
  vistos[id]=1;var e=EX.find(function(e){return e.k=='pl'&&e.id==id});
  if(e){e.p=p;e.x=m.x;e.y=m.y}else EX.push({k:'pl',id:id,p:p,x:m.x,y:m.y,fx:m.x,fy:m.y})}
 for(var i=EX.length-1;i>=0;i--){var e=EX[i];if(e.k=='pl'&&!vistos[e.id])EX.splice(i,1)}
 cargarPerfiles(faltan)}
