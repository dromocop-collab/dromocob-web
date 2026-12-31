/* eslint-disable */
// @ts-nocheck
// Yılbaşı motoru: 23:55'te küçük geri sayım, son 10 saniye tam ekran, 00:00'da havai fişek.
// Bağımlılık yok, gölge DOM içinde çalışır; sayfanın stiline karışmaz, sayfayı kilitlemez.
const METIN = {
  tr: { kala: "{y} yılına", kutla: "Mutlu yıllar", alt: "Yeni yılınız kutlu olsun", hazir: "Geri sayım başladı", sesAc: "Sesi aç", sesKapat: "Sesi kapat", kapat: "Kapat", tekrar: "Yeniden izle", dokun: "Gökyüzüne dokun, fişek patlasın" },
  en: { kala: "Until {y}", kutla: "Happy New Year", alt: "Wishing you a wonderful year", hazir: "The countdown is on", sesAc: "Sound on", sesKapat: "Sound off", kapat: "Close", tekrar: "Watch again", dokun: "Tap the sky to launch a firework" },
  de: { kala: "Bis {y}", kutla: "Frohes neues Jahr", alt: "Wir wünschen Ihnen ein schönes Jahr", hazir: "Der Countdown läuft", sesAc: "Ton an", sesKapat: "Ton aus", kapat: "Schließen", tekrar: "Noch einmal", dokun: "Tippen Sie in den Himmel" },
  ru: { kala: "До {y} года", kutla: "С Новым годом", alt: "Желаем вам прекрасного года", hazir: "Обратный отсчёт начался", sesAc: "Включить звук", sesKapat: "Выключить звук", kapat: "Закрыть", tekrar: "Смотреть ещё раз", dokun: "Коснитесь неба" },
};
const CSS = `
:host{all:initial;position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:var(--yf,system-ui,sans-serif);color:#fff;-webkit-font-smoothing:antialiased}
*{box-sizing:border-box;margin:0}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.kart{position:absolute;left:24px;bottom:max(24px,env(safe-area-inset-bottom));width:316px;height:132px;border-radius:22px;overflow:hidden;background:#070b1c;pointer-events:auto;box-shadow:0 18px 50px rgba(3,6,20,.45);transform:translateY(170%);transition:transform .7s cubic-bezier(.2,.9,.25,1)}
.kart.ac{transform:none}
.kart canvas{position:absolute;inset:0;width:100%;height:100%}
.kart .ic{position:relative;padding:16px 18px;height:100%;display:flex;flex-direction:column;justify-content:space-between}
.kart p{font-size:14px;font-weight:600;line-height:1.3;padding-right:34px}
.sure{display:flex;align-items:baseline;font-size:54px;font-weight:800;line-height:1;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.sure span{display:inline-block;width:.62em;text-align:center}.sure i{font-style:normal;width:.34em;text-align:center;opacity:.7}
.sure .d{animation:d .38s cubic-bezier(.2,.9,.25,1)}
@keyframes d{from{transform:translateY(-38%);opacity:0}}
.cubuk{position:absolute;left:0;bottom:0;height:4px;width:100%;transform-origin:left;background:var(--ya)}
.x{position:absolute;top:8px;right:8px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;pointer-events:auto}
.x:hover{background:rgba(255,255,255,.14)}
.x svg{width:18px;height:18px}
.sahne{position:absolute;inset:0;opacity:0;visibility:hidden;background:#040717;transition:opacity .8s,visibility .8s}
.sahne.ac{opacity:1;visibility:visible;pointer-events:auto}
.sahne canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:manipulation}
.sahne .x{top:max(14px,env(safe-area-inset-top));right:14px;width:46px;height:46px;background:rgba(255,255,255,.12);z-index:2}
.ses{position:absolute;top:max(14px,env(safe-area-inset-top));left:14px;height:46px;padding:0 18px;border-radius:23px;background:rgba(255,255,255,.12);font-size:15px;font-weight:600;z-index:2}
.ses:hover{background:rgba(255,255,255,.2)}
.yazi{position:absolute;left:0;right:0;top:61%;padding:0 20px;text-align:center;pointer-events:none;opacity:0;transform:translateY(18px);transition:opacity .9s .5s,transform .9s .5s cubic-bezier(.2,.9,.25,1);text-shadow:0 2px 20px #040717,0 0 6px #040717}
.yazi.ac{opacity:1;transform:none}
.yazi b{display:block;font-size:clamp(34px,6.4vw,84px);font-weight:800;letter-spacing:-.03em;line-height:1.05}
.yazi span{display:block;margin-top:12px;font-size:clamp(16px,1.6vw,21px);font-weight:500}
.dokun{position:absolute;left:0;right:0;bottom:max(26px,env(safe-area-inset-bottom));text-align:center;font-size:15px;opacity:.85;pointer-events:none}
.sabit{position:absolute;left:0;right:0;top:34%;text-align:center;font-size:clamp(96px,24vw,280px);font-weight:800;line-height:1;letter-spacing:-.04em}
.gizli{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.kart .tekrar{align-self:flex-start;height:40px;padding:0 16px;border-radius:20px;background:var(--ya);color:var(--yu);font-size:15px;font-weight:700}
.kart .kut{font-size:26px;font-weight:800;letter-spacing:-.02em}
@media(max-width:640px){.kart{left:12px;right:12px;width:auto;height:112px;bottom:calc(84px + env(safe-area-inset-bottom))}.kart .ic{padding:13px 16px}.sure{font-size:46px}}
@media(prefers-reduced-motion:reduce){.kart,.sahne,.yazi{transition:opacity .3s}.sure .d{animation:none}}
`;
const X = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg>';
const R = (a, b) => a + Math.random() * (b - a);
const hex = h => { h = h.replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };

/* parlak nokta: her renk bir kez çizilir, sonra kopyalanır */
const nokta = (() => { const D = new Map(); return r => { let c = D.get(r); if (c) return c; c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16), [k, y, m] = hex(r); g.addColorStop(0, "#fff"); g.addColorStop(.2, `rgba(${k + (255 - k) * .5 | 0},${y + (255 - y) * .5 | 0},${m + (255 - m) * .5 | 0},.95)`); g.addColorStop(.45, `rgba(${k},${y},${m},.38)`); g.addColorStop(1, `rgba(${k},${y},${m},0)`); x.fillStyle = g; x.fillRect(0, 0, 32, 32); D.set(r, c); return c; }; })();

function fisekler(renk, ust) {
  const P = [], F = [];
  const pat = (x, y, g, tur) => {
    tur ||= ["sakayik", "sakayik", "halka", "sogut", "cift", "kalp", "citir"][Math.random() * 7 | 0];
    const a = renk[Math.random() * renk.length | 0], b = renk[Math.random() * renk.length | 0];
    const n = Math.min(ust - P.length, tur === "sogut" ? 90 : tur === "halka" ? 60 : tur === "kalp" ? 70 : 110);
    for (let i = 0; i < n; i++) {
      const t = i / n * 6.2832; let vx, vy, o = R(1.1, 1.9), s = R(2.4, 4), r = a, sur = .965, yer = 34;
      if (tur === "halka") { vx = Math.cos(t) * 250; vy = Math.sin(t) * 250 * .55; const d = .5; [vx, vy] = [vx * Math.cos(d) - vy * Math.sin(d), vx * Math.sin(d) + vy * Math.cos(d)]; r = b; }
      else if (tur === "kalp") { vx = 16 * Math.sin(t) ** 3 * 14; vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 14; }
      else { const h = tur === "cift" ? (i % 2 ? 300 : 150) * R(.92, 1.05) : 320 * Math.sqrt(Math.random()); vx = Math.cos(t * 7.3) * h; vy = Math.sin(t * 7.3) * h; if (tur === "cift") r = i % 2 ? a : b; if (tur === "sogut") { r = "#ffc869"; o = R(2.2, 3.2); sur = .952; yer = 62; s = R(1.8, 3); } }
      P.push({ x, y, vx: vx * g, vy: vy * g, o, d: o, s, r, sur, yer: yer * g, c: tur === "citir" || (tur === "sakayik" && Math.random() < .3) });
    }
    P.push({ x, y, vx: 0, vy: 0, o: .22, d: .22, s: 46 * g, r: a, sur: 1, yer: 0 });
  };
  return {
    P, F, pat,
    at(W, H, x, y) { F.push({ x: x ?? R(.12, .88) * W, y: H * .84, hy: y ?? R(.1, .46) * H, vx: R(-22, 22), r: renk[Math.random() * renk.length | 0] }); },
    ilerle(dt, g, ses) {
      for (let i = F.length; i--;) { const f = F[i], k = f.y - f.hy; f.y -= (k * 2.3 + 70) * dt; f.x += f.vx * dt; if (P.length < ust) P.push({ x: f.x, y: f.y, vx: R(-14, 14), vy: R(10, 60), o: .4, d: .4, s: 2, r: "#ffd9a0", sur: .97, yer: 20 }); if (k < 14) { F.splice(i, 1); pat(f.x, f.y, g); ses?.(); } }
      for (let i = P.length; i--;) { const p = P[i]; p.d -= dt; if (p.d <= 0) { P[i] = P[P.length - 1]; P.pop(); continue; } const s = Math.pow(p.sur, dt * 60); p.vx *= s; p.vy = p.vy * s + p.yer * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    },
    ciz(x) { for (const f of F) { x.globalAlpha = 1; x.drawImage(nokta(f.r), f.x - 5, f.y - 5, 10, 10); } for (const p of P) { let a = Math.min(1, p.d / p.o * 1.7); if (p.c && p.d < p.o * .55) a *= Math.random() < .45 ? 1 : .15; x.globalAlpha = a; const s = p.s * 2.6; x.drawImage(nokta(p.r), p.x - s / 2, p.y - s / 2, s, s); } x.globalAlpha = 1; },
  };
}

/* ses yalnız düğmeye basılınca açılır; dosya yok, tarayıcıda üretilir */
function sesler() {
  let c, g, u;
  const kur = () => { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; c = new A(); g = c.createGain(); g.gain.value = .5; const k = c.createDynamicsCompressor(); g.connect(k).connect(c.destination); u = c.createBuffer(1, c.sampleRate * 1.4, c.sampleRate); const d = u.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return true; };
  const ton = (f, s, v, t = "sine", b = 0) => { const o = c.createOscillator(), k = c.createGain(), z = c.currentTime + b; o.type = t; o.frequency.value = f; k.gain.setValueAtTime(0, z); k.gain.linearRampToValueAtTime(v, z + .012); k.gain.exponentialRampToValueAtTime(.0001, z + s); o.connect(k).connect(g); o.start(z); o.stop(z + s); };
  let son = 0;
  return {
    acik: false,
    cevir() { if (!c && !kur()) return false; this.acik = !this.acik; this.acik ? c.resume() : c.suspend(); return this.acik; },
    tik(n) { if (this.acik) ton(n <= 3 ? 880 : 587, .22, .3, "triangle"); },
    can() { if (this.acik) [523, 659, 784, 1047].forEach((f, i) => ton(f, 2.2, .16, "sine", i * .09)); },
    patla() { if (!this.acik || c.currentTime - son < .09) return; son = c.currentTime; const s = c.createBufferSource(), f = c.createBiquadFilter(), k = c.createGain(), t = c.currentTime; s.buffer = u; f.type = "lowpass"; f.frequency.setValueAtTime(R(700, 1500), t); f.frequency.exponentialRampToValueAtTime(90, t + .9); k.gain.setValueAtTime(R(.3, .6), t); k.gain.exponentialRampToValueAtTime(.001, t + 1.2); s.connect(f).connect(k).connect(g); s.start(); },
    bitir() { c?.close?.(); },
  };
}

/* yazıyı noktalara çevirir: 10, 9, 8 … 2027 aynı parçacıklardan kurulur */
function yaziNokta(m, W, H, n, aile) {
  const w = 640, h = 300, c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true });
  let p = 290; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff";
  do { x.font = `800 ${p}px ${aile}`; p -= 8; } while (x.measureText(m).width > w * .96 && p > 60);
  x.fillText(m, w / 2, h / 2 + 8); const d = x.getImageData(0, 0, w, h).data, L = [];
  for (let j = 0; j < h; j += 3) for (let i = 0; i < w; i += 3) if (d[(j * w + i) * 4 + 3] > 120) L.push([i, j]);
  const o = Math.min(W * (m.length > 2 ? .92 : .8) / w, H * .42 / h, 1.7), S = [];
  for (let i = 0; i < n; i++) { const q = L[(i * L.length / n) | 0] || [w / 2, h / 2]; S.push([W / 2 + (q[0] - w / 2 + R(-1.4, 1.4)) * o, H * .37 + (q[1] - h / 2 + R(-1.4, 1.4)) * o]); }
  for (let i = S.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0; [S[i], S[j]] = [S[j], S[i]]; }
  return S;
}

export async function saatFarki() {
  // cihaz saati yanlışsa sunucunun saatini esas al
  try { const a = Date.now(), r = await fetch(location.origin + "/?saat=" + a, { method: "HEAD", cache: "no-store", credentials: "omit" }), b = Date.now(), t = Date.parse(r.headers.get("date") || ""); if (!t) return 0; const f = t + (+(r.headers.get("age") || 0)) * 1000 + 500 - (a + b) / 2; return Math.abs(f) > 2500 && Math.abs(f) < 864e5 ? f : 0; } catch { return 0; }
}

/** hedef: gece yarısı (ms) · fark: saat düzeltmesi · yil: gelen yıl · renkler: [ana, ...] · tamEkran(): o an tam ekran uygun mu */
export function baslat({ hedef, fark = 0, yil, renkler = ["#ffc94d"], dene = false, tamEkran = () => true, bitince }) {
  const T = METIN[(document.documentElement.lang || "tr").slice(0, 2).toLowerCase()] || METIN.en;
  const az = matchMedia("(prefers-reduced-motion: reduce)").matches, tel = innerWidth < 700;
  const ana = renkler[0], [r0, g0, b0] = hex(ana), palet = [...new Set([...renkler, "#ffd36b", "#ff5d73", "#6ee7ff", "#ffffff"])];
  const kok = document.createElement("div"); kok.id = "yilbasi"; const G = kok.attachShadow({ mode: "open" });
  kok.style.setProperty("--ya", ana); kok.style.setProperty("--yu", r0 * .3 + g0 * .59 + b0 * .11 > 140 ? "#0a0d18" : "#fff");
  const aile = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif"; kok.style.setProperty("--yf", aile);
  G.innerHTML = `<style>${CSS}</style><div class="kart" role="timer" aria-label="${T.hazir}"><canvas></canvas><div class="ic"><p>${T.kala.replace("{y}", yil)}</p><div class="sure" aria-hidden="true"></div></div><div class="cubuk"></div><button class="x kx" aria-label="${T.kapat}">${X}</button></div><div class="sahne"><canvas></canvas><button class="ses">${T.sesAc}</button><button class="x sx" aria-label="${T.kapat}">${X}</button><div class="yazi"><b>${T.kutla}</b><span>${T.alt}</span></div><div class="dokun" hidden>${T.dokun}</div></div><div class="gizli" aria-live="assertive"></div>`;
  document.body.append(kok);
  const $ = s => G.querySelector(s), kart = $(".kart"), sahne = $(".sahne"), sure = $(".sure"), kc = kart.querySelector("canvas"), sc = sahne.querySelector("canvas"), S = sesler();
  let kapali = false, durum = "", raf = 0, son = 0, sonSn = null, sonYazi = "", dinle = [], gosteriBas = 0, bitti = false;
  const simdi = () => Date.now() + fark, on = (e, t, f, o) => { e.addEventListener(t, f, o); dinle.push(() => e.removeEventListener(t, f, o)); };

  /* küçük kart: içinde minik gökyüzü */
  const kx = kc.getContext("2d"), kf = fisekler(palet, 220); let kw = 0, kh = 0, ks = 0;
  const olc = (c, d) => { const w = c.clientWidth, h = c.clientHeight; if (c.width !== (w * d | 0) || c.height !== (h * d | 0)) { c.width = w * d | 0; c.height = h * d | 0; } return [w, h]; };
  const kartCiz = dt => { const d = Math.min(devicePixelRatio || 1, 2);[kw, kh] = olc(kc, d); kx.setTransform(d, 0, 0, d, 0, 0); kx.globalCompositeOperation = "destination-out"; kx.fillStyle = `rgba(0,0,0,${1 - Math.pow(.0009, dt)})`; kx.fillRect(0, 0, kw, kh); kx.globalCompositeOperation = "lighter"; ks -= dt; if (ks < 0) { ks = R(.7, 1.5); kf.at(kw, kh, R(.6, .94) * kw, R(.2, .5) * kh); } kf.ilerle(dt, .2); kf.ciz(kx); };

  /* tam ekran sahne */
  const N = tel ? 950 : 1700, sx = sc.getContext("2d"), iz = document.createElement("canvas"), ix = iz.getContext("2d"), sf = fisekler(palet, tel ? 1100 : 2600);
  let W = 0, H = 0, D = 1, Q = [], yildiz = [], fs = 0, yavas = 0, isik = 0, sil = 0, kivilcim = 0;
  const kur = () => { const w0 = W, h0 = H; D = Math.min(devicePixelRatio || 1, tel ? 1.75 : 1.5) * (yavas > 1 ? .7 : 1); W = innerWidth; H = innerHeight; if (w0 === W && h0 === H && sc.width === (W * D | 0)) return; sc.width = iz.width = W * D | 0; sc.height = iz.height = H * D | 0; yildiz = Array.from({ length: tel ? 90 : 200 }, () => [R(0, W), R(0, H * .8), R(.5, 1.5), R(0, 6)]); if (sonYazi) hedefle(sonYazi); };
  const hedefle = m => { sonYazi = m; const y = yaziNokta(m, W, H, N, aile); if (!Q.length) Q = y.map(() => ({ x: R(0, W), y: H * R(.84, 1.05), vx: 0, vy: 0, s: R(1.5, 3), r: Math.random() < .62 ? ana : palet[Math.random() * palet.length | 0], f: R(0, 6) })); y.forEach((p, i) => { const q = Q[i]; q.hx = p[0]; q.hy = p[1]; const a = Math.atan2(q.y - H * .37, q.x - W / 2) + R(-.6, .6), g = R(80, 460); q.vx += Math.cos(a) * g; q.vy += Math.sin(a) * g; }); };
  const sahneCiz = (dt, t) => {
    ix.setTransform(D, 0, 0, D, 0, 0); sil += dt; if (sil > .03) { ix.globalCompositeOperation = "destination-out"; ix.fillStyle = `rgba(0,0,0,${1 - Math.pow(.0009, sil)})`; ix.fillRect(0, 0, W, H); sil = 0; } ix.globalCompositeOperation = "lighter";
    const g = Math.max(.55, Math.min(1.15, Math.min(W, H * 1.2) / 900)); sf.ilerle(dt, g, () => { S.patla(); isik = 1; }); sf.ciz(ix);
    if (durum === "son") { kivilcim += dt * (14 + (10 - sonSn) * 22); while (kivilcim > 1) { kivilcim--; const n = Math.random() * 7 | 0; sf.P.push({ x: W * (.08 + n * .14), y: H * .84, vx: R(-26, 26), vy: -R(120, 200 + (10 - sonSn) * 26) * Math.sqrt(H / 900), o: R(.7, 1.3), d: R(.7, 1.3), s: R(1.4, 2.6), r: n % 2 ? "#ffd36b" : ana, sur: .985, yer: 210, c: Math.random() < .4 }); } }
    const c = 1 - Math.pow(.0022, dt), dag = gosteriBas && t > 24;
    for (const q of Q) { if (dag) { q.vy += 90 * dt; q.vx *= .99; q.s *= 1 - .25 * dt; } else { q.vx += (q.hx - q.x) * 34 * dt; q.vy += (q.hy - q.y) * 34 * dt; q.vx *= 1 - c; q.vy *= 1 - c; } q.x += q.vx * dt; q.y += q.vy * dt; if (q.vx * q.vx + q.vy * q.vy > 9e3) { const s = q.s * 1.5; ix.globalAlpha = .3; ix.drawImage(nokta(q.r), q.x - s, q.y - s, s * 2, s * 2); } }
    ix.globalAlpha = 1; isik *= Math.pow(.05, dt);
    const u = H * .84; sx.setTransform(D, 0, 0, D, 0, 0); let a = sx.createLinearGradient(0, 0, 0, u); a.addColorStop(0, "#040717"); a.addColorStop(1, `rgb(${15 + r0 * .035 + isik * 22 | 0},${22 + g0 * .035 + isik * 16 | 0},${62 + b0 * .035 + isik * 20 | 0})`); sx.fillStyle = a; sx.fillRect(0, 0, W, u + 1); sx.fillStyle = "#050a1e"; sx.fillRect(0, u, W, H - u);
    sx.fillStyle = "#fff"; for (const y of yildiz) { sx.globalAlpha = .25 + .35 * Math.abs(Math.sin(son * .0008 + y[3])); sx.fillRect(y[0], y[1], y[2], y[2]); } sx.globalAlpha = 1;
    sx.globalCompositeOperation = "lighter"; sx.drawImage(iz, 0, 0, W, H);
    const oy = Math.max(.72, Math.min(1.1, W / 1300)); for (const q of Q) { const s = Math.max(1, q.s * oy * (2 + Math.sin(son * .005 + q.f) * .6)); sx.globalAlpha = (dag ? Math.max(0, 1 - (t - 24) / 3) : 1) * (.62 + .38 * Math.sin(son * .006 + q.f * 3)); sx.drawImage(nokta(q.r), q.x - s, q.y - s, s * 2, s * 2); }
    /* denizde yansıma: şeritler hafif kayar */
    sx.globalAlpha = .34; const n = 14, sh = (H - u) / n; for (let i = 0; i < n; i++) { const k = u - (i + 1) * sh * 3.2; if (k < 0) break; sx.save(); sx.translate(Math.sin(son * .0017 + i * .9) * (1 + i * .5), u + i * sh + sh); sx.scale(1, -1); sx.drawImage(iz, 0, k * D, W * D, sh * 3.2 * D, 0, 0, W, sh + 1.2); sx.restore(); }
    sx.globalAlpha = 1; sx.globalCompositeOperation = "source-over";
  };

  const hatirla = e => { if (!dene) try { sessionStorage.setItem("yilbasi", yil + e); } catch { /* gizli sekme */ } }, once = () => { try { return dene ? "" : sessionStorage.getItem("yilbasi") || ""; } catch { return ""; } };
  if (once() === yil + "k") { kok.remove(); bitince?.(); return () => {}; }
  const sahneAc = () => { if (sahne.classList.contains("ac")) return; kur(); sahne.classList.add("ac"); kart.classList.remove("ac"); };
  const sahneKapat = () => { sahne.classList.remove("ac"); $(".yazi").classList.remove("ac"); };
  const kutluKart = () => { if (kapali) return; $(".ic").innerHTML = `<span class="kut">${T.kutla}</span><button class="tekrar">${T.tekrar}</button>`; $(".cubuk").style.display = "none"; $(".tekrar").onclick = () => { gosteri(); }; kart.setAttribute("role", "status"); kart.classList.add("ac"); durum = "kutlu"; };
  const gosteri = () => {
    durum = "gosteri"; gosteriBas = performance.now(); fs = 0; Q.forEach(q => { q.s = R(1.5, 3); }); sahneAc(); $(".gizli").textContent = `${T.kutla} ${yil}`;
    if (az) { sahne.querySelector(".sabit")?.remove(); sahne.insertAdjacentHTML("beforeend", `<div class="sabit" aria-hidden="true">${yil}</div>`); } else { hedefle(String(yil)); for (let i = 0; i < 5; i++) sf.at(W, H, W * (.12 + i * .19), H * R(.12, .3)); $(".dokun").hidden = false; }
    S.can(); $(".yazi").classList.add("ac"); hatirla("g");
  };
  const temizle = () => { if (bitti) return; bitti = true; cancelAnimationFrame(raf); clearInterval(sa); dinle.forEach(f => f()); S.bitir(); kok.remove(); bitince?.(); };

  const saniye = () => {
    const k = (hedef - simdi()) / 1000, n = Math.ceil(k);
    if (k < -1200) return temizle();
    if (durum === "gosteri" || durum === "kutlu") return;
    if (kapali) { if (k <= 0) temizle(); return; }
    if (k <= 0) return k > -300 && once() !== yil + "g" && tamEkran() ? gosteri() : (sahneKapat(), kutluKart());
    if (n === sonSn) return; sonSn = n;
    const m = String(n / 60 | 0).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0"), e = sure.textContent;
    sure.innerHTML = [...m].map((c, i) => c === ":" ? "<i>:</i>" : `<span class="${e[i] !== c ? "d" : ""}">${c}</span>`).join(""); $(".cubuk").style.transform = `scaleX(${Math.min(1, k / 300)})`;
    if (n <= 10 && tamEkran()) { if (durum !== "son") { durum = "son"; sahneAc(); } if (az) { sahne.querySelector(".sabit")?.remove(); sahne.insertAdjacentHTML("beforeend", `<div class="sabit" aria-hidden="true">${n}</div>`); } else hedefle(String(n)); $(".gizli").textContent = n; S.tik(n); }
    else if (durum !== "kart" && durum !== "son") { durum = "kart"; requestAnimationFrame(() => requestAnimationFrame(() => kart.classList.add("ac"))); }
  };
  const dongu = z => {
    raf = requestAnimationFrame(dongu); const dt = Math.min(.05, (z - son) / 1000 || .016); if (z - son > 34 && son) yavas += .02; son = z; if (az || document.hidden) { if (durum === "gosteri" && z - gosteriBas > 14000) { sahneKapat(); kutluKart(); } return; }
    if (kart.classList.contains("ac")) kartCiz(dt);
    if (!sahne.classList.contains("ac")) return;
    const t = gosteriBas ? (z - gosteriBas) / 1000 : 0;
    if (durum === "gosteri") { fs -= dt; if (fs < 0 && t < 25) { fs = t < 5 || t > 20 ? R(.12, .3) : R(.35, .8); sf.at(W, H); if (Math.random() < .3) sf.at(W, H); } if (t > 29) { sahneKapat(); kutluKart(); } }
    sahneCiz(dt, t); if (yavas > 1 && yavas < 9) { kur(); yavas = 9; }
  };
  const kapa = () => { kapali = true; hatirla("k"); kart.classList.remove("ac"); sahneKapat(); durum = "kapali"; setTimeout(temizle, 900); };
  on($(".kx"), "click", kapa); on($(".sx"), "click", () => durum === "gosteri" ? (sahneKapat(), kutluKart()) : kapa());
  on($(".ses"), "click", () => { $(".ses").textContent = S.cevir() ? T.sesKapat : T.sesAc; });
  on(sc, "pointerdown", e => { if (!az && gosteriBas) sf.at(W, H, e.clientX, Math.min(e.clientY, H * .7)); });
  on(window, "keydown", e => { if (e.key === "Escape" && sahne.classList.contains("ac")) $(".sx").click(); }); on(window, "resize", () => sahne.classList.contains("ac") && kur()); on(document, "visibilitychange", saniye);
  const sa = setInterval(saniye, 100); saniye(); raf = requestAnimationFrame(dongu);
  return temizle;
}
