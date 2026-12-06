/* ESCENA: Phaser 3 scene for the medieval prototype.
   Controls: arrows/WASD to walk, Space/J to swing the sword, E to talk. On touch: tap to walk or talk, button to attack.
   Systems here: textures from arte.js, tilemap from mapa.js, player, NPCs, slimes, coins, day/night, HUD. */

var TS=16,VEL=72,CICLO_DIA=180000;
var DIRS=['abajo','izq','der','arriba'];

class Villa extends Phaser.Scene{
 constructor(){super('villa')}

 create(){
  this.registrarTexturas();
  this.mapa=crearMapa();
  this.crearTilemap();
  this.crearAnimaciones();
  this.crearJugador();
  this.crearNPCs();
  this.crearLimos();
  this.crearNoche();
  this.crearControles();
  this.vida=6;this.vidaMax=6;this.oro=0;this.inv=0;this.hud();
  this.cameras.main.startFollow(this.jugador,true,.14,.14).setBounds(0,0,MW*TS,MH*TS).setRoundPixels(true);
  this.ajustarZoom();this.scale.on('resize',this.ajustarZoom,this);
  this.time.addEvent({delay:550,loop:true,callback:()=>{this.agua=!this.agua;this.capaSuelo.replaceByIndex(this.agua?T.AGUA:T.AGUA2,this.agua?T.AGUA2:T.AGUA)}});
  this.mensaje('Bienvenido a la villa. Habla con la gente (E o tócala) y explora el bosque del este.');
 }

 registrarTexturas(){
  var tx=this.textures;
  function hoja(key,canvas,fw,fh){var t=tx.addCanvas(key,canvas),n=0;for(var y=0;y<canvas.height;y+=fh)for(var x=0;x<canvas.width;x+=fw)t.add(n++,0,x,y,fw,fh);return t}
  tx.addCanvas('tiles',arteTiles());
  hoja('gente',arteGente(),16,16);hoja('bichos',arteBichos(),16,16);
  tx.addCanvas('tajo',arteTajo());tx.addCanvas('brillo',arteBrillo());tx.addCanvas('moneda',arteMoneda());tx.addCanvas('sombra',arteSombra());
  document.querySelectorAll('img[data-corazon]').forEach(function(i){});
  this.corazonLleno=arteCorazon(true).toDataURL();this.corazonVacio=arteCorazon(false).toDataURL();
 }

 crearTilemap(){
  var map=this.make.tilemap({tileWidth:TS,tileHeight:TS,width:MW,height:MH}),ts=map.addTilesetImage('tiles','tiles',TS,TS,0,0);
  this.capaSuelo=map.createBlankLayer('suelo',ts).setDepth(0);this.capaSuelo.putTilesAt(this.mapa.suelo,0,0);
  this.capaSolida=map.createBlankLayer('solido',ts).setDepth(1);this.capaSolida.putTilesAt(this.mapa.solido,0,0);
  this.capaSolida.setCollision(SOLIDOS);
  /* tree tops sit above everyone */
  this.capaArriba=map.createBlankLayer('arriba',ts).setDepth(5000);this.capaArriba.putTilesAt(this.mapa.arriba,0,0);
  this.physics.world.setBounds(0,0,MW*TS,MH*TS);
 }

 crearAnimaciones(){
  ORDEN_GENTE.forEach((n,fila)=>{for(var d=0;d<4;d++){var b=fila*12+d*3;
   this.anims.create({key:n+'-'+DIRS[d],frames:this.anims.generateFrameNumbers('gente',{frames:[b+1,b,b+2,b]}),frameRate:8,repeat:-1});
   this.anims.create({key:n+'-quieto-'+DIRS[d],frames:[{key:'gente',frame:b}]})}});
  this.anims.create({key:'limo',frames:this.anims.generateFrameNumbers('bichos',{frames:[0,1]}),frameRate:3,repeat:-1});
  this.anims.create({key:'limo-rojo',frames:this.anims.generateFrameNumbers('bichos',{frames:[2,3]}),frameRate:4,repeat:-1});
 }

 /* people have a small body at the feet, so they can walk up close to walls and pass behind tree tops */
 cuerpo(s,w,h){s.body.setSize(w,h).setOffset((16-w)/2,16-h)}
 conSombra(s){s.sombra=this.add.image(s.x,s.y+7,'sombra').setDepth(2);return s}

 crearJugador(){
  var p=this.mapa.info.inicio;
  this.jugador=this.physics.add.sprite(p.x*TS+8,p.y*TS+8,'gente',0);this.cuerpo(this.jugador,8,6);
  this.jugador.setCollideWorldBounds(true);this.conSombra(this.jugador);
  this.jugador.dir=0;this.jugador.tipo='heroe';this.jugador.anims.play('heroe-quieto-abajo');
  this.physics.add.collider(this.jugador,this.capaSolida);
 }

 crearNPCs(){
  this.npcs=this.physics.add.group({immovable:true});
  this.mapa.info.npc.forEach(n=>{var s=this.npcs.create(n.x*TS+8,n.y*TS+8,'gente',ORDEN_GENTE.indexOf(n.tipo)*12);
   this.cuerpo(s,8,6);s.setImmovable(true);s.datos=n;s.linea=0;s.casa={x:s.x,y:s.y};s.dir=0;s.tipo=n.tipo;this.conSombra(s);
   s.nombre=this.add.text(s.x,s.y-14,n.nombre,{fontFamily:'system-ui,sans-serif',fontSize:'5px',fontStyle:'bold',color:'#ffe9a0',stroke:'#1a1008',strokeThickness:1.5,resolution:8}).setOrigin(.5,1).setDepth(4000);
   if(n.pasea)this.time.addEvent({delay:1800+Math.random()*1500,loop:true,callback:()=>this.pasear(s)})});
  this.physics.add.collider(this.npcs,this.capaSolida);
  this.physics.add.collider(this.jugador,this.npcs);
 }
 pasear(s){if(this.hablando===s)return;
  if(Math.random()<.45){s.setVelocity(0,0);return}
  var a=Phaser.Math.Between(0,3),v=[[0,1],[-1,0],[1,0],[0,-1]][a];
  /* stay near home */
  if(Phaser.Math.Distance.Between(s.x+v[0]*24,s.y+v[1]*24,s.casa.x,s.casa.y)>48){v=[Math.sign(s.casa.x-s.x),Math.sign(s.casa.y-s.y)];a=Math.abs(v[0])>Math.abs(v[1])?(v[0]<0?1:2):(v[1]<0?3:0)}
  s.dir=a;s.setVelocity(v[0]*26,v[1]*26);
  this.time.delayedCall(700+Math.random()*700,()=>{if(s.body)s.setVelocity(0,0)});
 }

 crearLimos(){
  this.limos=this.physics.add.group();
  this.mapa.info.slimes.forEach(p=>this.nuevoLimo(p.x,p.y,p.rojo));
  this.physics.add.collider(this.limos,this.capaSolida);
  this.physics.add.collider(this.limos,this.limos);
  this.physics.add.overlap(this.jugador,this.limos,(j,l)=>this.golpeAlJugador(l));
  this.monedas=this.physics.add.group();
  this.physics.add.overlap(this.jugador,this.monedas,(j,m)=>{m.destroy();this.oro+=m.valor;this.hud();this.sonido(880,.05)});
 }
 nuevoLimo(tx,ty,rojo){var l=this.limos.create(tx*TS+8,ty*TS+8,'bichos',rojo?2:0);
  this.cuerpo(l,10,7);l.anims.play(rojo?'limo-rojo':'limo');l.vida=rojo?4:2;l.rojo=rojo;l.origen={x:tx,y:ty};l.salto=0;this.conSombra(l);return l}

 /* night: a dark overlay over the world, with additive warm light at torches, lit windows and around the player */
 crearNoche(){
  /* fill is opaque; the object alpha (0 by day) controls how dark the night gets */
  this.velo=this.add.rectangle(0,0,MW*TS,MH*TS,0x0a1238,1).setOrigin(0).setDepth(6000).setAlpha(0);
  this.luces=[];
  var luz=(x,y,esc,base)=>{var b=this.add.image(x,y,'brillo').setBlendMode(Phaser.BlendModes.ADD).setDepth(6001).setScale(esc).setAlpha(0);b.base=base;this.luces.push(b);return b};
  this.mapa.info.antorchas.forEach(p=>{var b=luz(p.x*TS+8,p.y*TS+3,1.6,1);b.parpadeo=Math.random()*10});
  this.mapa.info.ventanas.forEach(p=>luz(p.x*TS+8,p.y*TS+10,.8,.75));
  this.luzJugador=luz(0,0,1.3,.55);
 }
 actualizarNoche(t){
  var h=(t%CICLO_DIA)/CICLO_DIA,n=h<.5?0:h<.6?(h-.5)/.1:h<.9?1:(1-h)/.1;
  this.velo.setAlpha(n*.62);this.luzJugador.setPosition(this.jugador.x,this.jugador.y);
  this.luces.forEach(b=>{var f=b.parpadeo!=null?.85+Math.sin(t/90+b.parpadeo)*.1+Math.sin(t/37+b.parpadeo)*.05:1;b.setAlpha(n*b.base*f)});
  this.noche=n;
 }

 crearControles(){
  this.teclas=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,J,E');
  this.input.keyboard.on('keydown-SPACE',()=>this.atacar());this.input.keyboard.on('keydown-J',()=>this.atacar());
  this.input.keyboard.on('keydown-E',()=>this.hablarCerca());
  /* touch / click: walk to the point; tapping a person walks there and talks */
  this.input.on('pointerdown',(p)=>{if(this.dialogoAbierto())return this.siguienteLinea();
   var w=p.positionToCamera(this.cameras.main),npc=this.npcs.getChildren().find(s=>Phaser.Math.Distance.Between(w.x,w.y,s.x,s.y-2)<16);
   this.destino={x:w.x,y:w.y,npc:npc||null,t:this.time.now}});
  document.getElementById('btnAtacar').onclick=(e)=>{e.stopPropagation();this.atacar()};
  document.getElementById('dialogo').onclick=()=>this.siguienteLinea();
 }

 update(t,dt){
  var j=this.jugador,k=this.teclas,vx=0,vy=0;
  if(this.dialogoAbierto()){j.setVelocity(0,0);this.animar(j,0,0)}
  else{
   if(k.LEFT.isDown||k.A.isDown)vx=-1;else if(k.RIGHT.isDown||k.D.isDown)vx=1;
   if(k.UP.isDown||k.W.isDown)vy=-1;else if(k.DOWN.isDown||k.S.isDown)vy=1;
   if(vx||vy)this.destino=null;
   /* when heading to a person, follow them if they wander off */
   else if(this.destino){var d=this.destino;if(d.npc){d.x=d.npc.x;d.y=d.npc.y}var dx=d.x-j.x,dy=d.y-j.y,dist=Math.hypot(dx,dy);
    if(d.npc&&Phaser.Math.Distance.Between(j.x,j.y,d.npc.x,d.npc.y)<22){this.hablar(d.npc);this.destino=null}
    else if(dist<3||this.time.now-d.t>6000)this.destino=null;
    else{vx=dx/dist;vy=dy/dist;
     /* give up when a wall blocks the way */
     if(j.body.blocked.left||j.body.blocked.right||j.body.blocked.up||j.body.blocked.down){d.atasco=(d.atasco||0)+dt;if(d.atasco>350)this.destino=null}else d.atasco=0}}
   var m=Math.hypot(vx,vy)||1;j.setVelocity(vx/m*VEL,vy/m*VEL);this.animar(j,vx,vy);
  }
  this.npcs.getChildren().forEach(s=>{this.animar(s,s.body.velocity.x,s.body.velocity.y);s.nombre.setPosition(s.x,s.y-9)});
  this.actualizarLimos(t);
  /* people further down the screen draw in front */
  [j].concat(this.npcs.getChildren(),this.limos.getChildren()).forEach(s=>{s.setDepth(10+s.y);if(s.sombra)s.sombra.setPosition(s.x,s.y+7).setDepth(9+s.y)});
  this.actualizarNoche(t);
  if(this.invul>0){this.invul-=dt;j.setAlpha(Math.floor(this.invul/80)%2?.4:1)}else j.setAlpha(1);
 }
 animar(s,vx,vy){
  if(Math.abs(vx)>.1||Math.abs(vy)>.1)s.dir=Math.abs(vx)>Math.abs(vy)?(vx<0?1:2):(vy<0?3:0);
  var mueve=Math.abs(vx)>1||Math.abs(vy)>1||(s===this.jugador&&(Math.abs(vx)>.1||Math.abs(vy)>.1)),key=s.tipo+(mueve?'-':'-quieto-')+DIRS[s.dir];
  if(s.anims.currentAnim==null||s.anims.currentAnim.key!=key)s.anims.play(key,true)}

 /* ---------- combat ---------- */
 atacar(){if(this.dialogoAbierto()||this.cooldown>this.time.now)return;this.cooldown=this.time.now+320;
  var j=this.jugador,v=[[0,1],[-1,0],[1,0],[0,-1]][j.dir],cx=j.x+v[0]*12,cy=j.y+2+v[1]*12;
  var tajo=this.add.image(cx,cy,'tajo').setDepth(j.depth+1).setRotation(Math.atan2(v[1],v[0])).setAlpha(.95);
  this.tweens.add({targets:tajo,alpha:0,scale:1.25,duration:160,onComplete:()=>tajo.destroy()});
  this.sonido(220,.06,'sawtooth');
  this.limos.getChildren().forEach(l=>{if(Phaser.Math.Distance.Between(cx,cy,l.x,l.y)<16)this.herirLimo(l,v)})}
 herirLimo(l,v){if(l.herido>this.time.now)return;l.herido=this.time.now+250;l.vida--;
  l.setTintFill(0xffffff);this.time.delayedCall(90,()=>l.active&&l.clearTint());
  l.setVelocity(v[0]*160,v[1]*160);l.aturdido=this.time.now+260;this.sonido(140,.08,'square');
  if(l.vida<=0){var n=l.rojo?3:1;for(var i=0;i<n;i++){var m=this.monedas.create(l.x+Phaser.Math.Between(-6,6),l.y+Phaser.Math.Between(-4,4),'moneda');m.valor=l.rojo?2:1;m.setDepth(8+l.y);
    this.tweens.add({targets:m,y:m.y-6,yoyo:true,duration:180})}
   var o=l.origen,rojo=l.rojo;l.sombra.destroy();l.destroy();this.inv++;
   /* the forest refills itself */
   this.time.delayedCall(25000,()=>this.nuevoLimo(o.x,o.y,rojo))}}
 actualizarLimos(t){var j=this.jugador;
  this.limos.getChildren().forEach(l=>{if(l.aturdido>t)return;
   var d=Phaser.Math.Distance.Between(l.x,l.y,j.x,j.y),vel=(l.rojo?38:28)*(1+.6*(this.noche||0));
   if(d<80){var a=Math.atan2(j.y-l.y,j.x-l.x);l.setVelocity(Math.cos(a)*vel,Math.sin(a)*vel)}
   else if(t>l.salto){l.salto=t+1200+Math.random()*1600;var b=Math.random()*Math.PI*2;l.setVelocity(Math.cos(b)*14,Math.sin(b)*14)}})}
 golpeAlJugador(l){if(this.invul>0||this.dialogoAbierto())return;
  this.vida-=l.rojo?2:1;this.invul=900;this.hud();this.cameras.main.shake(120,.004);this.sonido(90,.15,'square');
  var a=Math.atan2(this.jugador.y-l.y,this.jugador.x-l.x);this.jugador.setVelocity(Math.cos(a)*220,Math.sin(a)*220);
  if(this.vida<=0){this.vida=this.vidaMax;var perdido=Math.floor(this.oro/2);this.oro-=perdido;this.hud();
   var p=this.mapa.info.inicio;this.jugador.setPosition(p.x*TS+8,p.y*TS+8);this.destino=null;
   this.mensaje('Te desmayas y despiertas en la plaza. Pierdes '+perdido+' monedas.')}}

 /* ---------- talking ---------- */
 hablarCerca(){if(this.dialogoAbierto())return this.siguienteLinea();
  var j=this.jugador,n=this.npcs.getChildren().find(s=>Phaser.Math.Distance.Between(j.x,j.y,s.x,s.y)<24);if(n)this.hablar(n)}
 hablar(s){this.hablando=s;s.setVelocity(0,0);
  /* face each other */
  var dx=this.jugador.x-s.x,dy=this.jugador.y-s.y;s.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?1:2):(dy<0?3:0);this.jugador.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?2:1):(dy<0?0:3);
  this.animar(s,0,0);this.animar(this.jugador,0,0);
  var d=s.datos,linea=d.dialogo[s.linea%d.dialogo.length];s.linea++;
  if(d.tipo=='guardia'&&this.inv>=10&&s.linea>0)linea='¡Has limpiado el bosque! El señor del castillo hablará contigo… cuando terminen de construir esta parte.';
  var el=document.getElementById('dialogo');el.querySelector('b').textContent=d.nombre;el.querySelector('p').textContent=linea;el.hidden=false}
 siguienteLinea(){document.getElementById('dialogo').hidden=true;this.hablando=null}
 dialogoAbierto(){return!document.getElementById('dialogo').hidden}

 /* ---------- HUD, messages, sound, zoom ---------- */
 hud(){var h='';for(var i=0;i<this.vidaMax;i+=2)h+='<img alt="" src="'+(this.vida>i?this.corazonLleno:this.corazonVacio)+'">';
  document.getElementById('vidas').innerHTML=h;document.getElementById('vidas').setAttribute('aria-label','Vida '+this.vida+' de '+this.vidaMax);
  document.getElementById('oro').textContent=this.oro;document.getElementById('limos').textContent=this.inv}
 mensaje(t){var m=document.getElementById('aviso');m.textContent=t;m.classList.add('ver');clearTimeout(this.tAviso);this.tAviso=setTimeout(()=>m.classList.remove('ver'),4200)}
 sonido(f,dur,tipo){try{var a=this.sound.context;if(!a||a.state!='running')return;var o=a.createOscillator(),g=a.createGain();o.type=tipo||'triangle';o.frequency.value=f;
  g.gain.setValueAtTime(.05,a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+dur);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+dur)}catch(e){}}
 /* integer zoom keeps pixels crisp: at least ~20 tiles on the short side, never below 2x */
 ajustarZoom(){var w=this.scale.width,h=this.scale.height,z=Math.max(2,Math.min(4,Math.floor(Math.min(w,h)/(20*TS))));this.cameras.main.setZoom(z)}
}
