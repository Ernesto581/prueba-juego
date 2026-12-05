/* MUNDO Y EXPLORACION (Persona 1). Mapa, pueblo, dibujo isometrico, camara, caminar y toques.
   Puntos de entrada: gen() crea el mapa, spawn() pone enemigos/cofres/cana, tick() dibuja, inter() decide que pasa al tocar algo.
   dungeon() es opcional (entrada de la cueva).
   Usa funciones de otros archivos: bld(), plm(), fight(), cofre(), cana(), useEn(), say(), show(). */

/* DPR is capped at 2 (phones report 3, which means 9x the pixels to fill) and drops to 1 if frames are slow */
var N=48,TW=60,TH=30,Z=1.35,rot=0,W,H,HW,HH,cv=$('c'),cx=cv.getContext('2d',{alpha:false}),DPR=Math.min(2,window.devicePixelRatio||1);
function rs(){W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;cx.setTransform(DPR,0,0,DPR,0,0)}
var fps={t:0,n:0,lento:0};
function medir(t){if(!fps.t){fps.t=t;return}fps.n++;
 if(t-fps.t>=2000){var ms=(t-fps.t)/fps.n;fps.t=t;fps.n=0;
  if(ms>24&&DPR>1){if(++fps.lento>=2){DPR=1;rs()}}else fps.lento=0}}
addEventListener('resize',rs);rs();
function mk(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var R=mk(2026);
var M=[],BI=[],E=[],P=[],mv=null,pf={x:7,y:7},camx=0,camy=0,tg=null;
var B=[{n:'Mercado',x:3,y:3,c:'#e8a0b4',d:[4,5]},{n:'Banco',x:9,y:3,c:'#f2d46f',d:[10,5]},{n:'Taberna',x:3,y:8,c:'#7fd0c4',d:[4,8]}];
function T(x,y){return x<0||y<0||x>=N||y>=N?-1:M[y*N+x]}
function at(x,y){return E.find(function(e){return e.x==x&&e.y==y})}
function persona_(e){return e.k=='pl'||e.k=='npc'||e.k=='obj'}
function solido(x,y){return E.some(function(e){return e.x==x&&e.y==y&&!persona_(e)})}
/* yo(): posición del jugador. Afuera es g (se guarda); dentro de una casa es aparte */
function yo(){return dentro?dentro.yo:g}
function pisable(t){return t==0||t==1||t==6||t==7||t==8||t==12}
function ok(x,y){return pisable(T(x,y))&&!solido(x,y)}
/* tiles reachable from the town on foot, computed once after gen() so spawn() needs no pathfinding */
var ALC=null;
function alcance(sx,sy){var a=new Uint8Array(N*N),q=[sy*N+sx];a[q[0]]=1;
 while(q.length){var id=q.pop(),x=id%N,y=(id/N)|0;
  for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++){var nx=x+dx,ny=y+dy,n=ny*N+nx;
   if((!dx&&!dy)||nx<0||ny<0||nx>=N||ny>=N||a[n]||!pisable(M[n]))continue;
   if(dx&&dy&&(!pisable(T(x+dx,y))||!pisable(T(x,y+dy))))continue;
   a[n]=1;q.push(n)}}
 return a}
/* Terreno: 0 hierba, 1 calle, 2 agua, 3 palma, 4 casa, 5 puerta, 6 arena, 7 plaza, 8 cañaveral, 9 roca, 10 boca de cueva, 11 fuente */
var CASAS=[[1,1,'#7fb8d8'],[2,1,'#f3e2b0'],[5,1,'#e89a6a'],[12,3,'#9fd0a0'],[13,3,'#9fd0a0'],[1,4,'#f2d46f'],[1,9,'#e8a0b4'],[1,10,'#e8a0b4'],[9,12,'#7fb8d8'],[10,12,'#7fb8d8'],[12,12,'#f3e2b0'],[2,13,'#e89a6a'],[3,13,'#e89a6a'],[12,8,'#c9a8e0'],[13,8,'#c9a8e0']];
var NPC=[
 {n:'Abuela Cuca',x:10,y:8,c:'#c9a8e0',d:['Mijo, no salgas al monte sin energía.','En mis tiempos esa cueva se respetaba.']},
 {n:'Manisero',x:5,y:7,c:'#e8f0f0',d:['¡Maní, maní tostao!','Dicen que en el cañaveral se esconden cosas.']},
 {n:'Pescador',x:39,y:25,c:'#4a90c8',d:['El mar está sabroso hoy.','Al sur la costa es larga, no te pierdas.']}];
var CUEVA={x:34,y:6};
function hay(x,y){return NPC.some(function(p){return p.x==x&&p.y==y})}
function set(x,y,t){M[y*N+x]=t}
function gen(){
 for(var y=0;y<N;y++)for(var x=0;x<N;x++){
  var t=0,mar=42+Math.round(2*Math.sin(y/4));
  if(x>=mar)t=2;else if(x>=mar-2)t=6;
  else if(x>=18&&x<=20)t=2;else if(x==17||x==21)t=6;
  else if(x>=3&&x<=15&&y>=22&&y<=34)t=8;
  else if((x>13||y>16)&&R()<.11)t=3;
  /* monte rocoso alrededor de la cueva */
  if(Math.hypot(x-CUEVA.x,(y-CUEVA.y)*1.3)<5.5&&x<mar-2)t=Math.max(Math.abs(x-CUEVA.x),Math.abs(y-CUEVA.y))>2?9:6;
  /* calles y caminos (donde cruzan el río hacen de puente) */
  if((y==6&&x<=34)||(x==7&&y>=2&&y<=38)||(y==26&&x>=7&&x<mar-1)||(x==34&&y>=CUEVA.y+1&&y<=26))t=1;
  set(x,y,t)}
 /* plaza con fuente */
 for(y=7;y<=11;y++)for(x=8;x<=11;x++)set(x,y,7);
 set(9,10,11);
 for(var n in MIS)set(MIS[n].x,MIS[n].y,MIS[n].y>30&&MIS[n].x<16?8:6);
 CASAS.forEach(function(c,i){if(hay(c[0],c[1]))return;set(c[0],c[1],5);BI[c[1]*N+c[0]]={n:'',c:c[2]};E.push({k:'casa',x:c[0],y:c[1],i:i,c:c[2]})});
 B.forEach(function(b){
  for(var i=0;i<3;i++)for(var j=0;j<3;j++){set(b.x+i,b.y+j,4);BI[(b.y+j)*N+b.x+i]=b}
  set(b.d[0],b.d[1],5);E.push({k:'door',x:b.d[0],y:b.d[1],b:b})});
 set(CUEVA.x,CUEVA.y,10);E.push({k:'cueva',x:CUEVA.x,y:CUEVA.y});
 NPC.forEach(function(p){set(p.x,p.y,p.x<17?7:6);E.push({k:'npc',x:p.x,y:p.y,p:p,q:0})});
 /* una partida guardada no puede quedar dentro de algo sólido */
 if(!ok(g.x,g.y)){g.x=7;g.y=7}
 ALC=alcance(7,7);
 for(var i=0;i<14;i++)spawn('en');for(i=0;i<11;i++)spawn('ch');for(i=0;i<11;i++)spawn('re')}
function spawn(k){
 /* dentro de una casa el mapa es otro: se reintenta luego para no perder la reaparición */
 if(dentro){setTimeout(function(){spawn(k)},5000);return}
for(var i=0;i<300;i++){
 var x=Math.floor(Math.random()*N),y=Math.floor(Math.random()*N),tt=T(x,y);
 if((tt==0||tt==8)&&!(x<=15&&y<=17)&&!at(x,y)&&!(x==g.x&&y==g.y)&&ALC[y*N+x]){var d=Math.hypot(x-7,y-7);E.push({k:k,x:x,y:y,t:d<18?0:d<30?1:2});return}}}
/* Interiores: cada casa y local tiene su mapa. 12 piso, 14 mesa, 15 cama, 16 estante, 17 estera de salida,
   18 sillón, 19 maceta, 20 radio, 21 fogón, 22 mostrador, 23 barril, 24 detrás del mostrador, 25 caja fuerte, 26 sacos */
var dentro=null;
var MUEBLES=[
 [[0,0,15],[1,0,15],[5,0,16],[3,2,14],[2,2,18],[6,6,19]],
 [[0,0,16],[1,0,16],[3,0,21],[5,1,15],[5,2,15],[1,3,14],[1,4,18],[6,0,19]],
 [[6,0,15],[0,1,20],[0,3,18],[0,4,18],[3,2,14],[4,2,14],[0,0,19]],
 [[0,0,21],[1,0,21],[4,0,16],[0,5,15],[1,5,15],[5,3,14],[6,3,18]],
 [[0,0,19],[6,0,19],[2,0,20],[3,0,16],[2,2,18],[4,2,18],[3,2,14],[0,6,19]],
 [[0,0,26],[1,0,26],[0,1,26],[4,0,21],[5,0,23],[6,0,23],[3,3,14],[6,5,15]],
 [[0,0,15],[0,2,15],[0,4,15],[4,0,16],[5,0,16],[4,3,14],[6,6,20]],
 [[1,0,20],[0,2,16],[0,3,16],[5,0,15],[3,2,18],[5,4,14],[6,4,18],[0,6,19]]];
var PISOS=[['#c9784a','#e9d9b8'],['#a8743a','#96642f'],['#4f8f86','#e6e0d0'],['#8a8f96','#d8d8d4']];
var LOCALES={
 Mercado:{quien:'Doña Rosa',piso:0,ropa:'#4f9a3a',m:[[0,0,26],[1,0,26],[7,0,26],[8,0,26],[0,3,26],[0,4,23],[8,3,16],[8,4,16],[2,5,26],[6,5,26]]},
 Banco:{quien:'Don Ramiro',piso:3,ropa:'#2f3f66',m:[[0,0,25],[1,0,25],[7,0,25],[8,0,25],[0,4,19],[8,4,19],[0,6,18],[0,7,18],[8,6,18]]},
 Taberna:{quien:'Pancho',piso:1,ropa:'#8a2f2f',m:[[0,0,23],[1,0,23],[7,0,23],[8,0,23],[3,0,16],[5,0,16],[1,5,14],[2,5,18],[6,5,14],[7,5,18],[1,7,14],[6,7,14],[0,3,20]]}};
/* MISIONES en cadena: cada NPC manda 3 veces al mismo lugar lejano. paso = [título, encargo, qué hacer allí, al entregar, monedas]
   Se guarda en g.mis[nombre] = {p: parte, e: 0 sin aceptar, 1 en curso, 2 lista para entregar} */
var MIS={
 'Abuela Cuca':{lugar:'la cueva del noreste',x:35,y:8,pasos:[
  ['Velas en la cueva','Mijo, llévate estas velas y enciéndelas frente a la cueva.','Enciendes las velas.','¿Ardieron bien? Eso calma a los espíritus.',20],
  ['Hierbas de la sombra','Junto a donde dejaste las velas crece una hierba. Tráeme un mazo.','Recoges un mazo de hierbas.','Con esto hago un remedio buenísimo.',35],
  ['El amuleto','Vuelve a la cueva y entierra este amuleto. Es lo último, te lo prometo.','Entierras el amuleto. Se oye un eco adentro...','Ya podemos dormir tranquilos. Toma, te lo ganaste.',60]]},
 'Manisero':{lugar:'el fondo del cañaveral',x:4,y:33,pasos:[
  ['El saco perdido','Dejé un saco de maní al fondo del cañaveral. Búscalo.','Encuentras el saco de maní.','¡Mi saco! Pero está roto...',20],
  ['El rastro','Vuelve donde estaba el saco y mira quién lo rompió.','Ves huellas pequeñas y cáscaras de maní.','Así que fue una jutía golosa.',35],
  ['La trampa','Pon esta jaula en el mismo lugar, sin hacerle daño.','Dejas la jaula con maní tostado.','¡Resuelto! Se acabaron los robos.',60]]},
 'Pescador':{lugar:'la costa del extremo sur',x:38,y:45,pasos:[
  ['La red','Dejé mi red en la costa sur, lejos. Tráemela.','Recoges la red llena de arena.','Gracias, aunque le faltan los corchos.',20],
  ['Los corchos','Los corchos deben haber quedado en la misma playa.','Juntas los corchos regados.','Ahora sí, la red está completa.',35],
  ['La botella','Desde allá vi brillar una botella. Vuelve y revísala.','Dentro de la botella hay un mapa viejo.','¡Un mapa! Quédate con estas monedas, socio.',60]]}};
function mis(n){if(!g.mis)g.mis={};return g.mis[n]||(g.mis[n]={p:0,e:0})}
function marca(n){var m=mis(n);return!MIS[n]||m.p>=3?'':m.e==0?'!':m.e==2?'?':'…'}
function ventana(t,txt,botones){show('<h3>'+t+'</h3>'+txt+'<div class=g>'+botones+'</div>')}
function hablar(e){var n=e.p.n,Q=MIS[n],m=Q&&mis(n);
 if(!Q||m.p>=3)return say(n+': '+e.p.d[e.q++%e.p.d.length]);
 var q=Q.pasos[m.p],t=n+': '+q[0]+' <span class=s>('+(m.p+1)+'/3)</span>';
 if(m.e==0)ventana(t,q[1]+'<br><br>Destino: '+Q.lugar+'.<br>Premio: '+q[4]+' monedas.','<button onclick="aceptar(\''+n+'\')">Aceptar</button><button onclick="hide()">Ahora no</button>');
 else if(m.e==1)ventana(t,'Todavía te falta. Ve a '+Q.lugar+'.','<button onclick="hide()">Voy</button>');
 else ventana(t,q[3]+'<br><br>Recibes '+q[4]+' monedas.','<button onclick="entregar(\''+n+'\')">Entregar</button>')}
function aceptar(n){mis(n).e=1;save();hide();say('Misión aceptada. Sigue la flecha amarilla.')}
function entregar(n){var m=mis(n);g.gold+=MIS[n].pasos[m.p][4];m.p++;m.e=0;save();hide();
 /* la siguiente parte se ofrece enseguida */
 if(m.p<3)hablar(E.find(function(e){return e.k=='npc'&&e.p.n==n})||{p:{n:n},q:0});else say('¡Cadena de '+n+' completada!')}
function objetivo(e){var m=mis(e.n),q=MIS[e.n].pasos[m.p];m.e=2;save();say(q[2]+' Vuelve con '+e.n+'.')}
/* pone o quita en el mapa los puntos de las misiones en curso */
function marcas(){for(var n in MIS){var m=mis(n),h=E.find(function(e){return e.k=='obj'&&e.n==n}),debe=m.e==1&&m.p<3;
 if(debe&&!h)E.push({k:'obj',n:n,x:MIS[n].x,y:MIS[n].y});else if(!debe&&h)E.splice(E.indexOf(h),1)}}
function diario(){var h='';for(var n in MIS){var m=mis(n),Q=MIS[n];
  h+='<b>'+n+'</b><br><span class=s>'+(m.p>=3?'Completada':m.e==0?'Parte '+(m.p+1)+'/3: habla con '+n:m.e==1?Q.pasos[m.p][0]+' ('+(m.p+1)+'/3): ve a '+Q.lugar:Q.pasos[m.p][0]+': vuelve con '+n)+'</span><br>'}
 ventana('Misiones',h,'<button onclick="hide()">Cerrar</button>')}
(function(){var b=document.createElement('button');b.textContent='Misiones';b.onclick=function(){if(!ov())diario()};b.className='juego';b.style.cssText='position:absolute;right:8px;top:74px';document.body.insertBefore(b,$('ov'))})();
/* flecha amarilla hacia cada destino o entrega que quede fuera de la pantalla */
function flechas(){for(var n in MIS){var m=mis(n);if(m.p>=3||!m.e)continue;
 var d=m.e==1?MIS[n]:NPC.find(function(p){return p.n==n}),s=sp(d.x,d.y);
 if(s[0]>20&&s[0]<W-20&&s[1]>60&&s[1]<H-80)continue;
 var a=Math.atan2(s[1]-H/2,s[0]-W/2),r=Math.min((W/2-28)/Math.abs(Math.cos(a)),(H/2-130)/Math.abs(Math.sin(a))),x=W/2+Math.cos(a)*r,y=H/2+Math.sin(a)*r;
 poly([x+Math.cos(a)*14,y+Math.sin(a)*14,x+Math.cos(a+2.4)*12,y+Math.sin(a+2.4)*12,x+Math.cos(a-2.4)*12,y+Math.sin(a-2.4)*12],'#ffd34d','#000');
 lab(n,x,y+26,'#ffd34d')}}
function parar(){mv=null;P=[];tg=null}
function abrir(n,d){parar();d.z=Z;Z=Math.max(.6,Math.min(1.8,(W-16)/(n*TW)));d.M=M;d.BI=BI;d.E=E;d.N=N;dentro=d;N=n;M=[];BI=[];
 var c=n>>1;E=[{k:'salida',x:c,y:n-1}];
 for(var i=0;i<N*N;i++)M[i]=12;
 d.yo={x:c,y:n-2};set(c,n-1,17);pf.x=c;pf.y=n-2;cam={x:c,y:c}}
function entrar(e){var i=e.i;
 abrir(7,{c:e.c,piso:i%3});
 MUEBLES[i%MUEBLES.length].forEach(function(m){set(m[0],m[1],m[2])})}
function local(b){var L=LOCALES[b.n];
 abrir(9,{c:b.c,piso:L.piso,local:b,ropa:L.ropa,quien:L.quien});
 L.m.forEach(function(m){set(m[0],m[1],m[2])});
 for(var x=2;x<=6;x++){set(x,0,24);set(x,1,24);set(x,2,22)}
 E.push({k:'mostr',x:4,y:2,b:b})}
function salir(){parar();Z=dentro.z;M=dentro.M;BI=dentro.BI;E=dentro.E;N=dentro.N;dentro=null;pf.x=g.x;pf.y=g.y;centrar();save()}
/* ciclo de día y noche: dura CICLO ms. Devuelve 0 de día y 1 de noche cerrada. hora fija el momento (0 a 1) para probar */
var CICLO=240000,hora=null,luces=[];
function momento(){return hora!=null?hora:(Date.now()%CICLO)/CICLO}
function oscuro(){var h=momento();return h<.45?0:h<.57?(h-.45)/.12:h<.88?1:(1-h)/.12}
function cielo(){var n=oscuro();if(!n)return;
 var ocaso=Math.max(0,1-Math.abs(n-.5)*2);
 cx.fillStyle='rgba(255,120,40,'+.18*ocaso+')';cx.fillRect(0,0,W,H);
 cx.fillStyle='rgba(8,14,60,'+.58*n+')';cx.fillRect(0,0,W,H);
 cx.globalCompositeOperation='lighter';
 luces.forEach(function(l){var r=l[2]*Z;if(l[0]+r<0||l[0]-r>W||l[1]+r<0||l[1]-r>H)return;var g0=cx.createRadialGradient(l[0],l[1],0,l[0],l[1],r);
  g0.addColorStop(0,'rgba(255,180,80,'+.4*n+')');g0.addColorStop(1,'rgba(255,180,80,0)');cx.fillStyle=g0;cx.fillRect(l[0]-r,l[1]-r,2*r,2*r)});
 cx.globalCompositeOperation='source-over'}
function mueble(sx,sy,tt){var z=Z;
 function bloque(h,a,b,c){var k=h?'#2a1c1899':null;if(h)elip(sx+5*z,sy+3*z,HW*.8,HH*.7,'#0003');poly([sx-HW*.8,sy,sx,sy+HH*.8,sx,sy+HH*.8-h,sx-HW*.8,sy-h],b,k);poly([sx,sy+HH*.8,sx+HW*.8,sy,sx+HW*.8,sy-h,sx,sy+HH*.8-h],c,k);poly([sx,sy-HH*.8-h,sx+HW*.8,sy-h,sx,sy+HH*.8-h,sx-HW*.8,sy-h],a,k)}
 if(tt==24)return;
 if(tt==18){bloque(9*z,'#c8463f','#8a5a2a','#6b4420');rect(sx-8*z,sy-26*z,16*z,13*z,'#8a5a2a');rect(sx-5*z,sy-24*z,10*z,9*z,'#e8c98a')}
 else if(tt==19){poly([sx-7*z,sy-12*z,sx+7*z,sy-12*z,sx+5*z,sy,sx-5*z,sy],'#b8633a');[-9,-4,0,4,9].forEach(function(d){line([sx,sy-12*z,sx+d*z,sy-(28-Math.abs(d))*z],'#3d9440',3*z)})}
 else if(tt==20){bloque(14*z,'#a8743a','#8a5a2a','#6b4420');rect(sx-9*z,sy-28*z,18*z,12*z,'#3a3a40');ci(sx-3*z,sy-22*z,3.5*z,'#999');rect(sx+3*z,sy-25*z,4*z,3*z,'#ffd34d')}
 else if(tt==21){bloque(16*z,'#4a4a50','#e6e0d0','#c4beae');ci(sx-5*z,sy-17*z,3*z,'#ff7a30');rect(sx+2*z,sy-24*z,9*z,7*z,'#9aa0a8')}
 else if(tt==22){bloque(18*z,'#d8b070','#8a5a2a','#6b4420')}
 else if(tt==23){elip(sx,sy,10*z,5*z,'#6b4420');rect(sx-10*z,sy-20*z,20*z,20*z,'#8a5a2a');elip(sx,sy-20*z,10*z,5*z,'#a8743a');rect(sx-10*z,sy-15*z,20*z,2*z,'#444');rect(sx-10*z,sy-6*z,20*z,2*z,'#444')}
 else if(tt==25){bloque(30*z,'#a8adb4','#7d838c','#5f656e');ci(sx+6*z,sy-14*z,4*z,'#f0c040');ci(sx+6*z,sy-14*z,1.5*z,'#333')}
 else if(tt==26){elip(sx-5*z,sy-7*z,8*z,9*z,'#c8a86a');elip(sx+6*z,sy-5*z,7*z,8*z,'#b89858');elip(sx,sy-16*z,6*z,6*z,'#d8bc80')}
 else if(tt==14){line([sx,sy,sx,sy-14*z],'#5a3a1e',5*z);bloque(0,'#0003','#0000','#0000');poly([sx-HW*.6,sy-14*z,sx,sy-14*z-HH*.6,sx+HW*.6,sy-14*z,sx,sy-14*z+HH*.6],'#a8743a');ci(sx,sy-17*z,3*z,'#f0c040')}
 else if(tt==15){bloque(10*z,'#f4f1e8','#8a5a2a','#6b4420');poly([sx,sy-10*z-HH*.1,sx+HW*.6,sy-10*z+HH*.2,sx,sy-10*z+HH*.7,sx-HW*.6,sy-10*z+HH*.2],'#c8463f')}
 else{bloque(34*z,'#a8743a','#8a5a2a','#6b4420');for(var i=0;i<3;i++){rect(sx-HW*.6+i*7*z,sy-24*z+i*3*z,5*z,7*z,['#c8463f','#4a90c8','#f0c040'][i])}}}
/* paredes: solo las dos del fondo, para que no tapen el cuarto al girar */
function pared(sx,sy,izq,der,n){var h=58*Z,s=SH(dentro.c);
 [[izq,sx-HW,sy,sx,sy-HH,s[1]],[der,sx,sy-HH,sx+HW,sy,s[2]]].forEach(function(p){if(!p[0])return;
  function f(u0,u1,v0,v1,c){var ax=p[1]+(p[3]-p[1])*u0,ay=p[2]+(p[4]-p[2])*u0,bx=p[1]+(p[3]-p[1])*u1,by=p[2]+(p[4]-p[2])*u1;
   poly([ax,ay-v0*h,bx,by-v0*h,bx,by-v1*h,ax,ay-v1*h],c)}
  f(0,1.02,0,1,p[5]);f(0,1.02,0,.28,'#0000002a');f(0,1.02,.28,.32,'#f7f1e0');f(0,1.02,.95,1.04,'#f7f1e0');f(0,1.02,0,.05,'#4a2f1c');
  if(n%3==1){f(.1,.9,.42,.85,'#f7f1e0');f(.18,.82,.46,.81,oscuro()>.5?'#1c2a55':'#8fd4ee');f(.48,.52,.46,.81,'#f7f1e0');f(.18,.82,.62,.65,'#f7f1e0')}
  else if(n%5==3){f(.25,.75,.5,.78,'#6b4420');f(.32,.68,.54,.74,'#8fd4ee');f(.32,.68,.54,.61,'#4e9e44')}})}
/* cámara libre: punto del mapa que queda en el centro. Se arrastra con el dedo; el botón la vuelve al personaje */
var cam=null,peleando=false;
function centrar(){cam={x:pf.x,y:pf.y}}
function arrastrar(dx,dy){seguir_(false);var a=dx/(TW/2*Z),b=dy/(TH/2*Z),r=rp(cam.x,cam.y),u=ur(r[0]-(a+b)/2,r[1]-(b-a)/2);
 cam={x:Math.max(0,Math.min(N-1,u[0])),y:Math.max(0,Math.min(N-1,u[1]))}}
/* un toque centra; dos toques seguidos dejan la cámara siguiendo al personaje (arrastrar u otro toque la suelta) */
var seguir=false,bCen=document.createElement('button'),ultimo=-1000;
function seguir_(v){seguir=v;bCen.textContent=v?'Fijada':'Centrar';bCen.style.background=v?'#b8860b':''}
bCen.onclick=function(){var t=Date.now();seguir_(t-ultimo<400);ultimo=seguir?-1000:t;centrar()};
seguir_(false);$('bar').insertBefore(bCen,$('bar').lastElementChild);
function rp(x,y){return rot==0?[x,y]:rot==1?[N-1-y,x]:rot==2?[N-1-x,N-1-y]:[y,N-1-x]}
function ur(a,b){return rot==0?[a,b]:rot==1?[b,N-1-a]:rot==2?[N-1-a,N-1-b]:[N-1-b,a]}
function sp(x,y){var r=rp(x,y);return[(r[0]-r[1])*HW+camx,(r[0]+r[1])*HH+camy,r[0]+r[1]]}
function rt(d){rot=(rot+d+4)%4;hud()}
function zm(d){Z=Math.max(.6,Math.min(2.2,Z+d))}
addEventListener('wheel',function(e){zm(e.deltaY<0?.1:-.1)});
var SC={};
function SH(c){if(SC[c])return SC[c];var n=parseInt(c.slice(1),16),r=n>>16,gg=n>>8&255,b=n&255;
 function f(k){return'rgb('+Math.min(255,r*k|0)+','+Math.min(255,gg*k|0)+','+Math.min(255,b*k|0)+')'}
 return SC[c]=[f(1.12),f(.92),f(.7)]}
function poly(a,c,borde){cx.fillStyle=c;cx.beginPath();cx.moveTo(a[0],a[1]);for(var i=2;i<a.length;i+=2)cx.lineTo(a[i],a[i+1]);cx.closePath();cx.fill();if(borde){cx.strokeStyle=borde;cx.lineWidth=Math.max(1,Z);cx.lineJoin='round';cx.stroke()}}
function ci(x,y,r,c){cx.fillStyle=c;cx.beginPath();cx.arc(x,y,r,0,7);cx.fill()}
function lab(t,x,y,c){cx.font='bold 11px system-ui';cx.textAlign='center';cx.lineWidth=3;cx.lineJoin='round';cx.strokeStyle='#000b';cx.strokeText(t,x,y);cx.fillStyle=c||'#fff';cx.fillText(t,x,y)}
function line(a,c,w){cx.strokeStyle=c;cx.lineWidth=w;cx.beginPath();cx.moveTo(a[0],a[1]);for(var i=2;i<a.length;i+=2)cx.lineTo(a[i],a[i+1]);cx.stroke()}
function rect(x,y,w,h,c){cx.fillStyle=c;cx.fillRect(x,y,w,h)}
/* punto sobre una pared: u de 0 a 1 a lo largo, v en altura. lado -1 izquierda, 1 derecha */
function pw(sx,sy,lado,u,v){return lado<0?[sx-HW+HW*u,sy+HH*u-v]:[sx+HW*u,sy+HH-HH*u-v]}
function quad(sx,sy,l,u0,u1,v0,v1,c){poly([].concat(pw(sx,sy,l,u0,v0),pw(sx,sy,l,u1,v0),pw(sx,sy,l,u1,v1),pw(sx,sy,l,u0,v1)),c)}
/* casa colonial: zócalo, ventanas con rejas, cornisa blanca y techo de tejas */
function box(sx,sy,c,h,door,name){var s=SH(c),w=HW,q=HH,z=Z;
 [-1,1].forEach(function(l){
  quad(sx,sy,l,0,1,0,h,s[l<0?1:2]);
  quad(sx,sy,l,0,1,0,6*z,'#0003');
  if(door&&l<0)return;
  quad(sx,sy,l,.28,.72,8*z,h*.76,'#f7f1e0');
  quad(sx,sy,l,.34,.66,10*z,h*.7,'#3b5560');
  for(var i=1;i<4;i++){var u=.34+i*.08;line([].concat(pw(sx,sy,l,u,10*z),pw(sx,sy,l,u,h*.7)),'#1c1c1c',z)}});
 if(door){quad(sx,sy,-1,.55,.95,0,h*.72,'#f7f1e0');quad(sx,sy,-1,.6,.9,0,h*.67,'#2e6b5e')}
 [-1,1].forEach(function(l){quad(sx,sy,l,0,1,h-4*z,h,'#f7f1e0')});
 var top=sy-h,pk=top-12*z;
 poly([sx-w,top,sx,top-q,sx,pk],'#c8663f');poly([sx,top-q,sx+w,top,sx,pk],'#b9582f');
 poly([sx-w,top,sx,top+q,sx,pk],'#b04e2c');poly([sx,top+q,sx+w,top,sx,pk],'#8f3d22');
 for(var i=1;i<4;i++){var u=i/4;line([sx-w+w*u,top+q*u,sx,pk],'#0003',z);line([sx+w*u,top+q-q*u,sx,pk],'#0003',z)}
 line([sx-w,top,sx,top+q,sx+w,top],'#6a2a18',1.5*z);line([sx,pk,sx,top+q],'#e08a60',1.5*z);
 }
/* Mercado, Banco y Taberna: un solo edificio de 3x3. cara -1 izquierda, 1 derecha, 0 puerta al fondo */
function edificio(sx,sy,b,cara,pos){var w=HW,q=HH,z=Z,s=SH(b.c),h=52*z,top=sy-h*1;
 HW=w*3;HH=q*3;
 [-1,1].forEach(function(l){
  quad(sx,sy,l,0,1,0,h,s[l<0?1:2]);quad(sx,sy,l,0,1,0,6*z,'#0003');
  for(var i=0;i<3;i++){var u=i/3;
   if(l==cara&&i==pos){quad(sx,sy,l,u+.06,u+.27,0,h*.76,'#f7f1e0');quad(sx,sy,l,u+.09,u+.24,0,h*.7,'#2e6b5e');continue}
   quad(sx,sy,l,u+.08,u+.25,12*z,h*.72,'#f7f1e0');quad(sx,sy,l,u+.1,u+.23,14*z,h*.68,'#3b5560');
   for(var j=1;j<3;j++){var v=u+.1+j*.043;line([].concat(pw(sx,sy,l,v,14*z),pw(sx,sy,l,v,h*.68)),'#1c1c1c',z)}}
  quad(sx,sy,l,0,1,h-5*z,h,'#f7f1e0')});
 var pk=top-30*z;
 poly([sx-HW,top,sx,top-HH,sx,pk],'#c8663f');poly([sx,top-HH,sx+HW,top,sx,pk],'#b9582f');
 poly([sx-HW,top,sx,top+HH,sx,pk],'#b04e2c');poly([sx,top+HH,sx+HW,top,sx,pk],'#8f3d22');
 for(var i=1;i<8;i++){var u=i/8;line([sx-HW+HW*u,top+HH*u,sx,pk],'#0003',z);line([sx+HW*u,top+HH-HH*u,sx,pk],'#0003',z)}
 for(var k=1;k<5;k++){var f=k/5;line([sx-HW*(1-f),top-30*z*f,sx,top+HH*(1-f)-30*z*f,sx+HW*(1-f),top-30*z*f],'#0004',1.5*z)}
 line([sx-HW,top,sx,top+HH,sx+HW,top],'#6a2a18',2*z);line([sx,pk,sx,top+HH],'#e08a60',2*z);
 HW=w;HH=q;lab(b.n,sx,pk-8*z,'#ffd34d')}
/* detalles del suelo: fijos por casilla (no parpadean) */
function azar(x,y,n){var v=Math.sin(x*127.1+y*311.7+n*74.7)*43758.5453;return v-Math.floor(v)}
function elip(x,y,a,b,c){cx.fillStyle=c;cx.beginPath();cx.ellipse(x,y,a,b,0,0,7);cx.fill()}
function suelo(tt,x,y,sx,sy,t){var z=Z,i,a=azar(x,y,1),px=sx+(azar(x,y,2)-.5)*HW,py=sy+(azar(x,y,3)-.5)*HH;
 if(tt==0||tt==3){
  for(i=0;i<2;i++){var u=sx+(azar(x,y,4+i)-.5)*HW*1.1,v=sy+(azar(x,y,6+i)-.5)*HH*1.1;line([u-3*z,v-3*z,u,v,u+3*z,v-4*z],'#2f7a33',1.2*z)}
  if(a<.07){var c=['#fff','#ffd34d','#e8506a'][(x+y)%3];for(i=0;i<3;i++)ci(px+(i-1)*4*z,py-(i%2)*3*z,1.7*z,c)}
  else if(a>.95)elip(px,py,4*z,2.5*z,'#9a948a')}
 else if(tt==1||tt==6)for(i=0;i<4;i++)ci(sx+(azar(x,y,8+i)-.5)*HW,sy+(azar(x,y,12+i)-.5)*HH,z,i%2?'#0002':'#fff3')
 else if(tt==2){var o=Math.sin(t/600+x*1.3+y*.7)*5*z;line([px-6*z+o,py,px+o,py-2*z,px+6*z+o,py],'#fff5',1.2*z);
  /* espuma donde el agua toca tierra */
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var n=T(x+d[0],y+d[1]);if(n<0||n==2||n==1)return;
   var p=rp(d[0],d[1]),o0=rp(0,0),dx=p[0]-o0[0],dy=p[1]-o0[1],mx=sx+(dx-dy)*HW/2,my=sy+(dx+dy)*HH/2,ex=(dx+dy)*HW/2,ey=(dx-dy)*HH/2;
   line([mx-ex,my+ey,mx+ex,my-ey],'rgba(255,255,255,'+(.55+.3*Math.sin(t/400+x+y))+')',2.5*z)})}
 else if(tt==7)line([sx-HW*.7,sy,sx,sy-HH*.7,sx+HW*.7,sy,sx,sy+HH*.7,sx-HW*.7,sy],'#0001',z)}
/* criaturas: cuerpo con volumen; las de más nivel llevan cuernos o corona */
function bicho(x,y,c,nivel,t,f){var z=Z,b=Math.sin(t/300+f)*2*z,s=SH(c),m=y-11*z+b;
 line([x-5*z,y-4*z,x-6*z,y],s[2],3*z);line([x+5*z,y-4*z,x+6*z,y],s[2],3*z);
 if(nivel>0)[-1,1].forEach(function(l){poly([x+l*3*z,m-8*z,x+l*11*z,m-15*z,x+l*9*z,m-4*z],'#e8dcc0')});
 elip(x,m,11*z,10*z,s[2]);elip(x-z,m-z,9.5*z,8.5*z,s[1]);elip(x-4*z,m-5*z,3.5*z,2.5*z,'#fff4');
 [-1,1].forEach(function(l){ci(x+l*4*z,m-2*z,2.8*z,'#fff');ci(x+l*3.6*z,m-1.5*z,1.4*z,'#200');line([x+l*7*z,m-7*z,x+l*1.5*z,m-4.5*z],'#200',1.5*z)});
 line([x-3*z,m+4*z,x,m+3*z,x+3*z,m+4*z],'#200',1.5*z);
 if(nivel>1)poly([x-5*z,m-9*z,x-5*z,m-16*z,x-2*z,m-12*z,x,m-17*z,x+2*z,m-12*z,x+5*z,m-16*z,x+5*z,m-9*z],'#f0c040')}
/* MOBS: each enemy type has its own drawing in local units (1 unit = 1 px at zoom 1, ground at y=0, facing +x).
   mob() handles facing, walking and the alert mark, then returns the label height. Unknown types fall back to bicho(). */
var MOBS={'Jutía gigante':jutia,'Güije':guije,'Bandido':bandido};
function mob(e,x,y,t){var T0=ET[e.t],f=MOBS[T0.n];
 if(!f){bicho(x,y,T0.c,e.t,t,e.x);return 31}
 /* facing follows on-screen movement, so it stays right when the view is rotated */
 var ax=sp(e.fx!=null?e.fx:e.x,e.fy!=null?e.fy:e.y)[0],bx=sp(e.x,e.y)[0],anda=Math.abs(bx-ax)>.5||(e.fy!=null&&Math.abs(e.y-e.fy)>.02);
 if(Math.abs(bx-ax)>.5)e.dir=bx>ax?1:-1;
 var fase=t/110+e.x*3+e.y*7,alto;
 cx.save();cx.translate(x,y);cx.scale((e.dir||1)*Z,Z);cx.lineCap='round';cx.lineJoin='round';
 alto=f(fase,anda,t,T0);
 cx.restore();
 /* red mark when it has seen you and will chase */
 if(!pueblo(g.x,g.y)&&lejos(e,g)<=VISTA&&performance.now()>libreHasta){var k=y-(alto+14)*Z+Math.sin(t/120)*1.5*Z;
  cx.save();cx.font='bold '+(15*Z|0)+'px system-ui';cx.textAlign='center';cx.lineWidth=3;cx.strokeStyle='#000';cx.strokeText('!',x,k);cx.fillStyle='#ff5a4a';cx.fillText('!',x,k);cx.restore()}
 return alto+6}
function ov_(x,y,a,b,c){cx.fillStyle=c;cx.beginPath();cx.ellipse(x,y,a,b,0,0,7);cx.fill()}
function ln(a,c,w){cx.strokeStyle=c;cx.lineWidth=w;cx.beginPath();cx.moveTo(a[0],a[1]);for(var i=2;i<a.length;i+=2)cx.lineTo(a[i],a[i+1]);cx.stroke()}
/* Jutía conga: big round rodent, short ears, blunt snout, whiskers and a thick tail */
function jutia(f,anda,t){
 var hop=anda?-Math.abs(Math.sin(f))*2.4:0,res=anda?0:Math.sin(t/380)*.6,p=anda?Math.sin(f)*2.2:0;
 cx.translate(0,hop);
 cx.strokeStyle='#5a3a20';cx.lineWidth=3.4;cx.beginPath();cx.moveTo(-11,-6);cx.quadraticCurveTo(-19,-4+p*.4,-23,-9+p*.6);cx.stroke();
 ov_(-7+p,-1.2,3.2,1.8,'#3e2716');ov_(6-p,-1.2,3.2,1.8,'#3e2716');
 ov_(-1,-9-res,13.5,9.5+res,'#6e4628');
 ov_(-1.5,-10-res,12.5,8.5+res,'#8a5a32');
 ov_(2,-5.5,8,3.6,'#c79d6c');
 ov_(-5,-15-res,6,2.6,'#a87444');
 ov_(-4+p*.6,-1.5,3,1.7,'#4a2f1a');ov_(8-p*.6,-1.5,3,1.7,'#4a2f1a');
 var hy=-12-res;
 ov_(11,hy,7.2,6.2,'#8a5a32');
 ov_(8,hy-6,2.6,3.2,'#6e4628');ov_(8.3,hy-5.6,1.4,2,'#d79a8c');
 ov_(17,hy+1,3.6,2.8,'#6b4226');
 ov_(19.8,hy+.2,1.3,1,'#e59a9a');
 cx.fillStyle='#f4efe0';cx.fillRect(16.6,hy+3,1.6,1.8);
 ov_(13.2,hy-2,1.7,1.9,'#140c06');ov_(13.7,hy-2.6,.6,.6,'#fff');
 ln([18,hy+1.6,24,hy],'#2a1a0e88',.6);ln([18,hy+2.2,24,hy+3],'#2a1a0e88',.6);
 return 26}
/* Güije: river imp from Cuban folklore. Small, dark wet skin, pointed ears, glowing eyes and river weed for hair */
function guije(f,anda,t){
 var sw=Math.sin(t/420)*.08,p=anda?Math.sin(f)*2.5:0,b=anda?-Math.abs(Math.sin(f))*1.6:Math.sin(t/300)*.5;
 cx.rotate(sw);cx.translate(0,b);
 ln([-3,-11,-5+p,-5,-4+p,0],'#123c46',2.6);ln([3,-11,5-p,-5,4-p,0],'#123c46',2.6);
 ov_(-4.5+p,0,3,1.3,'#0e2f37');ov_(4.5-p,0,3,1.3,'#0e2f37');
 ov_(0,-15,6.5,7.5,'#1f6878');ov_(.5,-13,4,4.6,'#58b0b4');
 ln([-5,-19,-9,-12-p*.4,-10,-6-p*.3],'#1f6878',2.2);ln([5,-19,9,-12+p*.4,10,-6+p*.3],'#1f6878',2.2);
 ln([-10,-6,-12,-4],'#0e2f37',1);ln([-10,-6,-10,-3.5],'#0e2f37',1);ln([10,-6,12,-4],'#0e2f37',1);ln([10,-6,10,-3.5],'#0e2f37',1);
 cx.fillStyle='#1f6878';
 cx.beginPath();cx.moveTo(-6,-29);cx.lineTo(-16,-35);cx.lineTo(-7,-24);cx.fill();
 cx.beginPath();cx.moveTo(6,-29);cx.lineTo(16,-35);cx.lineTo(7,-24);cx.fill();
 ov_(0,-28,8.2,7.2,'#1f6878');ov_(-2.5,-31,3.5,2,'#ffffff26');
 ln([-6,-33,-8,-37,-6,-40],'#2d6e3a',1.6);ln([-1,-35,-1,-40,1,-43],'#2d6e3a',1.6);ln([4,-34,7,-38,6,-41],'#2d6e3a',1.6);
 /* eyes glow more at night */
 var n=oscuro();if(n>.2){cx.globalAlpha=.35*n;ov_(-3.2,-28,4,4,'#ffe066');ov_(3.2,-28,4,4,'#ffe066');cx.globalAlpha=1}
 ov_(-3.2,-28,2.3,2.7,'#ffe066');ov_(3.2,-28,2.3,2.7,'#ffe066');
 ov_(-3,-28,.7,2,'#1a1400');ov_(3.4,-28,.7,2,'#1a1400');
 ln([-3,-23.5,0,-22.5,3,-23.5],'#0b232a',1.2);
 if(!anda){var d=(t/900)%1;cx.globalAlpha=1-d;ov_(-8,-6+d*6,.9,1.3,'#8fd4ee');cx.globalAlpha=1}
 return 40}
/* Bandido: a person with a wide hat, a red bandana over the face and a machete */
function bandido(f,anda,t){
 cx.save();cx.scale(1/Z,1/Z);persona(0,0,'#5a3a5a',anda?f*.7:0,'#3a2a1e');cx.restore();
 /* bandana sits below the eyes (persona's head is centred at y=-27) */
 cx.fillStyle='#b8322a';cx.beginPath();cx.moveTo(-6.1,-24.8);cx.lineTo(6.1,-24.8);cx.lineTo(5.4,-21.6);cx.lineTo(0,-19.4);cx.lineTo(-5.4,-21.6);cx.fill();
 ln([-5.6,-23.6,-2.5,-23],'#ffffff55',.8);ln([-6,-24.5,-8.5,-22,-9,-19],'#b8322a',1.4);
 var sw=anda?Math.sin(f*.7)*2:Math.sin(t/500);
 ln([8.5,-11,9.5,-14],'#3a241a',2.4);
 ln([9.5,-14,15+sw,-27],'#cfd6dc',2.6);ln([10.5,-15,15.5+sw,-26],'#ffffff88',.7);
 return 44}
/* palma real: tronco liso y claro, capitel verde y penacho */
function tree(sx,sy){var z=Z,top=sy-46*z;
 elip(sx+8*z,sy+2*z,16*z,6*z,'#0003');
 poly([sx-3*z,sy,sx+3*z,sy,sx+2*z,top+9*z,sx-2*z,top+9*z],'#cfcabb');
 rect(sx-.5*z,top+9*z,2*z,sy-top-9*z,'#0002');
 for(var k=1;k<5;k++)line([sx-2.5*z,sy-k*7*z,sx+2.5*z,sy-k*7*z],'#0002',z);
 rect(sx-2*z,top,4*z,10*z,'#4f9a3a');
 cx.lineCap='round';
 [[-24,6],[-18,-9],[-6,-17],[8,-16],[20,-7],[24,8],[-13,12],[13,13]].forEach(function(f,i){
  cx.strokeStyle=i%2?'#2f7d34':'#3d9440';cx.lineWidth=3.5*z;cx.beginPath();cx.moveTo(sx,top);cx.quadraticCurveTo(sx+f[0]*.55*z,top+(f[1]-12)*z,sx+f[0]*z,top+f[1]*z);cx.stroke();
  for(var j=1;j<4;j++){var u=j/4,a=2*u*(1-u),b=u*u,px=sx+a*f[0]*.55*z+b*f[0]*z,py=top+a*(f[1]-12)*z+b*f[1]*z;line([px,py,px+f[0]*.1*z,py+6*z],cx.strokeStyle,1.5*z)}});
 ci(sx-2*z,top+3*z,2.5*z,'#7a5a2a');ci(sx+3*z,top+4*z,2.5*z,'#8a6a30')}
function canaveral(sx,sy,t,x){var z=Z;
 for(var i=0;i<5;i++){var a=sx+(i-2)*8*z,b=sy+(i%2?5:-3)*z,v=Math.sin(t/600+x+i)*2*z;
  line([a,b,a+v,b-17*z],'#b6c95a',2*z);line([a+v-5*z,b-14*z,a+v,b-19*z,a+v+5*z,b-15*z],'#6fae3c',1.5*z)}}
function roca(sx,sy,v){var z=Z,h=(14+v*5)*z;
 poly([sx-HW,sy,sx,sy+HH,sx,sy+HH-h,sx-HW,sy-h],'#7d746a');poly([sx,sy+HH,sx+HW,sy,sx+HW,sy-h,sx,sy+HH-h],'#625a52');
 poly([sx,sy-HH-h,sx+HW,sy-h,sx,sy+HH-h,sx-HW,sy-h],'#958b7e')}
function boca(sx,sy){var z=Z;roca(sx,sy,3);
 cx.fillStyle='#120d0a';cx.beginPath();cx.ellipse(sx,sy+2*z,14*z,20*z,0,Math.PI,2*Math.PI);cx.fill();lab('Cueva',sx,sy-40*z,'#ffd34d')}
function fuente(sx,sy,t){var z=Z;
 cx.fillStyle='#e6e0d0';cx.beginPath();cx.ellipse(sx,sy,22*z,11*z,0,0,7);cx.fill();
 cx.fillStyle='#4fb6d0';cx.beginPath();cx.ellipse(sx,sy-z,17*z,8*z,0,0,7);cx.fill();
 rect(sx-2*z,sy-20*z,4*z,19*z,'#e6e0d0');
 for(var i=-1;i<2;i+=2){var k=Math.sin(t/200)*z;line([sx,sy-21*z,sx+i*8*z,sy-20*z+k,sx+i*11*z,sy-5*z],'#cdf2ff',1.5*z)}}
/* APARIENCIA: indices into these palettes, validated on the server by clean_look() (same ranges) */
var LOOK={
 piel:['#f1c9a5','#e0ac80','#c68a5e','#9a6440','#6e452b'],
 pelo:['Corto','Largo','Rizado','Moño','Rapado'],
 cpelo:['#1c1410','#3a241a','#7a4a24','#c9a050','#a8a8a8','#a83a22'],
 camisa:['#e0584a','#4a8ae0','#c05ae0','#4f9a3a','#e8a040','#3ab0a0','#d05080','#f4f1e8'],
 pantalon:['#34497a','#3b3b3b','#5a4a32','#e8e2d0','#2f5a3a'],
 sombrero:['Ninguno','Sombrero de yarey','Gorra','Pañuelo','Sombrero vaquero','Boina'],
 accesorio:['Nada','Gafas de sol','Flor en el pelo','Bigote','Guitarra a la espalda','Collar de semillas']};
var LOOK_MAX={piel:4,pelo:4,cpelo:5,camisa:7,pantalon:4,sombrero:5,accesorio:5};
/* pieces sold in the Market; anything else is free. Same ids and indexes as public.cosmetics */
var PREMIUM={sombrero:{4:'sombrero_vaquero',5:'boina'},accesorio:{1:'gafas',2:'flor',3:'bigote',4:'guitarra',5:'collar'}};
function tienePieza(k,v,items){var id=PREMIUM[k]&&PREMIUM[k][v];return!id||(items||[]).indexOf(id)>=0}
function lookLimpio(L){var o={};L=L||{};for(var k in LOOK_MAX){var v=L[k];o[k]=(typeof v=='number'&&v>=0&&v<=LOOK_MAX[k])?v|0:0}return o}
/* persona: legs, shirt, arms, head, hair and hat. paso = walking phase.
   With a look (L) the skin, hair, clothes and hat come from it; without one (NPCs) camisa/sombrero are used as before */
/* P = emote {id, t: ms since it started}: saludo, baile, aplauso, sentado, risa, corazon */
function persona(x,y,camisa,paso,sombrero,L,P){var z=Z,em=P&&P.id,et=P?P.t:0;
 if(em=='baile')paso=et/170;
 var a=Math.sin(paso)*3*z,b=-Math.abs(Math.sin(paso))*1.5*z,o='#2a1c18';
 if(em=='baile')b-=Math.abs(Math.sin(et/170))*2.5*z;
 if(em=='sentado'){a=0;b=5*z}
 if(em=='risa')x+=Math.sin(et/45)*.6*z;
 if(L){L=lookLimpio(L);camisa=LOOK.camisa[L.camisa];sombrero=L.sombrero==1?'#e8d9a0':null}
 var s=SH(camisa.length==4?'#'+camisa[1]+camisa[1]+camisa[2]+camisa[2]+camisa[3]+camisa[3]:camisa),
  piel=L?LOOK.piel[L.piel]:'#e0ac80',pielM=L?SH(piel)[1]:'#d9a57a',pant=L?LOOK.pantalon[L.pantalon]:'#34497a',
  pelo=L?L.pelo:0,cp=L?LOOK.cpelo[L.cpelo]:'#3a241a';
 cx.lineCap='round';cx.lineJoin='round';
 var hy=y-27*z+b;
 /* long hair is drawn first so the body and face sit in front of it: it falls behind the head onto the back */
 if(pelo==1){var pl=[x-7.6*z,hy-2*z,x+7.6*z,hy-2*z,x+8*z,hy+9*z,x+5*z,hy+11.5*z,x-5*z,hy+11.5*z,x-8*z,hy+9*z];poly(pl,cp,o)}
 /* guitar slung across the back: drawn before the body */
 /* body peeks out at the hip, neck and headstock rise past the shoulder so it reads from the front */
 if(L&&L.accesorio==4){line([x-4*z,y-12*z+b,x+10*z,y-37*z+b],o,3.4*z);line([x-4*z,y-12*z+b,x+10*z,y-37*z+b],'#6b4220',2.2*z);
  poly([x+8.6*z,y-36*z+b,x+12.4*z,y-38.4*z+b,x+13.2*z,y-41.6*z+b,x+9.6*z,y-39.6*z+b],'#3a241a');
  elip(x-6*z,y-11*z+b,6*z,7*z,o);elip(x-6*z,y-11*z+b,5.2*z,6.2*z,'#c27434');ci(x-5.6*z,y-11.6*z+b,1.6*z,'#2a1c18')}
 [[-3,a],[3,-a]].forEach(function(p){var px=x+p[0]*z,fy=em=='sentado'?y-4*z:y-z;line([px,y-9*z+b,px+p[1],fy],o,5*z);line([px,y-9*z+b,px+p[1],fy],pant,3.2*z);elip(px+p[1]+z,fy+z,3*z,1.8*z,'#3a241a')});
 function brazo(l,v){var m=[x+l*6*z,y-19*z+b,x+l*8.5*z+v,y-11*z+b];
  if(em=='saludo'&&l>0)m=[x+6*z,y-19*z+b,x+9*z+Math.sin(et/110)*2.2*z,y-31*z+b];
  else if(em=='aplauso'){var c=1.2+Math.abs(Math.sin(et/85))*2.4;m=[x+l*6*z,y-19*z+b,x+l*c*z,y-15*z+b]}
  else if(em=='baile'){var u=Math.sin(et/170+(l>0?Math.PI:0));m=[x+l*6*z,y-19*z+b,x+l*8*z,y-(25+u*4)*z+b]}
  else if(em=='sentado')m=[x+l*6*z,y-19*z+b,x+l*6.5*z,y-12*z+b];line(m,o,4.6*z);line(m,pielM,2.8*z);line([m[0],m[1],(m[0]+m[2])/2,(m[1]+m[3])/2],s[1],3.4*z);ci(m[2],m[3],1.7*z,pielM)}
 brazo(-1,-a*.6);brazo(1,a*.6);
 function torso(g,c){poly([x-6*z-g,y-21*z+b-g,x+6*z+g,y-21*z+b-g,x+5*z+g,y-8*z+b+g,x-5*z-g,y-8*z+b+g],c)}
 torso(z,o);torso(0,s[1]);poly([x+z,y-21*z+b,x+6*z,y-21*z+b,x+5*z,y-8*z+b,x+z,y-8*z+b],s[2]);
 line([x,y-20*z+b,x,y-11*z+b],'#0004',z);rect(x-5*z,y-10*z+b,10*z,2*z,'#4a2f1c');
 ci(x,hy,7*z,o);ci(x,hy,6*z,piel);
 cx.fillStyle=cp;
 if(pelo==0||pelo==1||pelo==3){cx.beginPath();cx.arc(x,hy-z,6.2*z,Math.PI,2*Math.PI);cx.fill()}
 /* long hair: thin locks framing the face, outside the eyes */
 if(pelo==1)[-1,1].forEach(function(l){poly([x+l*6.4*z,hy-2*z,x+l*4.6*z,hy-1.5*z,x+l*5*z,hy+5*z,x+l*6.6*z,hy+6*z],cp)});
 if(pelo==3){ci(x,hy-8*z,3.4*z,o);ci(x,hy-8*z,2.7*z,cp)}
 if(pelo==2){[[-5,-2],[-3.5,-5],[0,-6.3],[3.5,-5],[5,-2],[-1.8,-4],[1.8,-4]].forEach(function(c){ci(x+c[0]*z,hy+c[1]*z,2.8*z,cp)})}
 if(pelo==4){cx.globalAlpha=.35;cx.beginPath();cx.arc(x,hy-z,6.1*z,Math.PI,2*Math.PI);cx.fill();cx.globalAlpha=1}
 [-1,1].forEach(function(l){elip(x+l*2.3*z,hy+.8*z,1.1*z,1.4*z,'#221');elip(x+l*4*z,hy+3*z,1.4*z,z,'#c8505055')});
 if(em=='risa'){elip(x,hy+3.8*z,2.2*z,1.5*z,'#5a1f18');elip(x,hy+3.2*z,1.8*z,.6*z,'#f4efe0')}
 else line([x-1.8*z,hy+3.5*z,x,hy+4.3*z,x+1.8*z,hy+3.5*z],'#8a4030',z);
 if(L){var A=L.accesorio;
  if(A==1){[-1,1].forEach(function(l){elip(x+l*2.5*z,hy+.8*z,2.2*z,1.6*z,'#111')});line([x-.6*z,hy+.4*z,x+.6*z,hy+.4*z],'#111',.8*z);elip(x-3*z,hy+.2*z,.7*z,.4*z,'#ffffff88')}
  else if(A==3){elip(x-1.7*z,hy+2.6*z,2*z,.85*z,cp=='#a8a8a8'?'#888':cp=='#c9a050'?'#9a7a3a':'#1c1410');elip(x+1.7*z,hy+2.6*z,2*z,.85*z,cp=='#a8a8a8'?'#888':cp=='#c9a050'?'#9a7a3a':'#1c1410')}
  else if(A==5){for(var i=0;i<9;i++){var u=i/8,ax=x-4.2*z+u*8.4*z,ay=y-21*z+b+Math.sin(u*Math.PI)*2.6*z;ci(ax,ay,.95*z,i%2?'#1a1410':'#b8322a')}}}
 if(sombrero){elip(x,hy-4.5*z,11*z,3.4*z,o);elip(x,hy-4.8*z,10*z,2.6*z,sombrero);
  poly([x-6*z,hy-5*z,x-4.5*z,hy-11*z,x+4.5*z,hy-11*z,x+6*z,hy-5*z],sombrero);rect(x-5.6*z,hy-7.5*z,11.2*z,2*z,'#7a3a2a')}
 else if(L&&L.sombrero==2){var gc=s[2];
  cx.fillStyle=o;cx.beginPath();cx.arc(x,hy-1.5*z,7*z,Math.PI,2*Math.PI);cx.fill();
  cx.fillStyle=gc;cx.beginPath();cx.arc(x,hy-1.5*z,6.3*z,Math.PI,2*Math.PI);cx.fill();
  elip(x+5*z,hy-1.6*z,5*z,1.6*z,o);elip(x+5*z,hy-1.9*z,4.4*z,1.1*z,gc);ci(x,hy-8*z,1.1*z,'#f4f1e8')}
 else if(L&&L.sombrero==3){
  cx.fillStyle='#c8463f';cx.beginPath();cx.arc(x,hy-.6*z,6.6*z,Math.PI*1.02,Math.PI*1.98);cx.fill();
  [-2.5,0,2.5].forEach(function(d){ci(x+d*z,hy-4.2*z,.7*z,'#f4f1e8')});
  poly([x-6*z,hy-z,x-10*z,hy+2*z,x-8.5*z,hy-2.5*z],'#a8352f')}
 else if(L&&L.sombrero==4){var vb='#6b4022',vc='#8a5530';
  elip(x,hy-4.2*z,12.5*z,3.6*z,o);elip(x,hy-4.5*z,11.8*z,3*z,vb);
  poly([x-5.8*z,hy-4.8*z,x-5*z,hy-11.5*z,x-1.2*z,hy-10*z,x,hy-11.2*z,x+1.2*z,hy-10*z,x+5*z,hy-11.5*z,x+5.8*z,hy-4.8*z],vc,o);
  rect(x-5.6*z,hy-7*z,11.2*z,1.6*z,'#3a241a')}
 else if(L&&L.sombrero==5){elip(x+.8*z,hy-4.6*z,8.2*z,3.6*z,o);elip(x+.8*z,hy-5*z,7.5*z,3*z,'#2e2e34');ci(x+.8*z,hy-8.2*z,1*z,'#2e2e34')}
 /* the flower goes over hair and hat, tucked by the ear */
 if(L&&L.accesorio==2){var fx=x+5.4*z,fy=hy-3*z;for(var k=0;k<5;k++){var an=k/5*Math.PI*2;ci(fx+Math.cos(an)*1.5*z,fy+Math.sin(an)*1.5*z,1.25*z,'#ff6fa8')}ci(fx,fy,.9*z,'#ffd34d')}}
/* GESTOS: {id, t0}. Sitting lasts until you walk; the rest play for GESTO_MS */
var GESTOS=[['saludo','Saludar'],['baile','Bailar'],['risa','Reír'],['aplauso','Aplaudir'],['sentado','Sentarse'],['corazon','Corazón']],GESTO_MS=3600,miGesto=null;
function gestoVivo(G){if(!G)return null;var t=Date.now()-G.t0;return(G.id=='sentado'||t<GESTO_MS)?{id:G.id,t:t}:null}
function hacerGesto(id){if(!GESTOS.some(function(x){return x[0]==id}))return;miGesto={id:id,t0:Date.now(),n:(miGesto?miGesto.n:0)+1};cerrarGestos()}
function menuGestos(){var m=$('gestos');if(!m.hidden)return cerrarGestos();
 m.innerHTML=GESTOS.map(function(x){return'<button onclick="hacerGesto(\''+x[0]+'\')">'+x[1]+'</button>'}).join('');m.hidden=false}
function cerrarGestos(){var m=$('gestos');if(m)m.hidden=true}
/* floating emote marks above the head (heart, laugh, music) */
function marcaGesto(P,x,y){if(!P)return;var z=Z,u=(P.t%1400)/1400;
 cx.save();cx.globalAlpha=1-u;
 if(P.id=='corazon'){var hx=x,hyy=y-u*14*z,s=4.2*z;cx.fillStyle='#ff4d6d';cx.beginPath();cx.moveTo(hx,hyy+s*.9);
  cx.bezierCurveTo(hx-s*1.6,hyy-s*.2,hx-s*.8,hyy-s*1.4,hx,hyy-s*.5);cx.bezierCurveTo(hx+s*.8,hyy-s*1.4,hx+s*1.6,hyy-s*.2,hx,hyy+s*.9);cx.fill()}
 else if(P.id=='risa'){cx.font='bold '+(11*z|0)+'px system-ui';cx.textAlign='center';cx.lineWidth=3;cx.strokeStyle='#000a';cx.strokeText('¡Ja, ja!',x,y-u*10*z);cx.fillStyle='#ffe066';cx.fillText('¡Ja, ja!',x,y-u*10*z)}
 else if(P.id=='baile'){[-1,1].forEach(function(l,i){var nx=x+l*7*z+Math.sin(P.t/200+i)*2*z,ny=y-((u+i*.5)%1)*14*z;
  cx.fillStyle='#9fe6c8';cx.beginPath();cx.ellipse(nx,ny,1.8*z,1.3*z,-.4,0,7);cx.fill();line([nx+1.6*z,ny,nx+1.6*z,ny-5.5*z,nx+3.6*z,ny-4.5*z],'#9fe6c8',.9*z)})}
 cx.restore()}
function sprite(e,t){if(e.k=='cueva')return;
 var s=sp(e.fx!=null?e.fx:e.x,e.fy!=null?e.fy:e.y),x=s[0],y=s[1],z=Z;
 cx.fillStyle='#0005';cx.beginPath();cx.ellipse(x,y,11*z,5*z,0,0,7);cx.fill();
 if(e.k=='en'){var T0=ET[e.t],alto=mob(e,x,y,t);lab(T0.n+' Nv'+T0.lv,x,y-alto*z,'#ffb0a0')}
 else if(e.k=='ch'){rect(x-10*z,y-14*z,20*z,13*z,'#8a5a2a');rect(x-10*z,y-16*z,20*z,4*z,'#a8743a');rect(x-10*z,y-9*z,20*z,3*z,'#f0c040');rect(x-2*z,y-10*z,4*z,5*z,'#f0c040')}
 else if(e.k=='re'){for(var i=-1;i<2;i++){var u=x+i*6*z;line([u,y,u+i*2*z,y-28*z],'#8fb83a',3.5*z);for(var j=1;j<4;j++)line([u-2*z,y-j*7*z,u+3*z,y-j*7*z],'#5d7a22',z);line([u+i*2*z-7*z,y-24*z,u+i*2*z,y-29*z,u+i*2*z+7*z,y-23*z],'#4f9a3a',2*z)}}
 else if(e.k=='pl'){var p=e.p,m=Math.abs(e.x-e.fx)+Math.abs(e.y-e.fy)>.05;var ge=m?null:gestoVivo(e.emo);persona(x,y,p.c,m?t/80:0,null,p.look,ge);marcaGesto(ge,x,y-50*z);lab(p.n+' Nv'+p.lv,x,y-40*z,'#ffe9a0');globo(e.id,x,y-52*z)}
 else if(e.k=='npc'){persona(x,y,e.p.c,0,'#e8d9a0');lab(e.p.n,x,y-40*z,'#bff0ff');var k=marca(e.p.n);if(k){cx.save();cx.font='bold '+22*z+'px system-ui';cx.textAlign='center';cx.lineWidth=4;cx.lineJoin='round';cx.strokeStyle='#000';var v=y-52*z+Math.sin(t/250)*2*z;cx.strokeText(k,x,v);cx.fillStyle=k=='…'?'#bbb':'#ffd34d';cx.fillText(k,x,v);cx.restore()}}
 else if(e.k=='obj'){var r=(9+Math.sin(t/200)*3)*z;elip(x,y,r*1.4,r*.7,'#ffd34d66');poly([x,y-26*z,x+6*z,y-18*z,x,y-10*z,x-6*z,y-18*z],'#ffd34d','#7a5200');lab(MIS[e.n].pasos[Math.min(2,mis(e.n).p)][0],x,y-32*z,'#ffd34d')}
 else if(e.k=='me'){var gm=mv?null:gestoVivo(miGesto);persona(x,y,g.c||'#f4f4f4',mv?t/80:0,'#e8d9a0',g.look&&Object.keys(g.look).length?g.look:null,gm);marcaGesto(gm,x,y-62*z);lab(g.name,x,y-40*z,'#ffffff');poly([x-5*z,y-55*z,x+5*z,y-55*z,x,y-49*z],'#ffd34d');globo(yoId,x,y-60*z)}}
/* chat bubbles: queued while sprites draw, painted last so nothing covers them. Text goes through fillText, never HTML */
var GLOBOS={},colaGlobos=[],GLOBO_MS=6000;
function globo(id,x,y){var b=id&&GLOBOS[id];if(b&&Date.now()-b.t<GLOBO_MS)colaGlobos.push([b.lineas,x,y,Date.now()-b.t])}
function partir(txt,max){var pal=txt.split(' '),l=[],cur='';
 pal.forEach(function(w){while(w.length>max){if(cur){l.push(cur);cur=''}l.push(w.slice(0,max));w=w.slice(max)}
  if((cur+' '+w).trim().length>max){l.push(cur);cur=w}else cur=(cur+' '+w).trim()});
 if(cur)l.push(cur);if(l.length>4){l=l.slice(0,4);l[3]=l[3].slice(0,max-1)+'…'}return l}
function pintarGlobos(){colaGlobos.forEach(function(b){var L=b[0],x=b[1],y=b[2],edad=b[3],lh=14,pad=7;
 cx.save();cx.font='13px system-ui';cx.globalAlpha=edad>GLOBO_MS-600?(GLOBO_MS-edad)/600:1;
 var w=Math.max.apply(null,L.map(function(s){return cx.measureText(s).width}))+pad*2,h=L.length*lh+pad*2-2,bx=x-w/2,by=y-h;
 cx.shadowColor='rgba(0,0,0,.35)';cx.shadowBlur=6;cx.shadowOffsetY=2;cx.fillStyle='#fbf7ec';
 cx.beginPath();cx.roundRect(bx,by,w,h,8);cx.fill();cx.shadowColor='transparent';
 cx.beginPath();cx.moveTo(x-6,y-1);cx.lineTo(x,y+7);cx.lineTo(x+6,y-1);cx.fill();
 cx.fillStyle='#1d2a26';cx.textAlign='center';cx.textBaseline='top';
 L.forEach(function(s,i){cx.fillText(s,x,by+pad+i*lh)});cx.restore()});
 colaGlobos=[]}
/* entities glide toward their tile at constant speed (tiles per second), framerate independent.
   A fixed per-frame lerp made them dash and then freeze, which read as turn-based movement */
var VEL_EN=1.4,ultT=0;
/* real players walk at the local walking speed (1 tile per 150 ms) and report their tile every 300 ms, hence the wider snap */
var VEL_REMOTO=7;
function deslizar(e,dt){var dx=e.x-e.fx,dy=e.y-e.fy,d=Math.hypot(dx,dy);if(!d)return;
 var remoto=e.k=='pl',v=(e.k=='en'?VEL_EN:remoto?VEL_REMOTO:3)*dt/1000;
 if(d>(remoto?8:3)||d<=v){e.fx=e.x;e.fy=e.y}else{e.fx+=dx/d*v;e.fy+=dy/d*v}}
function tick(t){
 /* nothing is simulated or drawn until the player is logged in (nube.js sets listo) */
 if(!listo){requestAnimationFrame(tick);return}
 medir(t);
 var dt=ultT?Math.min(100,t-ultT):16;ultT=t;
 if(!cb){upd(t);if(!cb)enemigos(t)}
 /* cb tiene valor mientras hay combate: al terminar (ganando o muriendo) se centra la cámara */
 if(peleando&&!cb){libreHasta=t+GRACIA;pf.x=yo().x;pf.y=yo().y;centrar()}
 peleando=!!cb;
 HW=TW/2*Z;HH=TH/2*Z;cx.fillStyle='#0b2b2e';cx.fillRect(0,0,W,H);
 if(!cam||seguir)centrar();
 var cr=rp(cam.x,cam.y),pr=rp(pf.x,pf.y);camx=W/2-(cr[0]-cr[1])*HW;camy=H*.48-(cr[0]+cr[1])*HH;
 if(!dentro)marcas();
 var D=[];
 for(var ry=0;ry<N;ry++)for(var rx=0;rx<N;rx++){
  var sx=(rx-ry)*HW+camx,sy=(rx+ry)*HH+camy;
  if(sx<-HW*2||sx>W+HW*2||sy<-HH*2-70*Z||sy>H+HH*2+70*Z)continue;
  var u=ur(rx,ry),x=u[0],y=u[1],tt=M[y*N+x],c,par=(x+y)&1;
  if(tt==2)c='hsl(188,68%,'+(44+5*Math.sin(t/700+x*.7+y))+'%)';
  else c=tt==17?'#2e6b5e':tt>=12?PISOS[dentro.piso][par]:tt==1?'#b5673f':tt==6?'#efdfa8':tt==7?(par?'#dfd2b8':'#d8caae'):tt==8?'#8a6a3a':tt==9||tt==10?'#7d746a':tt==4||tt==5?'#b9a98a':tt==11?'#d2c2a4':['#4c9c43','#499840','#4fa045','#479440'][azar(x>>1,y>>1,20)*4|0];
  poly([sx,sy-HH,sx+HW,sy,sx,sy+HH,sx-HW,sy],c,tt>=12&&dentro?'#0002':c);
  if(!dentro){suelo(tt,x,y,sx,sy,t);if((tt==4||tt==5)&&!BI[y*N+x].n)elip(sx+8*Z,sy+6*Z,HW,HH,'#0003')}
  if(tt==1){line([sx-HW/2,sy,sx,sy+HH/2],'#0002',Z);line([sx,sy-HH/2,sx+HW/2,sy],'#0002',Z)}
  var d=rx+ry;
  if(dentro&&(rx==0||ry==0))pared(sx,sy,rx==0,ry==0,rx+ry);
  if(tt==17)D.push({d:d,f:lab,a:['Salida',sx,sy,'#ffd34d']});
  if(tt>=14&&tt!=17)D.push({d:d,f:mueble,a:[sx,sy,tt]});
  if(tt==3)D.push({d:d,f:tree,a:[sx,sy]});
  else if(tt==8)D.push({d:d-.1,f:canaveral,a:[sx,sy,t,x+y]});
  else if(tt==9)D.push({d:d,f:roca,a:[sx,sy,(x*7+y*3)%4]});
  else if(tt==10)D.push({d:d,f:boca,a:[sx,sy]});
  else if(tt==11)D.push({d:d,f:fuente,a:[sx,sy,t]});
  else if((tt==4||tt==5)&&!BI[y*N+x].n){var bb=BI[y*N+x];D.push({d:d,f:box,a:[sx,sy,bb.c,(bb.n?42:32)*Z,tt==5,bb.n]})}}
 if(!dentro)B.forEach(function(b){
  var c=rp(b.x+1,b.y+1),d=rp(b.d[0],b.d[1]),a=d[0]-c[0],e=d[1]-c[1],s=sp(b.x+1,b.y+1);
  D.push({d:s[2],f:edificio,a:[s[0],s[1],b,e==1?-1:a==1?1:0,e==1?a+1:1-e]})});
 if(tg){var q=sp(tg.x,tg.y);line([q[0],q[1]-HH,q[0]+HW,q[1],q[0],q[1]+HH,q[0]-HW,q[1],q[0],q[1]-HH],'#ffd34d',2)}
 E.forEach(function(e){if(e.k=='door'||e.k=='cueva'||e.k=='casa'||e.k=='salida'||e.k=='mostr')return;if(e.fx!=null)deslizar(e,dt);
  D.push({d:sp(e.fx!=null?e.fx:e.x,e.fy!=null?e.fy:e.y)[2],e:e})});
 D.push({d:pr[0]+pr[1],e:{k:'me',fx:pf.x,fy:pf.y}});
 if(dentro&&dentro.local){var v=sp(4,1);D.push({d:v[2],f:function(){persona(v[0],v[1],dentro.ropa,0,'#e8d9a0');lab(dentro.quien,v[0],v[1]-40*Z,'#ffd34d')},a:[]})}
 D.sort(function(a,b){return a.d-b.d});
 D.forEach(function(o){if(o.e)sprite(o.e,t);else o.f.apply(null,o.a)});
 if(!dentro){var me=sp(pf.x,pf.y);luces=[[me[0],me[1]-12*Z,70]];
  B.forEach(function(b){var q=sp(b.d[0],b.d[1]+.6);luces.push([q[0],q[1]-20*Z,90])});
  CASAS.forEach(function(c){var q=sp(c[0],c[1]);luces.push([q[0],q[1]-14*Z,48])});
  cielo();flechas()}
 /* after the night tint, so bubbles stay readable */
 pintarGlobos();
 requestAnimationFrame(tick)}
/* enemigos: pasean cerca de su sitio, persiguen si te ven y te obligan a pelear si estás al lado. Ajustes: */
var VISTA=4,PASO=800,GRACIA=5000,EXTRA_NOCHE=12,libreHasta=0;
function pueblo(x,y){return x<=15&&y<=17}
function lejos(a,b){return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))}
/* night enemies spawn once per night; the flag stops a retry every frame when none could be placed */
var nocheLista=false;
function nocturnos(){var o=oscuro();
 if(o>.5){if(!nocheLista){nocheLista=true;for(var i=0;i<EXTRA_NOCHE;i++){var n=E.length;spawn('en');
   if(E.length>n){if(lejos(E[n],g)<=VISTA+2)E.pop();else E[n].noche=1}}}}
 else if(!o){nocheLista=false;for(var j=E.length-1;j>=0;j--)if(E[j].noche)E.splice(j,1)}}
function enemigos(t){if(dentro||ov())return;
 nocturnos();
 var libre=t>libreHasta&&!pueblo(g.x,g.y);
 /* al lado (y sin una pared en la esquina): a pelear */
 if(libre&&!mv){var a=E.find(function(e){return e.k=='en'&&lejos(e,g)<=1&&(e.x==g.x||e.y==g.y||ok(e.x,g.y)||ok(g.x,e.y))});
  if(a){parar();libreHasta=t+GRACIA;tickEn();if(g.en>=10)g.t=Date.now();g.en=Math.max(0,g.en-2);save();say('¡Te atacan!');fight(a);return}}
 E.forEach(function(e){if(e.k!='en')return;
  if(e.fx==null){e.fx=e.x;e.fy=e.y}
  if(!e.casa)e.casa={x:e.x,y:e.y};
  /* each enemy keeps its own clock so they never all step on the same frame */
  if(e.nt==null)e.nt=t+Math.random()*PASO;
  if(t<e.nt)return;
  e.nt=t+PASO*(.7+Math.random()*.6);
  var caza=libre&&lejos(e,g)<=VISTA,nx,ny;
  if(caza){nx=e.x+Math.sign(g.x-e.x);ny=e.y+Math.sign(g.y-e.y)}
  else{if(Math.random()>.35)return;nx=e.x+(Math.random()*3|0)-1;ny=e.y+(Math.random()*3|0)-1;if(lejos({x:nx,y:ny},e.casa)>3)return}
  if((nx==e.x&&ny==e.y)||pueblo(nx,ny)||!ok(nx,ny)||at(nx,ny)||(nx==g.x&&ny==g.y)||(mv&&nx==mv.tx&&ny==mv.ty))return;
  if(nx!=e.x&&ny!=e.y&&(!ok(nx,e.y)||!ok(e.x,ny)))return;
  e.x=nx;e.y=ny})}
var sobra=0;
function upd(t){
 /* teletransporte (muerte, cambio de zona...): si la posición salta sin caminar, se centra la cámara */
 if(!mv&&Math.hypot(yo().x-pf.x,yo().y-pf.y)>1.5){P=[];tg=null;pf.x=yo().x;pf.y=yo().y;centrar()}
 if(!mv&&P.length&&!ov()){var n=P[0],e=at(n[0],n[1]);
  if(e&&P.length==1){P=[];tg=null;inter(e)}
  else if(e&&!persona_(e)){P=[];tg=null}
  else{P.shift();miGesto=null;mv={tx:n[0],ty:n[1],sx:yo().x,sy:yo().y,t0:t-sobra,d:(n[0]!=yo().x&&n[1]!=yo().y)?1.41:1}}}
 sobra=0;
 if(mv){var k=(t-mv.t0)/(150*mv.d);
  /* on arrival the next tile starts in this same frame, carrying the leftover time, so walking never pauses between tiles */
  if(k>=1){var fin=mv.t0+150*mv.d;yo().x=mv.tx;yo().y=mv.ty;pf.x=yo().x;pf.y=yo().y;mv=null;
   if(P.length&&!ov()){sobra=Math.min(100,t-fin);return upd(t)}
   if(!P.length){tg=null;if(!dentro)save()}}
  else{pf.x=mv.sx+(mv.tx-mv.sx)*k;pf.y=mv.sy+(mv.ty-mv.sy)*k}}
 else{pf.x=yo().x;pf.y=yo().y}}
/* camino más corto (A*): la diagonal cuesta 1.414 y, a igual largo, gana el que va más pegado a la línea recta */
/* open list is a binary heap and solid entities are indexed once per call (was a linear scan per node) */
function bfs(sx,sy,gx,gy){var k=function(x,y){return y*N+x},ini=k(sx,sy),fin=k(gx,gy),pv={},co={},hecho={},lx=gx-sx,ly=gy-sy,l=Math.hypot(lx,ly)||1;
 var sol=new Uint8Array(N*N);E.forEach(function(e){if(!persona_(e)&&e.x>=0&&e.y>=0&&e.x<N&&e.y<N)sol[e.y*N+e.x]=1});
 function ok(x,y){return pisable(T(x,y))&&!sol[y*N+x]}
 function h(x,y){var a=Math.abs(gx-x),b=Math.abs(gy-y);return Math.max(a,b)+.414*Math.min(a,b)}
 var ab=[];
 function meter(n){ab.push(n);var i=ab.length-1;while(i>0){var p=(i-1)>>1;if(ab[p][0]<=ab[i][0])break;var s=ab[p];ab[p]=ab[i];ab[i]=s;i=p}}
 function sacar(){var top=ab[0],u=ab.pop();if(ab.length){ab[0]=u;var i=0;for(;;){var a=2*i+1,b=a+1,m=i;
  if(a<ab.length&&ab[a][0]<ab[m][0])m=a;if(b<ab.length&&ab[b][0]<ab[m][0])m=b;if(m==i)break;var s=ab[m];ab[m]=ab[i];ab[i]=s;i=m}}return top}
 meter([h(sx,sy),sx,sy]);co[ini]=0;
 while(ab.length){var c=sacar(),x=c[1],y=c[2],id=k(x,y);
  if(hecho[id])continue;hecho[id]=1;
  if(id==fin){var p=[];while(id!=ini){p.unshift([id%N,Math.floor(id/N)]);id=pv[id]}return p}
  for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++){
   if(!dx&&!dy)continue;var nx=x+dx,ny=y+dy,n=k(nx,ny);
   if(nx<0||ny<0||nx>=N||ny>=N||hecho[n])continue;
   if(n!=fin&&!ok(nx,ny))continue;
   if(dx&&dy&&(!ok(x+dx,y)||!ok(x,y+dy)))continue;
   var v=co[k(x,y)]+(dx&&dy?1.414:1)+.001*Math.abs((nx-sx)*ly-(ny-sy)*lx)/l;
   if(co[n]===undefined||v<co[n]){co[n]=v;pv[n]=k(x,y);meter([v+h(nx,ny),nx,ny])}}}
 return null}
function go(t){var sx=mv?mv.tx:yo().x,sy=mv?mv.ty:yo().y;
 if(t.k=='g'&&!ok(t.x,t.y)){say('Por ahí no se puede pasar.');return}
 if(t.x==sx&&t.y==sy)return;
 var p=bfs(sx,sy,t.x,t.y);if(!p){say('No hay camino hasta ahí.');return}
 P=p;tg={x:t.x,y:t.y}}
function tap(px,py){var best=null,bd=26*Z;
 E.forEach(function(e){var s=sp(e.fx!=null?e.fx:e.x,e.fy!=null?e.fy:e.y),d=Math.hypot(px-s[0],py-(s[1]-12*Z));if(d<bd){bd=d;best=e}});
 if(!best){var a=(px-camx)/HW,b=(py-camy)/HH,u=ur(Math.round((a+b)/2),Math.round((b-a)/2)),x=u[0],y=u[1];
  if(x<0||y<0||x>=N||y>=N)return;var bi=BI[y*N+x];
  if(bi&&bi.n)best=E.find(function(e){return e.k=='door'&&e.b==bi});else best=at(x,y);
  if(!best)best={x:x,y:y,k:'g'}}
 if(dentro&&dentro.local){var q=sp(4,1);if(Math.hypot(px-q[0],py-(q[1]-14*Z))<30*Z)best=E[1]}
 go(best)}
var dn=null;
cv.addEventListener('pointerdown',function(e){if(!e.isPrimary)return;dn={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,mov:false};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',function(e){if(!dn||!e.isPrimary||ov()||!cam)return;
 if(!dn.mov&&Math.hypot(e.clientX-dn.x,e.clientY-dn.y)<12)return;
 dn.mov=true;arrastrar(e.clientX-dn.px,e.clientY-dn.py);dn.px=e.clientX;dn.py=e.clientY});
cv.addEventListener('pointerup',function(e){if(!e.isPrimary)return;if(dn&&!dn.mov&&!ov())tap(e.clientX,e.clientY);dn=null});
cv.addEventListener('pointercancel',function(){dn=null});
function inter(e){
 if(e.k=='door')return local(e.b);
 if(e.k=='mostr')return bld(e.b.n);
 if(e.k=='casa')return entrar(e);
 if(e.k=='salida')return salir();
 if(e.k=='npc')return hablar(e);
 if(e.k=='obj')return objetivo(e);
 /* quien haga las dungeons solo tiene que definir dungeon() */
 if(e.k=='cueva')return typeof dungeon=='function'?dungeon():say('La cueva está oscura. Todavía no se puede entrar.');
 if(e.k=='pl')return plm(e.id);
 if(e.k=='en'){if(!useEn(2))return;return fight(e)}
 if(e.k=='ch'){if(!useEn(1))return;return cofre(e)}
 if(e.k=='re'){if(!useEn(1))return;return cana(e)}}
