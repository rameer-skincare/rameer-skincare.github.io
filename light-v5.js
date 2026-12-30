
(() => {
const calmUser = matchMedia("(prefers-reduced-motion:reduce)").matches;

const PALM = [.066,.006,0,.045], WINDOW = [.018,.030,1,.04];
const SET = { spfdry:PALM, spfinv:PALM, spfblem:PALM };
for (const k of ["moist","oilcream","eye","sinoz","bb","bbmatte","bbhydra","teatree","rosemary","deadsea","aroma","legacy"]) SET[k] = WINDOW;
const FS = `precision highp float;varying vec2 v;uniform sampler2D W,M,L;uniform float T,E;uniform vec4 K;uniform vec3 C;
void main(){vec4 m=texture2D(M,v);float w=m.g;vec2 p=vec2(v.x*.8,v.y),o=vec2(.78,-.12);
 float s=sin(T*.95)*.62+sin(T*.57+1.3)*.38-.366,a=K.x*s*E*w;
 vec2 d=p-o,r=vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a))+o;
 r+=E*w*(K.y*s*vec2(.8,.6)+.0046*vec2(sin(T*1.7+p.y*13.),sin(T*1.4+p.x*11.)));
 vec2 u=vec2(r.x/.8,r.y);u=abs(u);u=1.-abs(1.-u);
 vec3 c=texture2D(W,u).rgb;c*=1.-texture2D(M,u).b*.8*E*w*C;
 if(K.z>0.){float b=.072*s+.016*sin(T*1.6);vec2 q=p-o;q=vec2(q.x*cos(b)-q.y*sin(b),q.x*sin(b)+q.y*cos(b))+o;q+=.004*vec2(sin(T*1.9+p.y*15.),sin(T*1.5+p.x*12.));
  float sh=texture2D(L,clamp(vec2(q.x/.8,q.y),0.,1.)).r;c*=1.-sh*K.z*E*w*C;}
 c*=1.+K.w*E*w*sin(T*.7);
 float al=(1.-m.r)*clamp(w*14.,0.,1.);gl_FragColor=vec4(c*al,al);}`;
// لون الظل: على الحيطان الزرقا والبنفسجي بارد، وعلى البيج والزهري والأخضر من لون الحيط نفسه
const COOL = new Set(["spfdry","moist","oilcream","eye","bbhydra","deadsea"]);
const cache = {}, pic = u => cache[u] || (cache[u] = new Promise((ok,no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "images/light/" + u; }));
window.sunlight = async (host, id, {img, hover, touch} = {}) => {
  if (calmUser || !SET[id]) return; const [A,B,C] = await Promise.all([pic(id+"-wall.jpg"), pic(id+"-map.png"), pic("palm-v2.jpg")]); if (!host.isConnected) return;
  const c = document.createElement("canvas"), gl = c.getContext("webgl", {premultipliedAlpha:true, antialias:false}); if (!gl) return;
  const sh = (t,s) => { const x = gl.createShader(t); gl.shaderSource(x,s); gl.compileShader(x); return x; }, P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER,"attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}")); gl.attachShader(P, sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P,gl.LINK_STATUS)) return; gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P,0,"a"); gl.vertexAttribPointer(gl.getAttribLocation(P,"a"),2,gl.FLOAT,false,0,0);
  [A,B,C].forEach((im,i) => { gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im); for (const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D,k,v); gl.uniform1i(gl.getUniformLocation(P,"WML"[i]),i); });
  gl.uniform4fv(gl.getUniformLocation(P,"K"), SET[id]); gl.uniform3fv(gl.getUniformLocation(P,"C"), COOL.has(id) ? [.34,.27,.22] : [.24,.28,.32]); const uT = gl.getUniformLocation(P,"T"), uE = gl.getUniformLocation(P,"E");
  const ac = new AbortController(); let ro, io, dead = false;
  const free = () => { if (dead) return; dead = true; on = false; ac.abort(); ro?.disconnect(); io?.disconnect(); c.remove(); gl.getExtension("WEBGL_lose_context")?.loseContext(); };   // بنسكّر الحركة لما تخلص (المتصفح بيتحمّل 16 بس)
  let on = false, seen = true, want = false, gone = false, off = 0, t = 0, e = 0, last = 0;
  c.setAttribute("aria-hidden","true"); c.style.cssText = "position:absolute;pointer-events:none;z-index:0;opacity:0;transition:opacity " + (touch ? ".2s" : ".7s") + " ease"; if (getComputedStyle(host).position === "static") host.style.position = "relative"; img ? img.after(c) : host.prepend(c);
  const draw = () => { gl.uniform1f(uT,t); gl.uniform1f(uE,e*e*(3-2*e)); gl.drawArrays(gl.TRIANGLES,0,3); };
  const fit = () => { let w = (img||host).offsetWidth, h = (img||host).offsetHeight, x = img ? img.offsetLeft : 0, y = img ? img.offsetTop : 0; const R = 895/1120;
    if (img && getComputedStyle(img).objectFit === "contain") { const k = Math.min(w,h*R); x += (w-k)/2; y += (h-k/R)/2; w = k; h = k/R; } if (!w) return; const r = Math.min(devicePixelRatio||1,2);
    Object.assign(c.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px",borderRadius:getComputedStyle(img||host).borderRadius}); c.width = Math.round(w*r); c.height = Math.round(h*r); gl.viewport(0,0,c.width,c.height); draw(); };
  const tick = n => { if (dead) return; if (!c.isConnected || (!want && n-off > 800)) { free(); return; } if (!seen) { on = false; return; } const dt = Math.max(0,Math.min((n-last)/1000||0,.05)); last = n; t += dt; e = Math.min(1,e+dt/(touch ? .6 : 1.6)); draw(); requestAnimationFrame(tick); };
  const go = () => { if (!on && seen) { on = true; last = performance.now(); requestAnimationFrame(tick); } };
  const set = v => { if (v && !on) { t = 0; e = 0; } want = v; off = performance.now(); c.style.opacity = v ? 1 : 0; go(); };
  ro = new ResizeObserver(fit); ro.observe(img||host); fit(); io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (!c.isConnected || (hover && !seen)) free(); else if (want) go(); }); io.observe(c);
  if (hover) { host.addEventListener("pointerenter", () => set(true), {signal:ac.signal}); host.addEventListener("pointerleave", () => set(false), {signal:ac.signal}); if (host.matches(":hover")) set(true); else free(); } else requestAnimationFrame(() => { if (!gone) set(true); });
  return () => { gone = true; c.style.transitionDuration = ".5s"; set(false); setTimeout(free, 900); };
};
sunlight.load = id => Promise.all([pic(id+"-wall.jpg"), pic(id+"-map.png"), pic("palm-v2.jpg")]);
// أي منتج: مي ← فقاعات، وبدون مي ← ضو
window.alive = (host, id, o) => (SET[id] ? sunlight : bubbles)(host, id, o).catch(() => {});

let LIST = new Set(), now = null, stop = null, t0 = 0, held = false;
const cardOf = n => { const el = n?.closest?.(".item .ph[data-open]"); return el && LIST.has(el.dataset.open) ? el : null; };
const quit = () => { const f = stop; stop = null; now = null; f?.(); };
const start = async el => { if (now === el) return; quit(); now = el; const f = await alive(el, el.dataset.open, {touch:true}); if (now === el && !stop) stop = f; else f?.(); };
const near = new IntersectionObserver(v => v.forEach(x => { if (!x.isIntersecting) return; near.unobserve(x.target); const id = x.target.dataset.open; (SET[id] ? sunlight : bubbles).load(id).catch(() => {}); }), {rootMargin:"150px"});
if (!calmUser) {
  const under = e => cardOf(document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY)), o = {passive:true};
  document.addEventListener("touchstart", e => { held = false; if (e.touches.length > 1) return quit(); const el = cardOf(e.target); if (el) { t0 = performance.now(); start(el); } }, o);
  document.addEventListener("touchmove", e => { if (!cardOf(e.target)) return; const el = under(e); el ? start(el) : quit(); }, o);   // الإصبع انتقل لصورة تانية أو طلع عنها
  const up = e => { if (e.touches.length) return; held = !!now && performance.now()-t0 > 450; quit(); };
  document.addEventListener("touchend", up, o); document.addEventListener("touchcancel", up, o);
  // حاطط إصبعه عشان يتفرّج: ما بينفتح المنتج لما يرفعه، وما بتطلع قائمة التلفون. الكبسة العادية بتفتح زي ما هي
  document.addEventListener("click", e => { if (held && cardOf(e.target)) { e.stopPropagation(); e.preventDefault(); } held = false; }, true);
  document.addEventListener("contextmenu", e => { if (now && cardOf(e.target)) e.preventDefault(); });
  document.head.insertAdjacentHTML("beforeend", "<style>.item .ph[data-open]{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}</style>");
}
window.aliveCards = ids => { if (calmUser) return; LIST = new Set(ids); const finger = navigator.maxTouchPoints > 0 && !navigator.connection?.saveData;
  ids.forEach(id => document.querySelectorAll('.item .ph[data-open="'+id+'"]').forEach(el => { if (el.dataset.live) return; el.dataset.live = 1; if (finger) near.observe(el); let busy = false;
    el.addEventListener("pointerenter", async e => { if (e.pointerType !== "mouse" || busy || el.querySelector("canvas")) return; busy = true; await alive(el, id, {hover:true}); busy = false; }); })); };
})();
