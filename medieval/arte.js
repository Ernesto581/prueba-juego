/* ARTE: all pixel art is drawn in code at boot (no external assets, no licences).
   Every tile is 16x16. arteTiles() and arteGente() return canvases that the scene registers as textures.
   Tile ids are named in T; collision ids are in SOLIDOS. */

var PAL={
 hierba:['#3f7a32','#4a8c3a','#5aa046','#68b052'],tierra:['#7e5c34','#9a7246','#b08a56','#c49c66'],
 piedra:['#55524c','#6e6a62','#8a857a','#a8a296','#c4beb0'],agua:['#24548a','#2f6aa6','#3d82c0','#68a8dc','#b4dcf4'],
 madera:['#4a3020','#6a4426','#875a32','#a8743e','#c48c4c'],tejaR:['#6a2420','#8a3428','#a8463a','#c45c48'],
 tejaA:['#2a3450','#384664','#4a5a7e','#62749a'],paja:['#7a5a26','#9a7632','#b8923e','#d2ae52'],
 yeso:['#c8b896','#ddd0b0','#ece2c8'],trigo:['#a8862c','#c8a238','#e0bc48','#f0d468'],
 hoja:['#1e4a22','#2a6230','#367a38','#4a9644','#62ae52'],tronco:['#3e2818','#5a3a22','#76502e']};

/* tile ids */
var T={HIERBA:0,HIERBA2:1,FLORES:2,CAMINO:3,ADOQUIN:4,AGUA:5,AGUA2:6,PUENTE:7,TRIGO:8,ARENA:9,
 MURO:10,ALMENA:11,PARED:12,VENTANA:13,PUERTA:14,TEJA:15,TEJA_BORDE:16,PIZARRA:17,PIZARRA_BORDE:18,PAJA:19,PAJA_BORDE:20,
 TRONCO:21,ROCA:22,VALLA:23,POZO:24,BARRIL:25,CAJA:26,YUNQUE:27,CARTEL:28,ANTORCHA:29,COPA:30,PUERTA_CASTILLO:31,ARBUSTO:32};
var SOLIDOS=[T.AGUA,T.AGUA2,T.MURO,T.ALMENA,T.PARED,T.VENTANA,T.PUERTA,T.TEJA,T.TEJA_BORDE,T.PIZARRA,T.PIZARRA_BORDE,T.PAJA,T.PAJA_BORDE,
 T.TRONCO,T.ROCA,T.VALLA,T.POZO,T.BARRIL,T.CAJA,T.YUNQUE,T.CARTEL,T.ANTORCHA,T.ARBUSTO];

function rng(seed){var s=seed>>>0||1;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function lienzo(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;var k=c.getContext('2d');k.imageSmoothingEnabled=false;return[c,k]}
function px(k,x,y,c){k.fillStyle=c;k.fillRect(x,y,1,1)}
function rc(k,x,y,w,h,c){k.fillStyle=c;k.fillRect(x,y,w,h)}

/* ---------------- TILES ---------------- */
function salpicar(k,o,n,cols,r){for(var i=0;i<n;i++)px(k,o.x+(r()*16|0),o.y+(r()*16|0),cols[r()*cols.length|0])}
var DIBUJO={};
DIBUJO[T.HIERBA]=function(k,o,r){rc(k,o.x,o.y,16,16,PAL.hierba[1]);salpicar(k,o,14,[PAL.hierba[2],PAL.hierba[0]],r);
 for(var i=0;i<3;i++){var x=o.x+(r()*14|0)+1,y=o.y+(r()*13|0)+2;px(k,x,y,PAL.hierba[3]);px(k,x,y+1,PAL.hierba[2])}};
DIBUJO[T.HIERBA2]=function(k,o,r){rc(k,o.x,o.y,16,16,PAL.hierba[1]);salpicar(k,o,24,[PAL.hierba[0],PAL.hierba[0],PAL.hierba[2]],r)};
DIBUJO[T.FLORES]=function(k,o,r){DIBUJO[T.HIERBA](k,o,r);var cs=['#f4e4f0','#f0c040','#e86a8a','#a8b8f0'];
 for(var i=0;i<3;i++){var x=o.x+2+(r()*11|0),y=o.y+2+(r()*11|0),c=cs[r()*cs.length|0];px(k,x,y-1,c);px(k,x-1,y,c);px(k,x+1,y,c);px(k,x,y+1,c);px(k,x,y,'#f8e070')}};
DIBUJO[T.CAMINO]=function(k,o,r){rc(k,o.x,o.y,16,16,PAL.tierra[2]);salpicar(k,o,18,[PAL.tierra[1],PAL.tierra[3]],r);
 for(var i=0;i<2;i++){var x=o.x+(r()*13|0)+1,y=o.y+(r()*13|0)+1;rc(k,x,y,2,1,PAL.piedra[3]);px(k,x,y+1,PAL.tierra[0])}};
DIBUJO[T.ARENA]=function(k,o,r){rc(k,o.x,o.y,16,16,'#d8c08a');salpicar(k,o,16,['#c8ae78','#e8d29c'],r)};
DIBUJO[T.ADOQUIN]=function(k,o,r){rc(k,o.x,o.y,16,16,PAL.piedra[1]);
 for(var fy=0;fy<4;fy++){var off=fy%2?-2:0;for(var fx=0;fx<3;fx++){var x=o.x+off+fx*6,y=o.y+fy*4,w=5;
  var c=[PAL.piedra[2],PAL.piedra[3],PAL.piedra[2]][r()*3|0];rc(k,Math.max(o.x,x),y,Math.min(w,o.x+16-Math.max(o.x,x)),3,c);px(k,Math.max(o.x,x),y,PAL.piedra[4])}}};
function agua(k,o,r,f){rc(k,o.x,o.y,16,16,PAL.agua[1]);salpicar(k,o,10,[PAL.agua[0],PAL.agua[2]],r);
 for(var i=0;i<3;i++){var y=o.y+2+i*5,x=o.x+((i*5+f*3)%12);rc(k,x,y,4,1,PAL.agua[3]);px(k,x+1,y-1,PAL.agua[4])}}
DIBUJO[T.AGUA]=function(k,o,r){agua(k,o,r,0)};DIBUJO[T.AGUA2]=function(k,o,r){agua(k,o,r,1)};
DIBUJO[T.PUENTE]=function(k,o){rc(k,o.x,o.y,16,16,PAL.madera[2]);
 for(var x=0;x<16;x+=4){rc(k,o.x+x,o.y,1,16,PAL.madera[1]);rc(k,o.x+x+1,o.y,1,16,PAL.madera[3])}
 rc(k,o.x,o.y,16,2,PAL.madera[0]);rc(k,o.x,o.y+14,16,2,PAL.madera[0]);rc(k,o.x,o.y+2,16,1,PAL.madera[4])};
DIBUJO[T.TRIGO]=function(k,o,r){rc(k,o.x,o.y,16,16,PAL.tierra[1]);
 for(var x=1;x<16;x+=3){var h=8+(r()*4|0);rc(k,o.x+x,o.y+16-h,1,h,PAL.trigo[1]);rc(k,o.x+x,o.y+16-h-2,1,3,PAL.trigo[3]);px(k,o.x+x+1,o.y+16-h,PAL.trigo[2])}};
/* running bond: 7x3 bricks with 1px mortar, every other row shifted by half a brick */
function ladrillos(k,o,cols,mortero){rc(k,o.x,o.y,16,16,mortero);
 for(var y=0;y<4;y++){var off=y%2?4:0;for(var x=-off;x<16;x+=8){var x0=Math.max(0,x),x1=Math.min(16,x+7);if(x1<=x0)continue;
  rc(k,o.x+x0,o.y+y*4,x1-x0,3,cols[1]);rc(k,o.x+x0,o.y+y*4,x1-x0,1,cols[2])}}}
DIBUJO[T.MURO]=function(k,o){ladrillos(k,o,[0,PAL.piedra[2],PAL.piedra[3]],PAL.piedra[0]);rc(k,o.x,o.y+15,16,1,PAL.piedra[0])};
DIBUJO[T.ALMENA]=function(k,o){ladrillos(k,o,[0,PAL.piedra[2],PAL.piedra[3]],PAL.piedra[0]);
 rc(k,o.x+5,o.y,6,5,PAL.hierba[0]);rc(k,o.x+5,o.y+4,6,1,PAL.piedra[0]);rc(k,o.x,o.y,5,1,PAL.piedra[4]);rc(k,o.x+11,o.y,5,1,PAL.piedra[4])};
DIBUJO[T.PUERTA_CASTILLO]=function(k,o){DIBUJO[T.MURO](k,o);rc(k,o.x+2,o.y+3,12,13,'#1a120c');rc(k,o.x+3,o.y+2,10,1,'#1a120c');
 for(var x=3;x<14;x+=3)rc(k,o.x+x,o.y+4,1,12,'#3a3a40')};
function entramado(k,o){rc(k,o.x,o.y,16,16,PAL.yeso[1]);rc(k,o.x,o.y,16,1,PAL.madera[1]);rc(k,o.x,o.y+15,16,1,PAL.madera[0]);
 rc(k,o.x,o.y,1,16,PAL.madera[1]);rc(k,o.x+15,o.y,1,16,PAL.madera[1]);rc(k,o.x+1,o.y+1,14,1,PAL.yeso[2])}
DIBUJO[T.PARED]=function(k,o){entramado(k,o);for(var i=1;i<15;i++)px(k,o.x+i,o.y+i,PAL.madera[2])};
DIBUJO[T.VENTANA]=function(k,o){entramado(k,o);rc(k,o.x+4,o.y+4,8,8,PAL.madera[0]);rc(k,o.x+5,o.y+5,6,6,'#3a4e6a');
 rc(k,o.x+5,o.y+5,6,2,'#5a7494');rc(k,o.x+7,o.y+5,1,6,PAL.madera[0]);rc(k,o.x+5,o.y+8,6,1,PAL.madera[0]);rc(k,o.x+3,o.y+12,10,1,PAL.madera[2])};
DIBUJO[T.PUERTA]=function(k,o){entramado(k,o);rc(k,o.x+4,o.y+4,8,12,PAL.madera[0]);rc(k,o.x+5,o.y+5,6,11,PAL.madera[2]);
 rc(k,o.x+6,o.y+4,4,1,PAL.madera[0]);for(var x=6;x<11;x+=2)rc(k,o.x+x,o.y+6,1,10,PAL.madera[1]);px(k,o.x+9,o.y+10,'#e0c060')};
function tejas(k,o,c,borde){rc(k,o.x,o.y,16,16,c[1]);
 for(var y=0;y<16;y+=4){var off=(y/4)%2?2:0;for(var x=-off;x<16;x+=4){rc(k,o.x+Math.max(0,x),o.y+y,Math.min(3,16-Math.max(0,x)),3,c[2]);
  px(k,o.x+Math.max(0,x),o.y+y,c[3]);rc(k,o.x+Math.max(0,x),o.y+y+3,Math.min(4,16-Math.max(0,x)),1,c[0])}}
 if(borde){rc(k,o.x,o.y+12,16,4,c[0]);rc(k,o.x,o.y+12,16,1,c[2])}}
DIBUJO[T.TEJA]=function(k,o){tejas(k,o,PAL.tejaR,0)};DIBUJO[T.TEJA_BORDE]=function(k,o){tejas(k,o,PAL.tejaR,1)};
DIBUJO[T.PIZARRA]=function(k,o){tejas(k,o,PAL.tejaA,0)};DIBUJO[T.PIZARRA_BORDE]=function(k,o){tejas(k,o,PAL.tejaA,1)};
function paja(k,o,r,borde){rc(k,o.x,o.y,16,16,PAL.paja[1]);for(var i=0;i<26;i++){var x=o.x+(r()*16|0),y=o.y+(r()*14|0);rc(k,x,y,1,3,PAL.paja[r()<.5?2:0])}
 for(var x=0;x<16;x++)px(k,o.x+x,o.y+(r()*16|0),PAL.paja[3]);if(borde){rc(k,o.x,o.y+12,16,4,PAL.paja[0]);for(var x2=0;x2<16;x2+=2)px(k,o.x+x2,o.y+15,PAL.paja[1])}}
DIBUJO[T.PAJA]=function(k,o,r){paja(k,o,r,0)};DIBUJO[T.PAJA_BORDE]=function(k,o,r){paja(k,o,r,1)};
DIBUJO[T.ROCA]=function(k,o,r){DIBUJO[T.HIERBA](k,o,r);rc(k,o.x+3,o.y+13,11,2,PAL.hierba[0]);
 rc(k,o.x+3,o.y+6,10,8,PAL.piedra[1]);rc(k,o.x+4,o.y+5,8,1,PAL.piedra[2]);rc(k,o.x+4,o.y+6,8,6,PAL.piedra[2]);rc(k,o.x+5,o.y+6,4,2,PAL.piedra[4]);px(k,o.x+9,o.y+10,PAL.piedra[1])};
DIBUJO[T.ARBUSTO]=function(k,o,r){DIBUJO[T.HIERBA](k,o,r);rc(k,o.x+2,o.y+13,12,2,PAL.hierba[0]);
 rc(k,o.x+2,o.y+5,12,9,PAL.hoja[0]);rc(k,o.x+3,o.y+4,10,9,PAL.hoja[2]);rc(k,o.x+4,o.y+4,5,3,PAL.hoja[3]);px(k,o.x+5,o.y+5,PAL.hoja[4]);px(k,o.x+10,o.y+9,'#c83a3a');px(k,o.x+6,o.y+10,'#c83a3a')};
DIBUJO[T.VALLA]=function(k,o,r){DIBUJO[T.HIERBA](k,o,r);rc(k,o.x,o.y+6,16,2,PAL.madera[3]);rc(k,o.x,o.y+10,16,2,PAL.madera[2]);
 [1,12].forEach(function(x){rc(k,o.x+x,o.y+3,3,11,PAL.madera[1]);rc(k,o.x+x,o.y+3,3,1,PAL.madera[4])})};
DIBUJO[T.POZO]=function(k,o,r){DIBUJO[T.ADOQUIN](k,o,r);rc(k,o.x+2,o.y+4,12,11,PAL.piedra[1]);rc(k,o.x+3,o.y+3,10,11,PAL.piedra[3]);
 rc(k,o.x+5,o.y+5,6,6,PAL.agua[0]);px(k,o.x+6,o.y+6,PAL.agua[3]);rc(k,o.x+1,o.y,2,9,PAL.madera[1]);rc(k,o.x+13,o.y,2,9,PAL.madera[1]);rc(k,o.x+1,o.y,14,2,PAL.madera[2])};
DIBUJO[T.BARRIL]=function(k,o,r){DIBUJO[T.ADOQUIN](k,o,r);rc(k,o.x+3,o.y+3,10,12,PAL.madera[1]);rc(k,o.x+4,o.y+2,8,13,PAL.madera[3]);
 rc(k,o.x+3,o.y+5,10,1,PAL.piedra[0]);rc(k,o.x+3,o.y+11,10,1,PAL.piedra[0]);rc(k,o.x+5,o.y+2,6,2,PAL.madera[4])};
DIBUJO[T.CAJA]=function(k,o,r){DIBUJO[T.ADOQUIN](k,o,r);rc(k,o.x+2,o.y+3,12,12,PAL.madera[1]);rc(k,o.x+3,o.y+4,10,10,PAL.madera[3]);
 for(var i=0;i<10;i++){px(k,o.x+3+i,o.y+4+i,PAL.madera[1]);px(k,o.x+12-i,o.y+4+i,PAL.madera[1])}};
DIBUJO[T.YUNQUE]=function(k,o,r){DIBUJO[T.ADOQUIN](k,o,r);rc(k,o.x+5,o.y+10,6,5,PAL.madera[1]);rc(k,o.x+2,o.y+5,12,3,'#3a3a42');
 rc(k,o.x+5,o.y+8,6,2,'#2a2a30');rc(k,o.x+1,o.y+5,3,1,'#3a3a42');rc(k,o.x+3,o.y+5,10,1,'#6a6a76')};
DIBUJO[T.CARTEL]=function(k,o,r){DIBUJO[T.HIERBA](k,o,r);rc(k,o.x+7,o.y+7,2,8,PAL.madera[1]);rc(k,o.x+2,o.y+2,12,7,PAL.madera[3]);
 rc(k,o.x+2,o.y+2,12,1,PAL.madera[4]);rc(k,o.x+4,o.y+4,8,1,PAL.madera[1]);rc(k,o.x+4,o.y+6,6,1,PAL.madera[1])};
DIBUJO[T.ANTORCHA]=function(k,o,r){DIBUJO[T.CAMINO](k,o,r);rc(k,o.x+7,o.y+5,2,10,PAL.madera[1]);rc(k,o.x+6,o.y+4,4,2,'#3a3a42');
 rc(k,o.x+6,o.y+1,4,3,'#f08a2a');rc(k,o.x+7,o.y,2,2,'#ffd34d');px(k,o.x+7,o.y+2,'#fff3b0')};
/* a tree is 16x32: canopy top lives on the top layer (drawn over sprites), trunk + lower canopy on the solid layer */
function arbol(k,o,top,r){var cy=top?o.y+14:o.y-2;
 function bola(x,y,rr,c){for(var yy=-rr;yy<=rr;yy++)for(var xx=-rr;xx<=rr;xx++)if(xx*xx+yy*yy<=rr*rr){var py=y+yy;if(py>=o.y&&py<o.y+16)px(k,x+xx,py,c)}}
 if(!top){DIBUJO[T.HIERBA](k,o,r);rc(k,o.x+2,o.y+13,12,3,PAL.hierba[0]);rc(k,o.x+6,o.y+6,4,9,PAL.tronco[1]);rc(k,o.x+6,o.y+6,1,9,PAL.tronco[2]);rc(k,o.x+5,o.y+14,6,1,PAL.tronco[0])}
 bola(o.x+8,cy,8,PAL.hoja[0]);bola(o.x+8,cy-1,7,PAL.hoja[1]);bola(o.x+7,cy-2,6,PAL.hoja[2]);bola(o.x+6,cy-4,3,PAL.hoja[3]);
 if(top){px(k,o.x+5,o.y+9,PAL.hoja[4]);px(k,o.x+6,o.y+8,PAL.hoja[4]);px(k,o.x+11,o.y+12,PAL.hoja[3])}}
DIBUJO[T.TRONCO]=function(k,o,r){arbol(k,o,0,r)};
DIBUJO[T.COPA]=function(k,o,r){arbol(k,o,1,r)};
var N_TILES=34;
function arteTiles(){var a=lienzo(16*N_TILES,16),c=a[0],k=a[1];
 for(var i=0;i<N_TILES;i++)if(DIBUJO[i])DIBUJO[i](k,{x:i*16,y:0},rng(1000+i*77));
 return c}

/* ---------------- PEOPLE ----------------
   12 frames per character: direction (0 down, 1 left, 2 right, 3 up) * 3 + frame (0 still, 1 and 2 walking) */
var GENTE={
 heroe:{piel:'#e8b48a',pelo:'#6a3a1e',ropa:'#3a66a8',ropa2:'#2a4a80',pant:'#5a4a32',bota:'#3a2a1a',capa:'#a83a32'},
 guardia:{piel:'#e0a478',pelo:'#3a2a1a',ropa:'#a8343a',ropa2:'#7a2228',pant:'#6a6a76',bota:'#2a2a30',casco:'#9a9aa6'},
 herrero:{piel:'#c68a5e',pelo:'#1c1410',ropa:'#6a4a30',ropa2:'#4a3220',pant:'#3a3a42',bota:'#2a1a10',delantal:'#3a2a20',barba:'#1c1410'},
 aldeana:{piel:'#f0c8a0',pelo:'#c88a30',ropa:'#5a8a4a',ropa2:'#3e6a34',pant:'#5a8a4a',bota:'#4a3020',falda:1,panuelo:'#e8e0c8'},
 monje:{piel:'#e8b48a',pelo:'#8a6a4a',ropa:'#7a5a3a',ropa2:'#5a4028',pant:'#7a5a3a',bota:'#3a2a1a',falda:1,tonsura:1},
 mercader:{piel:'#d89a6a',pelo:'#4a2a18',ropa:'#7a3a8a',ropa2:'#5a2868',pant:'#3a3a42',bota:'#3a2418',sombrero:'#3a5a2a'}};
var ORDEN_GENTE=['heroe','guardia','herrero','aldeana','monje','mercader'];
function persona16(k,ox,oy,dir,f,L){
 var paso=f==0?0:(f==1?1:-1),bob=f==0?0:1;
 function P(x,y,w,h,c){rc(k,ox+x,oy+y+bob*(y<11?0:0),w,h,c)}
 var oy0=oy;oy=oy0-(f?0:0);
 /* legs and boots */
 var piL=dir==0||dir==3?[5,9]:[7],pl=L.falda;
 if(!pl){if(dir==0||dir==3){P(5,11+(paso>0?-1:0),2,3,L.pant);P(9,11+(paso<0?-1:0),2,3,L.pant);P(5,14+(paso>0?-1:0),2,2,L.bota);P(9,14+(paso<0?-1:0),2,2,L.bota)}
  else{P(6+paso,11,2,3,L.pant);P(8-paso,11,2,3,L.ropa2);P(6+paso,14,2,2,L.bota);P(8-paso,14,2,2,L.bota)}}
 else{P(4,10,8,4,L.ropa2);P(5,10,6,4,L.ropa);if(dir==0||dir==3){P(5,14+(paso>0?-1:0),2,2,L.bota);P(9,14+(paso<0?-1:0),2,2,L.bota)}else{P(6+paso,14,2,2,L.bota);P(8-paso,14,2,2,L.bota)}}
 /* cape behind when facing down/sideways, in front when facing up */
 if(L.capa&&dir!=3){if(dir==0)P(4,7,8,5,L.capa);else P(dir==1?9:3,7,4,6,L.capa)}
 /* torso */
 P(4,7,8,5,L.ropa2);P(5,7,6,4,L.ropa);P(4,10,8,1,'#3a2418');
 if(L.delantal)P(5,8,6,4,L.delantal);
 if(L.capa&&dir==3)P(4,7,8,5,L.capa);
 /* arms swing opposite to legs */
 if(dir==0||dir==3){P(3,7+(paso<0?1:0),1,4,L.ropa2);P(12,7+(paso>0?1:0),1,4,L.ropa2);P(3,11+(paso<0?1:0),1,1,L.piel);P(12,11+(paso>0?1:0),1,1,L.piel)}
 else{var ax=dir==1?7:8;P(ax+paso,8,2,3,L.ropa2);P(ax+paso,11,2,1,L.piel)}
 /* head */
 P(5,2,6,5,L.piel);P(4,3,1,3,L.piel);P(11,3,1,3,L.piel);
 if(dir==3){P(4,1,8,6,L.pelo);P(5,0,6,1,L.pelo)}
 else{P(4,1,8,2,L.pelo);P(5,0,6,1,L.pelo);
  if(dir==0){P(4,3,1,2,L.pelo);P(11,3,1,2,L.pelo);P(6,4,1,1,'#1a120c');P(9,4,1,1,'#1a120c');P(7,6,2,1,'#b86a5a')}
  else if(dir==1){P(8,3,4,3,L.pelo);P(5,4,1,1,'#1a120c');P(4,5,1,1,L.piel)}
  else{P(4,3,4,3,L.pelo);P(10,4,1,1,'#1a120c');P(11,5,1,1,L.piel)}}
 if(L.barba&&dir!=3)P(dir==0?5:dir==1?4:7,5,dir==0?6:5,2,L.barba);
 if(L.tonsura)P(6,0,4,1,L.piel);
 if(L.panuelo){P(4,0,8,2,L.panuelo);P(dir==2?4:11,2,1,2,L.panuelo)}
 if(L.casco){P(4,0,8,3,L.casco);P(4,0,8,1,'#c4c4ce');if(dir==0)P(7,3,2,2,L.casco)}
 if(L.sombrero){P(2,2,12,1,L.sombrero);P(4,0,8,2,L.sombrero);P(4,1,8,1,'#c8a040')}}
function arteGente(){var a=lienzo(16*12,16*ORDEN_GENTE.length),c=a[0],k=a[1];
 ORDEN_GENTE.forEach(function(n,fila){for(var d=0;d<4;d++)for(var f=0;f<3;f++)persona16(k,(d*3+f)*16,fila*16,d,f,GENTE[n])});
 return c}

/* ---------------- CREATURES, EFFECTS, UI ---------------- */
function arteBichos(){var a=lienzo(16*4,16),c=a[0],k=a[1];
 /* slime: 2 frames green, 2 frames red */
 [['#3a9a4a','#5ac868','#a8f0b0','#1e5a2a'],['#a83a3a','#d85a5a','#f8b0b0','#5a1a1a']].forEach(function(p,i){for(var f=0;f<2;f++){var ox=(i*2+f)*16,sq=f?1:0;
  rc(k,ox+2,8+sq,12,7-sq,p[3]);rc(k,ox+3,6+sq,10,8-sq,p[0]);rc(k,ox+4,5+sq,8,1,p[0]);rc(k,ox+3,7+sq,10,6-sq,p[1]);
  rc(k,ox+4,7+sq,3,2,p[2]);px(k,ox+6,10+sq,'#1a1a1a');px(k,ox+10,10+sq,'#1a1a1a');rc(k,ox+7,12+sq,3,1,p[3])}});
 return c}
function arteTajo(){var a=lienzo(24,24),c=a[0],k=a[1];
 for(var an=-1.1;an<=1.1;an+=.02){for(var r=8;r<=11;r++){var x=12+Math.cos(an)*r,y=12+Math.sin(an)*r;px(k,x|0,y|0,r>=10?'#ffffff':'#c8e8ff')}}
 return c}
function arteBrillo(){var a=lienzo(64,64),c=a[0],k=a[1],g=k.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'rgba(255,190,90,0.9)');g.addColorStop(.4,'rgba(255,150,60,0.35)');g.addColorStop(1,'rgba(255,120,40,0)');k.fillStyle=g;k.fillRect(0,0,64,64);return c}
function arteMoneda(){var a=lienzo(8,8),c=a[0],k=a[1];rc(k,2,1,4,6,'#c8901a');rc(k,1,2,6,4,'#c8901a');rc(k,2,2,4,4,'#f0c040');rc(k,3,3,1,2,'#fff0a0');return c}
function arteCorazon(lleno){var a=lienzo(9,8),c=a[0],k=a[1],m=['.##...##.','#oo#.#oo#','#ooo#ooo#','#ooooooo#','.#ooooo#.','..#ooo#..','...#o#...','....#....'];
 m.forEach(function(row,y){for(var x=0;x<9;x++){var ch=row[x];if(ch=='#')px(k,x,y,'#3a0c0c');else if(ch=='o')px(k,x,y,lleno?(y<2&&x%4==2?'#ff9a9a':'#e0303a'):'#4a2a2a')}});return c}
function arteSombra(){var a=lienzo(12,5),c=a[0],k=a[1];rc(k,2,0,8,5,'rgba(0,0,0,.28)');rc(k,0,1,12,3,'rgba(0,0,0,.28)');return c}
