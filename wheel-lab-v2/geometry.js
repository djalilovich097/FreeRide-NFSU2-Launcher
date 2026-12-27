(function(root){
const G={
initial(){return {base:{front:{width:245,profile:40,rim:19,j:8.5,et:33,spacer:0},rear:{width:275,profile:35,rim:19,j:9,et:44,spacer:0}},modified:{front:{},rear:{}}}},
resolve(base,draft){return {...base,...draft}},
hasDraft(draft){return Object.keys(draft).length>0},
dim(s){const side=s.width*s.profile/100, rim=s.rim*25.4, dia=rim+side*2, et=s.et-s.spacer, halfRim=s.j*25.4/2;return {side,rim,dia,circ:Math.PI*dia,rad:dia/2,et,outer:s.width/2-et,inner:s.width/2+et,rimOuter:halfRim-et,rimInner:halfRim+et}},
compare(a,b){const A=G.dim(a),B=G.dim(b);return {A,B,dia:B.dia-A.dia,percent:100*(B.dia/A.dia-1),clear:B.rad-A.rad,side:B.side-A.side,circ:B.circ-A.circ,outer:B.outer-A.outer,inner:B.inner-A.inner,rimOuter:B.rimOuter-A.rimOuter,rimInner:B.rimInner-A.rimInner,track:2*(A.et-B.et),speedRatio:B.dia/A.dia}},
axleDiff(a,b){return Math.abs(G.dim(a).circ-G.dim(b).circ)/G.dim(a).circ*100},
speed(a,b,indicated){return indicated*G.compare(a,b).speedRatio}
};if(typeof module!=='undefined'&&module.exports)module.exports=G;root.WheelGeometry=G;
})(globalThis);
