'use strict';
const G=WheelGeometry,$=id=>document.getElementById(id),$$=s=>Array.from(document.querySelectorAll(s));
const fields=[['width','Ширина','мм',135,365,5],['profile','Профиль','%',20,85,5],['rim','Диск','″',15,24,1],['j','Ширина диска','J',4,14,.5],['et','Вылет ET','мм',-30,75,1],['spacer','Проставка','мм',0,50,1]];
const make=(width,profile,rim,j,et,spacer=0)=>({width,profile,rim,j,et,spacer});
const presets={
18:{front:make(245,45,18,8,30),rear:make(245,45,18,8,30)},
19:{front:make(245,40,19,8.5,33),rear:make(275,35,19,9,44)},
20:{front:make(245,35,20,8.5,30),rear:make(285,30,20,10,35)},
21:{front:make(255,30,21,9,30),rear:make(295,25,21,10.5,30)}
};
const initial=()=>G.initial();
let state=initial(),axle='rear',view='side',overlay=true,motion=false,measure=false;
const hasDraft=(a=axle)=>G.hasDraft(state.modified[a]);
const effective=a=>G.resolve(state.base[a],state.modified[a]);
const hasAnyDraft=()=>hasDraft('front')||hasDraft('rear');
let target={front:effective('front'),rear:effective('rear')};
let animate=structuredClone(target),baseAnim=structuredClone(state.base),pending=true,raf=0,last=0,angle=0;
const rearReference=G.dim(initial().base.rear);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const spec=s=>s.width+'/'+s.profile+' R'+s.rim;
const num=(v,p=1)=>Number(v).toFixed(p).replace('.',',');
const sign=(v,p=1)=>{const z=Number(v.toFixed(p));return (z>0?'+':z<0?'−':'')+num(Math.abs(z),p)};
const mm=v=>num(v)+' мм';
function setText(id,t){$(id).textContent=t}
function buildFields(name,container){
 $(container).innerHTML=fields.map(([key,label,unit,min,max,step])=>`<div class="field"><label for="${name}-${key}">${label}</label><div class="inputbox"><input id="${name}-${key}" type="number" inputmode="${step===.5?'decimal':'numeric'}" min="${min}" max="${max}" step="${step}" ${name==='modified'?'placeholder="—"':''} aria-label="${label} — ${name==='base'?'исходная':'новая'}"><span class="unit">${unit}</span></div></div>`).join('');
 for(const [k,,,min,max] of fields){
  const inp=$(name+'-'+k);
  inp.addEventListener('input',()=>{
   if(name==='modified'&&inp.value===''&&!inp.validity.badInput){
    delete state.modified[axle][k];inp.removeAttribute('aria-invalid');update();return;
   }
   const v=inp.valueAsNumber;
   if(!Number.isFinite(v)||v<min||v>max){inp.setAttribute('aria-invalid','true');return}
   state[name][axle][k]=v;inp.removeAttribute('aria-invalid');update();
  });
  // Invalid/incomplete edits never enter calculations. Restore the last valid state on blur.
  inp.addEventListener('change',()=>{inp.value=state[name][axle][k]??'';inp.removeAttribute('aria-invalid');update()});
  inp.addEventListener('blur',()=>{if(inp.getAttribute('aria-invalid')==='true'){inp.value=state[name][axle][k]??'';inp.removeAttribute('aria-invalid')}});
 }
}
buildFields('base','baseFields');buildFields('modified','newFields');
function fillInputs(){for(const name of ['base','modified'])for(const [key] of fields){const el=$(name+'-'+key);el.value=state[name][axle][key]??'';el.removeAttribute('aria-invalid')}}
function row(label,value,old,diff){return `<div class="data-row"><span>${label}</span><b class="${old!==undefined?'pos':''}">${value}</b>${old!==undefined?`<small>${old} · Δ ${diff}</small>`:''}</div>`}
function update(){
 target={front:effective('front'),rear:effective('rear')};
 const A=state.base[axle],B=target[axle],d=G.compare(A,B),f=G.compare(state.base.front,target.front),r=G.compare(state.base.rear,target.rear),active=hasDraft(),any=hasAnyDraft();
 const delta=(v,p=1)=>active?sign(v,p)+' мм':'—';
 setText('frontSpec',spec(target.front));setText('rearSpec',spec(target.rear));setText('stageDelta',sign((f.clear+r.clear)/2)+' мм');
 setText('heroDia',mm(d.B.dia));setText('heroDiaChange',(active?sign(d.percent,2)+'%':'исходный')+' · '+(axle==='rear'?'зад':'перед'));
 setText('heroClear',delta(d.clear));setText('heroOuter',delta(d.outer));setText('heroOuterDesc',!active?'':d.outer>0?'ближе к арке':d.outer<0?'дальше от арки':'без изменений');setText('selectedAxle',axle==='rear'?'задней оси':'передней оси');
 const sizeRow=(label,newValue,oldValue,diff)=>active?row(label,newValue,oldValue,diff):row(label,oldValue);
 $('tireRows').innerHTML=[
 sizeRow('Общий диаметр',mm(d.B.dia),mm(d.A.dia),sign(d.dia)+' мм'),
 sizeRow('Высота боковины',mm(d.B.side),mm(d.A.side),sign(d.side)+' мм'),
 sizeRow('Окружность',mm(d.B.circ),mm(d.A.circ),sign(d.circ)+' мм'),
 sizeRow('Ширина',B.width+' мм',A.width+' мм',sign(B.width-A.width,0)+' мм')].join('');
 $('fitRows').innerHTML=[
 row('Край шины наружу',delta(d.outer)),row('Край шины внутрь',delta(d.inner)),
 row('Край диска наружу',delta(d.rimOuter)),row('Край диска внутрь',delta(d.rimInner)),
 row('Изменение колеи',delta(d.track)),sizeRow('Эффективный ET',num(d.B.et,0)+' мм',num(d.A.et,0)+' мм',sign(d.B.et-d.A.et,0)+' мм')].join('');
 const x=G.axleDiff(target.front,target.rear),fc=G.dim(target.front).circ,rc=G.dim(target.rear).circ,max=Math.max(fc,rc);
 setText('driveDiff',num(x,2)+'%');setText('driveSummaryValue',num(x,2)+'%');$('driveSummary').hidden=!$('xdrive').checked;$('driveSummaryValue').style.color=x>1?'var(--warn)':'var(--accent)';setText('frontCirc',mm(fc));setText('rearCirc',mm(rc));$('frontBar').style.width=(fc/max*100)+'%';$('rearBar').style.width=(rc/max*100)+'%';$('drivePanel').hidden=!$('xdrive').checked;
 $('driveDiff').style.color=x>1?'var(--warn)':'var(--accent)';setText('driveLabel',any?'выбранная конфигурация':'исходные колёса');setText('driveNote',(x>1?'Разница выше 1% — проверьте конфигурацию. ':'')+'Расчёт относительно передней оси. Для xDrive проверьте реальные окружности качения и допуски производителя.');
 const speed=Number($('speedRange').value);setText('speedVal',speed+' км/ч');setText('realSpeed',num(G.speed(A,B,speed)));
 $$('.axle button').forEach(el=>{el.classList.toggle('active',el.dataset.axle===axle);el.setAttribute('aria-pressed',el.dataset.axle===axle)});
 $$('.views button').forEach(el=>{el.classList.toggle('active',el.dataset.view===view);el.setAttribute('aria-pressed',el.dataset.view===view)});
 $$('[data-preset]').forEach(el=>{const selected=active&&fields.every(([key])=>state.modified[axle][key]===presets[el.dataset.preset][axle][key]);el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',String(selected))});
 $('copyAxle').disabled=!active;$('copyBase').disabled=!active;
 $('clearanceOverlay').hidden=!measure||!any;
 pending=true;renderGauge();requestFrame()
}
$$('[data-axle]').forEach(b=>b.onclick=()=>{axle=b.dataset.axle;if(view==='rear'&&axle==='front')view='side';fillInputs();update()});
$$('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;if(view==='rear'){axle='rear';fillInputs()}update()});
// Presets edit only the selected axle. The other axle remains unchanged.
$$('[data-preset]').forEach(b=>b.onclick=()=>{state.modified[axle]={...presets[b.dataset.preset][axle]};fillInputs();update()});
$('copyAxle').onclick=()=>{if(!hasDraft())return;state.modified[axle==='front'?'rear':'front']={...effective(axle)};update()};
$('copyBase').onclick=()=>{state.modified[axle]={};fillInputs();update()};
$('reset').onclick=()=>{state=initial();axle='rear';view='side';$('speedRange').value=100;$('xdrive').checked=true;$('detailsPanel').open=false;overlay=true;measure=false;motion=false;syncToggles();fillInputs();update()};
function syncToggles(){for(const [id,v] of [['overlay',overlay],['measure',measure],['motion',motion]]){$(id).classList.toggle('active',v);$(id).setAttribute('aria-pressed',String(v))}}
$('overlay').onclick=()=>{overlay=!overlay;syncToggles();update()};$('measure').onclick=()=>{measure=!measure;syncToggles();update()};$('motion').onclick=()=>{motion=!motion;syncToggles();update()};$('speedRange').oninput=update;$('xdrive').onchange=update;
const canvas=$('visual'), ctx=canvas.getContext('2d');
const body=new Image(),rearBody=new Image();body.src='wheel-lab-v2/car.webp';rearBody.src='wheel-lab-v2/rear.webp';body.onload=rearBody.onload=()=>{pending=true;requestFrame()};
function resize(c){let r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2.3),w=Math.round(r.width*d),h=Math.round(r.height*d);if(w&&h&&(c.width!==w||c.height!==h)){c.width=w;c.height=h};return [c.width,c.height]}
function circle(c,x,y,r,fill,stroke,line=1){c.beginPath();c.arc(x,y,Math.max(.01,r),0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}}
function line(c,x,y,a,b,color='#5a8a92',width=1,dash=[]){c.beginPath();c.setLineDash(dash);c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=width;c.strokeStyle=color;c.stroke();c.setLineDash([])}
function rr(c,x,y,w,h,r,fill,stroke){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke()}}
function txt(c,t,x,y,size=15,color='#cfe2e7',align='center',weight=600){c.font=weight+' '+size+'px system-ui';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y)}
function tag(c,t,x,y){c.font='650 14px system-ui';let w=c.measureText(t).width+20;rr(c,x-w/2,y-12,w,24,5,'#101e29eF','#365565');txt(c,t,x,y,14,'#8ff5da')}
function arrow(c,x1,y1,x2,y2,color='#78e6d0'){line(c,x1,y1,x2,y2,color,1.1);let a=Math.atan2(y2-y1,x2-x1);for(const [x,y,r] of [[x1,y1,a],[x2,y2,a+Math.PI]]){line(c,x,y,x+Math.cos(r+.55)*7,y+Math.sin(r+.55)*7,color,1.1);line(c,x,y,x+Math.cos(r-.55)*7,y+Math.sin(r-.55)*7,color,1.1)}}
function stageBG(c,w,h,ground){let g=c.createRadialGradient(w*.51,h*.40,0,w*.5,h*.45,w*.65);g.addColorStop(0,'#283b43');g.addColorStop(.55,'#101a22');g.addColorStop(1,'#070a0f');c.fillStyle=g;c.fillRect(0,0,w,h);c.save();c.beginPath();c.rect(0,ground,w,h-ground);c.clip();let floor=c.createLinearGradient(0,ground,0,h);floor.addColorStop(0,'#12242d');floor.addColorStop(1,'#080d13');c.fillStyle=floor;c.fillRect(0,ground,w,h-ground);for(let i=-8;i<=8;i++)line(c,w*.5+i*22,ground,w*.5+i*w*.13,h,'#3e697735');for(let i=1;i<7;i++){let y=ground+(h-ground)*(i/6)**1.9;line(c,0,y,w,y,'#44768725')}c.restore();line(c,0,ground,w,ground,'#56798165',1)}
function shadow(c,x,y,rx,ry){c.save();c.translate(x,y);c.scale(1,ry/rx);let g=c.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,'#000e');g.addColorStop(.55,'#000a');g.addColorStop(1,'#0000');circle(c,0,0,rx,g);c.restore()}
function wheel(c,x,y,dom,scale,rot=0){
 const r=dom.rad*scale,R=dom.rim/2*scale; c.save();c.translate(x,y);c.rotate(rot);
 let tire=c.createRadialGradient(-r*.24,-r*.35,r*.15,0,0,r);tire.addColorStop(0,'#59636a');tire.addColorStop(.72,'#262b2f');tire.addColorStop(.91,'#0c1014');tire.addColorStop(.96,'#32383c');tire.addColorStop(1,'#0b0c0d');circle(c,0,0,r,tire,'#596068',1);
 circle(c,0,0,r*.90,null,'#777d803d',.9);circle(c,0,0,r*.96,null,'#9ba7ad2d',1);
 for(let i=0;i<58;i++){const a=i*Math.PI*2/58;line(c,Math.cos(a)*r*.95,Math.sin(a)*r*.95,Math.cos(a+.016)*r*.99,Math.sin(a+.016)*r*.99,'#999d9c22',1)}
 let metal=c.createLinearGradient(-R,-R,R,R);metal.addColorStop(0,'#e3ebed');metal.addColorStop(.27,'#5c747d');metal.addColorStop(.5,'#eee');metal.addColorStop(.72,'#384a52');metal.addColorStop(1,'#b7ced5');circle(c,0,0,R,metal,'#c5d2d4',.8);circle(c,0,0,R*.90,'#121b22','#84939b',.7);circle(c,0,0,R*.71,'#647078','#273238',1);circle(c,0,0,R*.59,'#39454c','#82959c',1);
 for(let i=0;i<30;i++){const a=i*Math.PI*2/30;circle(c,Math.cos(a)*R*.65,Math.sin(a)*R*.65,Math.max(1,R*.018),'#253139')}
 c.save();c.rotate(-rot);rr(c,R*.37,-R*.44,R*.19,R*.68,R*.05,'#e45d3c','#ff9778');c.restore();
 for(let i=0;i<10;i++){c.save();c.rotate(i*Math.PI/5);for(let j of [-1,1]){c.beginPath();c.moveTo(j*R*.04,-R*.18);c.lineTo(j*R*.105,-R*.42);c.lineTo(j*R*.185,-R*.87);c.lineTo(j*R*.07,-R*.90);c.lineTo(j*R*.02,-R*.46);c.closePath();c.fillStyle=metal;c.fill();c.strokeStyle='#eefbff77';c.lineWidth=.5;c.stroke()}c.restore()}
 circle(c,0,0,R*.26,metal,'#d5e0e4',.8);circle(c,0,0,R*.16,'#1a242c','#bac8cb',.7);for(let i=0;i<5;i++){let a=i*Math.PI*2/5;circle(c,Math.cos(a)*R*.20,Math.sin(a)*R*.20,R*.027,'#26343a')}
 c.restore();
}
function outline(c,x,y,r,color='#82a7c6'){c.save();c.setLineDash([5,6]);circle(c,x,y,r,null,color,1.7);c.restore()}
function side(c){
 const s=900/2172,ppm=(1365/2968)*s,x0=50+365*s,x1=50+1730*s,ground=326;
 let a=G.dim(animate.front),b=G.dim(animate.rear),A=G.dim(baseAnim.front),B=G.dim(baseAnim.rear);
 let y0=ground-a.rad*ppm,y1=ground-b.rad*ppm,tilt=Math.atan2(y1-y0,x1-x0);
 shadow(c,500,ground+3,460,22);
 
 wheel(c,x0,y0,a,ppm,angle);wheel(c,x1,y1,b,ppm,angle);
 if(body.complete&&body.naturalWidth){c.save();c.translate(x0,y0);c.rotate(tilt);c.drawImage(body,-365*s,-570*s,2172*s,724*s);c.restore()}
 if(overlay){if(hasDraft('front'))outline(c,x0,ground-A.rad*ppm,A.rad*ppm,'#79a5c7bb');if(hasDraft('rear'))outline(c,x1,ground-B.rad*ppm,B.rad*ppm,'#79a5c7bb')}
 const focal=axle==='front'?{x:x0,y:y0,d:a,A}:{x:x1,y:y1,d:b,A:B};
 circle(c,focal.x,focal.y,focal.d.rad*ppm+4,null,'#57efc1a0',1.5);
 if(measure){let xx=axle==='front'?x0-93:x1+93,top=focal.y-focal.d.rad*ppm;line(c,focal.x,top,xx,top,'#75dfc080',1,[3,3]);line(c,focal.x,ground,xx,ground,'#75dfc080',1,[3,3]);arrow(c,xx,top,xx,ground);tag(c,num(focal.d.dia)+' мм',xx,top-16);let sy=ground+22;arrow(c,x0,sy,x1,sy,'#7f99ac');}
}
function tread(c,x,y,w,h){let g=c.createLinearGradient(x,y,x+w,y);g.addColorStop(0,'#11191f');g.addColorStop(.18,'#3b464a');g.addColorStop(.5,'#242b2e');g.addColorStop(.86,'#3e474b');g.addColorStop(1,'#11171a');rr(c,x,y,w,h,Math.min(15,w*.22),g,'#626e72');for(let j=1;j<5;j++){let xx=x+w*j/5;line(c,xx,y+4,xx,y+h-4,'#080c10cc',Math.max(1,w*.025))}for(let j=1;j<9;j++){let yy=y+h*j/9;line(c,x+4,yy,x+w-4,yy+5,'#070b0e80',1.5)}}
function rear(c){
 const d=G.dim(animate.rear),A=G.dim(baseAnim.rear),p=.218,ground=326,track=1600,delta=A.et-d.et,dx=(track/2+rearReference.et-d.et)*p,oldDx=(track/2+rearReference.et-A.et)*p,cx=500,tw=animate.rear.width*p,oldW=baseAnim.rear.width*p,cy=ground-d.rad*p,r=d.rad*p,y=ground-2*r;
 shadow(c,500,ground+4,340,21);for(let dir of [-1,1]){let x=cx+dir*dx-tw/2;tread(c,x,y,tw,2*r);}
 if(rearBody.complete&&rearBody.naturalWidth){let w=405,h=w*924/1347;c.drawImage(rearBody,94,30,1347,924,500-w/2,ground-30-(d.rad-rearReference.rad)*p-h,w,h)}
 else{let g=c.createLinearGradient(0,100,0,310);g.addColorStop(0,'#77848a');g.addColorStop(.35,'#263640');g.addColorStop(1,'#111a22');rr(c,235,122,530,173,23,g,'#7f9ca4');rr(c,325,65,350,115,30,g,'#788a91');rr(c,351,80,298,76,20,'#13242c','#708a94');rr(c,259,170,134,37,8,'#af1724','#ff7b81');rr(c,607,170,134,37,8,'#af1724','#ff7b81')}
 for(const dir of [-1,1]){let oldX=cx+dir*oldDx-oldW/2;if(overlay&&hasDraft('rear')){c.save();c.setLineDash([5,5]);rr(c,oldX,ground-A.dia*p,oldW,A.dia*p,8,null,'#8fb3cfaa');c.restore()}let edge=cx+dir*(dx+tw/2);if(measure&&hasDraft('rear')){line(c,edge,ground,edge,ground+26,'#7de7ce');tag(c,sign(d.outer-A.outer)+' мм',edge,ground+36)}}
 if(measure){if(hasDraft('rear')){arrow(c,cx-dx,ground+12,cx+dx,ground+12);tag(c,'Δ колеи '+sign(2*delta)+' мм',500,ground+12)}tag(c,'Ширина шины '+num(animate.rear.width,0)+' мм',500,15)}
}
function wheelView(c){
 const d=G.dim(animate[axle]),A=G.dim(baseAnim[axle]),p=.36,ground=321,x0=275,x1=725;
 const active=hasDraft(),wheels=active?[[x0,A,baseAnim[axle],'ИСХОДНОЕ'],[x1,d,animate[axle],'НОВОЕ']]:[[500,A,baseAnim[axle],'ИСХОДНОЕ']];
 for(let [x,a,s,label] of wheels){let r=a.rad*p,y=ground-r;shadow(c,x,ground+1,160,14);wheel(c,x,y,a,p,angle);txt(c,label,x,42,13,x===x1?'#82ffe2':'#96b3c7');if(measure){let xx=x+r+26;arrow(c,xx,y-r,xx,ground);tag(c,num(a.dia)+' мм',xx,y-r-14);txt(c,'Боковина: '+num(a.side)+' мм',x,ground+26,14,'#a9c8d2')}txt(c,Math.round(s.width)+'/'+Math.round(s.profile)+' R'+Math.round(s.rim),x,ground+49,18,'#e6f0f3')}
 if(active&&overlay)outline(c,x1,ground-A.rad*p,A.rad*p,'#93c3ebdd');if(active&&measure){txt(c,'Δ '+sign(d.dia-A.dia)+' мм',500,183,18,'#76f0d0');line(c,472,205,528,205,'#76f0d0')}
}
function render(){
 const [w,h]=resize(canvas);if(!w||!h)return;
 const S=Math.min(w/1000,h/410),ox=(w-1000*S)/2,oy=(h-410*S)/2;
 ctx.setTransform(1,0,0,1,0,0);stageBG(ctx,w,h,oy+326*S);ctx.setTransform(S,0,0,S,ox,oy);
 if(view==='side')side(ctx);else if(view==='rear')rear(ctx);else wheelView(ctx);
 ctx.setTransform(1,0,0,1,0,0)
}
function tween(dt){let moving=false,factor=reduced?1:1-Math.exp(-dt/90);for(const axle of ['front','rear'])for(const [key] of fields){for(const [a,b] of [[animate,target],[baseAnim,state.base]]){const delta=b[axle][key]-a[axle][key];if(Math.abs(delta)>.015){a[axle][key]+=delta*factor;moving=true}else a[axle][key]=b[axle][key]}}return moving}
function frame(time){raf=0;const dt=Math.min(time-(last||time-16),100);last=time;const move=tween(dt);if(motion){angle+=dt*.0025*(Number($('speedRange').value)/100)}if(pending||move||motion){render();pending=false}if(move||motion)requestFrame()}
function requestFrame(){if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}}
function renderGauge(){const c=$('gauge'),[w,h]=resize(c);if(!w||!h)return;const g=c.getContext('2d');g.clearRect(0,0,w,h);const x=w/2,y=h*.87,r=Math.min(w*.4,h*.78),start=Math.PI,end=2*Math.PI;
 g.lineWidth=Math.max(3,w*.025);g.lineCap='round';g.beginPath();g.arc(x,y,r,start,end);g.strokeStyle='#34414c';g.stroke();let sp=G.speed(state.base[axle],target[axle],Number($('speedRange').value)),a=Math.PI+Math.PI*Math.min(sp/260,1);g.beginPath();g.arc(x,y,r,start,a);g.strokeStyle='#42dfbd';g.stroke();for(let i=0;i<=13;i++){let a=start+(end-start)*i/13;line(g,x+Math.cos(a)*(r-11),y+Math.sin(a)*(r-11),x+Math.cos(a)*(r-17),y+Math.sin(a)*(r-17),'#a2b3bc',1)}circle(g,x+Math.cos(a)*r,y+Math.sin(a)*r,5,'#cbfff3');}
new ResizeObserver(()=>{pending=true;requestFrame();renderGauge()}).observe($('stage'));
new ResizeObserver(renderGauge).observe($('gauge'));
fillInputs();syncToggles();update();
