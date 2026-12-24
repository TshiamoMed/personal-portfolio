const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const press = (all, on) => all.forEach(b => b.setAttribute('aria-pressed', b === on));

function fit(canvas) {
  const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  canvas.width = r.width * d; canvas.height = r.height * d;
  const c = canvas.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
  return { c, w: r.width, h: r.height };
}

/* ---------- Welcome: dots fall into a normal distribution ---------- */
const root = document.documentElement, intro = $('#intro'), behind = $$('header.nav, main, footer');
let introTimer, introFrame;
function endIntro() {
  if (!root.classList.contains('intro-on') || root.classList.contains('intro-out')) return;
  clearTimeout(introTimer);
  root.classList.add('intro-out');
  behind.forEach(e => e.inert = false);
  setTimeout(() => { cancelAnimationFrame(introFrame); root.classList.remove('intro-on', 'intro-out'); }, calm ? 0 : 850);
}
function playIntro() {
  root.classList.add('intro-on');
  behind.forEach(e => e.inert = true);
  $('#introSkip').focus({ preventScroll: true });
  const { c, w, h } = fit($('#introDots'));
  const bins = Math.max(25, Math.min(61, Math.floor(w / 22))), gap = w / bins, size = Math.min(gap * .36, 8);
  const top = h * .46, dots = [];
  for (let b = 0; b < bins; b++) {
    const z = (b - (bins - 1) / 2) / (bins / 6.4), n = Math.round(Math.exp(-z * z / 2) * top / (size * 2.3));
    for (let k = 0; k < n; k++) dots.push({ x: (b + .5) * gap, y: h - size * 1.3 - k * size * 2.3, t: k * 34 + Math.random() * 500 });
  }
  const start = performance.now();
  (function frame(now) {
    c.clearRect(0, 0, w, h); c.fillStyle = '#FFD9E8';
    for (const d of dots) {
      const p = calm ? 1 : Math.min(1, Math.max(0, (now - start - d.t) / 850));
      if (!p) continue;
      c.beginPath(); c.arc(d.x, -20 + (d.y + 20) * p * p, size, 0, 7); c.fill();
    }
    introFrame = requestAnimationFrame(frame);
  })(start);
  introTimer = setTimeout(endIntro, 3300);
}
$('#introSkip').onclick = endIntro;
addEventListener('keydown', e => e.key === 'Escape' && endIntro());
$('#replay').onclick = () => { scrollTo({ top: 0, behavior: 'instant' }); playIntro(); };
if (root.classList.contains('intro-on')) playIntro();

/* ---------- Menu ---------- */
const menu = $('#menu'), links = $('#links');
const setMenu = o => { links.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); };
menu.onclick = () => setMenu(!links.classList.contains('open'));
links.onclick = e => e.target.closest('a') && setMenu(false);

/* ---------- Dot field: the same dots form four pictures ---------- */
const COUNT = 1500, field = $('#dots');
const line = (x1, y1, x2, y2, n, k = 0) => Array.from({ length: n }, (_, i) => { const t = n < 2 ? 0 : i / (n - 1); return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, k]; });
// Shapes live in a 2 x 1 box. Third value picks the colour.
const shapes = {
  bell() {
    const p = [], bins = 49;
    for (let b = 0; b < bins; b++) { const z = (b - 24) / 7.6, n = Math.round(Math.exp(-z * z / 2) * 57); for (let k = 0; k < n; k++) p.push([.1 + b / 48 * 1.8, .97 - k * .0163, Math.abs(z) > 1.96 ? 1 : 0]); }
    return p;
  },
  survival() {
    const p = [...line(.08, .97, 1.95, .97, 110), ...line(.08, .05, .08, .97, 60)];
    for (const [rate, k] of [[.42, 0], [1.25, 1]]) {
      let y = .08;
      for (let s = 0; s < 15; s++) { const x = .1 + s * .121, ny = .08 + .85 * (1 - Math.exp(-rate * (s + 1) / 9)); for (const o of [0, .014]) p.push(...line(x, y + o, x + .121, y + o, 14, k)); p.push(...line(x + .121, y, x + .121, ny, 5, k)); y = ny; }
    }
    return p;
  },
  network() {
    const L = [4, 6, 6, 3], p = [], pos = L.map((n, l) => Array.from({ length: n }, (_, i) => [.2 + l * .533, .5 + (i - (n - 1) / 2) * .165]));
    pos.forEach((lay, l) => lay.forEach(([x, y], i) => {
      for (let r = 0; r < 3; r++) for (let a = 0, m = [1, 7, 13][r]; a < m; a++) p.push([x + Math.cos(a / m * 6.283) * r * .021, y + Math.sin(a / m * 6.283) * r * .021, l % 2]);
      (pos[l + 1] || []).forEach(q => { for (let i = 0, o = Math.random(); i < 14; i++) { const t = .1 + (i + o) / 14 * .8; p.push([x + (q[0] - x) * t, y + (q[1] - y) * t, 0]); } });
    }));
    return p;
  },
  shield() {
    const p = [], half = y => y < .5 ? .4 : .4 * Math.sqrt(Math.max(0, 1 - ((y - .5) / .48) ** 2));
    for (let y = .06; y < .98; y += .0245) for (let x = -.42; x <= .42; x += .0245) {
      const roof = .06 + Math.abs(x) * .16;
      if (y < roof || Math.abs(x) > half(y)) continue;
      const hx = x / .2, hy = -(y - .47) / .2, heart = (hx * hx + hy * hy - 1) ** 3 - hx * hx * hy ** 3 <= 0;
      p.push([1 + x, y, heart ? 1 : 0]);
    }
    return p;
  }
};
const captions = {
  bell: 'A normal distribution. Most of what I do starts with asking how the data vary, and why.',
  survival: 'Two survival curves. They show how long people go before something happens, and whether a treatment changes it.',
  network: 'A neural network. I’ve trained deep networks on DNA and adapted spiking networks that model the brain.',
  shield: 'A shield, for SisterShield. The point of all this maths is to keep people safe and well.'
};
let F, dots = [], pointer = null, shape = 'bell', running = false, seen = false;
function aim() {
  const pts = shapes[shape](), s = Math.min(F.w * .92 / 2, F.h * .86), ox = F.w / 2 - s, oy = (F.h - s) / 2;
  const order = pts.map((_, i) => i).sort(() => Math.random() - .5);
  dots.forEach((d, i) => { const q = pts[order[i % pts.length]]; d.tx = ox + q[0] * s; d.ty = oy + q[1] * s; d.k = q[2]; });
  dots.r = Math.max(1.5, s * .0068);
  wake();
}
function wake() { if (!running && seen) { running = true; requestAnimationFrame(tick); } }
function tick() {
  let moving = !!pointer;
  F.c.clearRect(0, 0, F.w, F.h);
  for (const d of dots) {
    if (calm) { d.x = d.tx; d.y = d.ty; }
    else {
      d.vx = (d.vx + (d.tx - d.x) * .018 * d.s) * .86; d.vy = (d.vy + (d.ty - d.y) * .018 * d.s) * .86;
      if (pointer) { const dx = d.x - pointer.x, dy = d.y - pointer.y, q = dx * dx + dy * dy; if (q < 6400) { const f = (1 - Math.sqrt(q) / 80) * 2.6, m = Math.sqrt(q) || 1; d.vx += dx / m * f; d.vy += dy / m * f; } }
      d.x += d.vx; d.y += d.vy;
      if (Math.abs(d.vx) + Math.abs(d.vy) > .02) moving = true;
    }
  }
  for (const k of [0, 1]) { F.c.fillStyle = k ? '#43081F' : '#FFE6F0'; F.c.beginPath(); for (const d of dots) if (d.k === k) { F.c.moveTo(d.x + dots.r, d.y); F.c.arc(d.x, d.y, dots.r, 0, 7); } F.c.fill(); }
  running = moving && seen && !calm;
  if (running) requestAnimationFrame(tick);
}
function setupField() {
  F = fit(field);
  if (!dots.length) dots = Array.from({ length: COUNT }, () => ({ x: Math.random() * F.w, y: Math.random() * F.h, vx: 0, vy: 0, s: .6 + Math.random() * .9 }));
  aim();
}
setupField();
new IntersectionObserver(e => { seen = e[0].isIntersecting; wake(); }).observe(field);
field.onpointermove = e => { const r = field.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; wake(); };
field.onpointerleave = field.onpointercancel = () => pointer = null;
$$('[data-shape]').forEach((b, _, all) => b.onclick = () => { shape = b.dataset.shape; press(all, b); $('#shapeText').textContent = captions[shape]; aim(); });

/* ---------- Roles ---------- */
const roles = {
  biostat: [$('#rolePitch').textContent, [['#thesis', 'MSc thesis on a national health survey'], ['#coursework', 'Clinical trial and survival analyses'], ['#medtech', 'Consulting for Tygerberg Hospital']]],
  ds: ['I can take a messy dataset from cleaning to modelling to a clear recommendation. I check my assumptions, compare models fairly and tell you when a simple one is good enough.', [['#thesis', 'Five algorithms compared on survey data'], ['#medtech', 'Models and dashboards for clients'], ['#lab', 'A live Bayesian sampler']]],
  ml: ['Machine learning is one of my strongest areas. I’ve built deep learning pipelines in TensorFlow, adapted a spiking neural network at EPFL and built AI features into working products. I know the maths underneath, which helps when a model misbehaves.', [['#honours', 'A neural network for DNA, with code'], ['#epfl', 'Spiking neural networks at EPFL'], ['#tirelo', 'An AI system that sorts WhatsApp reports']]],
  analyst: ['I turn data into dashboards and reports that people act on. I work in SQL, R, Python, R Shiny and Power BI, and I explain results in plain language, because I also do that as a writing consultant.', [['#medtech', 'Hospital sick leave analysis'], ['#writing', 'Explaining statistics to non-statisticians'], ['#skills', 'My tools, with proof']]],
  fintech: ['The maths behind patient risk also works for credit risk, fraud and customer behaviour. I bring that training, plus experience building AI products, and I want to use it where decisions move fast.', [['#fintech', 'How my skills carry over to finance'], ['#thesis', 'Risk modelling, tested carefully'], ['#medtech', 'Projects with actuarial and engineering students']]],
  research: ['I’ve designed studies, written simulations and presented my work in South Africa and Switzerland. I care about reproducible analysis and about being honest when the data can’t answer the question.', [['#thesis', 'MSc thesis and SASA 2026 poster'], ['#epfl', 'EPFL Summer Research Program'], ['#honours', 'Honours research, cum laude']]]
};
$$('[data-role]').forEach((b, _, all) => b.onclick = () => {
  const [pitch, proof] = roles[b.dataset.role]; press(all, b);
  $('#rolePitch').textContent = pitch;
  $('#roleProof').innerHTML = proof.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('');
});

/* ---------- Tirelo example ---------- */
const triage = [['Burst pipe', 'High', 'Municipal water department'], ['Power outage', 'High', 'Eskom or the municipality, whichever supplies the area'], ['Dangerous live wire', 'Emergency', 'Safety advice and emergency numbers first, then the electricity team']];
$$('[data-m]').forEach((b, _, all) => b.onclick = () => { press(all, b); $$('#triage dd').forEach((d, i) => d.textContent = triage[b.dataset.m][i]); });

/* ---------- Thesis guess ---------- */
$$('[data-g]').forEach((b, _, all) => b.onclick = () => {
  all.forEach(x => x.classList.toggle('picked', x === b));
  $('#answer').hidden = false;
  $('#verdict').textContent = (b.dataset.g === 'info' ? 'You’re right. ' : 'A popular guess, but no. ') + 'Knowing about the partner raised accuracy by about 0.12. Changing the algorithm moved it by 0.01 at most.';
});

/* ---------- Metropolis-Hastings ---------- */
const mc = $('#mcmc'), LO = -7, HI = 7, BINS = 56, norm = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * 2.5066);
const target = x => .6 * norm(x, -2.4, .9) + .4 * norm(x, 2.6, .8);
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
let M, state, on = !calm, mcSeen = false, mcFrame = 0;
const reset = () => { state = { x: -2.4, n: 0, ok: 0, bins: new Array(BINS).fill(0) }; };
function draws(n) {
  const s = +$('#step').value;
  for (let i = 0; i < n; i++) {
    const p = state.x + gauss() * s;
    if (Math.random() < target(p) / target(state.x)) { state.x = p; state.ok++; }
    state.n++; const b = Math.floor((state.x - LO) / (HI - LO) * BINS); if (b >= 0 && b < BINS) state.bins[b]++;
  }
}
function drawMC() {
  const { c, w, h } = M, base = h - 26, X = x => (x - LO) / (HI - LO) * w, S = base * .9 / .42, bw = w / BINS;
  c.clearRect(0, 0, w, h);
  c.fillStyle = '#DB1F75';
  state.bins.forEach((n, i) => { if (!n) return; const y = Math.min(base, n / state.n / ((HI - LO) / BINS) * S); c.beginPath(); c.roundRect(i * bw + 1, base - y, bw - 2, y, [Math.min(4, y), Math.min(4, y), 0, 0]); c.fill(); });
  c.strokeStyle = '#43081F'; c.lineWidth = 2.5; c.beginPath();
  for (let i = 0; i <= 200; i++) { const x = LO + (HI - LO) * i / 200; c.lineTo(X(x), base - target(x) * S); } c.stroke();
  c.lineWidth = 1; c.beginPath(); c.moveTo(0, base + .5); c.lineTo(w, base + .5); c.stroke();
  c.fillStyle = '#43081F'; c.beginPath(); c.arc(Math.max(7, Math.min(w - 7, X(state.x))), base + 13, 6, 0, 7); c.fill();
  $('#mcStats').textContent = `${state.n.toLocaleString('en-ZA')} steps taken, ${state.n ? Math.round(state.ok / state.n * 100) : 0}% accepted. The dot shows where the sampler is now.`;
}
function loop() { mcFrame = 0; if (!on || !mcSeen) return; draws(state.n < 300 ? 2 : 12); drawMC(); if (state.n > 60000) { on = false; label(); return; } mcFrame = requestAnimationFrame(loop); }
const go = () => { if (!mcFrame) mcFrame = requestAnimationFrame(loop); };
const label = () => $('#mcToggle').textContent = calm ? 'Take 500 steps' : on ? 'Pause' : 'Run';
$('#mcToggle').onclick = () => { if (calm) { draws(500); drawMC(); return; } if (!on && state.n > 60000) reset(); on = !on; label(); go(); };
$('#mcReset').onclick = () => { reset(); if (!calm) { on = true; label(); go(); } drawMC(); };
$('#step').oninput = e => { $('#stepOut').textContent = (+e.target.value).toFixed(1); reset(); drawMC(); if (!calm) { on = true; label(); go(); } };
M = fit(mc); reset(); drawMC(); label();
new IntersectionObserver(e => { mcSeen = e[0].isIntersecting; go(); }).observe(mc);

/* ---------- Skills ---------- */
const skills = {
  'Statistics and biostatistics': {
    'Survival analysis': ['I used current-status survival models in my thesis, and analysed a prostate cancer screening trial.', '#thesis'],
    'Longitudinal data': ['Mixed models and GEE for repeated measurements, such as vision tests over a year.', '#coursework'],
    'Bayesian modelling': ['Stan, JAGS and MCMC. The sampler on this page is one I can explain line by line.', '#lab'],
    'Causal inference': ['I estimate treatment effects from observational data with propensity scores and inverse probability weights.', '#coursework'],
    'Generalised linear models': ['Logistic, Poisson and related models. I earned 87% for this module.', '#modules'],
    'Mathematical statistics': ['Likelihood, estimation and inference from first principles. I earned 83% for this module.', '#modules'],
    'Epidemiology': ['Study design, bias and measures of risk. I earned 88% for this module.', '#modules'],
    'Missing data': ['I used multiple imputation to test how missing answers affected my thesis results.', '#thesis'],
    'Survey-weighted regression': ['I used the full survey design of a national health survey in my thesis.', '#thesis'],
    'Clinical trials': ['Trial design, group-sequential and adaptive designs, crossover trials and meta-analysis.', '#coursework'],
    'Simulation studies': ['I ran 2,000 simulated datasets to test whether a survival model could be trusted.', '#thesis'],
    'Statistical consulting': ['I turn a client’s question into an analysis plan, a result and a report they can use.', '#medtech']
  },
  'Machine learning and AI': {
    'Predictive modelling': ['I compared five algorithms in my thesis, and checked accuracy, calibration and real-world usefulness.', '#thesis'],
    'Deep learning': ['I trained a network with skip connections and a custom loss function on DNA sequence data.', '#honours'],
    'TensorFlow': ['Used to build and train the neural networks in my honours project.', '#honours'],
    'scikit-learn': ['Used for preprocessing, cross-validation and model evaluation in my honours project.', '#honours'],
    'XGBoost and random forests': ['Compared fairly against simpler models in my thesis, using grouped cross-validation.', '#thesis'],
    'Explainable AI': ['I used SHAP and decision curves to show what drives a prediction and whether it’s useful.', '#thesis'],
    'Spiking neural networks': ['I adapted a network that mimics the brain to effort-based decision-making at EPFL.', '#epfl'],
    'Neuroengineering': ['I combined brain modelling with lab sessions on EEG and brain stimulation at EPFL.', '#epfl'],
    'AI products': ['Language models sort community reports in Tirelo AI and power the helper in SisterShield AI.', '#tirelo']
  },
  'Programming and tools': {
    'R': ['My main language for statistics. I used it for survival, regression and Bayesian work throughout my MSc.', '#coursework'],
    'Python': ['I used it for deep learning, sequencing data and computational neuroscience.', '#honours'],
    'R Shiny': ['I built an interactive app for a cholesterol study, with charts, a statistical model and plain explanations.', '#coursework'],
    'SQL': ['I built the Postgres database behind SisterShield AI, including its tables, functions and access rules. Tirelo AI runs on SQLite.', '#sistershield'],
    'Stata': ['Part of my biostatistics toolkit, alongside R.', '#experience'],
    'SAS': ['I’m learning it now.', '#experience'],
    'Power BI': ['I use it for interactive reports and dashboards.', '#medtech'],
    'Power Automate': ['I use it to take repetitive steps out of reporting and admin.', '#medtech'],
    'Git': ['I tracked my model changes with Git at EPFL, and use it for my own products and this site.', '#epfl'],
    'Cython': ['The spiking network I adapted at EPFL runs on Python and Cython code.', '#epfl'],
    'JavaScript': ['The Tirelo AI prototype runs on it, and so does everything interactive on this page.', '#tirelo'],
    'TypeScript and React Native': ['The SisterShield AI mobile app is built with both.', '#sistershield'],
    'High-performance computing': ['I aligned and processed sequencing reads on a computing cluster.', '#honours'],
    'Dashboards': ['Built for consulting clients, and for municipal staff in Tirelo AI.', '#medtech']
  },
  'Working with people': {
    'Teaching': ['More than 200 hours of maths and statistics tutoring, plus learning facilitation.', '#facilitator'],
    'Scientific writing': ['I coach postgraduate students as a writing consultant.', '#writing'],
    'Leadership': ['I founded two ventures, took part in MatiesLead and lead community outreach.', '#certificates'],
    'Presenting research': ['Posters at SASA 2026 and at the EPFL programme’s closing symposium.', '#research']
  }
};
$('#skillList').innerHTML = Object.entries(skills).map(([g, s]) => `<div class="sg"><h3>${g}</h3><div>${Object.keys(s).map(k => `<button type="button" aria-pressed="${k === 'R'}">${k}</button>`).join('')}</div></div>`).join('');
const allSkills = Object.assign({}, ...Object.values(skills));
$$('.sg button').forEach((b, _, all) => b.onclick = () => { press(all, b); const [t, h] = allSkills[b.textContent]; $('#proof h3').textContent = b.textContent; $('#proof p').textContent = t; $('#proof a').href = h; $('#proof a').textContent = 'See where'; });

/* ---------- Certificates ---------- */
const viewer = $('#viewer');
$$('[data-img]').forEach(b => b.onclick = () => { const i = $('img', viewer); i.src = $('img', b).src; i.alt = 'Certificate: ' + $('b', b).textContent + ', awarded to Tshiamo Medupe'; viewer.showModal(); });
viewer.onclick = e => e.target === viewer && viewer.close();

let rz, lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rz); rz = setTimeout(() => { setupField(); M = fit(mc); drawMC(); }, 150); });
