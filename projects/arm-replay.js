(() => {
  const mint = "#53ead0", lilac = "#b5a2ff";
  const mix = (a,b,f) => a.map((x,i) => x + f*(b[i]-x));
  function hold(t) {
    const x = Math.max(0, Math.min(armData.hold.length-1, (t-4.14)*5000));
    const i = Math.floor(x);
    return mix(armData.hold[i], armData.hold[i+1] || armData.hold[i], x-i);
  }
  function moving(rows,t) {
    let lo = 0, hi = rows.length-1;
    while (hi-lo > 1) {
      const m = (lo+hi)>>1;
      if (rows[m][0] <= t) lo=m;
      else hi=m;
    }
    return mix(rows[lo],rows[hi],(t-rows[lo][0])/(rows[hi][0]-rows[lo][0]));
  }
  // Shoulder measured from +x, elbow relative to the upper arm. SVG y points down.
  function pose([x,y],length,a,b) {
    const elbow = [x+length*Math.cos(a),y-length*Math.sin(a)];
    return [[x,y],elbow,[elbow[0]+length*Math.cos(a+b),elbow[1]-length*Math.sin(a+b)]];
  }
  function panel(root,title,color) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 320 254");
    svg.setAttribute("role","img");
    svg.setAttribute("aria-label",title);
    root.append(svg);
    function add(tag,attrs) {
      const el = document.createElementNS(svg.namespaceURI,tag);
      for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
      svg.append(el);
      return el;
    }
    function text(x,y,str,size=13,fill="#bdc6dc") {
      const el=add("text",{x,y,fill,"font-size":size,"text-anchor":"middle"});
      el.textContent=str;
      return el;
    }
    function line(stroke="#25334a",width=1,opacity=1) {
      const p=add("polyline",{stroke,opacity,fill:"none","stroke-width":width,"stroke-linecap":"round","stroke-linejoin":"round"});
      return points => p.setAttribute("points",points.join(" "));
    }
    function dot(radius,fill) {
      const el=add("circle",{r:radius,fill,stroke:"#09111f","stroke-width":2});
      return ([x,y]) => { el.setAttribute("cx",x); el.setAttribute("cy",y); };
    }
    text(160,21,title,15,color);
    return {text,line,dot};
  }
  function arm(p,color) {
    const upper=p.line("#eef4ff",5), lower=p.line(color,5);
    const joints=[p.dot(7,"#eef4ff"),p.dot(7,color),p.dot(7,color)];
    return points => {
      upper(points.slice(0,2)); lower(points.slice(1));
      joints.forEach((move,i)=>move(points[i]));
    };
  }
  function staticView(root) {
    const left=panel(root,"Static hold",mint);
    left.line()([[160,36],[160,229]]);
    const draw=arm(left,mint);
    const value=left.text(160,246,"");
    const plot=panel(root,"Shoulder phase portrait",lilac);
    plot.text(170,44,"Angular velocity (rad/s)");
    for (const i of [-1,0,1]) {
      const x=170+i*74, y=135-i*72;
      plot.line()([[x,53],[x,216]]);
      plot.line()([[48,y],[292,y]]);
      plot.text(x,230,i);
      plot.text(25,y+4,i/2);
    }
    plot.text(170,249,"Angle from vertical (mrad)");
    const history=plot.line(lilac,1.3,.35), cycle=plot.line(lilac,2), tip=plot.line(mint,3), marker=plot.dot(5,mint);
    return (t,gain) => {
      const [a,b,w]=hold(t);
      draw(pose([160,219],88,Math.PI/2+a*gain,b*gain));
      value.textContent=(a*1000).toFixed(2)+" mrad  /  "+w.toFixed(2)+" rad/s";
      const path=Array.from({length:276},(_,i)=>{
        const [q,,v]=hold(t-(275-i)/5000);
        return [170+74000*q,135-144*v];
      });
      history(path); cycle(path.slice(-90)); tip(path.slice(-20)); marker(path.at(-1));
    };
  }
  function movingView(root) {
    const views=armData.motion.map((rows,i)=>{
      const color=i?lilac:mint;
      const p=panel(root,i?"18 ms delay":"No delay",color);
      for(let k=0;k<=5;k++) {
        p.line()([[34+50*k,34],[34+50*k,240]]);
        p.line()([[34,40+40*k],[284,40+40*k]]);
      }
      const position=([,a,b])=>pose([34,103],110,a,b);
      const trail=p.line(color,2.3,.8), draw=arm(p,color);
      const hands=rows.map(r=>position(r)[2].map(v=>v.toFixed(2)).join(","));
      return t=>{
        const points=position(moving(rows,t));
        const end=rows.findIndex(r=>r[0]>=t);
        trail([...hands.slice(0,end),points[2]]);
        draw(points);
      };
    });
    return t=>views.forEach(draw=>draw(t));
  }
  // A classic script also works when opening the portfolio directly from disk.
  const dataURL = new URL("arm-data.js", document.currentScript.src);
  let dataReady;
  function loadData() {
    return dataReady ??= new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src=dataURL;
      script.onload=resolve;
      script.onerror=()=>{ dataReady=undefined; reject(new Error("Replay data unavailable")); };
      document.head.append(script);
    });
  }
  function setup(fig) {
    const fixed=fig.dataset.case==="hold";
    const start=fixed?4.2:0, duration=fixed ? 0.8 : 5;
    const panels=fig.querySelector(".replay-panels");
    const controls=document.createElement("div");
    controls.className="replay-controls";
    controls.innerHTML='<button type="button">Play</button><label>Speed <select></select></label>'+
      (fixed?'<label>Motion <input type="range" min="1" max="250" value="75"><output>75×</output></label>':'')+
      '<div><input class="seek" aria-label="Simulation time in seconds" type="range" step="0.0001" max="5"><time></time></div>';
    fig.querySelector("small").before(controls);
    const button=controls.querySelector("button"), speed=controls.querySelector("select");
    const gain=controls.querySelector("label input"), seek=controls.querySelector(".seek");
    seek.min=start;
    for(const n of fixed?[5,10,15,20,40]:[1,2,4,8]) speed.add(new Option(n===1?"1×":"1/"+n+"×",n));
    speed.value=fixed?10:2;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let t=start, playing=false, firstView=true;
    let visible=false, frame=0, last, draw, loading=false;
    function paint() {
      draw(t,Number(gain?.value));
      if(gain) controls.querySelector("output").textContent=gain.value+"×";
      seek.value=t;
      controls.querySelector("time").textContent=t.toFixed(4)+" s";
    }
    function tick(now) {
      if(last!==undefined) t=start+(t-start+Math.min(100,now-last)/1000/speed.value)%duration;
      last=now;
      paint();
      frame=requestAnimationFrame(tick);
    }
    async function sync() {
      cancelAnimationFrame(frame);
      last=undefined;
      const active=visible && !document.hidden;
      if(!draw) {
        if(!active || loading) return;
        loading=true;
        button.textContent="Loading…";
        try { await loadData(); }
        catch {
          button.textContent="Retry";
          button.disabled=false;
          return;
        } finally { loading=false; }
        if(!visible || document.hidden) { button.textContent="Play"; return; }
        draw=(fixed?staticView:movingView)(panels);
        button.disabled=seek.disabled=false;
        if(gain) gain.disabled=false;
        paint();
      }
      if(firstView) { playing=!reduced.matches; firstView=false; }
      button.textContent=playing?"Pause":"Play";
      if(playing && active) frame=requestAnimationFrame(tick);
    }
    button.disabled=seek.disabled=true;
    seek.value=start;
    controls.querySelector("time").textContent=start.toFixed(4)+" s";
    if(gain) gain.disabled=true;
    button.onclick=()=>{ if(draw) playing=!playing; sync(); };
    seek.oninput=()=>{ playing=false; t=Number(seek.value); sync(); paint(); };
    if(gain) gain.oninput=paint;
    document.addEventListener("visibilitychange",sync);
    reduced.addEventListener("change",()=>{ if(reduced.matches) { playing=false; sync(); } });
    fig.hidden=false;
    new IntersectionObserver(entries=>{
      const entry=entries.at(-1);
      visible=entry.isIntersecting && entry.intersectionRatio>=0.25;
      sync();
    },{threshold:0.25}).observe(fig);
  }
  document.querySelectorAll(".arm-replay").forEach(setup);
})();
