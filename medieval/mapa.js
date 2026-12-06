/* MAPA: the village is generated from a fixed seed, so everyone sees the same world.
   Three layers: suelo (ground), solido (collides) and arriba (tree tops, drawn over people).
   Also returns the places of interest: NPC spots, torches, windows (for night lights), slime spawns and the player start. */

var MW=64,MH=48;
function crearMapa(){
 var r=rng(20261206),suelo=[],solido=[],arriba=[];
 for(var y=0;y<MH;y++){suelo.push([]);solido.push([]);arriba.push([]);
  for(var x=0;x<MW;x++){var v=r();suelo[y].push(v<.12?T.FLORES:v<.45?T.HIERBA2:T.HIERBA);solido[y].push(-1);arriba[y].push(-1)}}
 function S(x,y,t){if(x>=0&&y>=0&&x<MW&&y<MH)suelo[y][x]=t}
 function O(x,y,t){if(x>=0&&y>=0&&x<MW&&y<MH)solido[y][x]=t}
 function libre(x,y){return x>=0&&y>=0&&x<MW&&y<MH&&solido[y][x]<0&&suelo[y][x]!=T.AGUA&&suelo[y][x]!=T.CAMINO&&suelo[y][x]!=T.ADOQUIN&&suelo[y][x]!=T.PUENTE&&suelo[y][x]!=T.TRIGO}
 var info={npc:[],antorchas:[],ventanas:[],slimes:[],inicio:{x:30,y:24},carteles:[]};

 /* river: winds north to south east of the village, with sandy banks */
 for(y=0;y<MH;y++){var cx=46+Math.round(Math.sin(y/6)*2);for(x=cx-1;x<=cx+1;x++)S(x,y,T.AGUA);S(cx-2,y,T.ARENA);S(cx+2,y,T.ARENA)}
 /* roads: east-west through the plaza (bridge over the river), north to the castle gate, south to the fields */
 for(x=2;x<MW-2;x++){var rio=suelo[24][x]==T.AGUA||suelo[24][x]==T.ARENA;S(x,24,rio?T.PUENTE:T.CAMINO);S(x,25,rio?T.PUENTE:T.CAMINO)}
 for(y=10;y<MH-2;y++){S(30,y,T.CAMINO);S(31,y,T.CAMINO)}
 /* plaza */
 for(y=19;y<=29;y++)for(x=23;x<=38;x++)S(x,y,T.ADOQUIN);
 O(30,22,T.POZO);
 /* castle: stone curtain wall with battlements, gate at the road, slate-roofed keep inside */
 for(y=2;y<=10;y++)for(x=20;x<=41;x++)S(x,y,T.ADOQUIN);
 for(x=20;x<=41;x++){O(x,2,T.ALMENA);O(x,10,x==30||x==31?-1:T.MURO)}
 for(y=2;y<=10;y++){O(20,y,T.MURO);O(41,y,T.MURO)}
 O(29,10,T.ALMENA);O(32,10,T.ALMENA);
 casa(26,4,10,4,'pizarra',[]);
 info.antorchas.push({x:28,y:11},{x:33,y:11});O(28,11,T.ANTORCHA);O(33,11,T.ANTORCHA);
 info.npc.push({tipo:'guardia',x:29,y:12,nombre:'Sir Bertrán',dialogo:['¡Alto! El castillo está cerrado a los plebeyos.','Dicen que en el bosque del este hay limos que se comen las botas.','Si limpias el bosque, quizá el señor te reciba.']});
 info.npc.push({tipo:'guardia',x:32,y:12,nombre:'Guardia Odo',dialogo:['Turno de guardia otra vez…','De noche las antorchas son lo único que espanta a los bichos.']});

 /* buildings around the plaza: [x, y, width, height, roof] */
 function casa(x0,y0,w,h,techo,puertas){
  var tejado=techo=='pizarra'?[T.PIZARRA,T.PIZARRA_BORDE]:techo=='paja'?[T.PAJA,T.PAJA_BORDE]:[T.TEJA,T.TEJA_BORDE];
  for(var yy=0;yy<h-1;yy++)for(var xx=0;xx<w;xx++)O(x0+xx,y0+yy,yy==h-2?tejado[1]:tejado[0]);
  for(xx=0;xx<w;xx++){var px_=x0+xx,py_=y0+h-1,t=puertas.indexOf(xx)>=0?T.PUERTA:(xx%2==1?T.VENTANA:T.PARED);
   if(techo=='pizarra')t=xx==Math.floor(w/2)?T.PUERTA_CASTILLO:T.MURO;O(px_,py_,t);if(t==T.VENTANA)info.ventanas.push({x:px_,y:py_})}}
 casa(14,17,7,4,'teja',[3]);info.carteles.push({x:21,y:20,texto:'Taberna «El Jabalí Dorado»'});O(21,20,T.CARTEL);
 O(13,20,T.BARRIL);O(13,19,T.BARRIL);O(21,19,T.CAJA);
 casa(40,17,5,4,'paja',[2]);O(39,20,T.YUNQUE);O(39,19,T.CAJA);
 casa(24,31,5,3,'teja',[2]);casa(33,31,5,3,'paja',[1]);casa(15,27,5,3,'paja',[2]);casa(9,22,4,3,'teja',[1]);casa(36,13,4,3,'teja',[1]);
 info.npc.push({tipo:'herrero',x:38,y:21,nombre:'Gunter el herrero',dialogo:['Clang, clang… ¿Necesitas una espada mejor?','Tráeme hierro de las ruinas y te forjo algo digno.','Esa espada de madera no asusta ni a un limo.']});
 info.npc.push({tipo:'aldeana',x:27,y:26,nombre:'Elvira',dialogo:['¡Buenos días, forastero!','El trigo de este año viene dorado como nunca.','No te acerques al bosque cuando oscurezca.'],pasea:1});
 info.npc.push({tipo:'monje',x:22,y:23,nombre:'Fray Anselmo',dialogo:['Paz y bien, hijo.','Las campanas de la capilla se oyen hasta el río.','Reza antes de entrar al bosque. O lleva una espada.'],pasea:1});
 info.npc.push({tipo:'mercader',x:34,y:27,nombre:'Mercader Aldo',dialogo:['¡Telas de oriente, especias, amuletos!','Vuelve cuando tengas monedas, amigo.','Los limos rojos sueltan más oro, dicen.'],pasea:1});
 /* plaza torches */
 [[23,19],[38,19],[23,29],[38,29],[29,18],[32,18]].forEach(function(p){O(p[0],p[1],T.ANTORCHA);info.antorchas.push({x:p[0],y:p[1]})});
 /* fenced wheat fields to the southwest */
 for(y=33;y<=43;y++)for(x=5;x<=18;x++){S(x,y,T.TRIGO);if(y==33||y==43||x==5||x==18)O(x,y,T.VALLA)}
 O(12,33,-1);S(12,33,T.CAMINO);for(y=26;y<33;y++)S(12,y,T.CAMINO);
 /* forest: dense east of the river and along the south and west edges; rocks and bushes scattered */
 for(y=0;y<MH;y++)for(x=0;x<MW;x++){
  var este=x>=50,borde=x<3||y>MH-4||y<1,bosqueS=y>36&&x>22&&x<44,dens=este?.42:borde?.6:bosqueS?.18:.025;
  if(y>=2&&libre(x,y)&&libre(x,y-1)&&r()<dens&&arriba[y-1][x]<0&&solido[y-1][x]<0){O(x,y,T.TRONCO);arriba[y-1][x]=T.COPA}
  else if(libre(x,y)&&r()<(este?.03:.006))O(x,y,r()<.5?T.ROCA:T.ARBUSTO)}
 /* clear the start, the roads and the bridge of anything solid */
 for(y=0;y<MH;y++)for(x=0;x<MW;x++){var s=suelo[y][x];if((s==T.CAMINO||s==T.PUENTE)&&(solido[y][x]==T.TRONCO||solido[y][x]==T.ROCA||solido[y][x]==T.ARBUSTO)){solido[y][x]=-1;if(y>0)arriba[y-1][x]=-1}}
 /* slimes live in the eastern forest and the southern woods */
 for(var i=0;i<14;i++){for(var t=0;t<200;t++){var este_=r()<.65;x=(este_?52+r()*10:24+r()*18)|0;y=(este_?3+r()*42:38+r()*7)|0;
  if(x<MW&&y<MH&&solido[y][x]<0&&suelo[y][x]!=T.AGUA){info.slimes.push({x:x,y:y,rojo:r()<.25});break}}}
 return{suelo:suelo,solido:solido,arriba:arriba,info:info}}
