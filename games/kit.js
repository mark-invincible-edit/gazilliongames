/* Gazillion Games – shared game kit (classic script, works from file:// too) */
(function () {
  const R = 'https://raw.githubusercontent.com/mrdoob/three.js/r160/examples/models/gltf/';
  const R2 = 'https://threejs.org/examples/models/gltf/';
  const K = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/';
  const both = (p) => [R + p, R2 + p];

  const Kit = {};
  Kit.MODELS = {
    timmy: 'TIMMY',
    robot: both('RobotExpressive/RobotExpressive.glb'),
    soldier: both('Soldier.glb'),
    xbot: both('Xbot.glb'),
    parrot: both('Parrot.glb'),
    flamingo: both('Flamingo.glb'),
    stork: both('Stork.glb'),
    horse: both('Horse.glb'),
    ferrari: both('ferrari.glb'),
    world: both('collision-world.glb'),
    duck: [K + 'Duck/glTF-Binary/Duck.glb'],
    fox: [K + 'Fox/glTF-Binary/Fox.glb'],
  };
  Kit.DRACO = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/';

  Kit.timmyBuffer = function () {
    const s = atob(window.TIMMY_GLB_B64);
    const u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u.buffer;
  };

  /* load a set of models: {key: 'timmy' | modelName} -> {key: gltf} */
  Kit.loadModels = async function (loader, names, shell) {
    const keys = Object.keys(names);
    let done = 0;
    const out = {};
    const bump = (label) => {
      done++;
      shell && shell.setLoading(done / keys.length, label);
    };
    await Promise.all(keys.map(async (k) => {
      const src = Kit.MODELS[names[k]];
      if (src === 'TIMMY') {
        out[k] = await loader.parseAsync(Kit.timmyBuffer(), '');
        bump('Timmy');
        return;
      }
      for (const url of src) {
        try { out[k] = await loader.loadAsync(url); break; } catch (e) { console.warn('model failed', url, e); }
      }
      if (!out[k]) throw new Error('Could not load model "' + names[k] + '". Check your internet connection.');
      bump(names[k]);
    }));
    return out;
  };

  /* scale an object so its height == h and its feet sit at y=0, centred on x/z. returns wrapper group */
  Kit.fit = function (THREE, obj, h, opts = {}) {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj, true);
    const size = box.getSize(new THREE.Vector3());
    const s = h / (opts.axis === 'x' ? size.x : opts.axis === 'z' ? size.z : size.y);
    obj.scale.multiplyScalar(s);
    obj.updateMatrixWorld(true);
    box.setFromObject(obj, true);
    const c = box.getCenter(new THREE.Vector3());
    obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box.min.y;
    const g = new THREE.Group();
    g.add(obj);
    return g;
  };

  Kit.shadows = function (obj, cast = true, receive = false) {
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
    return obj;
  };

  Kit.store = {
    get(k, d) { try { const v = localStorage.getItem('gg_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('gg_' + k, JSON.stringify(v)); } catch (e) {} },
  };

  /* ---------------- tiny synth ---------------- */
  let actx = null;
  function ac() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(freq, dur, type = 'square', vol = 0.12, slide = 0, delay = 0) {
    const a = ac(); if (!a || Kit.muted) return;
    const t = a.currentTime + delay;
    const o = a.createOscillator(); const g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.2, hp = 400) {
    const a = ac(); if (!a || Kit.muted) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = a.createBufferSource(); s.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = a.createGain(); g.gain.value = vol;
    s.connect(f).connect(g).connect(a.destination); s.start();
  }
  Kit.muted = Kit.store.get('muted', false);
  Kit.audio = () => ac();
  Kit.sfx = {
    coin() { tone(988, 0.08, 'square', 0.08); tone(1319, 0.18, 'square', 0.08, 0, 0.07); },
    jump() { tone(300, 0.18, 'sine', 0.15, 400); },
    land() { tone(140, 0.08, 'sine', 0.15, -60); },
    whoosh() { noise(0.25, 0.12, 1200); },
    hit() { noise(0.35, 0.35, 100); tone(120, 0.3, 'sawtooth', 0.12, -80); },
    boom() { noise(0.7, 0.45, 60); tone(80, 0.6, 'sawtooth', 0.15, -50); },
    shoot() { tone(600, 0.12, 'square', 0.07, -400); noise(0.08, 0.1, 2000); },
    pop() { tone(500, 0.06, 'sine', 0.15, 600); },
    perfect() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.15, 'triangle', 0.1, 0, i * 0.06)); },
    ring() { tone(784, 0.1, 'triangle', 0.1); tone(1175, 0.2, 'triangle', 0.1, 0, 0.08); },
    over() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, 0, i * 0.16)); },
    click() { tone(1200, 0.03, 'square', 0.05); },
    tone, noise,
  };

  /* ---------------- UI shell ---------------- */
  const CSS = `
  html,body{margin:0;height:100%;overflow:hidden;background:#000;font-family:'Nunito','Segoe UI',system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none}
  canvas{display:block}
  .gg-layer{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:20;transition:opacity .35s}
  .gg-hidden{opacity:0;pointer-events:none}
  .gg-load{background:radial-gradient(circle at 50% 40%,#2a1f5c,#0b0a18 70%);flex-direction:column;gap:18px}
  .gg-load h1{margin:0;font-size:clamp(28px,6vw,54px);letter-spacing:1px;text-shadow:0 4px 0 rgba(0,0,0,.35)}
  .gg-bar{width:min(340px,70vw);height:14px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden}
  .gg-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--acc),#fff);border-radius:99px;transition:width .2s}
  .gg-sub{opacity:.7;font-size:14px}
  .gg-menu{background:rgba(8,6,20,.55);backdrop-filter:blur(3px)}
  .gg-card{background:rgba(20,16,44,.92);border:2px solid rgba(255,255,255,.12);border-radius:22px;padding:28px 34px;text-align:center;max-width:min(460px,88vw);box-shadow:0 20px 60px rgba(0,0,0,.5);animation:gg-pop .35s cubic-bezier(.2,1.4,.4,1)}
  @keyframes gg-pop{from{transform:scale(.8);opacity:0}}
  .gg-card h2{margin:0 0 6px;font-size:clamp(28px,5vw,44px);color:var(--acc);text-shadow:0 3px 0 rgba(0,0,0,.4)}
  .gg-card p{margin:6px 0;opacity:.85;line-height:1.45}
  .gg-keys{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;text-align:left;margin:16px auto;width:max-content;max-width:100%;font-size:14px}
  .gg-keys b{background:rgba(255,255,255,.12);border-radius:6px;padding:2px 8px;font-family:monospace;font-size:13px;text-align:center}
  .gg-btn{margin-top:14px;background:var(--acc);color:#fff;border:0;border-radius:14px;padding:14px 42px;font-size:20px;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.35);font-family:inherit;transition:transform .1s}
  .gg-btn:hover{transform:translateY(-2px) scale(1.03)}.gg-btn:active{transform:translateY(2px)}
  .gg-big{font-size:56px;font-weight:900;margin:4px 0;line-height:1}
  .gg-best{color:#ffd54a;font-weight:800}
  .gg-hud{position:fixed;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none;z-index:10;gap:10px}
  .gg-pill{background:rgba(0,0,0,.45);border-radius:14px;padding:8px 16px;font-weight:800;font-size:20px;text-shadow:0 2px 0 rgba(0,0,0,.4);backdrop-filter:blur(4px);white-space:nowrap}
  .gg-pill small{display:block;font-size:11px;opacity:.7;letter-spacing:1px;text-transform:uppercase}
  .gg-hudc{display:flex;gap:8px;flex-wrap:wrap}
  .gg-toast{position:fixed;left:50%;top:30%;transform:translate(-50%,-50%);font-size:clamp(26px,5vw,48px);font-weight:900;pointer-events:none;z-index:15;text-shadow:0 4px 0 rgba(0,0,0,.45);animation:gg-toast 1s ease-out forwards;white-space:nowrap}
  @keyframes gg-toast{0%{transform:translate(-50%,-30%) scale(.6);opacity:0}15%{transform:translate(-50%,-50%) scale(1.15);opacity:1}70%{opacity:1}100%{transform:translate(-50%,-90%) scale(1);opacity:0}}
  .gg-flash{position:fixed;inset:0;pointer-events:none;z-index:14;opacity:0;transition:opacity .4s}
  .gg-tools{position:fixed;bottom:12px;right:12px;z-index:25;display:flex;gap:8px}
  .gg-tools button{width:40px;height:40px;border-radius:12px;border:0;background:rgba(0,0,0,.45);color:#fff;font-size:18px;cursor:pointer}
  .gg-err{color:#ff8a8a;max-width:80vw;text-align:center}
  `;

  Kit.create = function (opts) {
    const id = opts.id;
    document.documentElement.style.setProperty('--acc', opts.color || '#7c4dff');
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    document.title = opts.title;

    const el = (cls, html, parent = document.body) => { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; parent.appendChild(d); return d; };

    const load = el('gg-layer gg-load', `<h1>${opts.title}</h1><div class="gg-bar"><i></i></div><div class="gg-sub">Loading models…</div>`);
    const hud = el('gg-hud gg-hidden', '');
    const hudL = el('gg-hudc', '', hud); const hudR = el('gg-hudc', '', hud);
    const flash = el('gg-flash', '');
    const menu = el('gg-layer gg-menu gg-hidden', '');
    const tools = el('gg-tools', `<button title="Sound (M)">${Kit.muted ? '🔇' : '🔊'}</button><button title="Pause (P)">⏸</button>`);
    const [muteBtn, pauseBtn] = tools.querySelectorAll('button');

    const keysHtml = (opts.keys || []).map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join('');
    const best = () => Kit.store.get('best_' + id, 0);

    const shell = {
      state: 'loading', paused: false, keys: new Set(), pressed: new Set(),
      stats: {},
      setLoading(p, label) { load.querySelector('i').style.width = Math.round(p * 100) + '%'; if (label) load.querySelector('.gg-sub').textContent = 'Loaded ' + label + '…'; },
      error(msg) { load.querySelector('.gg-sub').innerHTML = `<div class="gg-err">⚠️ ${msg}</div>`; },
      ready() {
        load.classList.add('gg-hidden');
        shell.state = 'menu';
        showMenu(`<h2>${opts.title}</h2><p>${opts.tagline || ''}</p><div class="gg-keys">${keysHtml}</div>
          ${best() ? `<p class="gg-best">🏆 Best: ${best()}</p>` : ''}<button class="gg-btn">PLAY</button>`, () => shell.start());
      },
      start() {
        hideMenu(); hud.classList.remove('gg-hidden');
        shell.state = 'play'; shell.paused = false; ac(); Kit.sfx.click();
        opts.onStart && opts.onStart();
      },
      stat(key, label, value) {
        let s = shell.stats[key];
        if (!s) { s = el('gg-pill', '', key.startsWith('r_') ? hudR : hudL); s.innerHTML = `<small></small><span></span>`; shell.stats[key] = s; }
        s.querySelector('small').textContent = label; s.querySelector('span').innerHTML = value;
      },
      toast(text, color = '#fff') { if (shell._toast) shell._toast.remove(); const t = el('gg-toast', text); t.style.color = color; shell._toast = t; setTimeout(() => t.remove(), 1000); },
      flash(color = '#fff', a = 0.5) { flash.style.transition = 'none'; flash.style.background = color; flash.style.opacity = a; requestAnimationFrame(() => { flash.style.transition = 'opacity .5s'; flash.style.opacity = 0; }); },
      gameOver(score, msg = '') {
        if (shell.state !== 'play') return;
        shell.state = 'over';
        const prev = best(); const nb = score > prev;
        if (nb) Kit.store.set('best_' + id, score);
        try { parent !== window && parent.postMessage({ type: 'gg-score', game: id, score, best: Math.max(prev, score) }, '*'); } catch (e) {}
        Kit.sfx.over();
        setTimeout(() => {
          if (document.pointerLockElement) document.exitPointerLock();
          showMenu(`<h2>${opts.overTitle || 'Game Over'}</h2>${msg ? `<p>${msg}</p>` : ''}<div class="gg-big">${score}</div>
            <p class="gg-best">${nb ? '🎉 NEW BEST!' : '🏆 Best: ' + prev}</p><button class="gg-btn">PLAY AGAIN</button>`, () => shell.start());
        }, opts.overDelay ?? 900);
      },
      togglePause(force) {
        if (shell.state !== 'play') return;
        shell.paused = force ?? !shell.paused;
        pauseBtn.textContent = shell.paused ? '▶' : '⏸';
        if (shell.paused) { if (document.pointerLockElement) document.exitPointerLock(); showMenu(`<h2>Paused</h2><div class="gg-keys">${keysHtml}</div><button class="gg-btn">RESUME</button>`, () => { hideMenu(); shell.paused = false; pauseBtn.textContent = '⏸'; opts.onResume && opts.onResume(); }); }
        else { hideMenu(); opts.onResume && opts.onResume(); }
      },
      menuOpen: false,
    };

    function showMenu(html, onBtn) {
      menu.innerHTML = `<div class="gg-card">${html}</div>`;
      menu.classList.remove('gg-hidden'); shell.menuOpen = true;
      const b = menu.querySelector('.gg-btn');
      b.onclick = (e) => { e.stopPropagation(); onBtn(); };
      shell._menuBtn = onBtn;
    }
    function hideMenu() { menu.classList.add('gg-hidden'); shell.menuOpen = false; shell._menuBtn = null; }

    muteBtn.onclick = (e) => { e.stopPropagation(); Kit.muted = !Kit.muted; Kit.store.set('muted', Kit.muted); muteBtn.textContent = Kit.muted ? '🔇' : '🔊'; muteBtn.blur(); };
    pauseBtn.onclick = (e) => { e.stopPropagation(); shell.togglePause(); pauseBtn.blur(); };

    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!shell.keys.has(e.code)) shell.pressed.add(e.code);
      shell.keys.add(e.code);
      if (e.code === 'KeyM') muteBtn.click();
      if ((e.code === 'KeyP' || e.code === 'Escape') && shell.state === 'play') shell.togglePause();
      if ((e.code === 'Enter' || e.code === 'Space') && shell.menuOpen && shell._menuBtn && !e.repeat && shell.state !== 'loading') { shell.pressed.delete(e.code); shell._menuBtn(); }
    });
    addEventListener('keyup', (e) => shell.keys.delete(e.code));
    addEventListener('blur', () => { shell.keys.clear(); if (shell.state === 'play' && !shell.paused) shell.togglePause(true); });
    shell.down = (...codes) => codes.some((c) => shell.keys.has(c));
    shell.hit = (...codes) => codes.some((c) => shell.pressed.has(c));
    shell.endFrame = () => shell.pressed.clear();
    shell.active = () => shell.state === 'play' && !shell.paused;

    /* swipe helper */
    let ts = null;
    addEventListener('touchstart', (e) => { const t = e.touches[0]; ts = { x: t.clientX, y: t.clientY, time: performance.now() }; }, { passive: true });
    addEventListener('touchend', (e) => {
      if (!ts) return; const t = e.changedTouches[0]; const dx = t.clientX - ts.x, dy = t.clientY - ts.y;
      const dir = Math.hypot(dx, dy) < 25 ? 'tap' : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      opts.onSwipe && shell.active() && opts.onSwipe(dir); ts = null;
    });
    return shell;
  };

  /* standard renderer + resize */
  Kit.renderer = function (THREE, opts = {}) {
    const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.setSize(innerWidth, innerHeight);
    r.shadowMap.enabled = opts.shadows !== false;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = opts.exposure || 1;
    document.body.prepend(r.domElement);
    return r;
  };
  Kit.onResize = function (renderer, camera) {
    const f = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
    addEventListener('resize', f); f();
  };
  /* vertical gradient sky texture */
  Kit.skyTexture = function (THREE, stops) {
    const c = document.createElement('canvas'); c.width = 2; c.height = 256;
    const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
    stops.forEach(([p, col]) => gr.addColorStop(p, col)); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  Kit.damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
  Kit.rand = (a, b) => a + Math.random() * (b - a);
  Kit.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  window.Kit = Kit;
})();
