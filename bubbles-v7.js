
(() => {
// لكل منتج: وسط القنينة، ونص عرضها، ووين سطح المي (بالنسبة لارتفاع الصورة)، ولون طرف الفقاعة حسب لون المي
const SET = { hyal:[.40,.08,.17,34,74,92,1], arbutin:[.417,.13,.15,70,84,40], retinol:[.40,.135,.03,62,44,96], vitc:[.395,.12,.10,128,54,8], nia10:[.40,.125,.10,54,88,34],
  nia5:[.405,.13,.15,16,74,86], toner:[.38,.135,.45,26,80,88], glycolic:[.40,.13,.13,16,70,94], pha:[.40,.13,.11,138,58,58], cleanser:[.40,.135,.04,30,80,114], sali:[.405,.14,.13,116,82,20] };
const N = 34, calmUser = matchMedia("(prefers-reduced-motion:reduce)").matches;
const hash = n => { const x = Math.sin(n*127.1+3.7)*43758.5453; return x - Math.floor(x); };
const st = (a,b,x) => { x = Math.min(Math.max((x-a)/(b-a),0),1); return x*x*(3-2*x); };
const dots = {};
const sprite = id => {   // فقاعة وحدة بتنرسم مرة، وبنستعملها للكل
  if (dots[id]) return dots[id]; const [,,,cr,cg,cb] = SET[id], s = 96, c = dots[id] = document.createElement("canvas"); c.width = c.height = s; const g = c.getContext("2d"), I = g.createImageData(s,s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const X = (x+.5)/s*2.2-1.1, Y = (y+.5)/s*2.2-1.1, d = Math.hypot(X,Y), rim = st(.50,.96,d), edge = st(1.06,.95,d);
    const dark = rim*(.40+.24*Y), lite = Math.min(1, st(.42,.05,Math.hypot(X+.36,Y+.44))*.95 + st(.26,0,Math.hypot(X-.40,Y-.46))*.45 + .34*rim*Math.max(-Y,0) + .10);
    const a = lite + dark*(1-lite), k = a ? lite/a : 0, i = (y*s+x)*4;
    I.data[i] = 255*k + cr*(1-k); I.data[i+1] = 255*k + cg*(1-k); I.data[i+2] = 255*k + cb*(1-k); I.data[i+3] = 255*a*edge;
  }
  g.putImageData(I,0,0); return c;
};
const masks = {}, mask = id => masks[id] || (masks[id] = new Promise((ok,no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "images/water/live/" + id + "-mask.webp"; }));
// host: العنصر اللي بتنحط فيه، img: الصورة (لصفحة المنتج والتكبير)، hover: بس لما يأشّر
window.bubbles = async (host, id, {img, hover} = {}) => {
  if (calmUser || !SET[id]) return; const M = await mask(id); if (!host.isConnected) return;
  const c = document.createElement("canvas"), g = c.getContext("2d"), R = 895/1120; let W = 0, H = 0, on = false, seen = true, want = !hover, off = 0;
  c.setAttribute("aria-hidden","true"); c.style.cssText = "position:absolute;pointer-events:none;z-index:0;opacity:0;transition:opacity .6s ease" + (SET[id][6] ? ";background:url(images/water/live/" + id + "-clean.jpg) center/cover" : "");
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  img ? img.after(c) : host.prepend(c);
  const fit = () => {
    let w = (img||host).offsetWidth, h = (img||host).offsetHeight, x = img ? img.offsetLeft : 0, y = img ? img.offsetTop : 0;
    if (img && getComputedStyle(img).objectFit === "contain") { const k = Math.min(w, h*R); x += (w-k)/2; y += (h-k/R)/2; w = k; h = k/R; }
    if (!w) return; const r = Math.min(devicePixelRatio||1, 2); Object.assign(c.style, {left:x+"px", top:y+"px", width:w+"px", height:h+"px", borderRadius:getComputedStyle(img||host).borderRadius});
    W = c.width = Math.round(w*r); H = c.height = Math.round(h*r); draw(performance.now()/1000);
  };
  const draw = t => {
    if (!W) return; g.clearRect(0,0,W,H); const D = sprite(id), [cx,hw,top] = SET[id], span = 1.03 - top;
    for (let i = 0; i < N; i++) {
      const a = hash(i), b = hash(i+40), z = hash(i+90), r = .0040 + .0125*z*z, q = (t*(.075 + 4.2*r + .03*b)*.86/span + a*3.1 + b) % 1;
      const x = cx + (i%4 ? (a<.5?-1:1)*(hw+.02+.13*b) : (a-.5)*.70) + .010*Math.sin(t*(1.5+b*1.6)+i*2)*(1+40*r), y = 1.03 - q*span, k = r*(1+.25*q)*1.1*H;
      g.globalAlpha = Math.min(q/.07,1)*Math.min((1-q)/.07,1); g.drawImage(D, x*H-k, y*H-k, k*2, k*2);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "destination-out"; g.drawImage(M,0,0,W,H); g.globalCompositeOperation = "source-over";
  };
  const tick = n => { if (!c.isConnected || !seen || (!want && n - off > 700)) { on = false; return; } draw(n/1000); requestAnimationFrame(tick); };
  const go = () => { if (!on && seen) { on = true; requestAnimationFrame(tick); } };
  const set = v => { want = v; off = performance.now(); c.style.opacity = v ? 1 : 0; go(); };
  new ResizeObserver(fit).observe(img||host); fit();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (want) go(); }).observe(c);
  if (hover) { host.addEventListener("pointerenter", () => set(true)); host.addEventListener("pointerleave", () => set(false)); if (host.matches(":hover")) set(true); }
  else requestAnimationFrame(() => set(true));
};
// الرئيسية: بالكمبيوتر لما يأشّر بس. بالتلفون الصور ثابتة، والضغطة بتفتح المنتج فوراً
window.bubbleCards = ids => { if (calmUser || matchMedia("(hover:none)").matches) return;
  ids.forEach(id => document.querySelectorAll('.item .ph[data-open="'+id+'"]').forEach(el => { if (el.dataset.live) return; el.dataset.live = 1; el.addEventListener("pointerenter", () => bubbles(el, id, {hover:true}).catch(() => {}), {once:true}); })); };
})();
