/* Globe 3D des visiteurs : sphère WebGL + repères, sans bibliothèque.
   Contours : Natural Earth (domaine public), via world-atlas, simplifiés dans globe.json (Martinique, Guadeloupe, etc. séparées de la France).
   SenbyozGlobe(élément, { nom(code), drapeau(code) }) → { data([{x:code,y:visiteurs}]), vers(code) } */
window.SenbyozGlobe = function (box, opt) {
  const RAD = Math.PI / 180, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  box.innerHTML = '<canvas class="gl3"></canvas><canvas class="glp"></canvas><div class="glt" hidden></div>';
  const [cv, ov] = box.querySelectorAll('canvas'), tip = box.querySelector('.glt');
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const cx = ov.getContext('2d');
  let map = null, vals = [], par = {}, total = 0, sign = '', prog, U = {}, tex, W = 0, dpr = 1;
  /* départ : au milieu de l'Atlantique, pour voir la Martinique et la France en même temps */
  let lon = -32, lat = 24, zoom = 1, vx = 0, vy = 0, but = null, choix = null, repos = 0, vu = true, raf = 0, last = 0;

  const VS = '#version 300 es\nin vec2 a;out vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}';
  const FS = `#version 300 es
  precision highp float;in vec2 p;out vec4 o;uniform sampler2D t;uniform float r,px;uniform vec2 c;
  void main(){
    vec2 q=p/r;float d=length(q);float bord=1.-smoothstep(1.-px/r,1.,d);
    float halo=d>1.?exp(-(d-1.)*13.)*.5:0.;halo*=1.-smoothstep(.93,1.,length(p));
    vec3 hc=vec3(.55,.5,.95);vec4 h=vec4(hc*halo,halo*.7);
    if(d>=1.){o=h;return;}
    float z=sqrt(max(0.,1.-d*d)),s0=sin(c.y),c0=cos(c.y);
    float la=asin(clamp(z*s0+q.y*c0,-1.,1.)),lo=c.x+atan(q.x,z*c0-q.y*s0);
    float u=lo/6.2831853+.5,u1=fract(u),u2=fract(u+.5)-.5;
    vec2 uv=vec2(fwidth(u1)<=fwidth(u2)+1e-6?u1:u2,.5-la/3.14159265);
    vec3 k=texture(t,uv).rgb;
    float l=.62+.5*max(0.,dot(vec3(q,z),normalize(vec3(-.45,.55,.7))));
    k*=l;k+=vec3(.42,.38,.85)*pow(1.-z,3.2)*.55;
    k+=vec3(1.)*pow(max(0.,dot(vec3(q,z),normalize(vec3(-.4,.5,.85)))),40.)*.05;
    o=mix(vec4(hc*.5,.35),vec4(k,1.),bord);
  }`;
  function init() {
    prog = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(prog, h); }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['r', 'px', 'c']) U[k] = gl.getUniformLocation(prog, k);
    tex = null; sign = '';
  }
  init();
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); tex = null; });
  cv.addEventListener('webglcontextrestored', () => { init(); peindre(); });

  /* planisphère peint une fois, puis enroulé sur la sphère ; repeint seulement si un pays change de teinte */
  const teinte = n => { const f = .35 + .65 * Math.sqrt(n / Math.max(1, vals.length ? vals[0].y : 1)); return [Math.round(96 + 92 * f), Math.round(84 + 88 * f), Math.round(190 + 65 * f)]; };
  function peindre() {
    if (!map || gl.isContextLost()) return;
    const s = vals.map(v => v.x + teinte(v.y)).join(); if (tex && s === sign) return; sign = s;
    const w = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), h = w / 2, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), k = w / 7200; g.fillStyle = '#0d0d14'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,140,230,.09)'; g.lineWidth = w / 2600; g.beginPath();
    for (let x = 0; x <= 360; x += 20) { g.moveTo(x / 360 * w, 0); g.lineTo(x / 360 * w, h); }
    for (let y = 20; y < 180; y += 20) { g.moveTo(0, y / 180 * h); g.lineTo(w, y / 180 * h); }
    g.stroke(); g.lineJoin = 'round';
    const trace = code => {
      g.beginPath();
      for (const p of map[code][2]) for (const r of p) {
        let mi = 1e9, ma = -1e9, X = 0; for (let i = 0; i < r.length; i += 2) { X += r[i]; mi = Math.min(mi, X); ma = Math.max(ma, X); }
        for (const o of [-7200, 0, 7200]) { if (ma + o < -3600 || mi + o > 3600) continue;
          let x = o, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; g[i ? 'lineTo' : 'moveTo']((x + 3600) * k, (1800 - y) * k); } g.closePath(); }
      }
    };
    g.fillStyle = '#2b2b36'; g.strokeStyle = '#0d0d14'; g.lineWidth = w / 3400;
    for (const code in map) if (!par[code]) { trace(code); g.fill('evenodd'); g.stroke(); }
    for (const v of vals) if (map[v.x]) { trace(v.x); g.fillStyle = `rgb(${teinte(v.y)})`; g.fill('evenodd'); g.strokeStyle = '#e9e5ff'; g.lineWidth = w / 3000; g.stroke(); }
    if (!tex) tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    c.width = c.height = 0;
  }
  const rayon = () => .84 * zoom;
  function projeter(lo, la) {
    const d = (lo - lon) * RAD, a = la * RAD, b = lat * RAD, r = rayon() * W / 2;
    return { x: W / 2 + r * Math.cos(a) * Math.sin(d), y: W / 2 - r * (Math.cos(b) * Math.sin(a) - Math.sin(b) * Math.cos(a) * Math.cos(d)), z: Math.sin(b) * Math.sin(a) + Math.cos(b) * Math.cos(a) * Math.cos(d) };
  }
  function lieu(px, py) {
    const r = rayon() * W / 2, x = (px - W / 2) / r, y = (W / 2 - py) / r, d = x * x + y * y; if (d >= 1) return null;
    const z = Math.sqrt(1 - d), b = lat * RAD;
    return [((lon + Math.atan2(x, z * Math.cos(b) - y * Math.sin(b)) / RAD + 540) % 360 + 360) % 360 - 180, Math.asin(z * Math.sin(b) + y * Math.cos(b)) / RAD];
  }
  function paysA(px, py) {
    let best = null, bd = 20; for (const v of vals) { const m = map[v.x]; if (!m) continue; const p = projeter(m[0], m[1]); if (p.z < .05) continue; const d = Math.hypot(p.x - px, p.y - py); if (d < bd) { bd = d; best = v.x; } }
    const l = lieu(px, py); let dans = null;
    if (l) for (const code in map) { for (const p of map[code][2]) { let ok = 0;
      for (const r of p) for (const o of [-7200, 0, 7200]) { const X = l[0] * 20 + o, Y = l[1] * 20; let x = 0, y = 0, fx = r[0], fy = r[1], c = 0;
        for (let i = 0; i < r.length; i += 2) { const ax = x, ay = y; x += r[i]; y += r[i + 1]; if (i && (ay > Y) !== (y > Y) && X < (x - ax) * (Y - ay) / (y - ay) + ax) c ^= 1; }
        if ((y > Y) !== (fy > Y) && X < (fx - x) * (Y - y) / (fy - y) + x) c ^= 1; ok ^= c; }
      if (ok) { dans = code; break; } } if (dans) break; }
    return dans && par[dans] ? dans : (best || dans);
  }
  function etiquette() {
    const m = choix && map && map[choix]; if (!m) { tip.hidden = true; return; }
    const p = projeter(m[0], m[1]); if (p.z < .08) { tip.hidden = true; return; }
    const n = par[choix] || 0, h = `${opt.drapeau(choix)} <b>${opt.nom(choix)}</b><span>${n ? `${n.toLocaleString('fr-FR')} visiteur${n > 1 ? 's' : ''} · ${n / total < .01 ? '< 1' : Math.round(n / total * 100)} %` : 'Aucun visiteur'}</span>`;
    if (tip.dataset.h !== h) { tip.innerHTML = h; tip.dataset.h = h; }
    tip.hidden = false; const l = tip.offsetWidth / 2, bas = p.y < 74;
    tip.style.transform = `translate(${Math.max(l, Math.min(W - l, p.x)) - l}px,${bas ? p.y + 14 : p.y - tip.offsetHeight - 14}px)`;
  }
  function dessiner(t) {
    if (!W || !tex) return;
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.r, rayon()); gl.uniform1f(U.px, 3 / cv.width); gl.uniform2f(U.c, lon * RAD, lat * RAD); gl.drawArrays(gl.TRIANGLES, 0, 3);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, W);
    vals.forEach((v, i) => {
      const m = map[v.x]; if (!m) return; const p = projeter(m[0], m[1]); if (p.z < .03) return;
      const f = Math.min(1, p.z * 3), r = 2.4 + 3.4 * Math.sqrt(v.y / vals[0].y), o = calme ? .4 : ((t / 2200 + i * .37) % 1);
      cx.globalAlpha = f * (1 - o) * .75; cx.strokeStyle = '#fff'; cx.lineWidth = 1.3; cx.beginPath(); cx.arc(p.x, p.y, r + o * 13, 0, 7); cx.stroke();
      cx.globalAlpha = f; cx.fillStyle = v.x === choix ? '#f6c845' : '#fff'; cx.shadowColor = '#a99ff2'; cx.shadowBlur = 9; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.fill(); cx.shadowBlur = 0;
    });
    cx.globalAlpha = 1; etiquette();
  }
  function image(t) {
    raf = 0; if (!vu || document.hidden) return;
    const dt = Math.min(50, t - last || 16) / 16.7; last = t;
    if (but) {
      const e = calme ? 1 : 1 - Math.pow(.9, dt), d = ((but[0] - lon + 540) % 360 + 360) % 360 - 180;
      lon += d * e; lat += (but[1] - lat) * e; zoom += (but[2] - zoom) * e;
      if (Math.abs(d) + Math.abs(but[1] - lat) + Math.abs(but[2] - zoom) < .02) but = null;
    } else if (!doigts.size) {
      lon -= vx * dt; lat = borne(lat + vy * dt); const fr = Math.pow(.94, dt); vx *= fr; vy *= fr;
      if (!calme && t > repos) lon += .09 * dt / zoom;
    }
    lon = ((lon + 540) % 360 + 360) % 360 - 180;
    dessiner(t); raf = requestAnimationFrame(image);
  }
  const lancer = () => { if (!raf && vu && !document.hidden) { last = 0; raf = requestAnimationFrame(image); } };
  const borne = v => Math.max(-80, Math.min(80, v));

  /* doigt ou souris : tourner (avec élan) · deux doigts ou Ctrl + molette : zoomer · toucher un pays : son nom */
  const doigts = new Map(); let ecart = 0, bouge = 0, tm = 0;
  const pos = e => { const b = box.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * W / b.height]; };
  box.addEventListener('pointerdown', e => {
    try { box.setPointerCapture(e.pointerId); } catch (_) {}
    doigts.set(e.pointerId, pos(e)); if (doigts.size === 1) bouge = 0; else bouge = 99; vx = vy = 0; but = null; ecart = 0; box.classList.add('tient');
  });
  box.addEventListener('pointermove', e => {
    const a = doigts.get(e.pointerId); if (!a) return; const b = pos(e), dx = b[0] - a[0], dy = b[1] - a[1]; doigts.set(e.pointerId, b);
    if (doigts.size > 1) { const [m, n] = [...doigts.values()], d = Math.hypot(m[0] - n[0], m[1] - n[1]); if (ecart) zoom = Math.max(1, Math.min(4, zoom * d / ecart)); ecart = d; return; }
    bouge += Math.abs(dx) + Math.abs(dy); if (bouge < 5) return;
    const k = 1 / (rayon() * W / 2) / RAD, now = performance.now(), f = Math.min(1, 16.7 / Math.max(4, now - tm)); tm = now;
    lon -= dx * k; lat = borne(lat + dy * k); vx = vx * .5 + dx * k * f * .5; vy = vy * .5 + dy * k * f * .5;
  });
  const lache = e => {
    if (!doigts.delete(e.pointerId)) return; ecart = 0; if (doigts.size) return; box.classList.remove('tient');
    if (performance.now() - tm > 90 || calme) vx = vy = 0;
    if (bouge < 5 && e.type === 'pointerup' && map) { const p = pos(e), c = paysA(p[0], p[1]); choix = c === choix ? null : c; vx = vy = 0; }
    repos = performance.now() + (choix ? 9000 : 2500);
  };
  box.addEventListener('pointerup', lache); box.addEventListener('pointercancel', lache);
  box.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); but = null; zoom = Math.max(1, Math.min(4, zoom * Math.exp(-e.deltaY * .01))); repos = performance.now() + 2500; }, { passive: false });
  box.addEventListener('keydown', e => { const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]; if (!d) return; e.preventDefault(); but = [lon + d[0], borne(lat + d[1]), zoom]; repos = performance.now() + 4000; });

  function taille() { const w = Math.round(box.clientWidth); if (!w) return; W = w; dpr = Math.min(2.5, devicePixelRatio || 1); for (const c of [cv, ov]) c.width = c.height = Math.round(w * dpr); dessiner(performance.now()); }
  new ResizeObserver(taille).observe(box);
  new IntersectionObserver(r => { vu = r[r.length - 1].isIntersecting; lancer(); }).observe(box);
  document.addEventListener('visibilitychange', lancer);
  fetch('globe.json').then(r => r.json()).then(m => { map = m; peindre(); taille(); box.classList.add('pret'); lancer(); }).catch(() => box.remove());
  return {
    data(l) { vals = l.filter(r => r && r.y > 0 && r.x).map(r => ({ x: r.x.toUpperCase(), y: r.y })).sort((a, b) => b.y - a.y); par = {}; total = 0; for (const v of l) if (v && v.y > 0) total += v.y; for (const v of vals) par[v.x] = v.y; if (choix && !par[choix]) choix = null; peindre(); },
    vers(code) { const m = map && map[code]; if (!m) return; choix = code; const g = Math.abs(m[2].reduce((a, p) => a + p[0].length, 0)); but = [m[0], borne(m[1] * .92), g < 60 ? 2.2 : 1.25]; vx = vy = 0; repos = performance.now() + 9000; lancer(); },
    zoom(k) { but = [lon, lat, Math.max(1, Math.min(4, (but ? but[2] : zoom) * k))]; repos = performance.now() + 4000; }
  };
};
