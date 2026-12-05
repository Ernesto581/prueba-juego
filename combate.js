/* COMBATE, LOOT, ECONOMIA Y PROGRESION (Persona 2). Enemigos, combate por turnos, botin, niveles, Mercado y Banco.
   Progresion tipo MMO / Dark Souls: 9 atributos, talentos pasivos cada 5 niveles (elige 1 de 3), habilidades por nivel, oficios, misiones, titulos.
   Todo lo nuevo vive en g.pr (se crea solo con pr(), no hace falta tocar newG() de nucleo.js).
   Puntos de entrada: ET (enemigos), act() (reglas del combate), loot() y give() (botin), need() (curva de niveles),
   bld() (edificios), cofre() y cana() (recompensas de recolectar), atr() y ofi() (menus de personaje). */

var cb=null;

/* ET: enemigos. Campos obligatorios: n hp a h lv c. Opcionales:
   xp, gm, boss:1, pat, tags, weaknesses (['fuego','sal','aturdido']), res ('monte'|'rio'|'pueblo'), pos. */
var ET=[
 {n:'Jutía gigante',hp:30,a:5,h:10,lv:1,c:'#b07a4a',tags:['huye'],weaknesses:['fuego'],res:'monte'},
 {n:'Güije',hp:50,a:7,h:15,lv:2,c:'#3a9ab8',tags:['veneno','acuatico'],weaknesses:['sal'],res:'rio'},
 {n:'Bandido',hp:70,a:9,h:20,lv:3,c:'#8a3a8a',tags:['guardia','roba'],weaknesses:['aturdido'],res:'pueblo'}
];
var WN=['Machete oxidado','Garrote de guayabo','Cuchillo de monte','Hacha de cañaveral'];
var AN=['Camisa de lona','Chaleco de cuero','Peto de yarey'];
var RN=[['Común','#cccccc',1],['Raro','#4aa3ff',2],['Épico','#c06cff',3],['Legendario','#ffb02e',5]];

/* ---------- PROGRESION ---------- */
var LMAX=50,PM=10,PPL=2,CAP=30,SOFT=15,qm=1;
var AT=[
 {k:'vig',n:'Vigor',d:'+5 vida máxima'},
 {k:'res',n:'Resistencia',d:'+1 aliento máx. cada 2 pts; empiezas el combate con más aliento'},
 {k:'fue',n:'Fuerza',d:'+2 ataque'},
 {k:'des',n:'Destreza',d:'+1% crítico y +1.2% de esquivar golpes (tope 30%)'},
 {k:'fort',n:'Fortaleza',d:'+1 defensa cada 2 pts'},
 {k:'ast',n:'Astucia',d:'+4% de daño en habilidades y Machetazo'},
 {k:'esp',n:'Espíritu',d:'Curar +1.5 por pt; recuperas vida al ganar un combate'},
 {k:'sue',n:'Suerte',d:'+1% botín raro, +0.5% crítico, +1% monedas de combate'},
 {k:'lab',n:'Labia',d:'+3% al vender equipo, +2% en misiones, café más barato'}
];
var SK=[
 {id:'tajo',n:'Tajo certero',lv:3,cost:3,d:'x1.5 daño, ignora guardia; aplica Sangrado (en área si hay varios). Machete: sangrado reforzado'},
 {id:'stun',n:'Golpe aturdidor',lv:6,cost:4,d:'aturde, aplica Marcado (+30% daño) y baja 2 postura; si ya aturdido, Machetazo es crítico seguro'},
 {id:'resp',n:'Segundo aliento',lv:9,cost:0,d:'+5 aliento; si el enemigo carga o golpea fuerte, ganas +30% al próximo golpe'},
 {id:'furia',n:'Furia del mogote',lv:12,cost:8,d:'x3 daño; gratis si el objetivo sangra; consume tus estados (+3 daño por estado)'}
];
var PN={caz:'Cazador',rec:'Recolector',bus:'Buscador'};
var TT=[[0,'Novato'],[10,'Cazador de jutías'],[30,'Azote del monte'],[75,'Leyenda del Mogote']];
var QN={en:'Derrota enemigos',re:'Corta caña',ch:'Abre cofres'};

var TL=[
 [{id:'berserk',n:'Furia ciega',d:'+1% de daño por cada 1% de vida que te falta (hasta +50%).'},
  {id:'contra',n:'Contragolpe',d:'Después de Defender, tu siguiente ataque hace +50% de daño.'},
  {id:'sangrado',n:'Filo sangrante',d:'Tus Golpes provocan sangrado: 25% de tu ataque por turno durante 3 turnos.'}],
 [{id:'pulmones',n:'Pulmones de acero',d:'Golpe da +2 aliento extra, pero tu daño baja un 10%.'},
  {id:'ahorro',n:'Economía de aliento',d:'Machetazo y habilidades cuestan 1 menos de aliento (mínimo 1).'},
  {id:'rompe',n:'Rompeguardia',d:'Ignoras la guardia del enemigo: nunca reduce tu daño a la mitad.'}],
 [{id:'vampiro',n:'Sed de sangre',d:'Recuperas el 15% del daño que haces.'},
  {id:'espinas',n:'Piel de jutía',d:'Devuelves el 30% del daño que recibes.'},
  {id:'tenaz',n:'Tenaz',d:'Cada vez que te hieren ganas +1 aliento.'}],
 [{id:'ejecutor',n:'Ejecutor',d:'+50% de daño a enemigos con menos del 30% de vida.'},
  {id:'cazaj',n:'Cazador de jefes',d:'+25% de daño a jefes y +15% de XP al derrotarlos.'},
  {id:'machete',n:'Maestro del machete',d:'Machetazo cuesta 1 menos y hace +25% de daño.'}],
 [{id:'ultimo',n:'Última voluntad',d:'Una vez por combate, si fueras a morir, te levantas con el 25% de tu vida.'},
  {id:'furiaenc',n:'Frenesí',d:'Cada ataque seguido suma +10% de daño (hasta 5 veces). Defender o Curar lo reinicia.'},
  {id:'escudo',n:'Coraza de guayabo',d:'Empiezas cada combate con un escudo del 20% de tu vida máxima.'}],
 [{id:'filo',n:'Filo certero',d:'+10% de crítico y tus críticos hacen x2.2 en vez de x1.5.'},
  {id:'danza',n:'Danza del güije',d:'Cuando esquivas ganas +2 aliento y contraatacas con el 50% de tu ataque.'},
  {id:'saqueador',n:'Saqueador',d:'+40% de monedas de combate y 25% de probabilidad de botín extra.'}],
 [{id:'regen',n:'Regeneración',d:'Recuperas el 3% de tu vida máxima cada turno de combate.'},
  {id:'aturde',n:'Manos pesadas',d:'Tus ataques tienen 15% de aturdir al enemigo.'},
  {id:'acero',n:'Piel de acero',d:'Los golpes fuertes del enemigo te hacen un 40% menos de daño.'}],
 [{id:'doble',n:'Doble golpe',d:'20% de probabilidad de que tu ataque se repita con el 60% del daño.'},
  {id:'maestria',n:'Maestro del aliento',d:'Aliento máximo +4 y empiezas cada combate con el aliento lleno.'},
  {id:'antic',n:'Anticipación',d:'Si Defiendes justo cuando el enemigo carga un golpe fuerte, lo anulas y contraatacas con tu ataque completo.'}],
 [{id:'coloso',n:'Coloso',d:'+30% de vida máxima y +3 de defensa.'},
  {id:'tormenta',n:'Tormenta de machetazos',d:'50% de probabilidad de recuperar el aliento gastado en Machetazo y habilidades.'},
  {id:'sanador',n:'Sanador de campo',d:'Curar cuesta solo 1 de aliento y cura un 50% más.'}],
 [{id:'leyenda',n:'Leyenda',d:'+20% de todo tu daño y +15% de crítico.'},
  {id:'baluarte',n:'Baluarte',d:'Recibes un 25% menos de daño de todo.'},
  {id:'rey',n:'Rey del mogote',d:'+50% de XP y +50% de monedas por combate.'}]
];
var TD={};TL.forEach(function(t){t.forEach(function(x){TD[x.id]=x})});
function HT(id){return pr().tal.indexOf(id)>=0}
function tp(){return Math.min(TL.length,Math.floor(g.lv/5))-pr().tal.length}
function pr(){
 if(!g.pr)g.pr={};
 var p=g.pr,d={tal:[],pts:0,caz:0,cazx:0,rec:0,recx:0,bus:0,busx:0,kills:0,qd:0,q:null};
 AT.forEach(function(a){d[a.k]=0});
 for(var k in d)if(p[k]===undefined)p[k]=d[k];
 return p;
}
function e(k){var v=pr()[k];return v<=SOFT?v:SOFT+(v-SOFT)*.5}
function hpMax(){g.mhp=Math.round((40+(g.lv-1)*6+Math.round(e('vig')*5))*(HT('coloso')?1.3:1));if(g.hp>g.mhp)g.hp=g.mhp}
function mxAl(){return 10+Math.floor(g.lv/5)+Math.floor(e('res')/2)+(HT('maestria')?4:0)}
function alI(){return HT('maestria')?mxAl():Math.min(mxAl(),3+Math.floor(e('res')/3))}
function pneed(l){return 6+l*4}
function prof(k,n){
 var p=pr(),s='';
 p[k+'x']+=n;
 while(p[k]<PM&&p[k+'x']>=pneed(p[k])){p[k+'x']-=pneed(p[k]);p[k]++;s+='<br>'+PN[k]+' sube a nivel '+p[k]+'.'}
 if(p[k]>=PM)p[k+'x']=0;
 return s;
}
function ttl(){var kl=pr().kills,t=TT[0][1];TT.forEach(function(x){if(kl>=x[0])t=x[1]});return t}
function luck(){return Math.min(.25,e('sue')*.01+pr().bus*.01)}
function crit(){return Math.min(.75,.05+e('des')*.01+e('sue')*.005+(HT('filo')?.1:0)+(HT('leyenda')?.15:0))}
function dodge(){return Math.min(.3,e('des')*.012)}
function heal(){return 12+Math.floor(e('esp')*1.5)}
function sv(v){return Math.round(v*3*(1+.03*e('lab')))}
function cafeP(){return Math.max(10,20-Math.floor(e('lab')/2))}
function skillNew(l){var s='';SK.forEach(function(k){if(k.lv==l)s+='<br>Nueva habilidad: '+k.n+'.'});return s}

function need(){return Math.round(20*Math.pow(g.lv,1.6))}
function pAtk(){return 8+(g.lv-1)*2+(g.w?g.w.v:0)+Math.round(e('fue')*2)+Math.floor(pr().caz/2)}
function pDef(){return(g.a?g.a.v:0)+Math.floor(e('fort')/2)+(HT('coloso')?3:0)}
function itx(i){return i?'<span style="color:'+RN[i.r][1]+'">'+i.n+' ('+RN[i.r][0]+', +'+i.v+')</span>':'ninguna'}
function xpg(n){
 var p=pr(),s='';
 if(g.lv>=LMAX)return s;
 g.xp+=n;
 while(g.lv<LMAX&&g.xp>=need()){
  g.xp-=need();g.lv++;hpMax();g.hp=g.mhp;p.pts+=PPL;
  s+='<br>Subes al nivel '+g.lv+'. Vida al máximo. +'+PPL+' puntos de atributo.'+skillNew(g.lv)+(g.lv%5==0&&g.lv<=TL.length*5?'<br>¡Nuevo talento disponible!':'');
 }
 if(g.lv>=LMAX)g.xp=0;
 return s;
}
function rnd(a){return a[Math.floor(Math.random()*a.length)]}
function loot(lv,mr){
 var r=Math.min(.999,Math.random()+luck()),ri=Math.max(mr||0,r<.7?0:r<.92?1:r<.99?2:3),w=Math.random()<.5,m=RN[ri],v=Math.max(1,Math.round(m[2]*(.6+.5*lv)));
 return{n:rnd(w?WN:AN),s:w?'w':'a',v:w?v:Math.max(1,Math.round(v/2)),r:ri};
}
function give(it){
 var cur=g[it.s];
 if(!cur||it.v>cur.v){g[it.s]=it;var s='Botín: '+itx(it)+'. Lo equipas'+(cur?' (vendes el anterior por '+sv(cur.v)+')':'')+'.';if(cur)g.gold+=sv(cur.v);return s}
 g.gold+=sv(it.v);return'Botín: '+itx(it)+'. No mejora lo que llevas: lo vendes por '+sv(it.v)+'.';
}

/* ---------- MENUS DE PERSONAJE ---------- */
function atr(m){
 var p=pr(),rows=AT.map(function(a){
  var v=p[a.k],ef=v>SOFT?' <span class=s>(rinde '+e(a.k)+')</span>':'';
  return'<div style="display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid #ffffff14"><div style="flex:1"><b>'+a.n+'</b> '+v+ef+'<div class=s>'+a.d+'</div></div><button style="padding:4px 14px" onclick="gastar(\''+a.k+'\')">+'+(qm>1?qm:'')+'</button></div>';
 }).join('');
 show('<h3>'+ttl()+' <span class=s>Nv '+g.lv+(g.lv>=LMAX?' (máx.)':'')+'</span></h3>'+(m?'<div style="color:#ffb02e;margin:4px 0">'+m+'</div>':'')+
 '<div class=s>Puntos libres: <b>'+p.pts+'</b> &middot; Tope '+CAP+' por atributo; pasados '+SOFT+', cada punto rinde la mitad.</div>'+rows+
 '<div class=s style="margin-top:8px">Vida '+g.mhp+' &middot; Aliento máx. '+mxAl()+' &middot; Ataque '+pAtk()+' &middot; Defensa '+pDef()+' &middot; Crítico '+Math.round(crit()*100)+'% &middot; Esquiva '+Math.round(dodge()*100)+'%</div>'+
 '<div class=g><button onclick="qm=qm==1?5:1;atr()">Cantidad: x'+qm+'</button><button onclick="respec()">Reasignar<br><span class=s>cuesta '+25*g.lv+' monedas</span></button><button onclick="tal()">Talentos'+(tp()>0?' ('+tp()+')':'')+'</button><button onclick="ofi()">Oficios y habilidades</button><button onclick="hide()">Cerrar</button></div>');
}
function ofi(){
 var p=pr(),pf=Object.keys(PN).map(function(k){return PN[k]+' '+p[k]+'/'+PM+(p[k]<PM?' <span class=s>('+p[k+'x']+'/'+pneed(p[k])+')</span>':' (máx.)')}).join('<br>'),
 sk=SK.map(function(k){return g.lv>=k.lv?k.n+' <span class=s>(cuesta '+k.cost+': '+k.d+')</span>':'<span class=s>Nv '+k.lv+': '+k.n+' (bloqueada)</span>'}).join('<br>'),
 q=p.q?QN[p.q.k]+' '+p.q.c+'/'+p.q.m:'ninguna';
 show('<h3>'+ttl()+' <span class=s>Nv '+g.lv+'</span></h3><div class=s>Enemigos derrotados: '+p.kills+' &middot; Misiones: '+p.qd+'</div><br><b>Oficios</b><br>'+pf+
 '<div class=s>Cazador: +1 ataque cada 2 niv. Recolector: +10% monedas de caña. Buscador: +1% botín raro y +5% oro de cofres.</div><br><b>Arma:</b> '+({machete:'Machete',garrote:'Garrote',hacha:'Hacha',cuchillo:'Cuchillo'})[wk()]+'<div class=s>'+wm().d+'</div><br><b>Habilidades</b><br>'+sk+'<br><br><b>Misión:</b> '+q+
 '<div class=g><button onclick="atr()">Atributos</button><button onclick="tal()">Talentos</button><button onclick="hide()">Cerrar</button></div>');
}
function tal(m){
 var p=pr(),h='<h3>Talentos <span class=s>Nv '+g.lv+'</span></h3>'+(m?'<div style="color:#ffb02e;margin:4px 0">'+m+'</div>':'');
 h+=p.tal.length?p.tal.map(function(id){return'<div style="padding:3px 0"><b>'+TD[id].n+'</b><div class=s>'+TD[id].d+'</div></div>'}).join(''):'<div class=s>Aún no has elegido ningún talento. Se gana uno cada 5 niveles.</div>';
 if(tp()>0)h+='<br><b>Elige un talento (nivel '+(p.tal.length+1)*5+')</b>'+TL[p.tal.length].map(function(x){return'<div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid #ffffff14"><div style="flex:1"><b>'+x.n+'</b><div class=s>'+x.d+'</div></div><button style="padding:4px 12px" onclick="pick(\''+x.id+'\')">Elegir</button></div>'}).join('');
 else if(p.tal.length<TL.length)h+='<br><div class=s>Próximo talento en el nivel '+(p.tal.length+1)*5+'.</div>';
 else h+='<br><div class=s>Has elegido todos tus talentos.</div>';
 show(h+'<div class=g><button onclick="atr()">Atributos</button><button onclick="tres()">Reiniciar<br><span class=s>cuesta '+60*g.lv+' monedas</span></button><button onclick="ofi()">Oficios y habilidades</button><button onclick="hide()">Cerrar</button></div>');
}
function pick(id){var p=pr();if(tp()<1||!TL[p.tal.length].some(function(x){return x.id==id}))return tal();var o=g.mhp;p.tal.push(id);hpMax();g.hp=Math.min(g.mhp,g.hp+Math.max(0,g.mhp-o));save();tal('Talento elegido: '+TD[id].n+'.')}
function tres(){var p=pr(),c=60*g.lv;if(!p.tal.length)return tal('No tienes talentos que reiniciar.');if(g.gold<c)return tal('Te faltan monedas: reiniciar cuesta '+c+'.');g.gold-=c;p.tal=[];hpMax();save();tal('Talentos reiniciados. Elígelos de nuevo.')}
function gastar(a){var p=pr(),n=Math.min(qm,p.pts,CAP-p[a]);if(n<1)return atr(p.pts<1?'No tienes puntos libres.':'Ese atributo ya está al tope.');var o=g.mhp;p.pts-=n;p[a]+=n;hpMax();g.hp=Math.min(g.mhp,g.hp+Math.max(0,g.mhp-o));save();atr()}
function respec(){var p=pr(),c=25*g.lv,t=0;AT.forEach(function(a){t+=p[a.k]});if(!t)return atr('No tienes puntos gastados.');if(g.gold<c)return atr('Te faltan monedas: reasignar cuesta '+c+'.');g.gold-=c;p.pts+=t;AT.forEach(function(a){p[a.k]=0});hpMax();save();atr('Reasignas tus atributos: recuperas '+t+' puntos.')}

/* ---------- MISIONES (Taberna) ---------- */
function qp(k){var q=pr().q;if(!q||q.k!=k||q.c>=q.m)return'';q.c++;return q.c>=q.m?'<br>Misión completada: entrégala en la Taberna.':'<br>Misión: '+q.c+'/'+q.m}
function qmenu(){
 var p=pr(),q=p.q,h='<h3>Misiones</h3>';
 if(!q)h+='El tabernero no tiene encargos para ti ahora. Completadas: '+p.qd+'.<div class=g><button onclick="qacc()">Aceptar misión</button><button onclick="bld(\'Taberna\')">Volver</button></div>';
 else if(q.c>=q.m)h+=QN[q.k]+': '+q.m+'/'+q.m+'<br>Recompensa: '+q.xp+' XP y '+q.go+' monedas.<div class=g><button onclick="qdone()">Entregar</button><button onclick="bld(\'Taberna\')">Volver</button></div>';
 else h+=QN[q.k]+': '+q.c+'/'+q.m+'<br>Recompensa: '+q.xp+' XP y '+q.go+' monedas.<div class=g><button onclick="p0()">Abandonar</button><button onclick="bld(\'Taberna\')">Volver</button></div>';
 show(h);
}
function qacc(){var p=pr(),m=3+Math.floor(Math.random()*3),b=1+.02*e('lab');p.q={k:rnd(['en','re','ch']),m:m,c:0,xp:Math.round(need()*.1*m*b),go:Math.round((4+g.lv*2)*m*b)};save();qmenu()}
function p0(){pr().q=null;save();qmenu()}
function qdone(){var p=pr(),q=p.q;if(!q||q.c<q.m)return qmenu();p.q=null;p.qd++;g.gold+=q.go;var s=xpg(q.xp);save();show('<h3>Misión entregada</h3>+'+q.xp+' XP y +'+q.go+' monedas.'+s+'<div class=g><button onclick="qmenu()">Otra misión</button><button onclick="hide()">Salir</button></div>')}

/* ---------- EDIFICIOS ---------- */
function bld(n){
 if(n=='Mercado'){
  if(g.inf>=3)return show('<h3>Mercado</h3>Los mercaderes te dan la espalda: eres un buscado. Espera a que baje tu infamia.<div class=g><button onclick="hide()">Salir</button></div>');
  return show('<h3>Mercado</h3>Café fuerte: +3 energía por '+cafeP()+' monedas.<br>Doña Rosa también vende ropa y accesorios.<div class=g><button onclick="cafe()">Comprar café</button><button onclick="tiendaRopa()">Ropa y accesorios</button><button onclick="hide()">Salir</button></div>');
 }
 if(n=='Banco')return show('<h3>Banco</h3>Bolsa: '+g.gold+'<br>Banco: '+g.bank+' (nadie puede robarlo)<div class=g><button onclick="g.bank+=g.gold;g.gold=0;save();bld(\'Banco\')">Depositar todo</button><button onclick="g.gold+=g.bank;g.bank=0;save();bld(\'Banco\')">Retirar todo</button><button onclick="hide()">Salir</button></div>');
 if(n=='Taberna')return show('<h3>Taberna</h3>Descansas y recuperas la vida completa, o miras el tablón de misiones.<div class=g><button onclick="g.hp=g.mhp;save();hide();say(\'Vida al máximo.\')">Descansar</button><button onclick="qmenu()">Misiones</button><button onclick="hide()">Salir</button></div>');
}
function cafe(){var c=cafeP();if(g.gold<c){say('No te alcanzan las monedas.');return hide()}g.gold-=c;tickEn();g.en=Math.min(10,g.en+3);save();hide();say('Café fuerte: +3 energía.')}

/* ---------- ESTADOS ALTERADOS ---------- */
var ST={
 sangrado:{n:'Sangrado',c:'#e05a4a',dmg:function(s){return Math.max(1,s.v||1)}},
 veneno:{n:'Veneno',c:'#7ec850',dmg:function(s){return Math.max(1,s.v||1)}},
 debil:{n:'Débil',c:'#9aa',mod:'out'},
 marcado:{n:'Marcado',c:'#ffb02e',mod:'in'},
 lento:{n:'Lento',c:'#6aa',mod:'stam'},
 aturdido:{n:'Aturdido',c:'#ffd34d',mod:'skip'}
};
function stHas(L,k){return Array.isArray(L)&&L.some(function(x){return x.k==k})}
function stAdd(L,k,t,v){
 if(!Array.isArray(L)||!ST[k])return;
 var ex=L.find(function(x){return x.k==k});
 if(ex){ex.t=Math.max(ex.t,t);ex.v=Math.max(ex.v||0,v||0)}
 else L.push({k:k,t:t,v:v||0});
}
function stTick(L,whoLabel,c){
 if(!Array.isArray(L)||!L.length)return 0;
 var d=0;
 for(var i=L.length-1;i>=0;i--){
  var s=L[i],def=ST[s.k];
  if(def&&def.dmg)d+=def.dmg(s);
  s.t--;
  if(s.t<=0)L.splice(i,1);
 }
 if(d>0&&c&&whoLabel)c.log+=' '+whoLabel+' sufre '+d+' de daño por estado.';
 return d;
}
function stTxt(L){
 if(!Array.isArray(L)||!L.length)return'';
 return L.map(function(x){var d=ST[x.k];return d?'<span style="color:'+d.c+'">'+d.n+' ('+x.t+')</span>':''}).filter(Boolean).join(' ');
}

/* ---------- INTENCIONES ENEMIGAS ---------- */
var INT={
 atk:{n:'va a atacar',dmg:function(T){return T.a},w:35},
 heavy:{n:'carga un golpe fuerte',dmg:function(T){return T.h},w:25,telegraph:1},
 guard:{n:'se cubre',dmg:function(){return 0},w:15},
 brace:{n:'respira hondo',dmg:function(){return 0},w:10,heal:5},
 poison:{n:'unta su arma',dmg:function(T){return Math.max(1,T.a-2)},w:10,st:['veneno',3,3]},
 charge:{n:'prepara algo grande',dmg:function(){return 0},w:5,next:'heavy2',telegraph:1},
 heavy2:{n:'descarga el golpe cargado',dmg:function(T){return Math.round(T.h*1.5)},w:0,telegraph:1},
 flee:{n:'mira hacia el monte',dmg:function(){return 0},w:0}
};
var IT={};for(var k0 in INT)IT[k0]=INT[k0].n;

function pickEnemy(m){
 var T0=m.T,hp=T0.hp>0?m.eh/T0.hp:1;
 if(m.ch){m.ch=0;return'heavy2'}
 if(T0.pat&&T0.pat.length)return T0.pat[m.n%T0.pat.length];
 var list=[];
 for(var k in INT){
  if(k=='heavy2')continue;
  /* flee and poison are opt-in through tags below; every other intent keeps its base weight */
  var baseW=(k=='flee'||k=='poison')?0:INT[k].w;
  list.push([k,baseW]);
 }
 var setW=function(key,val){var item=list.find(function(x){return x[0]==key});if(item)item[1]=val};
 var tags=T0.tags||[];
 if(m.e&&m.e.t==0||tags.indexOf('huye')>=0)setW('flee',(!T0.boss&&hp<.25)?40:0);
 if(m.e&&m.e.t==1||tags.indexOf('veneno')>=0)setW('poison',hp<.7?20:5);
 if(m.e&&m.e.t==2||tags.indexOf('guardia')>=0)setW('guard',12);
 if(tags.indexOf('bruto')>=0){setW('heavy',36);setW('charge',12)}
 if(tags.indexOf('sanador')>=0&&hp<.85)setW('brace',24);
 var tot=list.reduce(function(a,b){return a+Math.max(0,b[1])},0);
 if(tot<=0)return'atk';
 var r=Math.random()*tot;
 for(var i=0;i<list.length;i++){r-=Math.max(0,list[i][1]);if(r<=0)return list[i][0]}
 return'atk';
}

/* ---------- ARMAS Y MOVESETS ---------- */
var WM={
 machete:{gd:1,ga:1,mm:2,mc:5,d:'Equilibrado. Golpe +1 aliento; Machetazo x2 (cuesta 5); Tajo aplica sangrado extra.'},
 garrote:{gd:1,ga:1,mm:1.5,mc:5,d:'Golpe con 20% de aturdir. Machetazo x1.5 y baja 2 postura; Golpe aturdidor cuesta 2 menos.'},
 hacha:{gd:1.2,ga:1,mm:2.5,mc:6,d:'Golpe +20% daño. Machetazo x2.5 (cuesta 6). Furia x4, pero te deja Débil 2 turnos.'},
 cuchillo:{gd:.9,ga:2,mm:1.5,mc:4,d:'Golpe +2 aliento y +10% crítico, con algo menos de daño. Machetazo x1.5 (cuesta 4).'}
};
function wk(){var n=g.w?g.w.n:'';return/Hacha/.test(n)?'hacha':/Garrote/.test(n)?'garrote':/Cuchillo/.test(n)?'cuchillo':'machete'}
function wm(){return WM[wk()]}

function curTarget(c){
 if(!c||!c.es||!c.es.length)return null;
 if(c.tgt==null||c.tgt<0||c.tgt>=c.es.length||c.es[c.tgt].eh<=0){
  var idx=c.es.findIndex(function(x){return x.eh>0});
  if(idx<0)return null;
  c.tgt=idx;
 }
 return c.es[c.tgt];
}

/* ================= MOTOR DE COMBATE =================
   Usa los datos ya definidos arriba (ET, ST, INT/pickEnemy, WM) y conecta las ideas de diseno:
   estados, intenciones por arquetipo, aliento escaso, postura rompible, sinergias de habilidad,
   movesets de arma, previsualizacion de dano, combos, riesgo a baja vida y multi-enemigo. */
function wt(){var w=wk();return w=='hacha'?'fuego':w=='garrote'?'aturdido':'corte'}
function dmgPrev(mult){return Math.round(pAtk()*mult)}
function cbar(cur,max,col){cur=Math.max(0,cur);return '<div class=bar><i style="width:'+Math.max(0,Math.min(100,cur/max*100))+'%;background:'+col+'"></i></div>'}
/* enemies, chests and cane respawn somewhere else after a while (night enemies do not) */
var RESPAWN=60000;
function removeE(e){var i=E.indexOf(e);if(i<0)return;E.splice(i,1);
 if((e.k=='en'&&!e.noche)||e.k=='ch'||e.k=='re')setTimeout(function(){spawn(e.k)},RESPAWN)}
function mkEnemy(e){var T0=ET[e.t]||ET[0];
 return{T:T0,e:e,eh:T0.hp,emax:T0.hp,n:0,ch:0,pos:3,posmax:3,roto:0,guard:0,est:[],int:'atk',fled:0}}

/* prioridad y coste de cada accion (para no dejar farmear aliento con clics invalidos) */
function aCost(k){var w=wm();
 if(k=='machetazo')return Math.max(1,w.mc-(HT('ahorro')?1:0)-(HT('machete')?1:0));
 if(k=='tajo')return Math.max(1,3-(HT('ahorro')?1:0));
 if(k=='aturdir')return Math.max(1,4-(HT('ahorro')?1:0)-(wk()=='garrote'?2:0));
 if(k=='curar')return HT('sanador')?1:3;
 if(k=='furia'){var t=curTarget(cb);return t&&stHas(t.est,'sangrado')?0:8}
 return 0}
var REQLV={tajo:3,aturdir:6,aliento:9,furia:12};

function fight(e){
 var group=[e];
 E.forEach(function(o){if(o===e||o.k!='en'||group.length>=3)return;
  if(Math.abs(o.x-e.x)<=1&&Math.abs(o.y-e.y)<=1)group.push(o)});
 hpMax();
 cb={es:group.map(mkEnemy),tgt:0,al:alI(),almx:mxAl(),st:[],turn:0,log:'',combo:0,last:null,
     ultima:0,contra:0,impulso:0,defending:0,shield:HT('escudo')?Math.round(g.mhp*.2):0};
 cb.es.forEach(function(en){en.int=pickEnemy(en)});
 renderC('¡Combate!'+(cb.es.length>1?' Te rodean '+cb.es.length+' enemigos.':''));
}
function tgtEn(i){if(cb&&cb.es[i]&&cb.es[i].eh>0){cb.tgt=i;renderC()}}

function renderC(msg){
 var c=cb;if(!c)return;
 var h='<h3>Combate <span class=s>Turno '+(c.turn+1)+'</span></h3>';
 h+='<div class=s>Vida '+Math.max(0,g.hp)+' / '+g.mhp+'</div>'+cbar(g.hp,g.mhp,'#e0584a');
 h+='<div class=s>Aliento '+c.al+' / '+c.almx+(c.shield>0?' &middot; Escudo '+c.shield:'')+'</div>'+cbar(c.al,c.almx,'#f2d46f');
 h+='<div class=s>'+(stTxt(c.st)||'Sin estados')+(c.combo>1?' &middot; Combo x'+c.combo:'')+'</div>';
 c.es.forEach(function(en,i){
  var dead=en.eh<=0;
  h+='<div style="padding:6px;margin:5px 0;border:1px solid '+(i==c.tgt&&!dead?'#ffd34d':'#ffffff22')+';border-radius:8px;'+(dead?'opacity:.35':'')+'"'+(dead?'':' onclick="tgtEn('+i+')"')+'>';
  h+='<b>'+en.T.n+'</b> <span class=s>Nv '+en.T.lv+'</span>'+(i==c.tgt&&!dead?' <span style="color:#ffd34d">◄</span>':'');
  h+=cbar(en.eh,en.emax,'#e0584a');
  if(!dead){
   h+='<div class=s>Vida '+Math.max(0,en.eh)+'/'+en.emax+' &middot; Postura '+en.pos+'/'+en.posmax+(en.roto?' (¡rota!)':'')+'</div>';
   h+='<div class=s>'+IT[en.int]+(en.ch?' ⚠':'')+(en.est.length?' &middot; '+stTxt(en.est):'')+'</div>';
  }else h+='<div class=s>'+(en.fled?'Huyó':'Derrotado')+'</div>';
  h+='</div>';
 });
 if(msg)h+='<div style="color:#ffb02e;margin:6px 0">'+msg+'</div>';
 h+='<div class=s>'+c.log+'</div>';
 h+='<div class=g>'+actionBtns()+'</div>';
 show(h);
}
function actionBtns(){
 var c=cb,en=curTarget(c),w=wm(),b='';
 if(!en)return '<button onclick="endWin()">Continuar</button>';
 function B(t,k){return '<button onclick="act(\''+k+'\')">'+t+'</button>'}
 b+=B('Golpe ~'+dmgPrev(w.gd),'golpe');
 b+=B('Machetazo ~'+dmgPrev(w.mm*(HT('machete')?1.25:1))+' ('+aCost('machetazo')+')','machetazo');
 b+=B('Curar ~'+Math.round(heal()*(HT('sanador')?1.5:1)),'curar');
 b+=B('Defender (+3)','defender');
 if(g.lv>=3)b+=B('Tajo ~'+dmgPrev(1.5),'tajo');
 if(g.lv>=6)b+=B('Aturdidor ~'+dmgPrev(1),'aturdir');
 if(g.lv>=9)b+=B('Segundo aliento','aliento');
 if(g.lv>=12)b+=B('Furia ~'+dmgPrev(wk()=='hacha'?4:3),'furia');
 if(g.hp<=g.mhp*.2&&!c.ultima)b+=B('¡Última voluntad!','ultima');
 return b;
}

function attack(mult,opts){
 opts=opts||{};
 var c=cb,en=curTarget(c);if(!en)return{dmg:0,crit:0,weak:0};
 var v=pAtk()*mult+(opts.bonus||0);
 if(HT('berserk'))v*=1+Math.min(.5,1-g.hp/g.mhp);
 if(HT('ejecutor')&&en.eh/en.emax<.3)v*=1.5;
 if(HT('cazaj')&&en.T.boss)v*=1.25;
 if(HT('leyenda'))v*=1.2;
 if(c.impulso){v*=1.3;c.impulso=0}
 if(c.contra){v*=1.5;c.contra=0}
 if(stHas(c.st,'debil'))v*=.7;
 v*=1+Math.min(.25,Math.max(0,c.combo-1)*.05);
 var weak=0;if(en.T.weaknesses)(opts.tags||[]).forEach(function(tg){if(en.T.weaknesses.indexOf(tg)>=0)weak=1});
 if(weak)v*=1.5;
 var isCrit=0,cc=crit()+(wk()=='cuchillo'?.1:0)+(opts.critNext?1:0);
 if(Math.random()<cc){isCrit=1;v*=(HT('filo')?2.2:1.5)}
 v*=(.9+Math.random()*.2);
 var dmg=dealTo(en,Math.round(v),opts);
 if(HT('vampiro'))g.hp=Math.min(g.mhp,g.hp+Math.round(dmg*.15));
 if(HT('doble')&&Math.random()<.2)dmg+=dealTo(en,Math.round(dmg*.6),opts);
 if(HT('sangrado')&&!stHas(en.est,'sangrado'))stAdd(en.est,'sangrado',3,Math.round(pAtk()*.25));
 return{dmg:dmg,crit:isCrit,weak:weak};
}
function dealTo(en,dmg,opts){
 opts=opts||{};
 if(en.guard&&!opts.pierce&&!HT('rompe'))dmg=Math.round(dmg*.5);
 en.guard=0;
 if(en.roto){dmg=Math.round(dmg*2);en.roto=0;cb.log+=' ¡Golpe a la guardia rota!'}
 if(stHas(en.est,'marcado'))dmg=Math.round(dmg*1.3);
 en.eh-=dmg;if(en.eh<0)en.eh=0;
 return dmg;
}
function hits(r,en){
 var s=(r.dmg>0?'Golpeas por '+r.dmg:'No le haces daño');
 if(r.crit)s='¡CRÍTICO! '+s;
 if(r.weak)s='¡Le duele! '+s;
 return s+' a '+en.T.n+'.';
}
function chop(en,n){
 if(en.eh<=0)return'';
 en.pos-=n;
 if(en.pos<=0){en.roto=1;en.pos=en.posmax;return ' ¡Guardia rota! El próximo golpe hará el doble.'}
 return'';
}

function hurtPlayer(raw,en){
 var c=cb;
 if(Math.random()<dodge()){
  c.log+=' ¡Esquivas el ataque de '+en.T.n+'!';
  if(HT('danza')){c.al=Math.min(c.almx,c.al+2);var r=attack(.5,{});c.log+=' Contraatacas por '+r.dmg+'.'}
  return 0;
 }
 var d=raw;
 if(c.defending)d=Math.round(d*(HT('contra')?.5:.4));
 d=Math.max(1,d-Math.round(pDef()*.5));
 if(HT('acero')&&(en.int=='heavy'||en.int=='heavy2'))d=Math.round(d*.6);
 if(HT('baluarte'))d=Math.round(d*.75);
 if(g.hp<g.mhp*.2)d=Math.round(d*1.1);
 if(c.shield>0){var ab=Math.min(c.shield,d);c.shield-=ab;d-=ab;if(ab>0)c.log+=' El escudo absorbe '+ab+'.'}
 if(d>0){g.hp-=d;c.log+=' '+en.T.n+' te hace '+d+' de daño.'}
 if(HT('espinas')&&d>0){var bk=Math.round(d*.3);en.eh=Math.max(0,en.eh-bk);c.log+=' Devuelves '+bk+'.'}
 if(HT('tenaz')&&d>0)c.al=Math.min(c.almx,c.al+1);
 if(g.hp<=0&&HT('ultimo')&&!c.ultima){c.ultima=1;g.hp=Math.round(g.mhp*.25);c.log+=' ¡Última voluntad te levanta!'}
 return d;
}

function enemyTurn(){
 var c=cb;
 c.es.forEach(function(en){
  if(en.eh<=0)return;
  var sd=stTick(en.est,en.T.n,c);
  if(sd>0){en.eh-=sd;if(en.eh<=0){c.log+=' '+en.T.n+' cae por los estados.';return}}
  if(stHas(en.est,'aturdido')){c.log+=' '+en.T.n+' está aturdido y no actúa.';return}
  var T0=en.T,it=en.int;
  if(c.defending&&HT('antic')&&(it=='heavy'||it=='heavy2')){
   c.log+=' ¡Anticipas el golpe!';var rr=attack(1,{});c.log+=' '+hits(rr,en);
  }else if(it=='atk')hurtPlayer(T0.a,en);
  else if(it=='heavy')hurtPlayer(T0.h,en);
  else if(it=='heavy2')hurtPlayer(Math.round(T0.h*1.5),en);
  else if(it=='guard'){en.guard=1;c.log+=' '+T0.n+' se cubre.'}
  else if(it=='brace'){en.eh=Math.min(en.emax,en.eh+5);c.log+=' '+T0.n+' respira y recupera 5 de vida.'}
  else if(it=='poison'){hurtPlayer(Math.max(1,T0.a-2),en);stAdd(c.st,'veneno',3,Math.max(2,Math.round(T0.a*.6)));c.log+=' Te envenena.'}
  else if(it=='charge'){en.ch=1;c.log+=' '+T0.n+' prepara algo grande...'}
  else if(it=='flee'){en.fled=1;en.eh=0;c.log+=' '+T0.n+' huye al monte.'}
  en.n++;en.int=pickEnemy(en);
 });
 if(HT('regen'))g.hp=Math.min(g.mhp,g.hp+Math.round(g.mhp*.03));
}

function act(k){
 if(!cb)return;
 var c=cb,en=curTarget(c);
 if(!en)return endWin();
 if(REQLV[k]&&g.lv<REQLV[k])return renderC('Aún no conoces esta habilidad.');
 if(k=='ultima'&&!(g.hp<=g.mhp*.2&&!c.ultima))return renderC('No puedes usarla ahora.');
 var cost=aCost(k);
 if(c.al<cost)return renderC('Te falta aliento: necesitas '+cost+' y tienes '+c.al+'.');
 /* desde aqui la accion es valida: empieza el turno */
 c.defending=0;c.log='';c.turn++;
 c.al=Math.min(c.almx,c.al+1);            // regeneracion base +1
 var sd=stTick(c.st,'Tu cuerpo',c);
 if(sd>0)g.hp-=sd;
 if(g.hp<=0)return dead('Los estados te vencieron.');
 var w=wm(),msg='';
 var repeated=(k===c.last&&k!='defender');
 if(repeated){c.combo=0;stAdd(c.st,'debil',1)}
 else c.combo=Math.min(6,c.combo+1);
 if(k=='curar'||k=='defender')c.combo=0;
 c.last=k;
 c.al=Math.max(0,c.al-cost);

 if(k=='defender'){
  c.defending=1;c.al=Math.min(c.almx,c.al+3);
  if(HT('contra'))c.contra=1;
  msg='Te cubres. Recuperas 3 de aliento.';
 }else if(k=='curar'){
  var hh=Math.round(heal()*(HT('sanador')?1.5:1));
  g.hp=Math.min(g.mhp,g.hp+hh);
  msg='Recuperas '+hh+' de vida.';
 }else if(k=='golpe'){
  c.al=Math.min(c.almx,c.al+w.ga+(HT('pulmones')?2:0));
  var r=attack(w.gd*(HT('pulmones')?.9:1),{tags:[wt()]});
  msg=hits(r,en);
  if(wk()=='garrote'&&Math.random()<.2){stAdd(en.est,'aturdido',2);msg+=' ¡Aturdes!'}
  if(HT('aturde')&&Math.random()<.15){stAdd(en.est,'aturdido',2);msg+=' ¡Aturdes!'}
 }else if(k=='machetazo'){
  if(HT('tormenta')&&Math.random()<.5)c.al=Math.min(c.almx,c.al+cost);
  var r=attack(w.mm*(HT('machete')?1.25:1),{tags:[wt()],critNext:c.garantCrit||stHas(en.est,'aturdido')});
  c.garantCrit=0;
  msg=hits(r,en)+chop(en,wk()=='garrote'?2:1);
 }else if(k=='tajo'){
  var r=attack(1.5,{pierce:1,tags:['corte']});
  var bl=wk()=='machete'?Math.round(pAtk()*.3):Math.max(2,Math.round(pAtk()*.2));
  stAdd(en.est,'sangrado',3,bl);
  msg=hits(r,en)+' Aplica sangrado ('+bl+'/turno).';
 }else if(k=='aturdir'){
  var already=stHas(en.est,'aturdido');
  var r=attack(1,{tags:['aturdido'],critNext:already});
  if(already)c.garantCrit=1;
  stAdd(en.est,'aturdido',2);stAdd(en.est,'marcado',3);
  msg=hits(r,en)+chop(en,2)+' Aturdes y marcas'+(already?' (¡Machetazo crítico listo!)':'')+'.';
 }else if(k=='aliento'){
  c.al=Math.min(c.almx,c.al+5);
  if(en.int=='charge'||en.int=='heavy'||en.int=='heavy2'){c.impulso=1;msg='Recuperas 5 de aliento. ¡Tomas impulso (+30%)!'}
  else msg='Recuperas 5 de aliento.';
 }else if(k=='furia'){
  var ns=c.st.length,free=stHas(en.est,'sangrado');
  var r=attack(wk()=='hacha'?4:3,{tags:[wk()=='hacha'?'fuego':'corte'],bonus:ns*3});
  c.st=[];if(wk()=='hacha')stAdd(c.st,'debil',2);
  msg=hits(r,en)+(ns?' Consumes '+ns+' estado(s) (+'+(ns*3)+').':'')+(free?' ¡Gratis por sangrado!':'');
 }else if(k=='ultima'){
  c.ultima=1;
  var dmg=dealTo(en,Math.round(pAtk()*(1+(1-g.hp/g.mhp))*2),{pierce:1});
  msg='¡Última voluntad! Golpeas por '+dmg+'.';
 }

 if(c.es.every(function(x){return x.eh<=0}))return endWin();
 enemyTurn();
 if(g.hp<=0)return dead();
 if(c.es.every(function(x){return x.eh<=0}))return endWin();
 renderC(msg);
}

function endWin(){
 var c=cb;if(!c)return hide();
 var xp=0,gold=0,n=0,got=[],qmsg='',ptxt='';
 c.es.forEach(function(en){
  removeE(en.e);
  if(en.eh>0||en.fled)return;
  n++;ptxt+=prof('caz',1);
  var qr=qp('en');if(qr.indexOf('completada')>=0)qmsg=qr;
  xp+=Math.round((6+en.T.lv*6)*(HT('rey')?1.5:1)*(HT('cazaj')&&en.T.boss?1.15:1));
  gold+=Math.round((4+en.T.lv*4)*(HT('rey')?1.5:1)*(HT('saqueador')?1.4:1)*(1+e('sue')*.01));
  if(Math.random()<.3+luck())got.push(loot(g.lv));
 });
 g.gold+=gold;
 var lvTxt=xpg(xp),itTxt='';
 got.forEach(function(it){itTxt+='<br>'+give(it)});
 cb=null;save();hud();
 var head=n?('Derrotas a '+n+(n>1?' enemigos':' enemigo')+' y ganas +'+xp+' XP y +'+gold+' monedas.'):'Los enemigos huyeron. No hay botín.';
 show('<h3>Victoria</h3>'+head+lvTxt+ptxt+itTxt+qmsg+'<div class=g><button onclick="hide()">Continuar</button></div>');
}
function dead(reason){
 var lost=Math.floor(g.gold/2);g.gold-=lost;
 cb=null;save();hud();
 show('<h3>Has caído</h3>'+(reason?reason+' ':'')+'Pierdes '+lost+' monedas de la bolsa. El banco está a salvo.<div class=g><button onclick="revive()">Volver al pueblo</button></div>');
}
function revive(){g.hp=g.mhp;g.x=7;g.y=7;pf.x=7;pf.y=7;save();hud();hide();say('Despiertas en el pueblo.')}

/* ---------- RECOLECTAR (cofres y caña) ---------- */
function cofre(ob){
 var go=Math.round((6+g.lv*3)*(1+.05*pr().bus)*(1+.03*e('sue')));
 g.gold+=go;var ptxt=prof('bus',1);var q=qp('ch');
 var s='<h3>Cofre</h3>Encuentras '+go+' monedas.';
 if(Math.random()<.6)s+='<br>'+give(loot(g.lv));
 removeE(ob);save();hud();
 show(s+ptxt+q+'<div class=g><button onclick="hide()">Continuar</button></div>');
}
function cana(ob){
 var go=Math.round((3+g.lv*2)*(1+.1*pr().rec));
 g.gold+=go;var ptxt=prof('rec',1);var q=qp('re');
 removeE(ob);save();hud();
 show('<h3>Caña</h3>Cortas y vendes caña por '+go+' monedas.'+ptxt+q+'<div class=g><button onclick="hide()">Continuar</button></div>');
}