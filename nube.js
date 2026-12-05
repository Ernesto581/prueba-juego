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
/* the "verify" and "reset password" links come back with tokens in the URL; clean it once read */
addEventListener('load',function(){if(/access_token|error_description|type=/.test(location.hash))setTimeout(function(){history.replaceState(null,'',aqui())},1500)})

/* ---------- CUENTA (solo correo con verificacion) ---------- */
function nubeIni(){
 if(!window.supabase||!supabase.createClient)return pantalla('<h2>Sin conexión</h2><p>No pudimos conectar con el servidor. Revisa tu internet y vuelve a intentarlo.</p><button class=primario onclick="location.reload()">Reintentar</button>');
 sb=supabase.createClient(SB_URL,SB_KEY);
 pantallaCarga();
 sb.auth.onAuthStateChange(function(ev,s){
  if(ev=='PASSWORD_RECOVERY')return setTimeout(nuevaClave,0);
  if(ev=='SIGNED_OUT')return location.reload();
  /* auth callbacks must not await other supabase calls directly */
  if(s&&!yoId)setTimeout(function(){entrarCon(s)},0);
  else if(!s&&ev=='INITIAL_SESSION')pantallaLogin(/error_description|error=/.test(location.hash)?'Ese enlace ya se usó o caducó. Entra con tu correo o pide uno nuevo.':null)})}
/* the login screen covers everything and the world stays hidden (body.fuera) until empezar() */
/* LOADING: a town lantern, rotating town lines and tips. Shown while the session resolves and the save loads */
var FAROL='<svg class=farol viewBox="0 0 64 96" aria-hidden=true><circle class=halo cx=32 cy=40 r=30 fill="#ffcf7a" opacity=".4"/>'+
 '<path d="M32 4v8" stroke="#081619" stroke-width="3" stroke-linecap="round"/><path d="M20 16h24l-3 6H23z" fill="#2a1c18"/>'+
 '<path d="M22 22h20l3 30H19z" fill="#ffe3a3" stroke="#2a1c18" stroke-width="3" stroke-linejoin="round"/>'+
 '<path class=llama d="M32 34c5 6 5 11 0 14-5-3-5-8 0-14z" fill="#ff9a3c"/><path d="M32 41c2 3 2 5 0 7-2-2-2-4 0-7z" fill="#fff1c4"/>'+
 '<path d="M17 52h30l-4 6H21z" fill="#2a1c18"/><path d="M32 58v34" stroke="#081619" stroke-width="4" stroke-linecap="round"/></svg>';
var FRASES=['Prendiendo los faroles…','Despertando al manisero…','Barriendo la plaza…','Buscando tu sombrero…','Abriendo el pueblo…'];
var CONSEJOS=['Guarda el oro en el <b>Banco</b>: si caes, pierdes la mitad de la bolsa.','De noche salen <b>más bichos</b> del monte.',
 'Toca a otro jugador para <b>saludarlo</b>.','Doña Rosa vende <b>ropa y accesorios</b> en el Mercado.','Vuelve cada día: la <b>racha</b> trae mejores premios.',
 'Con <b>Gestos</b> puedes bailar, reír o sentarte en la plaza.','Escribe en el <b>Chat</b> para hablar con los que tienes cerca.'];
var tCarga=0;
function pantallaCarga(){clearInterval(tCarga);var i=0,c=Math.floor(Math.random()*CONSEJOS.length);
 pantalla('<div class=carga role=status aria-live=polite>'+FAROL+'<p class=carga-txt id=ctxt>'+FRASES[0]+'</p><div class=soga><i></i></div><p class=consejo id=ccons>'+CONSEJOS[c]+'</p></div>');
 tCarga=setInterval(function(){var a=$('ctxt'),b=$('ccons');if(!a){clearInterval(tCarga);return}
  i++;a.style.opacity=0;setTimeout(function(){if(a)a.textContent=FRASES[i%FRASES.length];a.style.opacity=1},350);
  if(i%3==0){c++;b.style.opacity=0;setTimeout(function(){if(b)b.innerHTML=CONSEJOS[c%CONSEJOS.length];b.style.opacity=1},350)}},1500)}
function pantalla(h){if(h.indexOf('class=carga')<0)clearInterval(tCarga);document.body.classList.add('fuera');$('login').hidden=false;$('auth').innerHTML=h;
 var f=$('auth').querySelector('input');if(f&&matchMedia('(pointer:fine)').matches)f.focus()}
var correo='',modoCrear=false;
function aviso(m,ok){return m?'<div class="aviso'+(ok?' ok':'')+'" role="alert">'+m+'</div>':''}
function campo(id,tipo,etq,ac,extra){return'<label for='+id+'>'+etq+'</label><input id='+id+' name='+id+' type='+tipo+' autocomplete='+ac+(extra||'')+'>'}
function pantallaLogin(m,crear,ok){if(crear!=null)modoCrear=crear;var c=modoCrear;
 pantalla('<div class=pestanas role=tablist><button type=button role=tab aria-selected='+!c+' onclick="pantallaLogin(null,false)">Entrar</button><button type=button role=tab aria-selected='+c+' onclick="pantallaLogin(null,true)">Crear cuenta</button></div>'+
  aviso(m,ok)+
  '<form onsubmit="'+(c?'registrar()':'entrar()')+';return false" novalidate>'+
  campo('em','email','Correo','email',' inputmode=email required')+
  campo('pw','password','Contraseña',c?'new-password':'current-password',' minlength=8 required')+
  (c?'<div class=ayuda>Mínimo 8 caracteres.</div>'+campo('pw2','password','Repite la contraseña','new-password',' minlength=8 required'):'')+
  '<button class=primario id=enviar>'+(c?'Crear cuenta':'Entrar')+'</button></form>'+
  (c?'<p class=ayuda style="margin:12px 0 0;text-align:center">Te enviaremos un correo para verificar tu cuenta.</p>':'<button type=button class=enlace onclick="olvide()">Olvidé mi contraseña</button>'));
 $('em').value=correo}
function val(id){var e=$(id);return e?e.value.trim():''}
/* disables the submit button while a request is in flight */
function ocupado(txt){var b=$('enviar');if(b){b.disabled=true;b.textContent=txt}}
function registrar(){var em=correo=val('em'),pw=$('pw').value,pw2=$('pw2').value;
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em))return pantallaLogin('Escribe un correo válido, por ejemplo nombre@gmail.com.');
 if(pw.length<8)return pantallaLogin('La contraseña necesita al menos 8 caracteres.');
 if(pw!=pw2)return pantallaLogin('Las contraseñas no coinciden. Escríbelas de nuevo.');
 ocupado('Creando cuenta…');
 sb.auth.signUp({email:em,password:pw,options:{emailRedirectTo:aqui()}}).then(function(r){
  if(r.error)return pantallaLogin(errorTxt(r.error));
  /* with email confirmation on, there is no session until the link is opened */
  if(!r.data.session)verifica()})}
var SOBRE='<svg class=icono width=44 height=44 viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=1.6 stroke-linecap=round stroke-linejoin=round aria-hidden=true><rect x=3 y=5 width=18 height=14 rx=2 /><path d="m4 7 8 6 8-6"/></svg>';
function verifica(m,ok){pantalla('<div class=centro>'+SOBRE+'<h2>Revisa tu correo</h2></div>'+aviso(m,ok)+
 '<p>Te enviamos un enlace a <b>'+esc(correo)+'</b>. Ábrelo para activar tu cuenta; después vuelve aquí y entra.</p><p class=ayuda>¿No llega? Mira en la carpeta de spam o pide otro.</p>'+
 '<button type=button class=primario onclick="pantallaLogin(null,false)">Ya lo verifiqué, entrar</button><button type=button class=secundario id=reenv onclick="reenviar()">Reenviar correo</button>')}
function reenviar(){if(!correo)return;var b=$('reenv');if(b){b.disabled=true;b.textContent='Enviando…'}
 sb.auth.resend({type:'signup',email:correo,options:{emailRedirectTo:aqui()}}).then(function(r){verifica(r.error?errorTxt(r.error):'Te enviamos otro correo.',!r.error)})}
function entrar(){var em=correo=val('em'),pw=$('pw').value;if(!em||!pw)return pantallaLogin('Escribe tu correo y tu contraseña.');
 ocupado('Entrando…');
 sb.auth.signInWithPassword({email:em,password:pw}).then(function(r){
  if(r.error){if(/confirm/i.test(r.error.message))return verifica('Tu cuenta todavía no está verificada.');pantallaLogin(errorTxt(r.error))}})}
function olvide(){var em=correo=val('em');if(!em)return pantallaLogin('Escribe tu correo arriba y vuelve a tocar «Olvidé mi contraseña».');
 sb.auth.resetPasswordForEmail(em,{redirectTo:aqui()}).then(function(r){pantallaLogin(r.error?errorTxt(r.error):'Si existe una cuenta con ese correo, te enviamos un enlace para cambiar la contraseña.',null,!r.error)})}
function nuevaClave(m){pantalla('<h2>Nueva contraseña</h2>'+aviso(m)+'<form onsubmit="guardarClave();return false" novalidate>'+campo('pw','password','Nueva contraseña','new-password',' minlength=8 required')+'<div class=ayuda>Mínimo 8 caracteres.</div><button class=primario id=enviar>Guardar contraseña</button></form>')}
function guardarClave(){var pw=$('pw').value;if(pw.length<8)return nuevaClave('La contraseña necesita al menos 8 caracteres.');
 ocupado('Guardando…');
 sb.auth.updateUser({password:pw}).then(function(r){if(r.error)return nuevaClave(errorTxt(r.error));
  if(listo){mostrarMundo();say('Contraseña cambiada.')}else if(yoId)entrarCon({user:{id:yoId}})})}
function salirCuenta(){sb.auth.signOut()}
/* the login markup is emptied so its ids (#auth, #prev...) never clash with the in-game appearance editor */
function mostrarMundo(){$('login').hidden=true;$('auth').innerHTML='';document.body.classList.remove('fuera')}
function errorTxt(e){var m=(e&&e.message)||String(e);
 if(/Invalid login/i.test(m))return'Correo o contraseña incorrectos.';
 if(/already registered/i.test(m))return'Ya existe una cuenta con ese correo. Entra con ella.';
 if(/rate limit|too many/i.test(m))return'Demasiados intentos. Espera unos minutos y vuelve a probar.';
 if(/password/i.test(m))return'Esa contraseña no sirve: usa al menos 8 caracteres.';
 if(/name_taken/.test(m))return'Ese nombre ya lo tiene otra persona. Prueba con otro.';
 if(/invalid_name/.test(m))return'El nombre debe tener de 2 a 16 letras, números o espacios.';
 if(/fetch|network/i.test(m))return'No hay conexión con el servidor. Revisa tu internet.';
 return'Algo salió mal: '+esc(m)}

/* ---------- PARTIDA EN EL SERVIDOR ---------- */
function entrarCon(s){yoId=s.user.id;if(!$('ctxt'))pantallaCarga();
 sb.rpc('my_game').then(function(r){if(r.error)throw r.error;if(r.data)return empezar(r.data);pantallaNombre()})
 .catch(function(e){pantalla('<h2>No pudimos cargar tu partida</h2>'+aviso(errorTxt(e))+'<button class=primario onclick="location.reload()">Reintentar</button><button class=secundario onclick="salirCuenta()">Cerrar sesión</button>')})}
/* character creator: look first, then the name. The chosen look survives an error re-render (lookEdit) */
var nombrePj='';
function pantallaNombre(m){pantalla('<h2>Crea tu personaje</h2><p>Así te verán los demás en el pueblo.</p>'+aviso(m)+htmlCreador()+
 '<form onsubmit="crearPj();return false" novalidate>'+campo('nm','text','Nombre','nickname',' maxlength=16 required autocapitalize=words')+'<div class=ayuda>De 2 a 16 letras, números o espacios. Es único y no se puede cambiar.</div><button class=primario id=enviar>Empezar a jugar</button></form><button type=button class=enlace onclick="salirCuenta()">Cerrar sesión</button>');
 $('nm').value=nombrePj;$('nm').oninput=function(){nombrePj=this.value};
 /* the creator is the first thing to look at, so do not pop the keyboard over it */
 $('nm').blur();requestAnimationFrame(animarPrevia)}
function crearPj(){var n=limpioNombre(val('nm'));if(!n)return pantallaNombre('El nombre debe tener de 2 a 16 letras, números o espacios.');
 ocupado('Creando personaje…');
 sb.rpc('create_player',{p_name:n,p_color:LOOK.camisa[lookEdit.camisa],p_look:lookEdit}).then(function(r){if(r.error)return pantallaNombre(errorTxt(r.error));empezar(r.data)})}
/* the server copy is always the truth when entering */
function adoptar(d){var data=d.data||{};g=completar(Object.assign(newG(),data));
 g.name=d.name;g.c=d.color;g.look=d.look||{};g.items=d.items||[];g.lv=d.lv;g.gold=d.gold;g.bank=d.bank;baseGold=d.gold;baseBank=d.bank;
 if(!ok(g.x,g.y)){g.x=7;g.y=7}hpMax();g.hp=Math.min(g.hp,g.mhp)}
function empezar(d){adoptar(d);listo=true;pf.x=g.x;pf.y=g.y;centrar();mostrarMundo();hud();unirse();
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
function saludarA(id){var p=quien(id);mandarChat('¡Quiubo, '+(p?p.n:'asere')+'!')}
/* ---------- CHAT LOCAL ----------
   Messages go through send_chat() on the server (length, rate limit, signed sender) and come back to everyone
   as a 'chat' broadcast sent by the server. Only players within CHAT_RADIO tiles see them. */
/* the history lives only in memory: it lasts while you stay and is gone when you leave or reload */
var CHAT_RADIO=15,registro=[],REGISTRO_MAX=200;
function mandarChat(txt){txt=String(txt||'').trim().slice(0,120);if(!txt||!sb)return;
 sb.rpc('send_chat',{p_text:txt}).then(function(r){
  if(r.error)return say('No se pudo enviar el mensaje.');
  if(r.data&&r.data.error)return say(r.data.error=='too_fast'?'Más despacio: un mensaje por segundo como mucho.':'Escribe algo primero.');
  /* your own message shows at once over your head, with the text exactly as the server accepted it */
  if(r.data&&r.data.ok)recibirChat({from:yoId,name:g.name,text:r.data.text},true)})}
function recibirChat(p,local){if(!p||typeof p.text!='string')return;
 var id=String(p.from||''),e=afuera().find(function(e){return e.k=='pl'&&e.id==id}),
  x=e?e.x:(p.x|0),y=e?e.y:(p.y|0),mio=id==yoId;
 /* the server echo of my own message is skipped: it was already shown when sent */
 if(mio&&!local)return;
 if(!mio&&(dentro||Math.max(Math.abs(x-g.x),Math.abs(y-g.y))>CHAT_RADIO))return;
 var nombre=limpioNombre(p.name)||'Alguien',txt=p.text.slice(0,120);
 GLOBOS[id]={lineas:partir(txt,22),t:Date.now()};
 registro.push({n:nombre,txt:txt,mio:mio,t:Date.now()});if(registro.length>REGISTRO_MAX)registro.shift();
 pintarChat()}
/* chat log is built with textContent: player text never becomes HTML */
/* closed: the last few lines fade out after 25 s. Open: the whole session history, scrollable */
function pintarChat(){var L=$('chatlog');if(!L)return;var abierto=!$('chatf').hidden,ahora=Date.now(),abajo=L.scrollHeight-L.scrollTop-L.clientHeight<30;
 L.textContent='';L.classList.toggle('abierto',abierto);
 if(abierto&&!registro.length){var v=document.createElement('div');v.className='linea vacia';v.textContent='Todavía nadie ha dicho nada. Lo que se escriba mientras estés aquí se queda en este historial hasta que salgas.';L.appendChild(v)}
 (abierto?registro:registro.slice(-5)).forEach(function(m){if(!abierto&&ahora-m.t>25000)return;
  var d=document.createElement('div'),b=document.createElement('b');d.className='linea'+(m.mio?' mia':'');
  b.textContent=m.n+': ';d.appendChild(b);d.appendChild(document.createTextNode(m.txt));L.appendChild(d)});
 if(abierto&&abajo)L.scrollTop=L.scrollHeight}
setInterval(pintarChat,5000);
function abrirChat(){if(ov())return;$('chatf').hidden=false;pintarChat();$('chatin').focus()}
function cerrarChat(){$('chatf').hidden=true;$('chatin').blur();pintarChat()}
function enviarChat(){var i=$('chatin');mandarChat(i.value);i.value='';if(!matchMedia('(pointer:fine)').matches)cerrarChat()}
addEventListener('keydown',function(ev){if(!listo||ov())return;var f=$('chatf');
 if(ev.key=='Enter'&&f.hidden){ev.preventDefault();abrirChat()}
 else if(ev.key=='Escape'&&!f.hidden)cerrarChat()})
/* the realtime socket must carry the user's JWT before joining: without it the private channel sees an anonymous
   client and rejects it ("Unauthorized: You do not have permissions to read from this Channel topic: pueblo") */
function unirse(){
 sb.auth.getSession().then(function(r){var s=r.data.session;if(!s)return;
  return Promise.resolve(sb.realtime.setAuth(s.access_token)).then(conectarCanal)})}
function conectarCanal(){
 if(canal)sb.removeChannel(canal);
 canal=sb.channel('pueblo',{config:{private:true,presence:{key:yoId},broadcast:{self:false}}});
 canal.on('presence',{event:'sync'},sincronizar)
 .on('broadcast',{event:'chat'},function(m){recibirChat(m.payload)})
 .subscribe(function(st){
  if(st=='SUBSCRIBED'){online=true;ultimoTrack='';reportar();hud()}
  else if(st=='CHANNEL_ERROR'||st=='TIMED_OUT'){online=false;hud();console.warn('Canal del pueblo:',st);
   /* retry with a fresh token after a short pause */
   clearTimeout(tReintento);tReintento=setTimeout(unirse,5000)}
  /* the server can close the channel (rate limit, network): rejoin unless we are leaving */
  else if(st=='CLOSED'){online=false;hud();if(listo){clearTimeout(tReintento);tReintento=setTimeout(unirse,3000)}}})}
var tReintento=0;
function reportar(){if(!canal||!online)return;
 /* e/n = current emote and a counter, so the same emote twice in a row still replays for others */
 var s={x:g.x,y:g.y,in:dentro?1:0,e:miGesto?miGesto.id:'',n:miGesto?miGesto.n:0},k=JSON.stringify(s);
 if(k!=ultimoTrack){ultimoTrack=k;canal.track(s)}}
/* Supabase limits presence updates per client ("ClientPresenceRateLimitReached" closes the channel), so at most
   one update per second and only when something changed. Others glide between the reported tiles */
setInterval(reportar,1000);
/* name, color and level come from the players table (server truth), never from presence */
var pidiendo=false;
function cargarPerfiles(ids){if(pidiendo||!ids.length)return;pidiendo=true;
 sb.from('players').select('user_id,name,color,lv,look').in('user_id',ids).then(function(r){pidiendo=false;
  if(r.error)return console.warn('No se pudieron leer los perfiles:',r.error.message);
  (r.data||[]).forEach(function(p){perfiles[p.user_id]={id:p.user_id,n:p.name,c:p.color,lv:p.lv,look:p.look&&Object.keys(p.look).length?lookLimpio(p.look):null,t:Date.now()}});sincronizar()},
  function(err){pidiendo=false;console.warn('No se pudieron leer los perfiles:',err)})}
function sincronizar(){if(!canal)return;var st=canal.presenceState(),vistos={},faltan=[],EX=afuera();
 for(var id in st){if(id==yoId)continue;var m=st[id][0];
  if(!m||m.in||!(m.x>=0&&m.x<48&&m.y>=0&&m.y<48)||m.x%1||m.y%1)continue;
  var p=perfiles[id];if(!p||Date.now()-p.t>60000)faltan.push(id);if(!p)continue;
  vistos[id]=1;var e=EX.find(function(e){return e.k=='pl'&&e.id==id});
  if(e){e.p=p;e.x=m.x;e.y=m.y}else EX.push(e={k:'pl',id:id,p:p,x:m.x,y:m.y,fx:m.x,fy:m.y});
  /* emotes are visual only; unknown ids are ignored */
  var ge=GESTOS.some(function(x){return x[0]==m.e})?m.e:'',gn=m.n|0;
  if(!ge)e.emo=null;else if(e.emoN!==gn||!e.emo||e.emo.id!=ge){e.emo={id:ge,t0:Date.now()};e.emoN=gn}}
 for(var i=EX.length-1;i>=0;i--){var e=EX[i];if(e.k=='pl'&&!vistos[e.id])EX.splice(i,1)}
 /* everyone connected, including those inside houses, for the HUD counter */
 conectados=Object.keys(st).length;hud();
 cargarPerfiles(faltan)}
var conectados=0;
