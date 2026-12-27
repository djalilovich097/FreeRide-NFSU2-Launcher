'use strict';
// Zero-dependency state regression checks for the browser calculator.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname,'..','wheel-lab-v2');
const G = require(path.join(root,'geometry.js'));
const initial=G.initial();
assert.equal(initial.base.front.width,245);
assert.equal(initial.base.rear.width,275);
assert.equal(initial.base.rear.profile,35);
assert.deepEqual(initial.modified,{front:{},rear:{}});
const f=G.dim(initial.base.front),r=G.dim(initial.base.rear);
assert.ok(Math.abs(f.dia-678.6)<1e-8);
assert.ok(Math.abs(r.dia-675.1)<1e-8);
assert.equal(G.compare(initial.base.rear,G.resolve(initial.base.rear,{})).clear,0);
assert.ok(Math.abs(G.axleDiff(initial.base.front,initial.base.rear)-0.5157677571470676)<1e-8);
assert.equal(G.compare(initial.base.rear,G.resolve(initial.base.rear,{width:285})).outer,5);
assert.equal(G.compare(initial.base.rear,G.resolve(initial.base.rear,{spacer:10})).track,20);
class Element {
 constructor(dataset={}){this.dataset=dataset;this.attrs={};this.events={};this.classList={toggle(){}};this.style={};this.validity={badInput:false};this.value='';this.textContent='';this.checked=true;this.width=0;this.height=0}
 setAttribute(k,v){this.attrs[k]=v} getAttribute(k){return this.attrs[k]} removeAttribute(k){delete this.attrs[k]}
 addEventListener(k,fn){this.events[k]=fn} get valueAsNumber(){return this.value===''?NaN:Number(this.value)}
 getBoundingClientRect(){return {width:0,height:0}} getContext(){return {}}
}
const elements=new Map(), $=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)};
$('speedRange').value='100';
const options={
 '.axle button':['front','rear'].map(axle=>new Element({axle})),
 '.views button':['side','rear','wheel'].map(view=>new Element({view})),
 '[data-axle]':null,'[data-view]':null,
 '[data-preset]':['18','19','20','21'].map(preset=>new Element({preset}))
};
options['[data-axle]']=options['.axle button'];options['[data-view]']=options['.views button'];
const context=vm.createContext({WheelGeometry:G,document:{getElementById:$,querySelectorAll:s=>options[s]||[]},structuredClone,matchMedia:()=>({matches:true}),Image:class{},ResizeObserver:class{observe(){}},devicePixelRatio:1,performance:{now:()=>1},requestAnimationFrame:()=>1});
vm.runInContext(fs.readFileSync(path.join(root,'app.js'),'utf8'),context);
const input=(id,value)=>{const el=$(id);el.value=String(value);el.events.input()};
const axle=a=>options['[data-axle]'].find(x=>x.dataset.axle===a).onclick();
const preset=a=>options['[data-preset]'].find(x=>x.dataset.preset===a).onclick();
const size=()=>[$('frontSpec').textContent,$('rearSpec').textContent];
const fields=['width','profile','rim','j','et','spacer'];
const blank=()=>fields.every(k=>$('modified-'+k).value==='');
assert.deepEqual(size(),['245/40 R19','275/35 R19']);
assert.equal($('base-width').value,275);
assert.equal($('heroClear').textContent,'—');
assert.equal($('heroDia').textContent,'675,1 мм');
assert.ok(blank());
assert.equal($('realSpeed').textContent,'100,0');
axle('front'); assert.equal($('base-width').value,245);assert.ok(blank());
input('modified-width',255);assert.deepEqual(size(),['255/40 R19','275/35 R19']);
axle('rear'); assert.equal($('base-width').value,275);assert.ok(blank());assert.equal($('heroClear').textContent,'—');
preset('20');assert.deepEqual(size(),['255/40 R19','285/30 R20']);assert.equal($('heroOuter').textContent,'+14,0 мм');
input('modified-width','');assert.deepEqual(size(),['255/40 R19','275/30 R20']);
$('copyBase').onclick();assert.ok(blank());assert.deepEqual(size(),['255/40 R19','275/35 R19']);
input('base-width',285);assert.deepEqual(size(),['255/40 R19','285/35 R19']);assert.ok(blank());
input('modified-width',295);$('copyAxle').onclick();assert.deepEqual(size(),['295/35 R19','295/35 R19']);
$('reset').onclick();assert.deepEqual(size(),['245/40 R19','275/35 R19']);assert.ok(blank());assert.equal($('heroClear').textContent,'—');
console.log('PASS: baseline sizes, empty drafts, independent axes, partial overrides, preset, clear, copy, reset, geometry');
