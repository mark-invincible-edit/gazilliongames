/* Game catalogue for Gazillion Games */
window.GAMES = [
  {
    id: 'timmy-dash', title: 'Timmy Dash', cats: ['Running', 'Arcade'], color: '#ff7a1a', badge: 'HOT',
    tagline: 'Sprint down the highway, dodge oncoming Ferraris, stomp on their roofs and scoop up rubber ducks.',
    about: 'An endless 3-lane runner starring Timmy. Traffic speeds up the longer you survive, hurdles force you to jump, and overhead bars make you belly-slide. Land on a car roof to bounce off it for a stomp bonus. Horses gallop alongside and flamingos fly overhead.',
    controls: [['A D / ← →', 'Switch lane'], ['W / ↑ / Space', 'Jump'], ['S / ↓', 'Slide / fast-fall'], ['Swipe', 'Touch controls']],
    models: ['Timmy', 'Ferrari 458', 'Rubber Duck', 'Horse', 'Flamingo'],
  },
  {
    id: 'robo-rush', title: 'Robo Rush', cats: ['Action', 'Arcade'], color: '#19c2ff', badge: 'NEW',
    tagline: 'Grab golden Timmy statues in a neon sky-arena while soldiers chase you down. Dash-punch them flat!',
    about: 'Steer an expressive little robot around a floating arena collecting golden Timmy statues. Every four statues another soldier joins the chase and they all get faster. Chain pickups for combo multipliers and dash-punch soldiers to knock them flying.',
    controls: [['WASD / Arrows', 'Run'], ['Space / Click', 'Dash punch'], ['Shift', 'Walk']],
    models: ['Robot Expressive', 'Soldier', 'Timmy (gold edition)'],
  },
  {
    id: 'sky-hoops', title: 'Sky Hoops', cats: ['Flying', 'Skill'], color: '#22c55e', badge: 'NEW',
    tagline: 'Timmy rides a parrot through a mountain valley. Thread the hoops to keep the clock alive.',
    about: 'A fast arcade flyer. Each hoop adds time, golden hoops add a lot, and threading the centre is a bullseye. Flocks of storks and flamingos cross your path, and clipping one costs you seconds. Boost when you need to catch a distant hoop.',
    controls: [['WASD / Arrows', 'Steer'], ['Mouse', 'Steer'], ['Shift / Space', 'Boost']],
    models: ['Parrot', 'Timmy', 'Stork', 'Flamingo'],
  },
  {
    id: 'drift-king', title: 'Drift King', cats: ['Racing', 'Skill'], color: '#ef4444', badge: 'HOT',
    tagline: 'Throw a Ferrari sideways around a sunset parking lot and hit each checkpoint before time runs out.',
    about: 'Arcade drift physics with tyre smoke, skid marks and an engine you can hear. Hold a slide to build drift points (the multiplier grows the longer you hold it), then straighten out to bank them. Hitting a wall mid-drift loses the lot. The Timmy fan club in the stands goes wild for big drifts.',
    controls: [['W / ↑', 'Throttle'], ['S / ↓', 'Brake / reverse'], ['A D / ← →', 'Steer'], ['Space', 'Handbrake']],
    models: ['Ferrari 458', 'Timmy (fan club)'],
  },
  {
    id: 'timmy-tower', title: 'Timmy Tower', cats: ['Skill', 'Casual'], color: '#a855f7', badge: 'TOP',
    tagline: 'Drop each Timmy onto the head of the one below. How high can the tower go before it topples?',
    about: 'A one-button stacking game. Timmys swing back and forth above the tower, and you drop them. Perfect drops snap to the centre and build a streak, sloppy ones make the tower lean. Climb from blue sky to sunset, twilight and eventually space.',
    controls: [['Space / Click / Tap', 'Drop Timmy']],
    models: ['Timmy'],
  },
  {
    id: 'duck-blaster', title: 'Duck Blaster', cats: ['Shooting', 'Action'], color: '#f59e0b', badge: 'NEW',
    tagline: 'A first-person training ground. Launch rubber ducks at pop-up Timmy targets and robot runners.',
    about: 'A 60-second first-person score attack. Timmy targets pop up all over the course. Headshots score more, red Timmys strafe, and golden Timmys add 5 seconds. Robot runners sprint across the map for big points. The ducks bounce off walls, so bank shots count.',
    controls: [['Mouse', 'Look'], ['Click (hold)', 'Launch ducks'], ['WASD', 'Move'], ['Space', 'Jump'], ['Esc', 'Pause']],
    models: ['Collision World', 'Timmy', 'Rubber Duck', 'X Bot'],
  },
];

window.CATEGORIES = [
  ['Action', '💥'], ['Racing', '🏎️'], ['Flying', '🦜'], ['Shooting', '🎯'], ['Arcade', '🕹️'], ['Skill', '🧠'], ['Running', '🏃'], ['Casual', '🧸'],
];

window.GG = {
  get(k, d) { try { const v = localStorage.getItem('gg_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('gg_' + k, JSON.stringify(v)); } catch (e) {} },
  byId(id) { return window.GAMES.find((g) => g.id === id); },
  thumb(g) { return 'thumbs/' + g.id + '.jpg'; },
  card(g) {
    const best = GG.get('best_' + g.id, 0);
    return `<a class="card" href="play.html?g=${g.id}" style="--c:${g.color}">
      <div class="thumb"><img src="${GG.thumb(g)}" alt="" loading="lazy"><span class="badge b-${g.badge.toLowerCase()}">${g.badge}</span>
      ${best ? `<span class="best">🏆 ${best}</span>` : ''}<span class="playico">▶</span></div>
      <div class="meta"><b>${g.title}</b><small>${g.cats.join(' · ')}</small></div></a>`;
  },
};

/* shared header + sidebar */
window.renderChrome = function (active) {
  const cats = window.CATEGORIES.map(([c, i]) => `<a href="index.html?cat=${c}" class="${active === c ? 'on' : ''}"><span>${i}</span>${c}</a>`).join('');
  document.body.insertAdjacentHTML('afterbegin', `
  <header class="top">
    <button class="burger" aria-label="Menu">☰</button>
    <a class="logo" href="index.html"><span class="logo-mark">G</span><span class="logo-txt">Gazillion<b>Games</b></span></a>
    <form class="search" action="index.html"><input name="q" placeholder="Search games…" autocomplete="off" value=""><button aria-label="Search">⌕</button></form>
    <button class="rand" title="Random game">🎲 <span>Random</span></button>
  </header>
  <aside class="side">
    <nav>
      <a href="index.html" class="${active === 'home' ? 'on' : ''}"><span>🏠</span>Home</a>
      <a href="index.html#recent"><span>🕘</span>Recently played</a>
      <a href="index.html#all"><span>✨</span>All games</a>
      <hr>${cats}
    </nav>
    <p class="side-foot">${window.GAMES.length} games and counting.<br>A gazillion more coming soon™</p>
  </aside>
  <div class="scrim"></div>`);
  document.querySelector('.burger').onclick = () => document.body.classList.toggle('nav-open');
  document.querySelector('.scrim').onclick = () => document.body.classList.remove('nav-open');
  document.querySelector('.rand').onclick = () => { const g = GG.pick(); location.href = 'play.html?g=' + g.id; };
  const q = new URLSearchParams(location.search).get('q'); if (q) document.querySelector('.search input').value = q;
};
GG.pick = () => window.GAMES[Math.floor(Math.random() * window.GAMES.length)];
