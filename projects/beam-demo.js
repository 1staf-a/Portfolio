// Beam Explorer | numerics.js and beam_model.js, constant-section cantilever
/* Dormand–Prince RK5(4) with quartic dense output. Same rtol=1e-3,
 * atol=1e-6, RMS error norm and initial-step rule as the Python reference.
 * Coefficients: Dormand & Prince (1980), Shampine (1986). */
(() => {
'use strict';
const C=[0,1/5,3/10,4/5,8/9,1];
const A=[[],[1/5],[3/40,9/40],[44/45,-56/15,32/9],[19372/6561,-25360/2187,64448/6561,-212/729],[9017/3168,-355/33,46732/5247,49/176,-5103/18656]];
const B=[35/384,0,500/1113,125/192,-2187/6784,11/84];
const E=[-71/57600,0,71/16695,-71/1920,17253/339200,-22/525,1/40];
const P=[[1,-8048581381/2820520608,8663915743/2820520608,-12715105075/11282082432],[0,0,0,0],[0,131558114200/32700410799,-68118460800/10900136933,87487479700/32700410799],[0,-1754552775/470086768,14199869525/1410260304,-10690763975/1880347072],[0,127303824393/49829197408,-318862633887/49829197408,701980252875/199316789632],[0,-282668133/205662961,2019193451/616988883,-1453857185/822651844],[0,40617522/29380423,-110615467/29380423,69997945/29380423]];
const norm=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length);
function rk45(fun,y0,L,n=200){
 let t=0,y=y0.slice(),f=fun(0,y),scale=y.map(v=>1e-6+Math.abs(v)*1e-3);
 const d0=norm(y.map((v,j)=>v/scale[j])),d1=norm(f.map((v,j)=>v/scale[j]));
 const h0=d0<1e-5||d1<1e-5?1e-6:0.01*d0/d1;
 const f1=fun(h0,y.map((v,j)=>v+h0*f[j]));
 const d2=norm(f1.map((v,j)=>(v-f[j])/scale[j]))/h0;
 let h=Math.min(100*h0,d1<=1e-15&&d2<=1e-15?Math.max(1e-6,h0*1e-3):(0.01/Math.max(d1,d2))**.2);
 const result=[y.slice()];let index=1,attempts=0;
 while(t<L){
  let rejected=false;
  while(true){
   if(++attempts>200000||h<10*Number.EPSILON*Math.max(Math.abs(t),1e-300))throw new Error('The rod model could not be solved for these loads. Try a smaller load.');
   const end=Math.min(t+h,L),step=end-t,K=[f];
   for(let k=1;k<6;k++)K.push(fun(t+C[k]*step,y.map((v,j)=>v+step*A[k].reduce((s,a,q)=>s+a*K[q][j],0))));
   const next=y.map((v,j)=>v+step*B.reduce((s,b,q)=>s+b*K[q][j],0));
   K.push(fun(end,next));
   scale=y.map((v,j)=>1e-6+1e-3*Math.max(Math.abs(v),Math.abs(next[j])));
   const error=norm(y.map((_,j)=>step*E.reduce((s,e,q)=>s+e*K[q][j],0)/scale[j]));
   if(!Number.isFinite(error)||!next.every(Number.isFinite)){h=step*.2;rejected=true;continue;}
   if(error<1){
    const Q=y.map((_,j)=>[0,1,2,3].map(p=>K.reduce((s,k,q)=>s+k[j]*P[q][p],0)));
    while(index<n&&(index===n-1?L:L/(n-1)*index)<=end){
     const target=index===n-1?L:L/(n-1)*index;
     const u=(target-t)/step;
     result.push(y.map((v,j)=>v+step*Q[j].reduce((s,q,p)=>s+q*u**(p+1),0)));index++;
    }
    t=end;y=next;f=K[6];
    h=step*Math.min(rejected?1:10,error===0?10:Math.max(0.2,0.9*error**(-.2)));
    break;
   }
   h=step*Math.max(.2,.9*error**(-.2));rejected=true;
  }
 }
 if(result.length!==n)throw new Error('The rod model did not reach the wall. Try a smaller load.');
 return result;
}

const linspace=(a,b,n)=>Array.from({length:n},(_,i)=>i===n-1?b:a+(b-a)/(n-1)*i);
const integrate=(x,y)=>{let s=0;return y.map((v,i)=>i?(s+=(v+y[i-1])/2*(x[i]-x[i-1])):0);};
function linearResponse(L,EI,P,w,M0=0,F=0,n=101){
 const x=linspace(0,L,n);
 return {x,deflection:x.map(x=>-P*x**2*(3*L-x)/(6*EI)-w*x**2*(6*L**2-4*L*x+x**2)/(24*EI)+M0*x**2/(2*EI)),
  slope:x.map(x=>-P*x*(2*L-x)/(2*EI)-w*x*(3*L**2-3*L*x+x**2)/(6*EI)+M0*x/EI),
  shear:x.map(x=>P+w*(L-x)),moment:x.map(x=>M0-P*(L-x)-w*(L-x)**2/2),axial:x.map(()=>F)};
}

function rodResponse(L,E,I,P,w,M0=0,F=0,inertia=null,weight=null){
 const EI=E*I;
 const fun=inertia?(d,[M,V,N])=>{const ei=Math.max(E*inertia(L-d),1e-30);return [-V,-N*M/ei+weight(L-d),V*M/ei];}
  :(d,[k,V,N])=>[-V/EI,-N*k+w,V*k];
 const rows=rk45(fun,[inertia?M0:M0/EI,P,-F],L).reverse();
 const s=linspace(0,L,200).reverse().map(d=>L-d);
 const k=rows.map((r,i)=>inertia?r[0]/Math.max(E*inertia(s[i]),1e-30):r[0]);
 const phi=integrate(s,k),Rx=integrate(s,phi.map(Math.cos)),Ry=integrate(s,phi.map(Math.sin));
 const result={s,Rx,Ry,phi,shear:rows.map(r=>r[1]),axial:rows.map(r=>-r[2]),moment:rows.map((r,i)=>inertia?r[0]:EI*k[i])};
 if(!Object.values(result).every(a=>a.every(Number.isFinite)))throw new Error('The rod model could not be solved for these properties. Try a gentler variation.');return result;
}

const demo = document.querySelector(".beam-demo");
const load = demo.querySelector("input");
const path = (x,y) => x.map((u,i) =>
  (i ? "L" : "M") + (44+350*u).toFixed(2) + " " + (60-350*y[i]).toFixed(2)
).join(" ");
function render() {
  const force = Number(load.value);
  const L = 1.2, E = 100e9, I = 1e-9;
  const linear = linearResponse(L,E*I,force,0);
  const rod = rodResponse(L,E,I,force,0);
  demo.querySelector(".linear").setAttribute("d",path(linear.x,linear.deflection));
  demo.querySelector(".rod").setAttribute("d",path(rod.Rx,rod.Ry));
  const tip = demo.querySelector(".tip");
  tip.setAttribute("transform","translate("+(44+350*rod.Rx.at(-1))+" "+(60-350*rod.Ry.at(-1))+")");
  tip.querySelector("path").style.display=force ? "" : "none";
  demo.querySelector("output").textContent=force+" N";
  const mm = y => Math.abs(y.at(-1)*1000).toFixed(1)+" mm";
  demo.querySelector(".linear-value").textContent=mm(linear.deflection);
  demo.querySelector(".rod-value").textContent=mm(rod.Ry);
}
let pending=false;
load.addEventListener("input",()=>{
  if(pending) return;
  pending=true;
  requestAnimationFrame(()=>{ pending=false; render(); });
});
render();
demo.hidden=false;
})();
