/* Ruut Bisiklet — etkileşim ve animasyon katmanı (GSAP + ScrollTrigger + Flip + Lenis) */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
const WA = '905387996900';
if (RM) document.documentElement.classList.add('rm');
gsap.registerPlugin(ScrollTrigger, Flip);

/* ---------- VERİ ---------- */
const CAT = { dag: 'Dağ', sehir: 'Şehir', katlanir: 'Katlanır', cocuk: 'Çocuk' };
const MODELS = window.RUUT_MODELS.map((m, i) => {
  const specs = m.specs.map(([k, v]) => [k.replace(/[:\s]+$/, ''), v.replace(/^[:\s]+/, '')]).filter(([, v]) => v);
  const S = Object.fromEntries(specs);
  const inch = parseFloat((m.size || '0').replace(',', '.'));
  const speed = (m.name.match(/(\d+)\s*V\b/) || [])[1];
  const fren = (S['FREN'] || '').toUpperCase();
  const brake = /HİDROLİK/.test(fren) ? 'HD' : /DİSK|DISK/.test(fren) ? 'MD' : 'V';
  return { ...m, specs, S, inch, speed: speed ? +speed : (m.cat === 'cocuk' ? 1 : null), brake, order: i };
});
const fmt = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 0 }) + ' ₺';
const inchTxt = n => String(n).replace('.', ',') + '″';
const byId = Object.fromEntries(MODELS.map(m => [m.id, m]));
const bgSw = sw => sw.map(c => `<i style="background:${c}"></i>`).join('');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- KAYDIRMA (Lenis) ---------- */
let lenis = null;
if (!RM) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
const scrollTo = (target, opts = {}) => lenis ? lenis.scrollTo(target, { offset: -70, duration: 1.4, ...opts }) : document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const h = a.getAttribute('href'); if (h.length < 2) return;
  e.preventDefault(); closeMenu(); scrollTo(h === '#top' ? 0 : h);
  if (a.dataset.cat) setCat(a.dataset.cat);
}));

/* ---------- MENÜ ---------- */
const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
function closeMenu() { menu.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); lenis?.start(); }
burger.addEventListener('click', () => {
  const open = !menu.classList.contains('is-open');
  menu.classList.toggle('is-open', open); burger.setAttribute('aria-expanded', open);
  if (open) { lenis?.stop(); gsap.fromTo($$('a', menu), { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: .05, duration: .7, ease: 'expo.out', delay: .15 }); } else lenis?.start();
});
let lastY = 0;
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: self => {
  const y = self.scroll();
  nav.classList.toggle('is-solid', y > innerHeight * .6);
  nav.classList.toggle('is-hidden', y > lastY && y > innerHeight && !menu.classList.contains('is-open'));
  lastY = y;
}});
$$('.nav__links a').forEach(a => {
  const sec = $(a.getAttribute('href')); if (!sec) return;
  ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: s => a.classList.toggle('is-active', s.isActive) });
});

/* ---------- İMLEÇ + MANYETİK ---------- */
const cursor = $('#cursor'), cLabel = $('#cursorLabel');
if (FINE && !RM) {
  const cx = gsap.quickTo(cursor, 'x', { duration: .35, ease: 'power3' }), cy = gsap.quickTo(cursor, 'y', { duration: .35, ease: 'power3' });
  addEventListener('pointermove', e => { cx(e.clientX); cy(e.clientY); });
  document.addEventListener('pointerover', e => {
    const t = e.target.closest('[data-cursor]');
    if (t) { cLabel.textContent = t.dataset.cursor; cursor.classList.add('is-big'); } else cursor.classList.remove('is-big');
  });
  const magnet = el => {
    const xT = gsap.quickTo(el, 'x', { duration: .5, ease: 'elastic.out(1,.4)' }), yT = gsap.quickTo(el, 'y', { duration: .5, ease: 'elastic.out(1,.4)' });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); xT((e.clientX - r.left - r.width / 2) * .3); yT((e.clientY - r.top - r.height / 2) * .35); });
    el.addEventListener('pointerleave', () => { xT(0); yT(0); });
  };
  $$('.magnetic').forEach(magnet);
} else cursor.remove();

/* ---------- YARDIMCI: harf bölme ---------- */
function splitChars(el) {
  const words = el.textContent.split(' ');
  el.innerHTML = words.map(w => `<span style="display:inline-block;white-space:nowrap">${[...w].map(c => `<span class="char">${c}</span>`).join('')}</span>`).join(' ');
  return $$('.char', el);
}

/* ---------- SAYAÇLAR ---------- */
const bayiIller = new Set(window.RUUT_BAYI.map(b => b.il)).size;
const COUNTS = { bayiIl: bayiIller, bayi: window.RUUT_BAYI.length, servis: window.RUUT_SERVIS.length };
$$('[data-count]').forEach(el => {
  const to = COUNTS[el.dataset.count]; el.textContent = to;
  if (RM) return;
  const o = { v: 0 };
  ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.v) }) });
});

/* ---------- ÖN YÜKLEYİCİ + HERO ---------- */
const heroChars = $$('#heroTitle .split').flatMap(splitChars);
function intro() {
  document.body.classList.remove('is-loading');
  lenis?.start();
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('#loader', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' })
    .from('#heroImg', { scale: 1.5, duration: 2.2, ease: 'expo.out' }, '-=.75')
    .from(heroChars, { yPercent: 120, rotate: 8, opacity: 0, stagger: .025, duration: 1.2 }, '-=1.9')
    .from('.hero__eyebrow, .hero__lede, .hero__btns > *', { y: 30, opacity: 0, stagger: .08, duration: 1 }, '-=1')
    .to('#pclipRect', { attr: { width: 1600 }, duration: 2.4, ease: 'power2.inOut' }, '-=1.2')
    .to('#profileRider', { opacity: 1, duration: .3 }, '<')
    .add(rideProfile, '<');
  tl.add(() => $('#loader').remove());
  tl.add(openDeep, 1.3);
}
// sürücü noktası profil eğrisinde ilerler
function rideProfile() {
  const path = $('#profileLine'), dot = $('#profileRider'), svg = path.ownerSVGElement, L = path.getTotalLength();
  const st = { p: 0 };
  const place = () => {
    const pt = path.getPointAtLength(L * st.p), r = svg.getBoundingClientRect();
    gsap.set(dot, { x: pt.x / 1600 * r.width, y: pt.y / 160 * r.height });
  };
  gsap.to(st, { p: 1, duration: 2.4, ease: 'power2.inOut', onUpdate: place, onComplete: () => {
    gsap.to(st, { p: 0, duration: 14, ease: 'none', repeat: -1, yoyo: true, onUpdate: place });
  }});
  addEventListener('resize', place);
}
if (RM) { $('#loader').remove(); document.body.classList.remove('is-loading'); gsap.set('#pclipRect', { attr: { width: 1600 } }); }
else {
  const num = $('#loaderNum'), fill = $('.loader__fill'), o = { v: 0 };
  const ready = Promise.all([document.fonts.ready, new Promise(r => { const im = $('#heroImg'); im.complete ? r() : (im.onload = im.onerror = r); })]);
  gsap.to(o, { v: 2100, duration: 1.8, ease: 'power2.inOut', onUpdate: () => { num.textContent = Math.round(o.v).toLocaleString('tr-TR'); fill.style.height = (o.v / 21) + '%'; },
    onComplete: () => ready.then(intro) });
  // hero paralaks
  gsap.to('#heroImg', { yPercent: 14, scale: 1.02, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__inner', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: '30% top', end: 'bottom top', scrub: true } });
}

/* ---------- KAYAN BANT (hıza duyarlı) ---------- */
if (!RM) {
  const mq = gsap.to('#marquee', { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });
  let skew = gsap.quickTo('#marquee', 'skewX', { duration: .4, ease: 'power3' });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => {
    const v = s.getVelocity();
    mq.timeScale(gsap.utils.clamp(-6, 6, 1 + v / 300) || 1);
    skew(gsap.utils.clamp(-12, 12, v / -120));
  }});
}

/* ---------- KM SAYACI ---------- */
const odo = $('#odo'), odoProg = $('#odoProg'), odoSpeed = $('#odoSpeed');
if (!RM) {
  let sp = 0;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => {
    odoProg.style.strokeDashoffset = 163.4 * (1 - s.progress);
    odo.classList.toggle('is-on', s.scroll() > innerHeight * .8);
  }});
  gsap.ticker.add(() => {
    const v = Math.abs(lenis ? lenis.velocity : 0);
    sp += (Math.min(v * 1.6, 68) - sp) * .08;
    odoSpeed.textContent = Math.round(sp);
  });
}

/* ---------- SERİLER ---------- */
const SERIES = [
  { cat: 'dag', title: 'Dağ', pick: 'dag-passion-29-20v-hd', txt: 'Patikada çevik, inişte kontrollü. Shimano MT200 hidrolik disk ve kilitli maşa seçenekleriyle.' },
  { cat: 'sehir', title: 'Şehir', pick: 'sehir-legent-3-0-28-24v-hd', txt: '28″ jant, amortisörlü maşa, dik sürüş pozisyonu. İşe, okula, sahile.' },
  { cat: 'katlanir', title: 'Katlanır', pick: null, txt: 'Katla, bagaja koy, toplu taşımaya bin. 20″ jant, 7 vites, bagajlıkla birlikte.' },
  { cat: 'cocuk', title: 'Çocuk', pick: null, txt: '16″ ve 20″ jant; yan teker, sele ve renk seçenekleriyle ilk bisiklete hazır.' }
];
const track = $('#seriesTrack');
track.innerHTML = SERIES.map((s, i) => {
  const ms = MODELS.filter(m => m.cat === s.cat);
  const pick = byId[s.pick] || ms.slice().sort((a, b) => b.price - a.price)[0];
  const sizes = [...new Set(ms.map(m => m.inch))].sort((a, b) => a - b);
  const fams = [...new Set(ms.map(m => m.family))];
  const colors = ms.reduce((n, m) => n + m.colors.length, 0);
  return `<article class="scard" data-cat="${s.cat}" data-cursor="Modeller">
    <span class="scard__num">0${i + 1}</span>
    <div class="scard__body">
      <h3>${s.title}</h3>
      <p>${s.txt}</p>
      <div class="scard__meta">
        <div><b>${ms.length}</b><span>model</span></div>
        <div><b>${colors}</b><span>renk seçeneği</span></div>
        <div><b>${sizes.length > 1 ? inchTxt(sizes[0]) + '–' + inchTxt(sizes.at(-1)) : inchTxt(sizes[0])}</b><span>jant</span></div>
        <div><b>${fmt(Math.min(...ms.map(m => m.price)))}</b><span>'den başlayan</span></div>
      </div>
      <div class="scard__models">${fams.map(f => `<span>${f}</span>`).join('')}</div>
    </div>
    <div class="scard__media"><img src="${pick.colors[0].imgs[0]}" alt="Ruut ${pick.name}" loading="lazy"></div>
    <span class="scard__go">↗</span>
  </article>`;
}).join('') + `<article class="scard scard--end" data-cat="hepsi" data-cursor="Hepsi"><div class="scard__body" style="align-items:center"><h3>Hepsini<br>gör</h3><p style="color:rgba(13,15,12,.7)">${MODELS.length} model · ${MODELS.reduce((n, m) => n + m.colors.length, 0)} renk</p></div><span class="scard__go">↗</span></article>`;
$$('.scard', track).forEach(c => c.addEventListener('click', () => { setCat(c.dataset.cat); scrollTo('#modeller'); }));

const mm = gsap.matchMedia();
mm.add({ desk: '(min-width: 761px)', mob: '(max-width: 760px)', rm: '(prefers-reduced-motion: reduce)' }, ctx => {
  const { desk, rm } = ctx.conditions;
  const sec = $('#seriler');
  if (desk && !rm) {
    sec.classList.remove('is-native');
    const dist = () => track.scrollWidth - innerWidth;
    const tw = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: sec, pin: '.series__pin', scrub: 1, start: 'top top', end: () => '+=' + dist(), invalidateOnRefresh: true,
      onUpdate: s => gsap.set('#seriesBar', { width: s.progress * 100 + '%' }) } });
    $$('.scard__media img', track).forEach(img => {
      gsap.fromTo(img, { xPercent: 40, rotate: 6 }, { xPercent: -12, rotate: -2, ease: 'none', scrollTrigger: { trigger: img.closest('.scard'), containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
    });
    $$('.scard__num', track).forEach(n => gsap.fromTo(n, { x: 120 }, { x: -60, ease: 'none', scrollTrigger: { trigger: n.closest('.scard'), containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } }));
  } else {
    sec.classList.add('is-native');
    gsap.set(track, { x: 0 });
  }
});

/* ---------- ANATOMİ ---------- */
const spokes = (g, cx, cy, r1, r2, n) => {
  let h = '';
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = a + (i % 2 ? .35 : -.35); h += `<line x1="${cx + Math.cos(b) * r1}" y1="${cy + Math.sin(b) * r1}" x2="${cx + Math.cos(a) * r2}" y2="${cy + Math.sin(a) * r2}"/>`; }
  g.innerHTML = h;
};
spokes($('#spokesR'), 250, 430, 12, 134, 32);
spokes($('#spokesF'), 770, 430, 12, 134, 32);
const steps = $$('#anaSteps li'), cos = $$('#callouts .co'), gearNum = $('#gearNum');
const setStep = i => { steps.forEach((s, k) => { s.classList.toggle('is-on', k <= i); s.classList.toggle('is-cur', k === i); }); gearNum.textContent = '0' + (i + 1); };
if (RM) { setStep(4); }
else {
  const lines = $$('#bikeSvg .ln, #bikeSvg .co path');
  lines.forEach(el => { const L = el.getTotalLength ? el.getTotalLength() : 1000; el.style.strokeDasharray = L; el.style.strokeDashoffset = L; el.dataset.l = L; });
  const isMob = matchMedia('(max-width: 900px)').matches;
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#anatomi', pin: '.anatomy__pin', scrub: 1, start: 'top top', end: isMob ? '+=160%' : '+=230%' } });
  tl.to('#bikeSvg .bike__wheel .ln', { strokeDashoffset: 0, duration: 1.2, stagger: .05, ease: 'none' }, 0)
    .to('#bikeSvg > .ln', { strokeDashoffset: 0, duration: 1.4, stagger: .06, ease: 'none' }, .3)
    .from('.spokes line', { opacity: 0, stagger: .004, duration: .4 }, .6)
    .to('#wheelR', { rotate: 720, svgOrigin: '250 430', duration: 6, ease: 'none' }, 0)
    .to('#wheelF', { rotate: 720, svgOrigin: '770 430', duration: 6, ease: 'none' }, 0);
  cos.forEach((c, i) => {
    const at = 1.6 + i * .8;
    tl.to(c, { opacity: 1, duration: .15 }, at)
      .to($('path', c), { strokeDashoffset: 0, duration: .5 }, at)
      .from($('text', c), { opacity: 0, x: -10, duration: .3 }, at + .3)
      .from($('circle', c), { scale: 0, transformOrigin: 'center', transformBox: 'fill-box', duration: .3, ease: 'back.out(3)' }, at)
      .call(() => setStep(i), null, at)
      .call(() => setStep(Math.max(0, i - 1)), null, at - .01);
  });
  tl.to({}, { duration: .6 });
  setStep(0);
}

/* ---------- BİSİKLET BULUCU ---------- */
const fBoy = $('#fBoy'), fButce = $('#fButce'), fUse = $('#fUse'), fFren = $('#fFren');
const results = $('#finderResults'), why = $('#finderWhy'), gInch = $('#gInch');
spokes($('#gSpokes'), 150, 150, 9, 106, 28);
let useV = 'dag', frenV = 'hepsi', curInch = 27.5;
const chipGroup = (el, cb) => el.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; $$('.chip', el).forEach(c => c.classList.toggle('is-on', c === b)); cb(b.dataset.v); });
chipGroup(fUse, v => { useV = v; runFinder(); });
chipGroup(fFren, v => { frenV = v; runFinder(); });
const paintRange = r => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%');
let finderTouched = false; fBoy.addEventListener('input', () => { finderTouched = true; }, { once: true });
[fBoy, fButce].forEach(r => { paintRange(r); r.addEventListener('input', () => { paintRange(r); runFinder(); }); });

function sizeFor(boy, use) {
  if (use === 'katlanir' && boy >= 140) return { main: 20, ok: [20], note: 'Katlanır seride tek boy 20″ jant var; 140 cm üstü herkese uygun.' };
  if (boy < 115) return { main: 16, ok: [16], note: 'Bu boyda 16″ jant, yere rahat basmak ve güvenle öğrenmek için ideal.' };
  if (boy < 130) return { main: 20, ok: [20, 16], note: '20″ jant: büyüyen çocuk için hem çevik hem güvenli.' };
  if (boy < 145) return { main: 24, ok: [24, 20], note: '24″ jant, gençlik dönemi için vitesli ve hafif bir geçiş.' };
  if (boy < 158) return { main: 26, ok: [26, 24, 27.5], note: '26″ jant: kısa boylu yetişkinler ve gençler için dengeli.' };
  if (use === 'sehir') return { main: 28, ok: [28], note: 'Şehirde 28″ jant asfaltta hızlı ve rahat yuvarlanır.' };
  if (boy < 172) return { main: 27.5, ok: [27.5, 26, 29, 28], note: '27,5″ jant: arazide çeviklik ile yuvarlanma arasındaki tatlı nokta.' };
  return { main: 29, ok: [29, 27.5, 28], note: '29″ jant: uzun boyda engelleri yutar, uzun yolda yorulmaz.' };
}
function runFinder() {
  const boy = +fBoy.value, budget = +fButce.value;
  $('#fBoyOut').textContent = boy; $('#fButceOut').textContent = budget.toLocaleString('tr-TR');
  const sz = sizeFor(boy, useV);
  if (sz.main !== curInch) {
    const o = { v: curInch }; curInch = sz.main;
    gsap.to(o, { v: sz.main, duration: .8, ease: 'power3.out', onUpdate: () => gInch.textContent = String(Math.round(o.v * 2) / 2).replace('.', ',') });
    gsap.to('#gaugeWheel', { scale: .55 + (sz.main - 16) / 13 * .45, svgOrigin: '150 150', duration: .9, ease: 'elastic.out(1,.55)' });
    gsap.to('#gaugeWheel', { rotate: '+=200', svgOrigin: '150 150', duration: 1.1, ease: 'power3.out' });
  }
  why.innerHTML = `${boy} cm boy için <b>${inchTxt(sz.main)}</b> öneriyoruz. ${sz.note}`;
  const kid = boy < 145;
  let list = MODELS.map(m => {
    let s = 0;
    if (m.inch === sz.main) s += 3; else if (sz.ok.includes(m.inch)) s += 1.5; else return null;
    if (useV === 'hepsi' || m.cat === useV || (kid && m.cat === 'cocuk') || (useV === 'sehir' && kid)) s += 2;
    if (!kid && m.cat === 'cocuk') return null;
    if (frenV === 'disk' && m.brake === 'V') return null;
    if (m.price > budget) s -= 3;
    s += Math.min(m.price / budget, 1) * .5; // bütçeye yakın olan biraz öne
    return { m, s };
  }).filter(Boolean).sort((a, b) => b.s - a.s);
  const inBudget = list.filter(x => x.m.price <= budget);
  const show = (inBudget.length ? inBudget : list).slice(0, 6);
  const state = Flip.getState($$('.rcard', results));
  const keep = Object.fromEntries($$('.rcard', results).map(el => [el.dataset.id, el]));
  results.innerHTML = '';
  if (!show.length) { results.innerHTML = `<div class="rempty">Bu kriterlerde model çıkmadı. Bütçeyi biraz artırmayı ya da fren tercihini "fark etmez" yapmayı dene.</div>`; return; }
  show.forEach(({ m, s }) => {
    const el = keep[m.id] || Object.assign(document.createElement('div'), { className: 'rcard' });
    el.dataset.id = m.id; el.dataset.cursor = 'İncele'; el.dataset.flipId = m.id;
    const pct = Math.max(40, Math.min(99, Math.round(s / 5.5 * 100)));
    el.innerHTML = `<span class="match">%${pct} uyum</span><img src="${m.colors[0].imgs[0]}" alt="Ruut ${esc(m.name)}" loading="lazy"><b>${esc(m.family)} ${inchTxt(m.inch)}</b><span>${m.speed ? m.speed + ' vites · ' : ''}${m.brake === 'HD' ? 'Hidrolik disk' : m.brake === 'MD' ? 'Mekanik disk' : 'V-fren'} · ${fmt(m.price)}${m.price > budget ? ' (bütçe üstü)' : ''}</span>`;
    results.appendChild(el);
  });
  if (!RM) Flip.from(state, { targets: $$('.rcard', results), duration: .6, ease: 'power3.inOut', stagger: .03, absolute: false,
    onEnter: els => gsap.fromTo(els, { opacity: 0, y: 30, scale: .92 }, { opacity: 1, y: 0, scale: 1, duration: .5, stagger: .04 }) });
}
results.addEventListener('click', e => { const c = e.target.closest('.rcard'); if (c) openSheet(c.dataset.id); });
gsap.set('#gaugeWheel', { svgOrigin: '150 150' });
if (!RM) gsap.to('#gaugeWheel', { rotate: '+=360', svgOrigin: '150 150', duration: 16, ease: 'none', repeat: -1 });
runFinder();

/* ---------- KATALOG ---------- */
const grid = $('#grid'), cCount = $('#cCount'), cSize = $('#cSize');
let fCat = 'hepsi', fSize = 'hepsi', fSort = 'onerilen', fQ = '';
const sizes = [...new Set(MODELS.map(m => m.inch))].sort((a, b) => a - b);
cSize.innerHTML = `<button class="chip is-on" data-v="hepsi">Tüm jantlar</button>` + sizes.map(s => `<button class="chip" data-v="${s}">${inchTxt(s)}</button>`).join('');
chipGroup($('#cCat'), v => { fCat = v; renderGrid(); });
chipGroup(cSize, v => { fSize = v; renderGrid(); });
$('#cSort').addEventListener('change', e => { fSort = e.target.value; renderGrid(); });
$('#cSearch').addEventListener('input', e => { fQ = e.target.value.trim().toLocaleLowerCase('tr'); renderGrid(); });
function setCat(v) { fCat = v; $$('#cCat .chip').forEach(c => c.classList.toggle('is-on', c.dataset.v === v)); renderGrid(); }

const cardEls = {};
MODELS.forEach(m => {
  const el = document.createElement('article');
  el.className = 'card'; el.dataset.id = m.id; el.dataset.flipId = m.id; el.dataset.cursor = 'İncele';
  const tags = [`<span class="tag">${CAT[m.cat]}</span>`];
  if (m.brake === 'HD') tags.push('<span class="tag tag--lime">Hidrolik disk</span>');
  else if (m.brake === 'MD') tags.push('<span class="tag">Mekanik disk</span>');
  el.innerHTML = `<div class="card__media"><div class="card__tags">${tags.join('')}</div>
      <button class="card__cmp" aria-label="Karşılaştırmaya ekle" data-cursor="Kıyasla">+</button>
      <img src="${m.colors[0].imgs[0]}" alt="Ruut ${esc(m.name)} ${esc(m.colors[0].name)}" loading="lazy"></div>
    <div class="card__body">
      <div class="card__row"><h3 class="card__name">${esc(m.family)}</h3><span class="card__price">${fmt(m.price)}</span></div>
      <div class="card__row"><span class="card__spec">${inchTxt(m.inch)}${m.speed && m.cat !== 'cocuk' ? ' · ' + m.speed + ' vites' : ''}${m.extra && /HD|MD/.test(m.extra) ? '' : ''}</span>
        <div class="sw">${m.colors.map((c, i) => `<button class="${i ? '' : 'is-on'}" data-c="${i}" aria-label="${esc(c.name)}" title="${esc(c.name)}">${bgSw(c.sw)}</button>`).join('')}</div></div>
    </div>`;
  // renk değiştir: çapraz geçiş
  $('.sw', el).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    $$('.sw button', el).forEach(x => x.classList.toggle('is-on', x === b));
    const media = $('.card__media', el), old = $('img:not(.is-out)', media), c = m.colors[+b.dataset.c];
    const nw = Object.assign(document.createElement('img'), { src: c.imgs[0], alt: `Ruut ${m.name} ${c.name}` });
    nw.classList.add('is-out'); nw.style.transform = 'translateX(14%)'; media.appendChild(nw);
    requestAnimationFrame(() => { nw.classList.remove('is-out'); nw.style.transform = ''; old.classList.add('is-out'); setTimeout(() => old.remove(), 700); });
    el.dataset.color = b.dataset.c;
  });
  $('.card__cmp', el).addEventListener('click', e => { e.stopPropagation(); toggleCmp(m.id); });
  el.addEventListener('click', () => openSheet(m.id, +(el.dataset.color || 0)));
  if (FINE && !RM) {
    const rx = gsap.quickTo(el, 'rotateX', { duration: .5 }), ry = gsap.quickTo(el, 'rotateY', { duration: .5 });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); ry((e.clientX - r.left) / r.width * 8 - 4); rx(-((e.clientY - r.top) / r.height * 8 - 4)); });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
    gsap.set(el, { transformPerspective: 900 });
  }
  cardEls[m.id] = el;
});
function renderGrid(first) {
  let list = MODELS.filter(m => (fCat === 'hepsi' || m.cat === fCat) && (fSize === 'hepsi' || m.inch === +fSize) && (!fQ || (m.name + ' ' + CAT[m.cat]).toLocaleLowerCase('tr').includes(fQ)));
  if (fSort === 'artan') list.sort((a, b) => a.price - b.price);
  else if (fSort === 'azalan') list.sort((a, b) => b.price - a.price);
  else if (fSort === 'jant') list.sort((a, b) => a.inch - b.inch || a.price - b.price);
  else list.sort((a, b) => a.order - b.order);
  const state = first ? null : Flip.getState($$('.card', grid));
  const before = new Set($$('.card', grid).map(c => c.dataset.id));
  grid.innerHTML = '';
  list.forEach(m => grid.appendChild(cardEls[m.id]));
  cCount.textContent = `${list.length} model gösteriliyor` + (fCat !== 'hepsi' ? ` · ${CAT[fCat]}` : '') + (fSize !== 'hepsi' ? ` · ${inchTxt(+fSize)}` : '');
  if (!list.length) grid.innerHTML = '<div class="rempty">Aramana uyan model yok.</div>';
  if (state && !RM) Flip.from(state, { targets: $$('.card', grid), duration: .7, ease: 'power3.inOut', stagger: .015,
    onEnter: els => gsap.fromTo(els.filter(e => !before.has(e.dataset.id)), { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .5 }) });
  ScrollTrigger.refresh();
}
renderGrid(true);
if (!RM) ScrollTrigger.batch('#grid .card', { start: 'top 92%', once: true, onEnter: b => gsap.from(b, { y: 70, opacity: 0, rotate: 1.5, stagger: .07, duration: 1, ease: 'expo.out' }) });

/* ---------- DETAY PANELİ ---------- */
const sheet = $('#sheet'), sImg = $('#sheetImg'), sThumbs = $('#sheetThumbs'), sBody = $('#sheetBody');
let sheetM = null, sheetC = 0;
function paintSheetImg(src) {
  const old = $('img', sImg), im = Object.assign(document.createElement('img'), { src, alt: `Ruut ${sheetM.name}` });
  sImg.appendChild(im);
  gsap.fromTo(im, { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: .7, ease: 'expo.out' });
  if (old) gsap.to(old, { opacity: 0, x: -60, duration: .5, onComplete: () => old.remove() });
}
function sheetColor(i) {
  sheetC = i; const c = sheetM.colors[i];
  paintSheetImg(c.imgs[0]);
  sThumbs.innerHTML = c.imgs.length > 1 ? c.imgs.map((s, k) => `<button class="${k ? '' : 'is-on'}" data-s="${s}"><img src="${s}" alt=""></button>`).join('') : '';
  $$('.sheet__colors button', sBody).forEach((b, k) => b.classList.toggle('is-on', k === i));
  const wa = $('#sheetWa', sBody); if (wa) wa.href = waLink(`Merhaba, Ruut ${sheetM.name} (${c.name}) için en yakın bayiden sipariş talebi oluşturmak istiyorum. Şehrim: `);
}
sThumbs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', sThumbs).forEach(x => x.classList.toggle('is-on', x === b)); paintSheetImg(b.dataset.s); });
const waLink = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
function openSheet(id, ci = 0) {
  const m = byId[id]; if (!m) return; sheetM = m;
  sImg.innerHTML = '';
  sBody.innerHTML = `
    <p class="eyebrow mono" style="color:var(--muted-d)">${CAT[m.cat]} · ${inchTxt(m.inch)}${m.speed && m.cat !== 'cocuk' ? ' · ' + m.speed + ' vites' : ''}</p>
    <h3 id="sheetTitle">${esc(m.name.replace(/''/g, '″'))}</h3>
    <div class="sheet__price"><b>${fmt(m.price)}</b><span>KDV dahil tavsiye edilen perakende satış fiyatı${m.stok ? ' · Stokta' : ''}</span></div>
    <div class="sheet__colors">${m.colors.map((c, i) => `<button data-c="${i}"><i>${c.sw.map(x => `<s style="background:${x}"></s>`).join('')}</i>${esc(c.name)}</button>`).join('')}</div>
    <div class="sheet__acts">
      <a class="btn btn--lime" id="sheetWa" target="_blank" rel="noopener"><span>Bayiden sipariş talebi</span><i>→</i></a>
      <button class="btn btn--ghost" id="sheetCmp"><span>${cmp.includes(m.id) ? 'Karşılaştırmadan çıkar' : 'Karşılaştırmaya ekle'}</span></button>
    </div>
    ${fitHtml(m)}
    <dl class="specs">${m.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <a href="#bayiler" class="btn btn--ghost" id="sheetNear"><span>Bu bisikleti nerede görebilirim?</span><i>→</i></a>
    <button class="sheet__share" id="sheetShare">↗ Bu modeli paylaş</button>`;
  $('.sheet__colors', sBody).addEventListener('click', e => { const b = e.target.closest('button'); if (b) sheetColor(+b.dataset.c); });
  $('#sheetCmp', sBody).addEventListener('click', e => { toggleCmp(m.id); e.currentTarget.firstElementChild.textContent = cmp.includes(m.id) ? 'Karşılaştırmadan çıkar' : 'Karşılaştırmaya ekle'; });
  $('#sheetNear', sBody).addEventListener('click', e => { e.preventDefault(); closeSheets(); scrollTo('#bayiler'); });
  $('#sheetShare', sBody).addEventListener('click', async () => {
    const url = location.href.split('#')[0] + '#model/' + m.id, title = 'Ruut ' + m.name.replace(/''/g, '″');
    try { if (navigator.share) { await navigator.share({ title, url }); return; } await navigator.clipboard.writeText(url); toast('Bağlantı kopyalandı'); }
    catch (err) { if (err?.name !== 'AbortError') toast('Bağlantı: ' + url); }
  });
  $('#sheetFitGo', sBody)?.addEventListener('click', e => { e.preventDefault(); closeSheets(); scrollTo('#bulucu'); });
  history.replaceState(null, '', '#model/' + m.id);
  sheetColor(ci);
  openLayer(sheet);
  if (!RM) gsap.from($$('#sheetBody > *'), { y: 26, opacity: 0, stagger: .05, duration: .7, ease: 'expo.out', delay: .2 });
}
let lastFocus = null;
function openLayer(el) { lastFocus = document.activeElement; el.classList.add('is-open'); el.setAttribute('aria-hidden', 'false'); lenis?.stop(); document.body.style.overflow = 'hidden'; setTimeout(() => $('.sheet__x', el)?.focus(), 50); }
function fitHtml(m) {
  const boy = +fBoy.value; if (!finderTouched) return `<p class="sheet__fit is-no"><i>?</i><span>Sana uygun mu? <a href="#bulucu" id="sheetFitGo">Boyunu bulucuya gir</a>, söyleyelim.</span></p>`;
  const sz = sizeFor(boy, m.cat === 'katlanir' ? 'katlanir' : m.cat === 'sehir' ? 'sehir' : 'dag');
  const kid = boy < 145, ok = (m.inch === sz.main || sz.ok.includes(m.inch)) && !(m.cat === 'cocuk' && !kid);
  return ok ? `<p class="sheet__fit"><i>✓</i><span><b>${boy} cm</b> boyuna uygun. ${m.inch === sz.main ? 'Tam önerdiğimiz jant boyu.' : 'Önerdiğimiz ' + inchTxt(sz.main) + ' boyuna yakın.'}</span></p>`
    : `<p class="sheet__fit is-no"><i>!</i><span><b>${boy} cm</b> için ${inchTxt(sz.main)} jant öneriyoruz; bu model ${inchTxt(m.inch)}. <a href="#bulucu" id="sheetFitGo">Uygun modelleri gör</a></span></p>`;
}
function closeSheets() { if ($('#sheet.is-open') && /^#model\//.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); $$('.sheet.is-open').forEach(s => { s.classList.remove('is-open'); s.setAttribute('aria-hidden', 'true'); }); lenis?.start(); document.body.style.overflow = ''; lastFocus?.focus?.(); }
$$('[data-close]').forEach(b => b.addEventListener('click', closeSheets));
addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheets(); closeMenu(); } });

/* ---------- KARŞILAŞTIRMA ---------- */
let cmp = [];
const tray = $('#tray'), trayItems = $('#trayItems');
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('is-on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('is-on'), 2400); }
function toggleCmp(id) {
  if (cmp.includes(id)) cmp = cmp.filter(x => x !== id);
  else { if (cmp.length >= 3) { toast('En fazla 3 model karşılaştırabilirsin'); return; } cmp.push(id); }
  $$('.card__cmp').forEach(b => { const on = cmp.includes(b.closest('.card').dataset.id); b.classList.toggle('is-on', on); b.textContent = on ? '✓' : '+'; });
  trayItems.innerHTML = cmp.map(i => `<span><img src="${byId[i].colors[0].imgs[0]}" alt="${esc(byId[i].name)}"></span>`).join('');
  tray.classList.toggle('is-on', cmp.length > 0);
  $('#trayGo').disabled = cmp.length < 2; $('#trayGo').style.opacity = cmp.length < 2 ? .5 : 1;
}
$('#trayClear').addEventListener('click', () => { [...cmp].forEach(toggleCmp); });
$('#trayGo').addEventListener('click', () => {
  if (cmp.length < 2) return;
  const ms = cmp.map(i => byId[i]);
  const keys = [...new Set(ms.flatMap(m => m.specs.map(s => s[0])))];
  const row = (label, vals) => `<tr class="${new Set(vals).size > 1 ? 'diff' : ''}"><th>${esc(label)}</th>${vals.map(v => `<td>${esc(v || '—')}</td>`).join('')}</tr>`;
  $('#cmpBody').innerHTML = `<h3>Karşılaştır</h3><p class="mono" style="font-size:12px;color:var(--muted-d);margin:-16px 0 20px">Farklı olan satırlar vurgulandı.</p><div class="cmp__wrap"><table>
    <thead><tr><td></td>${ms.map(m => `<td><img src="${m.colors[0].imgs[0]}" alt=""><b>${esc(m.name.replace(/''/g, '″'))}</b></td>`).join('')}</tr></thead><tbody>
    ${row('Fiyat', ms.map(m => fmt(m.price)))}${row('Seri', ms.map(m => CAT[m.cat]))}${row('Jant', ms.map(m => inchTxt(m.inch)))}${row('Renk', ms.map(m => m.colors.map(c => c.name).join(', ')))}
    ${keys.map(k => row(k, ms.map(m => m.S[k] || (m.specs.find(s => s[0] === k) || [])[1]))).join('')}</tbody></table></div>`;
  openLayer($('#compare'));
});

/* ---------- HİKAYE ---------- */
const frames = $$('.story__f'), dots = $$('#storyDots i');
if (!RM) {
  frames.forEach((f, i) => { if (i) gsap.set(f, { clipPath: 'inset(100% 0% 0% 0%)' }); });
  const caps = frames.map(f => splitChars($('figcaption b', f)));
  gsap.from(caps[0], { yPercent: 100, opacity: 0, stagger: .015, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '#hikaye', start: 'top 55%' } });
  const st = gsap.timeline({ scrollTrigger: { trigger: '#hikaye', pin: '.story__pin', scrub: 1, start: 'top top', end: '+=' + (frames.length * 90) + '%' } });
  frames.forEach((f, i) => {
    const t = i;
    st.fromTo($('img', f), { scale: 1.25 }, { scale: 1.02, duration: 1, ease: 'none' }, i ? t - .6 : 0);
    st.to(dots[i], { '--p': 1, duration: i ? .9 : .9, ease: 'none' }, i ? t - .2 : 0);
    if (i) {
      st.to(f, { clipPath: 'inset(0% 0% 0% 0%)', duration: .6, ease: 'power2.inOut' }, t - .6)
        .from(caps[i], { yPercent: 100, opacity: 0, stagger: .01, duration: .4 }, t - .25)
        .to($('figcaption', frames[i - 1]), { y: -60, opacity: 0, duration: .4 }, t - .6);
    }
  });
}

/* ---------- HARİTA + BAYİLER ---------- */
const M = window.RUUT_MAP, mapSvg = $('#mapSvg'), tip = $('#mapTip'), dList = $('#dList');
mapSvg.innerHTML = `<g id="provs">${M.provinces.map(d => `<path class="prov" d="${d}"/>`).join('')}</g><path class="outline" d="${M.outline}"/><g id="pins"></g>`;
let dMode = 'bayi', dQ = '';
const DATA = { bayi: window.RUUT_BAYI.map((d, i) => ({ ...d, id: 'b' + i })), servis: window.RUUT_SERVIS.map((d, i) => ({ ...d, id: 's' + i })) };
// aynı noktaya düşenleri hafif dağıt
Object.values(DATA).forEach(arr => {
  const g = {}; arr.forEach(d => { const k = d.xy.join(); (g[k] = g[k] || []).push(d); });
  Object.values(g).forEach(list => list.forEach((d, i) => { d.p = list.length > 1 ? [d.xy[0] + Math.cos(i / list.length * 6.283) * 7, d.xy[1] + Math.sin(i / list.length * 6.283) * 7] : d.xy; }));
});
const pinsG = $('#pins');
function renderPins(animate) {
  pinsG.innerHTML = DATA[dMode].map(d => `<g class="pin ${dMode === 'servis' ? 'is-servis' : ''}" data-id="${d.id}" transform="translate(${d.p[0]},${d.p[1]})" tabindex="0" role="button" aria-label="${esc(d.ad)}, ${esc(d.il)}"><circle class="p-ring" r="6" style="animation-delay:${(Math.random() * 2.4).toFixed(2)}s"/><circle class="p-core" r="6"/></g>`).join('');
  if (animate && !RM) gsap.from($$('.p-core', pinsG), { attr: { r: 0 }, duration: .8, ease: 'back.out(3)', stagger: { each: .025, from: 'start' } });
  renderList();
}
function renderList() {
  const list = DATA[dMode].filter(d => !dQ || (d.il + ' ' + d.ilce + ' ' + d.ad).toLocaleLowerCase('tr').includes(dQ)).sort((a, b) => a.il.localeCompare(b.il, 'tr'));
  dList.innerHTML = list.length ? list.map(d => {
    const tel = d.tel[1] || d.tel[0];
    return `<div class="ditem" data-id="${d.id}"><div class="ditem__top"><span>${esc(d.il)}</span><em>${esc(d.ilce)}</em></div><b>${esc(d.ad)}</b><p>${esc(d.adres)}</p>
    <div class="ditem__acts">${d.tel.map(t => `<a href="tel:${t.replace(/\s/g, '')}">${esc(t)}</a>`).join('')}<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.ad + ' ' + d.adres + ' ' + d.ilce + ' ' + d.il)}" target="_blank" rel="noopener">Yol tarifi ↗</a>${d.dist != null ? `<a>${Math.round(d.dist)} km</a>` : ''}</div></div>`;
  }).join('') : '<p class="mono" style="color:var(--muted);font-size:13px;padding:10px">Sonuç yok.</p>';
}
function hot(id, scrollList) {
  $$('.pin', pinsG).forEach(p => p.classList.toggle('is-hot', p.dataset.id === id));
  $$('.ditem', dList).forEach(p => p.classList.toggle('is-hot', p.dataset.id === id));
  const p = $(`.pin[data-id="${id}"]`, pinsG); if (p) { pinsG.appendChild(p); showTip(p); }
  if (scrollList) { const it = $(`.ditem[data-id="${id}"]`, dList); if (it) dList.scrollTo({ top: it.offsetTop - dList.offsetTop - 8, behavior: 'smooth' }); }
}
function showTip(p) {
  const d = DATA[dMode].find(x => x.id === p.dataset.id), r = p.getBoundingClientRect(), mr = $('#map').getBoundingClientRect();
  tip.innerHTML = `<b>${esc(d.ad)}</b>${esc(d.ilce)}, ${esc(d.il)}`;
  tip.style.left = (r.left + r.width / 2 - mr.left) + 'px'; tip.style.top = (r.top - mr.top) + 'px';
  tip.classList.add('is-on');
}
pinsG.addEventListener('pointerover', e => { const p = e.target.closest('.pin'); if (p) hot(p.dataset.id, false); });
pinsG.addEventListener('click', e => { const p = e.target.closest('.pin'); if (p) hot(p.dataset.id, true); });
mapSvg.addEventListener('pointerleave', () => tip.classList.remove('is-on'));
dList.addEventListener('pointerover', e => { const it = e.target.closest('.ditem'); if (it) hot(it.dataset.id, false); });
$('#dSearch').addEventListener('input', e => { dQ = e.target.value.trim().toLocaleLowerCase('tr'); renderList(); });
$('#dMode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#dMode button').forEach(x => x.classList.toggle('is-on', x === b)); dMode = b.dataset.v; renderPins(true); });
lenis && dList.setAttribute('data-lenis-prevent', '');
const hav = (a, b) => { const R = 6371, t = x => x * Math.PI / 180, dLa = t(b[1] - a[1]), dLo = t(b[0] - a[0]); const h = Math.sin(dLa / 2) ** 2 + Math.cos(t(a[1])) * Math.cos(t(b[1])) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
$('#dNear').addEventListener('click', () => {
  if (!navigator.geolocation) return toast('Tarayıcın konum desteklemiyor');
  toast('Konumun alınıyor…');
  navigator.geolocation.getCurrentPosition(pos => {
    const me = [pos.coords.longitude, pos.coords.latitude];
    Object.values(DATA).forEach(arr => arr.forEach(d => d.dist = hav(me, d.ll)));
    const list = [...DATA[dMode]].sort((a, b) => a.dist - b.dist), best = list[0];
    dQ = ''; $('#dSearch').value = '';
    renderListSorted(list);
    hot(best.id, true);
    toast(`En yakın: ${best.ad} · ${Math.round(best.dist)} km`);
  }, () => toast('Konum izni verilmedi; listeden şehrini arayabilirsin'), { timeout: 8000 });
});
function renderListSorted(list) { // mesafeye göre sıralı liste
  dList.innerHTML = list.map(d => `<div class="ditem" data-id="${d.id}"><div class="ditem__top"><span>${esc(d.il)}</span><em>${Math.round(d.dist)} km</em></div><b>${esc(d.ad)}</b><p>${esc(d.adres)}</p><div class="ditem__acts">${d.tel.map(t => `<a href="tel:${t.replace(/\s/g, '')}">${esc(t)}</a>`).join('')}<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.ad + ' ' + d.adres + ' ' + d.ilce + ' ' + d.il)}" target="_blank" rel="noopener">Yol tarifi ↗</a></div></div>`).join('');
}
renderPins(false);
if (!RM) {
  const ol = $('.outline', mapSvg), L = ol.getTotalLength();
  gsap.set(ol, { strokeDasharray: L, strokeDashoffset: L });
  gsap.set($$('.prov', mapSvg), { opacity: 0 });
  gsap.set($$('.p-core', pinsG), { attr: { r: 0 } });
  ScrollTrigger.create({ trigger: '#map', start: 'top 75%', once: true, onEnter: () => {
    gsap.timeline()
      .to(ol, { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut' })
      .to($$('.prov', mapSvg), { opacity: 1, duration: .6, stagger: { each: .012, from: 'random' } }, .3)
      .to($$('.p-core', pinsG), { attr: { r: 6 }, duration: .8, ease: 'back.out(3)', stagger: .03 }, 1.2);
  }});
}

/* ---------- AKSESUAR ---------- */
const ACC = [['ksk', 'Kask'], ['eldiven', 'Eldiven'], ['far', 'Aydınlatma'], ['kilitt', 'Kilit'], ['pm', 'Pompa'], ['zil', 'Zil & korna'], ['mat', 'Matara'], ['cam', 'Çamurluk'], ['bag', 'Bagaj'], ['spu', 'Çanta'], ['park', 'Park ayağı'], ['elcik', 'Elcik'], ['tel', 'Telefon tutucu'], ['pedal', 'Pedal'], ['ayna', 'Ayna']];
$('#accGrid').innerHTML = ACC.map(([f, n]) => `<div class="acc__i"><img src="img/site/aks-${f}.webp" alt="${n}" loading="lazy"><span>${n}</span></div>`).join('');
if (!RM) ScrollTrigger.batch('.acc__i', { start: 'top 90%', once: true, onEnter: b => gsap.from(b, { y: 60, opacity: 0, scale: .9, stagger: .05, duration: .9, ease: 'expo.out' }) });

/* ---------- BAYİ OL ---------- */
let joinType = 'Bayi';
$('#joinType').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#joinType button').forEach(x => x.classList.toggle('is-on', x === b)); joinType = b.dataset.v; });
$('#joinForm').addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target);
  open(waLink(`Merhaba, Ruut ${joinType.toLocaleLowerCase('tr')} başvurusu yapmak istiyorum.\nAd/Firma: ${f.get('ad')}\nTelefon: ${f.get('tel')}\nŞehir: ${f.get('sehir')}`), '_blank', 'noopener');
});

/* ---------- GENEL GİRİŞ ANİMASYONLARI ---------- */
if (!RM) {
  $$('.h2').forEach(h => {
    gsap.from(h, { yPercent: 30, opacity: 0, skewY: 4, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
  });
  gsap.from('.join__title', { yPercent: 20, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.join', start: 'top 70%' } });
  gsap.fromTo('.join__mark', { rotate: -12, scale: .8 }, { rotate: 6, scale: 1.05, ease: 'none', scrollTrigger: { trigger: '.join', start: 'top bottom', end: 'bottom top', scrub: true } });
}
/* ---------- ALT BİLGİ ---------- */
(() => {
  const word = $('#footWord'), letters = $$('.fw > span', word);
  // dev RUUT harflerini genişliğe sığdır
  const fit = () => {
    word.style.setProperty('--fwSize', '100px');
    const pad = parseFloat(getComputedStyle(word).paddingLeft) * 2;
    const used = letters.reduce((n, l) => n + l.parentNode.offsetWidth, 0);
    word.style.setProperty('--fwSize', Math.floor(100 * (word.clientWidth - pad) / used * .97) + 'px');
  };
  document.fonts.ready.then(() => { fit(); ScrollTrigger.refresh(); });
  addEventListener('resize', fit);
  // sayfa ilerlemesi → yukarı düğmesi halkası; alt bilgide km sayacını gizle
  const topProg = $('#topProg');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => topProg.style.strokeDashoffset = 138.2 * (1 - s.progress) });
  ScrollTrigger.create({ trigger: '#foot', start: 'top 80%', end: 'bottom top', toggleClass: { targets: '#odo', className: 'is-off' } });
  // rota: sürücü alt bilgiye inerken yolu tamamlar
  const path = $('#footPath'), rider = $('#footRider'), km = $('#footKm'), L = path.getTotalLength(), st = { p: 0 };
  const place = () => {
    const pt = path.getPointAtLength(L * st.p), r = path.ownerSVGElement.getBoundingClientRect(), box = rider.parentNode.getBoundingClientRect();
    gsap.set(rider, { x: r.left - box.left + pt.x / 1600 * r.width, y: pt.y / 90 * r.height });
    km.textContent = (st.p * 42.2).toFixed(1).replace('.', ',') + ' km';
  };
  place(); addEventListener('resize', place);
  if (RM) return;
  gsap.to(st, { p: 1, ease: 'none', onUpdate: place, scrollTrigger: { trigger: '.foot__route', start: 'top 95%', end: () => '+=' + Math.max(300, $('#foot').offsetHeight - 200), scrub: .8 } });
  // başlık satırları ve rozet
  gsap.from('.foot__head .fl > span', { yPercent: 110, rotate: 3, stagger: .12, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.foot__cta', start: 'top 80%' } });
  gsap.from('.foot__badge', { scale: 0, rotate: -180, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.foot__cta', start: 'top 75%' } });
  gsap.from('.foot__contact > *, .foot__cols a', { y: 40, opacity: 0, stagger: .04, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.foot__grid', start: 'top 85%' } });
  // dev harfler kaydırmayla yükselir
  gsap.fromTo(letters, { yPercent: 105, skewY: 8 }, { yPercent: 0, skewY: 0, ease: 'none', stagger: .12, scrollTrigger: { trigger: word, start: 'top bottom', end: 'bottom bottom', scrub: 1 } });
  if (!FINE) return;
  // imlece yakın harf incelir ve daralır (değişken yazı tipi ekseni)
  const st2 = letters.map(l => ({ wd: 125, wg: 900, l }));
  const apply = o => { o.l.style.setProperty('--wd', o.wd.toFixed(1)); o.l.style.setProperty('--wg', o.wg.toFixed(0)); };
  const foot = $('#foot');
  foot.addEventListener('pointermove', e => st2.forEach(o => {
    const r = o.l.getBoundingClientRect(), d = Math.min(1, Math.abs(e.clientX - (r.left + r.width / 2)) / (innerWidth * .32));
    const near = (1 - d) * Math.min(1, Math.max(0, 1 - (r.top - e.clientY) / 500));
    gsap.to(o, { wd: 125 - 40 * near, wg: 900 - 520 * near, duration: .6, ease: 'power3.out', overwrite: true, onUpdate: () => apply(o) });
  }));
  foot.addEventListener('pointerleave', () => st2.forEach(o => gsap.to(o, { wd: 125, wg: 900, duration: 1.2, ease: 'elastic.out(1,.4)', overwrite: true, onUpdate: () => apply(o) })));
  // rozet imlece doğru çekilir
  const badge = $('.foot__badge'), bx = gsap.quickTo(badge, 'x', { duration: .8, ease: 'elastic.out(1,.4)' }), by = gsap.quickTo(badge, 'y', { duration: .8, ease: 'elastic.out(1,.4)' });
  badge.addEventListener('pointermove', e => { const r = badge.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * .35); by((e.clientY - r.top - r.height / 2) * .35); });
  badge.addEventListener('pointerleave', () => { bx(0); by(0); });
})();
/* ---------- SSS (akordeon) ---------- */
(() => {
  const qs = $$('#faqList .qa');
  const shut = q => {
    const a = $('.qa__a', q);
    if (RM) { q.open = false; return; }
    gsap.fromTo(a, { height: a.offsetHeight }, { height: 0, duration: .5, ease: 'power3.inOut', onComplete: () => { q.open = false; a.style.height = ''; } });
  };
  qs.forEach(q => $('summary', q).addEventListener('click', e => {
    e.preventDefault();
    if (q.open) { shut(q); return; }
    qs.forEach(o => o !== q && o.open && shut(o));
    q.open = true;
    if (RM) return;
    const a = $('.qa__a', q);
    gsap.fromTo(a, { height: 0 }, { height: 'auto', duration: .65, ease: 'expo.out', onComplete: () => { a.style.height = ''; ScrollTrigger.refresh(); } });
    gsap.from($('p', a), { y: 16, opacity: 0, duration: .6, ease: 'expo.out', delay: .08 });
  }));
  if (!RM) gsap.from(qs, { y: 40, opacity: 0, stagger: .06, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '#faqList', start: 'top 85%' } });
})();

/* ---------- MODEL BAĞLANTISI (#model/<id>) ---------- */
function openDeep() { const h = location.hash.match(/^#model\/([\w-]+)/); if (h && byId[h[1]] && !$('#sheet.is-open')) openSheet(h[1]); }
addEventListener('hashchange', openDeep);
if (RM) openDeep();
addEventListener('load', () => ScrollTrigger.refresh());
})();
