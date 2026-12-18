/*!
 * «Арбузный рентген» — 3D X-ray widget for Pereprodazhniki 🍉☢
 * Drop-in ES module, no build step. Three.js r160 is loaded lazily from CDN.
 *
 * Usage:
 *   <link rel="stylesheet" href="xray/xray.css">
 *   <section class="section" id="xray"></section>
 *   <script type="module" src="xray/xray.js"></script>
 * The module auto-initialises on #xray (add data-xray-manual to opt out and call initXray(el) yourself).
 * Override CDN: <section id="xray" data-three="./vendor/three.module.js" data-orbit="./vendor/OrbitControls.js">
 *   (local OrbitControls must import three via a resolvable path or an importmap).
 */

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm';
const ORBIT_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js/+esm';

/* ------------------------------------------------------------------ utils */
const rnd = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length) % arr.length];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; if (a > 10 && a < 20) return f[2]; if (b > 1 && b < 5) return f[1]; if (b === 1) return f[0]; return f[2]; };
const fmt = (n) => Math.round(n).toLocaleString('ru-RU');
const KOST = ['косточка', 'косточки', 'косточек'];
const KOSTI = ['кость', 'кости', 'костей'];

/* ------------------------------------------------------------------ data */
const SEED_STATES = ['подозрительное', 'спелое', 'хрустящее', 'чёрное, как совесть перекупа', 'стабильное', 'халяльное', 'в депрессии', 'скучает по бахче', 'готово к плевку на 3 метра', 'под наблюдением бабушки', 'перепродано дважды', 'отличное, берите', 'немного нервное', 'шпионское'];
const BONE_STATES = ['свиное', 'хрустящее', 'НЕ ХАЛЯЛЬ', 'арбузно-костное', 'на месте', 'подозрительно сочное', 'хрюкает при касании', 'очень свиное'];

const TYPES = {
  pig: {
    key: 'pig', tab: '🐷 Свиной', name: 'Свиной арбуз', weight: '7,3 кг', density: '0,98 г/см³ (свинская)', price: '666 ₽', old: '1 200 ₽',
    halal: 0, markup: 'x6 (за риск)',
    tagline: 'Выведен бабушкой Зиной на секретной бахче. Хрюкает при постукивании.',
    diags: [
      'Обнаружен полноценный свиной скелет: череп, позвоночник, рёбра и четыре ноги. Арбуз хрюкает при постукивании. НЕ ХАЛЯЛЬ — продавать только с честной этикеткой.',
      'Пятачок сочный, рёбра арбузные. Рекомендовано: не показывать дяде Рустаму.',
      'Пациент утверждает, что он арбуз. Рентген утверждает, что он свинья. Истина где-то посередине — в цене 666 ₽.',
      'Хвостик закручен на 2,5 оборота — признак спелости. Халяльность: 0%. Совесть перекупа: под вопросом.',
      'Кости и косточки в одном флаконе. Бабушка перекрестилась и ушла на обед.',
      'Рёбер ровно 24, как у настоящей свиньи. Мангал не рекомендован: это всё-таки арбуз.',
      'Пациент не дышит, но смотрит с укором. Срочно перепродать, пока не захрюкал на кассе.'
    ]
  },
  seedless: {
    key: 'seedless', tab: '🚫 Без косточек', name: 'Арбуз без косточек', weight: '5,1 кг', density: '0,94 г/см³ (воздушная)', price: '1 290 ₽', old: '1 490 ₽',
    halal: 100, markup: 'x3 (за пинцет)',
    tagline: 'Косточки удалены бабушкой вручную. Пинцетом. Ночью. При свечах.',
    diags: [
      'Косточек не обнаружено. Бабушка удалила их вручную пинцетом, три ночи не спала.',
      'Абсолютно пустой снимок. Либо арбуз идеальный, либо аппарат опять сломался.',
      'Белые недокосточки обнаружены, но не считаются — они стеснительные. Халяльность 100%.',
      'Рекомендован детям, ленивым и тем, кто плевался косточками в 2009 году.',
      'Пациент чист, как совесть перекупа. То есть почти.',
      'Кол-во костей: 0. Кол-во бабушкиной любви: не помещается на снимок.'
    ],
    eggDiag: 'ВНИМАНИЕ! Найдена 1 косточка. Бабушка её пропустила и уволена (на 5 минут). Скидка покупателю — 3 ₽.'
  },
  square: {
    key: 'square', tab: '🧊 Квадратный', name: 'Квадратный арбуз', weight: '6,0 кг', density: '1,00 г/см³ (ровно по ГОСТу)', price: '2 490 ₽', old: '4 990 ₽',
    halal: 100, markup: 'x10 (за углы)',
    tagline: 'Вырос в ящике из-под рассады. Катиться отказывается принципиально.',
    diags: [
      'Косточки выстроены строго по сетке 6×6×6. Арбуз явно служил в армии.',
      'Форма — кубическая. Катиться отказывается. Удобно хранить, неудобно уронить на ногу.',
      'Японская технология, бабушкин ящик. Углы скруглены по ГОСТу, чтобы не порезаться.',
      'Каждая косточка стоит на своём месте. Рентгенолог-перфекционист плачет от счастья.',
      'Идеально помещается в холодильник. Перепродаётся в 10 раз дороже круглого — так и задумано.',
      'Подозрение на «Тетрис»: если поставить четыре таких в ряд — исчезнут.'
    ]
  },
  big: {
    key: 'big', tab: '🍉 Большой', name: 'Большой арбуз', weight: '23,8 кг', density: '1,02 г/см³ (тяжёлая)', price: '3 999 ₽', old: '5 500 ₽',
    halal: 100, markup: 'x4 (за грыжу грузчика)',
    tagline: 'Астраханский гигант. Внутри может оказаться что угодно.',
    diags: [
      'Косточек больше, чем звёзд над бахчой. Бабушка сбилась на 300-й и начала заново.',
      'Обнаружен посторонний предмет: {item}. Вернуть владельцу или продать как бонус.',
      'Арбуз-гигант. Нести вдвоём, резать втроём, есть всей деревней.',
      'Плотность высокая, сладость космическая. Рекомендованная наценка: x4.',
      'Внутри можно спрятать заначку. Судя по снимку, кто-то уже спрятал — {item}.',
      'Пациент не помещается на плёнку целиком. Пришлось просвечивать по частям.'
    ]
  }
};
const ORDER = ['pig', 'seedless', 'square', 'big'];

const HIDDEN = [
  { id: 'phone', name: 'телефон', label: 'Телефон «Нокия» (бабушкин). 3 пропущенных от внука. Батарея: 87%.' },
  { id: 'keys', name: 'ключи от гаража', label: 'Ключи от гаража деда. Дед ищет их с 2019 года.' },
  { id: 'coin', name: 'монета 5 ₽', label: 'Монета 5 ₽, 1998 год. Сдача с прошлой перепродажи.' },
  { id: 'ring', name: 'обручальное кольцо', label: 'Кольцо тёти Гали. Она сказала, что «просто сняла помыть арбуз».' }
];

const PALETTES = {
  classic: { name: 'Классика', stops: ['#000000', '#06223f', '#1d79c9', '#9ae6ff', '#ffffff'] },
  night: { name: 'Ночное видение', stops: ['#000000', '#022a0b', '#18a33a', '#b9ff9c', '#f2fff0'] },
  invert: { name: 'Инверсия', stops: ['#f4f7fa', '#b9c4cf', '#56687a', '#16202a', '#000000'] },
  thermal: { name: 'Тепловизор', stops: ['#000000', '#2b0b62', '#b4206c', '#ff7a1a', '#fff27a'] }
};

const LOADING_LINES = [
  'Прогреваем рентген-аппарат…', 'Бабушка надевает свинцовый фартук…', 'Уговариваем арбуз не дышать…',
  'Проверяем на халяльность…', 'Протираем плёнку рукавом…', 'Считаем косточки на пальцах…', 'Звоним перекупу за лицензией…'
];
const NO_BREATH = ['Пациент, не дышите!', 'Не дышите… Отлично, вы арбуз, вам и не надо.', 'Пациент не дышит. Это норма.', 'Замрите! Бабушка фотографирует.'];

/* ------------------------------------------------------------------ sound */
class Sfx {
  constructor() { this.on = true; this.ctx = null; this.hum = null; }
  ensure() {
    if (!this.on) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
        this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.32; this.master.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 0.5; this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { return null; }
    return this.ctx;
  }
  tone(f, dur, type = 'sine', vol = 0.25, f2 = null, delay = 0) {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  noiseBurst(dur, freq, vol, type = 'highpass', f2 = null) {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; fl.type = type; fl.frequency.setValueAtTime(freq, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  }
  click() { this.noiseBurst(0.012, 3000 + Math.random() * 2500, 0.5); }
  beep() { this.tone(1250, 0.09, 'square', 0.12); }
  done() { this.tone(880, 0.1, 'square', 0.1); this.tone(1320, 0.16, 'square', 0.1, null, 0.12); }
  ui() { this.tone(660, 0.05, 'triangle', 0.15); }
  xray(on) { on ? this.tone(180, 0.35, 'sawtooth', 0.12, 1400) : this.tone(1200, 0.3, 'sawtooth', 0.1, 150); this.noiseBurst(0.25, 800, 0.15, 'bandpass'); }
  thump(soft) { this.tone(soft ? 60 : 75, 0.16, 'sine', soft ? 0.35 : 0.55, 38); }
  whoosh() { this.noiseBurst(0.5, 300, 0.4, 'lowpass', 3000); }
  shutter() { this.noiseBurst(0.05, 2000, 0.6); this.noiseBurst(0.08, 900, 0.4, 'bandpass'); this.tone(2200, 0.05, 'square', 0.06, null, 0.09); }
  humStart() {
    const c = this.ensure(); if (!c || this.hum) return;
    const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), fl = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 95; l.frequency.value = 6; lg.gain.value = 12; l.connect(lg); lg.connect(o.frequency);
    fl.type = 'lowpass'; fl.frequency.value = 700; g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.07, c.currentTime + 0.2);
    o.connect(fl); fl.connect(g); g.connect(this.master); o.start(); l.start(); this.hum = { o, l, g };
  }
  humStop() {
    if (!this.hum || !this.ctx) return; const { o, l, g } = this.hum, t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.stop(t + 0.2); l.stop(t + 0.2); this.hum = null;
  }
}

/* ------------------------------------------------------------------ UI */
function buildUI(host) {
  host.innerHTML = `
<div id="xray-lab" class="xrl" tabindex="-1">
  <div class="xrl-head">
    <span class="xrl-badge">☢ РЕНТГЕН-КАБИНЕТ · ЛИЦЕНЗИЯ №БАБ-0001</span>
    <h2 class="section__title xrl-title">Арбузный рентген</h2>
    <p class="xrl-sub">Просвечиваем арбузы до самой косточки. Крути, режь, сканируй и проверяй на халяльность — перед перепродажей всё должно быть честно.</p>
  </div>
  <div class="xrl-tabs" role="tablist" aria-label="Сорт арбуза">
    ${ORDER.map((k, i) => `<button type="button" class="xrl-tab" role="tab" data-type="${k}" aria-selected="false">${TYPES[k].tab}<kbd>${i + 1}</kbd></button>`).join('')}
  </div>
  <div class="xrl-main">
    <div class="xrl-stage" data-ref="stage">
      <canvas class="xrl-canvas" data-ref="canvas" role="img" aria-label="3D-рентген арбуза: тяни, чтобы крутить"></canvas>
      <div class="xrl-hud xrl-hud--tl"><b>PEREPRODAZHNIKI X-RAY 3000</b><span data-ref="hudParams">80 кВ · 200 мА</span><span data-ref="hudClock"></span><span data-ref="hudSize"></span></div>
      <div class="xrl-hud xrl-hud--tr"><span class="xrl-rec">●</span> <span data-ref="hudMode">ОБЫЧНЫЙ РЕЖИМ</span></div>
      <div class="xrl-stamp" data-ref="stamp" hidden>НЕ ХАЛЯЛЬ</div>
      <div class="xrl-scanstat" data-ref="scanStat">Дыхание: не обнаружено (норма для арбуза)</div>
      <div class="xrl-tip" data-ref="tip" hidden></div>
      <div class="xrl-toast" data-ref="toast"></div>
      <div class="xrl-corner">
        <button type="button" class="xrl-ico" data-act="sound" title="Звук (M)" aria-pressed="true">🔊</button>
        <button type="button" class="xrl-ico" data-act="help" title="Горячие клавиши (H)">?</button>
        <button type="button" class="xrl-ico" data-act="fs" title="Во весь экран (F)">⛶</button>
      </div>
      <div class="xrl-hint">⟲ тяни — крутить · колесо/щипок — зум · тап по косточке — осмотр</div>
      <div class="xrl-loading" data-ref="loading"><div class="xrl-spin">🍉</div><p data-ref="loadingText">${LOADING_LINES[0]}</p></div>
      <div class="xrl-help" data-ref="help" hidden>
        <div class="xrl-help__box">
          <b>Горячие клавиши рентгенолога</b>
          <ul>
            <li><kbd>X</kbd> рентген вкл/выкл</li><li><kbd>1</kbd>–<kbd>4</kbd> выбрать сорт</li>
            <li><kbd>Пробел</kbd> авто-вращение</li><li><kbd>R</kbd> сбросить камеру</li>
            <li><kbd>Q</kbd> сканировать</li><li><kbd>C</kbd> разрезать пополам</li>
            <li><kbd>E</kbd> взрыв-схема</li><li><kbd>P</kbd> пульс косточек</li>
            <li><kbd>S</kbd> скачать снимок</li><li><kbd>F</kbd> во весь экран</li>
            <li><kbd>M</kbd> звук</li><li><kbd>H</kbd> эта подсказка</li>
          </ul>
          <small>Клавиши работают, когда курсор над рентгеном. Бабушка просит не нажимать всё сразу.</small>
          <button type="button" class="xrl-btn" data-act="help">Понятно, бабушка</button>
        </div>
      </div>
    </div>
    <aside class="xrl-panel">
      <div class="xrl-card">
        <div class="xrl-label">Пациент</div>
        <div class="xrl-name" data-ref="name">—</div>
        <div class="xrl-tagline" data-ref="tagline"></div>
        <div class="xrl-count"><span>Кол-во костей на рентгене:</span><b data-ref="count">0</b></div>
        <div class="xrl-breakdown" data-ref="breakdown"></div>
        <dl class="xrl-rows">
          <div><dt>Вес</dt><dd data-ref="weight"></dd></div>
          <div><dt>Плотность</dt><dd data-ref="density"></dd></div>
          <div><dt>Цена</dt><dd><s data-ref="old"></s> <b class="xrl-price" data-ref="price"></b></dd></div>
          <div><dt>Наценка перекупа</dt><dd data-ref="markup"></dd></div>
          <div><dt>Пульс</dt><dd data-ref="pulse">0 уд/мин (норма)</dd></div>
          <div><dt>Доза облучения</dt><dd data-ref="dose">0 мкЗв</dd></div>
        </dl>
        <div class="xrl-halal">
          <div class="xrl-halal__top"><span>Уровень халяльности</span><b data-ref="halalVal">—</b></div>
          <div class="xrl-halal__bar"><i data-ref="halalFill"></i></div>
        </div>
      </div>
      <div class="xrl-card xrl-diag">
        <div class="xrl-label">Заключение рентгенолога-бабушки</div>
        <p data-ref="diag">…</p>
        <div class="xrl-sign">Подпись: <i>Баба Зина, стаж 54 года</i> <span class="xrl-seal">ПЕЧАТЬ</span></div>
        <button type="button" class="xrl-btn" data-act="diag">🔄 Новое заключение</button>
      </div>
    </aside>
  </div>
  <div class="xrl-controls">
    <div class="xrl-row">
      <button type="button" class="xrl-btn xrl-btn--main" data-act="xray" aria-pressed="false">☢ Рентген <kbd>X</kbd></button>
      <button type="button" class="xrl-btn" data-act="scan">📡 Сканировать <kbd>Q</kbd></button>
      <button type="button" class="xrl-btn" data-act="split" aria-pressed="false">🔪 Разрезать пополам <kbd>C</kbd></button>
      <button type="button" class="xrl-btn" data-act="explode" aria-pressed="false">💥 Взрыв-схема <kbd>E</kbd></button>
      <button type="button" class="xrl-btn" data-act="pulse" aria-pressed="false">💓 Пульс <kbd>P</kbd></button>
    </div>
    <div class="xrl-row">
      <button type="button" class="xrl-btn" data-act="rotate" aria-pressed="true">⟳ Авто-вращение</button>
      <button type="button" class="xrl-btn" data-act="reset">⌖ Сброс <kbd>R</kbd></button>
      <span class="xrl-seg"><button type="button" data-act="view" data-view="front">Спереди</button><button type="button" data-act="view" data-view="side">Сбоку</button><button type="button" data-act="view" data-view="top">Сверху</button></span>
      <button type="button" class="xrl-btn" data-act="shot">📸 Скачать снимок <kbd>S</kbd></button>
      <button type="button" class="xrl-btn" data-act="print">🖨 Распечатать</button>
    </div>
    <div class="xrl-sliders">
      <label class="xrl-sl"><span>Напряжение: <b data-ref="kvVal">80 кВ</b> <em data-ref="kvJoke"></em></span><input type="range" min="40" max="150" value="80" data-ref="kv"></label>
      <label class="xrl-sl"><span>Контраст (ток): <b data-ref="maVal">200 мА</b> <em data-ref="maJoke"></em></span><input type="range" min="50" max="400" value="200" data-ref="ma"></label>
      <label class="xrl-sl"><span>Срез ножом: <b data-ref="sliceVal">0%</b>
        <span class="xrl-seg xrl-seg--mini" data-ref="axisSeg"><button type="button" data-axis="x" class="is-on">X</button><button type="button" data-axis="y">Y</button><button type="button" data-axis="z">Z</button></span></span>
        <input type="range" min="0" max="100" value="0" data-ref="slice"></label>
    </div>
    <div class="xrl-row xrl-pal" data-ref="pal">
      <span class="xrl-pal__l">Плёнка:</span>
      ${Object.entries(PALETTES).map(([k, p]) => `<button type="button" class="xrl-chip${k === 'classic' ? ' is-on' : ''}" data-pal="${k}"><i style="background:linear-gradient(90deg,${p.stops.join(',')})"></i>${p.name}</button>`).join('')}
    </div>
  </div>
</div>`;
  const root = host.querySelector('#xray-lab');
  const refs = {}; root.querySelectorAll('[data-ref]').forEach((el) => { refs[el.dataset.ref] = el; });
  refs.root = root; refs.host = host;
  return refs;
}

/* ------------------------------------------------------------------ init */
export async function initXray(target, opts = {}) {
  const host = typeof target === 'string' ? document.querySelector(target) : (target || document.getElementById('xray'));
  if (!host) return null;
  if (host.__xray) return host.__xray;
  host.__xray = { pending: true };
  const ui = buildUI(host);
  let li = 0; const lt = setInterval(() => { li = (li + 1) % LOADING_LINES.length; ui.loadingText.textContent = LOADING_LINES[li]; }, 750);
  const lazy = opts.lazy !== false && host.dataset.xrayLazy !== 'false' && 'IntersectionObserver' in window;
  if (lazy) {
    await new Promise((res) => { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); res(); } }, { rootMargin: '400px' }); io.observe(host); });
  }
  let THREE, OrbitControls;
  try {
    THREE = await import(opts.three || host.dataset.three || THREE_CDN);
    ({ OrbitControls } = await import(opts.orbit || host.dataset.orbit || ORBIT_CDN));
  } catch (e) {
    clearInterval(lt); console.error('[xray] three.js load failed', e);
    ui.loadingText.innerHTML = 'Рентген-аппарат не загрузился (нет связи с CDN). Бабушка проверяет интернет…<br><button type="button" class="xrl-btn">Попробовать ещё</button>';
    ui.loadingText.querySelector('button').onclick = () => { host.__xray = null; initXray(host, opts); };
    return null;
  }
  try {
    const app = createApp(THREE, OrbitControls, ui, opts);
    host.__xray = app;
    setTimeout(() => { clearInterval(lt); ui.loading.classList.add('is-done'); }, 650);
    return app;
  } catch (e) {
    clearInterval(lt); console.error('[xray] init failed', e);
    ui.loadingText.textContent = 'Ваш браузер не тянет рентген (нет WebGL). Бабушка советует обновиться.';
    return null;
  }
}

/* ================================================================== APP */
function createApp(THREE, OrbitControls, ui, opts) {
  const V3 = THREE.Vector3;
  const sfx = new Sfx();
  const canvas = ui.canvas;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  const coarsePointer = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const PR = Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.4 : 1.8);
  renderer.setPixelRatio(PR);
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 200);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
  controls.autoRotate = true; controls.autoRotateSpeed = 1.4; controls.rotateSpeed = 0.8;

  scene.add(new THREE.HemisphereLight(0xeaffea, 0x203018, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(3, 5, 4); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xc8ff8a, 1.4); rimL.position.set(-4, 2, -3); scene.add(rimL);
  const fill = new THREE.DirectionalLight(0xffe0d0, 0.6); fill.position.set(-2, -1, 4); scene.add(fill);

  /* ---------- textures */
  function rindCanvas(stripes = 15) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); const r = rnd(7);
    const grd = g.createLinearGradient(0, 0, 0, 512); grd.addColorStop(0, '#3f7a22'); grd.addColorStop(0.5, '#86c050'); grd.addColorStop(1, '#3f7a22');
    g.fillStyle = grd; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '210,240,160' : '40,90,20'},${r() * 0.22})`; g.fillRect(r() * 1024, r() * 512, 1 + r() * 3, 1 + r() * 3); }
    for (let s = 0; s < stripes; s++) {
      const x0 = (s + 0.5) * 1024 / stripes;
      for (const off of [-1024, 0, 1024]) {
        g.beginPath(); const L = [], R = [];
        for (let y = -8; y <= 520; y += 8) {
          const cx = x0 + off + 16 * Math.sin(y * 0.021 + s * 1.7) + 6 * Math.sin(y * 0.09 + s);
          const w = 15 + 7 * Math.sin(y * 0.04 + s * 2.1) + r() * 9; L.push([cx - w - r() * 6, y]); R.push([cx + w + r() * 6, y]);
        }
        g.moveTo(L[0][0], L[0][1]); L.forEach((p) => g.lineTo(p[0], p[1])); R.reverse().forEach((p) => g.lineTo(p[0], p[1])); g.closePath();
        g.fillStyle = '#1b4710'; g.fill(); g.strokeStyle = 'rgba(20,55,12,.6)'; g.lineWidth = 3; g.stroke();
      }
    }
    return c;
  }
  const rindTex = new THREE.CanvasTexture(rindCanvas()); rindTex.colorSpace = THREE.SRGBColorSpace; rindTex.wrapS = THREE.RepeatWrapping; rindTex.anisotropy = 4;
  const cubeTex = rindTex.clone(); cubeTex.repeat.set(0.33, 1); cubeTex.wrapS = THREE.RepeatWrapping; cubeTex.needsUpdate = true;
  const fleshTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = rnd(3);
    g.fillStyle = '#ef3a4f'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(255,${120 + r() * 80},${130 + r() * 60},${r() * 0.25})`; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 3, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
  })();
  const gridTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128); grd.addColorStop(0, 'rgba(182,240,106,.35)'); grd.addColorStop(1, 'rgba(182,240,106,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(200,255,140,.9)'; g.lineWidth = 1.5;
    for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    g.lineWidth = 4; g.strokeRect(2, 2, 252, 252);
    return new THREE.CanvasTexture(c);
  })();
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64); grd.addColorStop(0, 'rgba(0,0,0,.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  })();

  /* ---------- materials */
  const U = { intensity: { value: 1.0 } };
  const XV = (glow) => `
    #include <common>
    #include <clipping_planes_pars_vertex>
    varying vec3 vN; varying vec3 vV; ${glow ? 'attribute float aGlow; varying float vGlow;' : ''}
    void main(){
      vec3 transformed = position; vec3 objectNormal = normal;
      #ifdef USE_INSTANCING
        transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
        objectNormal = mat3(instanceMatrix) * objectNormal;
      #endif
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
      vN = normalize(normalMatrix * objectNormal); vV = -mvPosition.xyz; ${glow ? 'vGlow = aGlow;' : ''}
      gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
    }`;
  const XF = (glow) => `
    #include <clipping_planes_pars_fragment>
    uniform float uBase; uniform float uRim; uniform float uPow; uniform float uInt;
    varying vec3 vN; varying vec3 vV; ${glow ? 'varying float vGlow;' : ''}
    void main(){
      #include <clipping_planes_fragment>
      vec3 n = normalize(vN); vec3 v = normalize(vV);
      float f = pow(1.0 - abs(dot(n, v)), uPow);
      float val = (uBase + uRim * f) * uInt; ${glow ? 'val += vGlow * 2.5;' : ''}
      gl_FragColor = vec4(vec3(val), val);
    }`;

  function backPatch(mat, hex) {
    const col = new THREE.Color(hex);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uBack = { value: col };
      sh.fragmentShader = 'uniform vec3 uBack;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if(!gl_FrontFacing){ gl_FragColor = vec4(uBack, 1.0); }');
    };
    mat.customProgramCacheKey = () => 'xrl-back';
    return mat;
  }
  function glowPatch(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute float aGlow;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = aGlow;');
      sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.8, 0.2) * vGlow * 2.5;');
    };
    mat.customProgramCacheKey = () => 'xrl-glow';
    return mat;
  }
  function makeMatSet(plane) {
    const clippingPlanes = [plane];
    const S = (o) => new THREE.MeshStandardMaterial(Object.assign({ clippingPlanes }, o));
    const X = (base, rim, pow = 2, glow = false) => new THREE.ShaderMaterial({
      uniforms: { uBase: { value: base }, uRim: { value: rim }, uPow: { value: pow }, uInt: U.intensity },
      vertexShader: XV(glow), fragmentShader: XF(glow), transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, clipping: true, clippingPlanes
    });
    const normal = {
      rind: backPatch(S({ map: rindTex, roughness: 0.36, side: THREE.DoubleSide }), '#d6ebb8'),
      rindCube: backPatch(S({ map: cubeTex, roughness: 0.36, side: THREE.DoubleSide }), '#d6ebb8'),
      flesh: backPatch(S({ map: fleshTex, roughness: 0.75, side: THREE.DoubleSide }), '#ea2f48'),
      seed: glowPatch(S({ color: '#2a170c', roughness: 0.25 })),
      ghost: glowPatch(S({ color: '#f4ead2', roughness: 0.5 })),
      bone: backPatch(S({ color: '#f1e7cf', roughness: 0.55, side: THREE.DoubleSide }), '#d8c6a0'),
      metal: S({ color: '#c9cdd6', metalness: 0.5, roughness: 0.3 }),
      gold: S({ color: '#e7b54a', metalness: 0.55, roughness: 0.3 }),
      dark: S({ color: '#141414', roughness: 0.3 }),
      white: new THREE.MeshBasicMaterial({ color: '#ffffff', clippingPlanes }),
      screen: S({ color: '#0a1a3a', emissive: '#2a6cff', emissiveIntensity: 0.7, roughness: 0.2 }),
      highlight: S({ color: '#ffd76a', emissive: '#ffae00', emissiveIntensity: 0.9 })
    };
    const xray = {
      rind: X(0.035, 0.62, 2.2), rindCube: X(0.035, 0.62, 2.2), flesh: X(0.012, 0.1, 1.6),
      seed: X(0.75, 0.6, 1.2, true), ghost: X(0.28, 0.35, 1.5, true), bone: X(0.42, 0.8, 1.3),
      metal: X(2.4, 0.6, 1.2), gold: X(2.4, 0.6, 1.2), dark: X(0.05, 0.35, 2), white: X(0.02, 0.1, 2),
      screen: X(0.3, 0.4, 2), highlight: X(2.2, 1.2, 1.2)
    };
    return { normal, xray, plane };
  }
  const planeA = new THREE.Plane(new V3(-1, 0, 0), 1e4), planeB = new THREE.Plane(new V3(1, 0, 0), 1e4);
  const matA = makeMatSet(planeA), matB = makeMatSet(planeB);

  /* ---------- state */
  const st = {
    type: 'pig', xray: false, palette: 'classic', axis: 'x', slice: 0, split: 0, splitTarget: 0, ex: 0, exTarget: 0,
    pulse: false, dose: 0, flash: 0, scan: null, selected: null, diagIdx: -1, buildSeed: 1, hover: false, counted: 0
  };
  let A = null, B = null, info = null; // halves + model info

  /* ---------- geometry helpers */
  const Y = new V3(0, 1, 0);
  function sphereGeo(seg = 64) { const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)); g.rotateZ(Math.PI / 2); return g; } // poles on X → stripes along length
  function roundedBox(w, h, d, r, seg = 20) {
    const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal;
    const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, v = new V3(), inner = new V3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); inner.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
      v.sub(inner).normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(inner); p.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }
  function seedGeo(S) {
    const g = new THREE.SphereGeometry(1, 12, 9), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y > 0 ? 1 - 0.45 * y : 1; p.setXYZ(i, p.getX(i) * 0.55 * k * S, y * S, p.getZ(i) * 0.28 * k * S); }
    g.computeVertexNormals(); return g;
  }
  function M(geo, kind, o = {}) {
    const m = new THREE.Mesh(geo, null);
    m.userData.kind = kind; m.userData.pickType = o.pick || 'shell'; m.userData.label = o.label || '';
    if (o.p) m.position.set(o.p[0], o.p[1], o.p[2]);
    if (o.r) m.rotation.set(o.r[0], o.r[1], o.r[2]);
    if (o.s !== undefined) Array.isArray(o.s) ? m.scale.set(o.s[0], o.s[1], o.s[2]) : m.scale.setScalar(o.s);
    return m;
  }
  function randDir(r) { const u = r() * 2 - 1, t = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); return new V3(s * Math.cos(t), u, s * Math.sin(t)); }
  function ellipsoidSeeds(n, rad, rMin, rMax, r, center = new V3(), reject = null) {
    const out = []; let guard = 0;
    while (out.length < n && guard++ < n * 60) {
      const d = randDir(r), k = rMin + (rMax - rMin) * Math.sqrt(r());
      const p = new V3(d.x * rad[0] * k, d.y * rad[1] * k, d.z * rad[2] * k).add(center);
      if (reject && reject(p)) continue;
      const dir = p.clone().sub(center).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(Y, dir).multiply(new THREE.Quaternion().setFromAxisAngle(Y, r() * Math.PI));
      out.push({ p, q, s: 0.85 + r() * 0.3, dir, k: 0.6 + r() * 1.3 });
    }
    return out;
  }
  function seedSet(group, list, kind, S, tag) {
    const geo = seedGeo(S), n = Math.max(1, list.length);
    const glowArr = new Float32Array(n); const glow = new THREE.InstancedBufferAttribute(glowArr, 1); glow.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aGlow', glow);
    const mesh = new THREE.InstancedMesh(geo, null, n); mesh.count = list.length;
    mesh.userData.kind = kind; mesh.userData.pickType = kind; mesh.userData.tag = tag || '';
    mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const m4 = new THREE.Matrix4(), sc = new V3();
    list.forEach((d, i) => { mesh.setMatrixAt(i, m4.compose(d.p, d.q, sc.setScalar(d.s))); });
    group.add(mesh);
    return { mesh, list, glow, glowArr, kind };
  }

  /* ---------- builders (deterministic per seed, so both halves match) */
  function build(type, seed, hiddenIdx, egg) {
    const r = rnd(seed); const g = new THREE.Group();
    const res = { group: g, seedSets: [], bones: [], movers: [], boneCount: 0, seedCount: 0, ghostCount: 0, hidden: null, egg: false, frontDir: new V3(0, 0.08, 1), sideDir: new V3(1, 0.08, 0) };
    const bone = (geo, o, label, count = true) => { const m = M(geo, 'bone', Object.assign({ pick: 'bone', label }, o)); m.userData.p0 = m.position.toArray(); m.userData.bid = res.bones.length; res.bones.push(m); res.movers.push(m); if (count) res.boneCount++; m.userData.counted = count; g.add(m); return m; };

    if (type === 'pig') {
      res.frontDir = new V3(1, 0.1, 0.02); res.sideDir = new V3(0, 0.12, 1);
      const sg = sphereGeo();
      g.add(M(sg, 'rind', { s: [1.35, 0.95, 0.95], label: 'Свиная корка арбуза. Полосатая, но НЕ ХАЛЯЛЬ.' }));
      g.add(M(sg, 'flesh', { s: [1.35 * 0.93, 0.95 * 0.93, 0.95 * 0.93], pick: 'flesh', label: 'Мякоть свиного арбуза. Сладкая, с лёгким хрюком.' }));
      g.add(M(sg, 'rind', { p: [1.38, 0.3, 0], s: 0.62, label: 'Голова. Смотрит с укором.' }));
      g.add(M(sg, 'flesh', { p: [1.38, 0.3, 0], s: 0.57, pick: 'flesh', label: 'Мякоть головы. Мозгов не обнаружено — арбуз же.' }));
      const sn = new THREE.CylinderGeometry(0.26, 0.29, 0.36, 40); sn.rotateZ(-Math.PI / 2);
      g.add(M(sn, ['rind', 'flesh', 'flesh'], { p: [1.98, 0.18, 0], label: 'Пятачок из арбузной мякоти. Сочный.' }));
      const nos = new THREE.SphereGeometry(1, 16, 12);
      [-1, 1].forEach((z) => g.add(M(nos, 'dark', { p: [2.16, 0.18, z * 0.1], s: [0.025, 0.075, 0.045], label: 'Ноздря. Обе на месте.' })));
      [-1, 1].forEach((z) => {
        g.add(M(nos, 'dark', { p: [1.84, 0.58, z * 0.265], s: 0.068, label: 'Глаз. Видел некоторое дерьмо на бахче.' }));
        g.add(M(nos, 'white', { p: [1.895, 0.61, z * 0.29], s: 0.022 }));
        const ear = new THREE.ConeGeometry(0.22, 0.42, 24);
        g.add(M(ear, 'rind', { p: [1.2, 0.84, z * 0.32], r: [z * 0.5, 0, -0.55], s: [1, 1, 0.35], label: 'Ухо. Слышит, как вы считаете деньги.' }));
      });
      const leg = new THREE.CylinderGeometry(0.17, 0.15, 0.55, 28), hoof = new THREE.CylinderGeometry(0.155, 0.165, 0.11, 28);
      const legPos = [[0.72, 0.42], [0.72, -0.42], [-0.72, 0.42], [-0.72, -0.42]];
      legPos.forEach(([x, z]) => { g.add(M(leg, 'rind', { p: [x, -0.82, z], label: 'Нога. Арбуз на ножках — сам дойдёт до покупателя.' })); g.add(M(hoof, 'dark', { p: [x, -1.14, z], label: 'Копытце. Отполировано бабушкой.' })); });
      const tailPts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 2 * 2.5; tailPts.push(new V3(-1.27 - 0.42 * t, 0.32 + 0.1 * Math.sin(a), 0.1 * Math.cos(a) - 0.1)); }
      const tailCurve = new THREE.CatmullRomCurve3(tailPts);
      g.add(M(new THREE.TubeGeometry(tailCurve, 80, 0.045, 10), 'rind', { label: 'Хвостик. Закручен на 2,5 оборота — признак спелости.' }));
      g.add(M(nos, 'rind', { p: tailPts[40].toArray(), s: 0.05 }));
      // --- skeleton
      bone(new THREE.SphereGeometry(1, 24, 18), { p: [1.42, 0.33, 0], s: [0.42, 0.31, 0.29] }, 'Свиной череп. 1 шт. Подозрительно умный.');
      const snb = new THREE.CylinderGeometry(0.1, 0.15, 0.5, 16); snb.rotateZ(-Math.PI / 2);
      bone(snb, { p: [1.84, 0.21, 0] }, 'Пятачковая кость. Отвечает за хрюк.');
      bone(new THREE.SphereGeometry(1, 20, 12), { p: [1.63, 0.05, 0], s: [0.36, 0.055, 0.17] }, 'Нижняя челюсть. Жуёт даже корки.');
      const vg = new THREE.SphereGeometry(1, 12, 10), spike = new THREE.BoxGeometry(0.028, 0.11, 0.024);
      for (let i = 0; i < 22; i++) {
        const x = 1.02 - (2.2 * i) / 21, y = 0.5 * Math.sqrt(Math.max(0, 1 - (x / 1.45) ** 2)) * 0.95 + 0.02;
        const v = bone(vg, { p: [x, y, 0], s: [0.06, 0.07, 0.07] }, `Позвонок №${i + 1}. Свиной, ${i < 7 ? 'шейный' : i < 18 ? 'грудной' : 'поясничный'}.`);
        const sp = M(spike, 'bone', { pick: 'bone', label: v.userData.label, p: [0, 1.3, 0], s: [1 / 0.06, 1 / 0.07, 1 / 0.07] }); v.add(sp);
      }
      for (let i = 0; i < 9; i++) { const p = tailCurve.getPoint(0.04 + (i / 8) * 0.9); bone(vg, { p: p.toArray(), s: 0.03 - i * 0.0015 }, `Хвостовой позвонок №${i + 1}. Крутится сам.`); }
      for (let i = 0; i < 12; i++) {
        const x = 0.78 - (1.36 * i) / 11, f = Math.sqrt(1 - (x / 1.35) ** 2), sy = 0.5 * Math.sqrt(Math.max(0, 1 - (x / 1.45) ** 2)) * 0.95;
        const ry = 0.62 * f, rz = 0.74 * f;
        [-1, 1].forEach((side) => {
          const pts = []; for (let k = 0; k <= 14; k++) { const th = (k / 14) * 2.65; pts.push(new V3(x - 0.08 * Math.sin(th), sy - ry + ry * Math.cos(th), side * rz * Math.sin(th))); }
          bone(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.026, 6), {}, `Ребро №${i + 1} (${side > 0 ? 'левое' : 'правое'}). Идеально для шашлыка, но это арбуз.`);
        });
      }
      bone(new THREE.SphereGeometry(1, 20, 10), { p: [0.18, -0.55, 0], s: [0.62, 0.04, 0.07] }, 'Грудина. Держит рёбра в узде.');
      [-1, 1].forEach((z) => bone(new THREE.SphereGeometry(1, 16, 12), { p: [0.8, 0.02, z * 0.52], r: [0, 0, 0.3], s: [0.2, 0.32, 0.04] }, 'Лопатка. Свиная, широкая.'));
      bone(new THREE.SphereGeometry(1, 20, 14), { p: [-0.82, -0.08, 0], s: [0.22, 0.18, 0.46] }, 'Таз. Свиной, крепкий.');
      const up = new THREE.CylinderGeometry(0.048, 0.042, 0.5, 10), lo = new THREE.CylinderGeometry(0.036, 0.032, 0.42, 10), dg = new THREE.SphereGeometry(1, 10, 8);
      legPos.forEach(([x, z], li) => {
        const nm = ['передняя левая', 'передняя правая', 'задняя левая', 'задняя правая'][li];
        bone(up, { p: [x, -0.4, z] }, `Бедренная кость (${nm}). Хрустит.`);
        bone(lo, { p: [x, -0.86, z] }, `Голень (${nm}). Бегала по бахче.`);
        [-1, 1].forEach((d) => bone(dg, { p: [x + 0.03, -1.12, z + d * 0.05], s: [0.05, 0.04, 0.035] }, `Пальчик копыта (${nm}).`));
      });
      // seeds
      const body = ellipsoidSeeds(110, [1.1, 0.7, 0.7], 0.2, 1, r, new V3(), (p) => p.y > 0.22 && Math.abs(p.z) < 0.14);
      const head = ellipsoidSeeds(14, [0.4, 0.38, 0.38], 0.2, 1, r, new V3(1.38, 0.28, 0));
      const all = body.concat(head);
      res.seedSets.push(seedSet(g, all, 'seed', 0.05));
      res.seedCount = all.length;
    }

    if (type === 'seedless') {
      const sg = sphereGeo(); const rad = [1.15, 1, 1];
      g.add(M(sg, 'rind', { s: rad, label: 'Корка. Косточки через неё бабушка и выковыривала.' }));
      g.add(M(sg, 'flesh', { s: rad.map((v) => v * 0.93), pick: 'flesh', label: 'Мякоть. Ни одной косточки. Почти.' }));
      const ghosts = ellipsoidSeeds(42, [0.85, 0.72, 0.72], 0.3, 1, r);
      res.seedSets.push(seedSet(g, ghosts, 'ghost', 0.04));
      res.ghostCount = ghosts.length;
      if (egg) {
        const p = new V3(0.35, -0.2, 0.42), dir = p.clone().normalize();
        res.seedSets.push(seedSet(g, [{ p, q: new THREE.Quaternion().setFromUnitVectors(Y, dir), s: 0.8, dir, k: 1.5 }], 'seed', 0.05, 'egg'));
        res.seedCount = 1; res.egg = true;
      }
    }

    if (type === 'square') {
      res.frontDir = new V3(0.02, 0.06, 1); res.sideDir = new V3(1, 0.06, 0.02);
      g.add(M(roundedBox(2, 2, 2, 0.26, 18), 'rindCube', { label: 'Кубическая корка. Углы скруглены по ГОСТу.' }));
      g.add(M(roundedBox(1.86, 1.86, 1.86, 0.19, 12), 'flesh', { pick: 'flesh', label: 'Квадратная мякоть. Режется сразу на кубики.' }));
      const list = [], N = 6, step = 0.25;
      for (let ix = 0; ix < N; ix++) for (let iy = 0; iy < N; iy++) for (let iz = 0; iz < N; iz++) {
        const p = new V3((ix - (N - 1) / 2) * step, (iy - (N - 1) / 2) * step, (iz - (N - 1) / 2) * step);
        list.push({ p, q: new THREE.Quaternion(), s: 1, dir: p.lengthSq() ? p.clone().normalize() : Y.clone(), k: 1, grid: [ix + 1, iy + 1, iz + 1] });
      }
      res.seedSets.push(seedSet(g, list, 'seed', 0.055));
      res.seedCount = list.length;
    }

    if (type === 'big') {
      const sg = sphereGeo(72), rad = [1.95, 1.52, 1.52];
      g.add(M(sg, 'rind', { s: rad, label: 'Корка гиганта. Толщина 3 см, выдерживает падение бабушки.' }));
      g.add(M(sg, 'flesh', { s: rad.map((v) => v * 0.94), pick: 'flesh', label: 'Мякоть. Её тут на всю деревню.' }));
      const n = 520 + Math.floor(r() * 170);
      const list = ellipsoidSeeds(n, [1.6, 1.22, 1.22], 0.28, 1, r);
      res.seedSets.push(seedSet(g, list, 'seed', 0.068));
      res.seedCount = list.length;
      const hd = HIDDEN[hiddenIdx % HIDDEN.length]; res.hidden = hd;
      const obj = new THREE.Group(); obj.position.set(0.45, -0.3, 0.35); obj.rotation.set(0.4, 0.7, 0.3);
      const O = (geo, kind, o) => { const m = M(geo, kind, Object.assign({ pick: 'object', label: hd.label }, o)); obj.add(m); return m; };
      if (hd.id === 'phone') {
        O(roundedBox(0.34, 0.66, 0.06, 0.03, 4), 'dark'); O(new THREE.PlaneGeometry(0.28, 0.5), 'screen', { p: [0, 0.03, 0.031] });
        O(new THREE.BoxGeometry(0.26, 0.34, 0.025), 'metal', { p: [0, -0.06, 0] }); O(new THREE.BoxGeometry(0.22, 0.08, 0.02), 'metal', { p: [0, 0.22, 0] });
      } else if (hd.id === 'keys') {
        O(new THREE.TorusGeometry(0.14, 0.018, 10, 32), 'metal');
        [-0.5, 0.45].forEach((a, i) => { const k = new THREE.Group(); k.rotation.z = a; k.position.set(Math.sin(-a) * 0.14, -Math.cos(a) * 0.14, 0); obj.add(k);
          const kk = (geo, p) => { const m = M(geo, 'metal', { pick: 'object', label: hd.label, p }); k.add(m); };
          kk(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 20).rotateX(Math.PI / 2), [0, -0.08, 0]); kk(new THREE.BoxGeometry(0.035, 0.3, 0.015), [0, -0.27, 0]);
          for (let t = 0; t < 3; t++) kk(new THREE.BoxGeometry(0.04, 0.025, 0.015), [0.03, -0.32 + t * 0.06 + i * 0.02, 0]); });
      } else if (hd.id === 'coin') {
        O(new THREE.CylinderGeometry(0.17, 0.17, 0.025, 40).rotateX(Math.PI / 2), 'gold');
      } else {
        O(new THREE.TorusGeometry(0.11, 0.025, 14, 40), 'gold'); O(new THREE.OctahedronGeometry(0.05), 'metal', { p: [0, 0.135, 0] });
      }
      obj.userData.p0 = obj.position.toArray(); res.movers.push(obj); g.add(obj);
    }
    return res;
  }

  /* ---------- material assignment */
  function applyMats(half) {
    const set = half.mats;
    half.group.traverse((o) => {
      const k = o.userData.kind; if (!k) return;
      const lib = st.xray ? set.xray : set.normal;
      const kk = o.userData.hl ? 'highlight' : k;
      o.material = Array.isArray(kk) ? kk.map((x) => lib[x]) : lib[kk];
    });
  }
  function disposeHalf(h) {
    if (!h) return; scene.remove(h.group);
    h.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh && o.dispose) o.dispose(); });
  }

  /* ---------- scanner + shadow */
  const scanner = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gridTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: 0xffffff }));
  scanner.visible = false; scene.add(scanner);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, color: 0x000000 }));
  scene.add(shadow);

  /* ---------- post-processing (X-ray film look) */
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const hexV = (h) => { const n = parseInt(h.slice(1), 16); return new V3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
  const post = new THREE.ShaderMaterial({
    uniforms: { tScene: { value: rt.texture }, uMode: { value: 0 }, uTime: { value: 0 }, uContrast: { value: 1 }, uFlash: { value: 0 }, uRes: { value: new THREE.Vector2(4, 4) }, uStops: { value: PALETTES.classic.stops.map(hexV) } },
    depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tScene; uniform float uMode, uTime, uContrast, uFlash; uniform vec2 uRes; uniform vec3 uStops[5]; varying vec2 vUv;
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      vec3 ramp(float t){ t = clamp(t, 0.0, 1.0) * 4.0;
        if (t < 1.0) return mix(uStops[0], uStops[1], t); if (t < 2.0) return mix(uStops[1], uStops[2], t - 1.0);
        if (t < 3.0) return mix(uStops[2], uStops[3], t - 2.0); return mix(uStops[3], uStops[4], t - 3.0); }
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      void main(){
        vec4 s = texture2D(tScene, vUv); vec2 p = vUv - 0.5; float asp = uRes.x / uRes.y;
        vec3 col;
        if (uMode < 0.5) {
          float d = length(p * vec2(asp, 1.0));
          vec3 bg = mix(vec3(0.10, 0.25, 0.15), vec3(0.025, 0.07, 0.045), clamp(d * 1.35, 0.0, 1.0));
          col = srgb(aces(s.rgb * 1.05)) + bg * (1.0 - clamp(s.a, 0.0, 1.0));
          col *= 1.0 - dot(p, p) * 0.5;
        } else {
          float l = dot(s.rgb, vec3(0.3333));
          l = 1.0 - exp(-l * 1.7);
          l = clamp((l - 0.12) * uContrast + 0.12, 0.0, 1.0);
          float g = hash(floor(vUv * uRes) + fract(uTime * 7.13) * 91.7) - 0.5;
          l += g * 0.09;
          float sw = fract(uTime * 0.16); float band = exp(-pow((vUv.y - (1.15 - sw * 1.3)) * 22.0, 2.0));
          l += band * 0.06 + band * l * 0.6;
          l *= 0.93 + 0.07 * sin(vUv.y * uRes.y * 1.5708);
          vec2 gp = fract(vUv * uRes / (52.0 * ${PR.toFixed(1)}));
          l += (step(gp.x, 0.018) + step(gp.y, 0.018)) * 0.035;
          l *= smoothstep(0.95, 0.28, length(p * vec2(mix(1.0, asp, 0.5), 1.0)));
          col = ramp(l);
        }
        col += uFlash;
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const postScene = new THREE.Scene(); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); quad.frustumCulled = false; postScene.add(quad);

  /* ---------- model switching */
  let bounds = new THREE.Box3(), center = new V3(), radius = 1;
  function setType(type, opt = {}) {
    if (!TYPES[type]) return;
    const T = TYPES[type];
    st.type = type; st.selected = null; hideTip();
    st.buildSeed = opt.keepSeed ? st.buildSeed : (Math.random() * 1e9) | 0;
    const hiddenIdx = Math.floor(Math.random() * HIDDEN.length);
    const egg = type === 'seedless' && (opt.egg ?? Math.random() < 0.2);
    disposeHalf(A); disposeHalf(B);
    A = Object.assign(build(type, st.buildSeed, hiddenIdx, egg), { mats: matA });
    B = Object.assign(build(type, st.buildSeed, hiddenIdx, egg), { mats: matB });
    info = A;
    scene.add(A.group, B.group); applyMats(A); applyMats(B);
    A.group.updateMatrixWorld(true);
    bounds = new THREE.Box3().setFromObject(A.group); bounds.getCenter(center);
    radius = bounds.getSize(new V3()).length() / 2;
    shadow.position.set(center.x, bounds.min.y + 0.005, center.z);
    const sz = bounds.getSize(new V3()); shadow.scale.set(sz.x * 1.5, 1, sz.z * 1.6);
    st.ex = 0; st.exTarget = 0; st.split = 0; st.splitTarget = 0; st.scan = null; scanner.visible = false; sfx.humStop();
    setPressed('explode', false); setPressed('split', false); ui.slice.disabled = false;
    updatePlanes(); updateDynamics(0, true);
    controls.minDistance = radius * 1.25; controls.maxDistance = radius * 6;
    resetCamera(true);
    // UI
    ui.root.querySelectorAll('.xrl-tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.type === type)));
    ui.root.dataset.xrlType = type;
    ui.name.textContent = T.name; ui.tagline.textContent = T.tagline; ui.weight.textContent = T.weight; ui.density.textContent = T.density;
    ui.price.textContent = T.price; ui.old.textContent = T.old; ui.markup.textContent = T.markup;
    ui.halalVal.textContent = T.halal ? `${T.halal}% · ХАЛЯЛЬ` : '0% · НЕ ХАЛЯЛЬ';
    ui.halalFill.style.width = '0%'; requestAnimationFrame(() => { ui.halalFill.style.width = Math.max(T.halal, 3) + '%'; });
    ui.halalFill.classList.toggle('is-bad', !T.halal);
    ui.stamp.hidden = type !== 'pig';
    ui.hudSize.textContent = `Габариты: ${fmt(sz.x * 20)}×${fmt(sz.y * 20)}×${fmt(sz.z * 20)} см`;
    countTo(totalCount(), 900);
    ui.breakdown.textContent = breakdownText();
    ui.scanStat.textContent = 'Дыхание: не обнаружено (норма для арбуза)';
    st.diagIdx = -1; newDiag();
    if (!opt.silent) toast(type === 'pig' ? '🐷 Внимание: пациент НЕ ХАЛЯЛЬ' : pick(NO_BREATH));
  }
  const totalCount = () => info.seedCount + info.boneCount;
  function breakdownText() {
    const parts = [];
    if (info.boneCount) parts.push(`${info.boneCount} ${plural(info.boneCount, KOSTI)} свиньи`);
    parts.push(`${info.seedCount} ${plural(info.seedCount, KOST)}`);
    if (info.ghostCount) parts.push(`${info.ghostCount} белых недокосточек (не считаются, стесняются)`);
    if (info.hidden) parts.push(`+1 посторонний предмет ⚠`);
    if (st.type === 'seedless' && !info.egg) parts.push('косточки удалены бабушкой вручную');
    if (st.type === 'square') parts.push('сетка 6×6×6 по ГОСТу');
    return parts.join(' · ');
  }
  let countAnim = 0;
  function countTo(n, ms) {
    const from = st.counted, t0 = performance.now(); cancelAnimationFrame(countAnim);
    const stepF = (t) => { const k = clamp((t - t0) / ms, 0, 1); st.counted = Math.round(from + (n - from) * ease(k)); ui.count.textContent = fmt(st.counted); if (k < 1) countAnim = requestAnimationFrame(stepF); };
    countAnim = requestAnimationFrame(stepF);
  }
  let typeTimer = 0;
  function newDiag() {
    const T = TYPES[st.type]; let txt;
    if (st.type === 'seedless' && info.egg && st.diagIdx === -1) { txt = T.eggDiag; st.diagIdx = 99; }
    else { let i; do { i = Math.floor(Math.random() * T.diags.length); } while (i === st.diagIdx && T.diags.length > 1); st.diagIdx = i; txt = T.diags[i]; }
    txt = txt.replace(/\{item\}/g, info.hidden ? info.hidden.name : 'что-то');
    st.diagText = txt;
    clearInterval(typeTimer); let k = 0; ui.diag.textContent = '';
    typeTimer = setInterval(() => { k += 2; ui.diag.textContent = txt.slice(0, k); if (k >= txt.length) clearInterval(typeTimer); }, 16);
  }

  /* ---------- planes / dynamics */
  const AX = { x: new V3(1, 0, 0), y: new V3(0, 1, 0), z: new V3(0, 0, 1) };
  function updatePlanes() {
    const ax = AX[st.axis], c = center.dot(ax);
    const min = bounds.min.dot(ax) - 0.01, max = bounds.max.dot(ax) + 0.01;
    const d = ease(clamp(st.split, 0, 1)) * radius * 0.55;
    let s;
    if (st.splitTarget > 0 || st.split > 0.001) s = c;
    else s = st.slice <= 0 ? 1e4 : max - (st.slice / 100) * (max - min);
    // half A keeps ax·p <= s (shifted by -d), half B keeps ax·p >= s (shifted by +d)
    planeA.normal.copy(ax).negate(); planeA.constant = s - d;
    planeB.normal.copy(ax); planeB.constant = -(s + d);
    A.group.position.copy(ax).multiplyScalar(-d); B.group.position.copy(ax).multiplyScalar(d);
    B.group.visible = st.split > 0.001 || st.splitTarget > 0;
  }
  const _m = new THREE.Matrix4(), _s = new V3(), _p = new V3();
  function beat(t) { const ph = (t * 1.2) % 1; return Math.exp(-(((ph - 0.05) / 0.05) ** 2)) + 0.6 * Math.exp(-(((ph - 0.27) / 0.05) ** 2)); }
  function updateDynamics(t, force) {
    const pulsing = st.pulse; const exA = ease(clamp(st.ex, 0, 1));
    const needM = force || pulsing || st.exAnimating; const ps = pulsing ? 1 + 0.38 * beat(t) : 1;
    for (const H of [A, B]) {
      H.seedSets.forEach((ss) => {
        if (needM) {
          ss.list.forEach((d, i) => { _p.copy(d.p).addScaledVector(d.dir, exA * d.k * radius * 0.6); ss.mesh.setMatrixAt(i, _m.compose(_p, d.q, _s.setScalar(d.s * ps))); });
          ss.mesh.instanceMatrix.needsUpdate = true; ss.mesh.boundingSphere = null;
        }
      });
      if (needM) H.movers.forEach((m) => { const p0 = m.userData.p0; _p.set(p0[0], p0[1], p0[2]); const dir = _p.clone().sub(center); const L = dir.length() || 1; m.position.copy(_p).addScaledVector(dir.divideScalar(L), exA * radius * 0.45 * (0.6 + 0.4 * Math.min(1, L))); });
    }
  }
  function updateGlow(dt) {
    A.seedSets.forEach((ss, si) => {
      let any = false; const arr = ss.glowArr, arrB = B.seedSets[si].glowArr;
      for (let i = 0; i < ss.list.length; i++) {
        const sel = st.selected && st.selected.si === si && st.selected.i === i ? 1 : 0;
        const v = Math.max(sel, arr[i] - dt * 1.6); if (v !== arr[i]) { arr[i] = v; arrB[i] = v; any = true; }
      }
      if (any) { ss.glow.needsUpdate = true; B.seedSets[si].glow.needsUpdate = true; }
    });
  }

  /* ---------- camera */
  let camTween = null;
  function viewDir(name) { if (name === 'front') return info.frontDir.clone(); if (name === 'side') return info.sideDir.clone(); if (name === 'top') return new V3(0.001, 1, 0.002); return new V3(0.8, 0.42, 1.05); }
  function camDist() { const fov = (camera.fov * Math.PI) / 180; const a = Math.min(1, camera.aspect); return (radius / Math.sin(fov / 2)) * 1.02 / Math.max(0.6, a) * 0.8; }
  function goView(name, instant) {
    const to = viewDir(name).normalize().multiplyScalar(camDist()).add(center);
    controls.target.copy(center);
    if (instant) { camera.position.copy(to); controls.update(); camTween = null; return; }
    camTween = { from: camera.position.clone(), to, t: 0 };
  }
  function resetCamera(instant) { goView('default', instant); }

  /* ---------- picking */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pickAt(cx, cy) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const halves = [A]; if (B.group.visible) halves.push(B);
    let best = null;
    for (const H of halves) {
      const hits = ray.intersectObject(H.group, true);
      for (const h of hits) {
        if (H.mats.plane.distanceToPoint(h.point) < -1e-4) continue;
        const pt = h.object.userData.pickType;
        if (!pt) continue;
        if (st.xray && (pt === 'shell' || pt === 'flesh')) continue;
        if (!h.object.userData.label && !h.object.isInstancedMesh) continue;
        if (!best || h.distance < best.h.distance) best = { h, H };
        break;
      }
    }
    return best;
  }
  function clearHighlight() {
    [A, B].forEach((H) => H.bones.forEach((b) => { if (b.userData.hl) { b.userData.hl = false; b.children.forEach((c) => (c.userData.hl = false)); } }));
  }
  function onPick(cx, cy) {
    const res = pickAt(cx, cy); clearHighlight(); st.selected = null;
    if (!res) { hideTip(); applyMats(A); applyMats(B); return; }
    const o = res.h.object; let html;
    if (o.isInstancedMesh) {
      const si = res.H.seedSets.findIndex((s) => s.mesh === o), i = res.h.instanceId, d = res.H.seedSets[si].list[i];
      st.selected = { si, i };
      const r = rnd(i * 131 + 7);
      if (o.userData.kind === 'ghost') html = `<b>Недокосточка №${i + 1}</b><br>Белая, мягкая, стеснительная.<br>В подсчёт не входит.`;
      else if (o.userData.tag === 'egg') html = `<b>Косточка №1 (единственная!)</b><br>Бабушка её пропустила.<br>Состояние: <i>прячется</i>. Скидка 3 ₽.`;
      else if (d.grid) html = `<b>Косточка [${d.grid.join(';')}]</b><br>Координаты по ГОСТу. Стоит ровно.<br>Состояние: <i>дисциплинированное</i>`;
      else html = `<b>Косточка №${i + 1}</b><br>Состояние: <i>${pick(SEED_STATES, r)}</i><br>Вес: 0,0${2 + Math.floor(r() * 7)} г · Всхожесть: ${40 + Math.floor(r() * 60)}%`;
      sfx.beep();
    } else {
      let m = o; if (m.parent && m.parent.userData.pickType === 'bone' && m.userData.p0 === undefined && m.parent.userData.p0) m = m.parent;
      const pt = o.userData.pickType;
      if (pt === 'bone') {
        const bid = m.userData.bid;
        [A, B].forEach((H) => { const b = H.bones[bid]; if (b) { b.userData.hl = true; b.children.forEach((c) => (c.userData.hl = true)); } });
        html = `<b>${o.userData.label}</b><br>Состояние: <i>${pick(BONE_STATES)}</i>`;
        sfx.beep();
      } else if (pt === 'object') { html = `<b>⚠ Посторонний предмет</b><br>${o.userData.label}`; sfx.done(); }
      else { html = `<b>${o.userData.label}</b>`; sfx.ui(); }
    }
    applyMats(A); applyMats(B);
    showTip(html, cx, cy);
  }
  let tipTimer = 0;
  function showTip(html, cx, cy) {
    const sr = ui.stage.getBoundingClientRect(); ui.tip.innerHTML = html; ui.tip.hidden = false;
    const w = ui.tip.offsetWidth, h = ui.tip.offsetHeight;
    let x = cx - sr.left + 14, y = cy - sr.top + 14;
    if (x + w > sr.width - 8) x = cx - sr.left - w - 14; if (y + h > sr.height - 8) y = cy - sr.top - h - 14;
    ui.tip.style.left = clamp(x, 8, sr.width - w - 8) + 'px'; ui.tip.style.top = clamp(y, 8, sr.height - h - 8) + 'px';
    clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 6000);
  }
  function hideTip() { ui.tip.hidden = true; }

  /* ---------- toast */
  let toastTimer = 0;
  function toast(t, ms = 1800) { ui.toast.textContent = t; ui.toast.classList.add('is-on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => ui.toast.classList.remove('is-on'), ms); }

  /* ---------- actions */
  function setPressed(act, v) { ui.root.querySelectorAll(`[data-act="${act}"]`).forEach((b) => { b.setAttribute('aria-pressed', String(v)); b.classList.toggle('is-on', !!v); }); }
  function setXray(on) {
    st.xray = on; applyMats(A); applyMats(B);
    post.uniforms.uMode.value = on ? 1 : 0; st.flash = 0.9; shadow.visible = !on;
    ui.root.classList.toggle('is-xray', on); setPressed('xray', on);
    ui.hudMode.textContent = on ? 'РЕНТГЕН · ИДЁТ ЗАПИСЬ' : 'ОБЫЧНЫЙ РЕЖИМ';
    sfx.xray(on); if (on) toast(pick(NO_BREATH));
  }
  function setPalette(k) {
    if (!PALETTES[k]) return; st.palette = k; post.uniforms.uStops.value = PALETTES[k].stops.map(hexV);
    ui.pal.querySelectorAll('.xrl-chip').forEach((c) => c.classList.toggle('is-on', c.dataset.pal === k));
    ui.root.dataset.xrlPal = k; if (!st.xray) setXray(true); else { st.flash = 0.4; sfx.ui(); }
  }
  function startScan() {
    if (st.scan) return;
    if (!st.xray) setXray(true);
    const items = [];
    const visibleHalves = B.group.visible ? [A, B] : [A];
    const okP = (p) => visibleHalves.some((H) => H.mats.plane.distanceToPoint(_p.copy(p).add(H.group.position)) >= 0);
    A.seedSets.forEach((ss, si) => { if (ss.kind === 'ghost') return; ss.list.forEach((d, i) => { if (okP(d.p)) items.push({ y: d.p.y, si, i, type: 'seed' }); }); });
    A.bones.forEach((b) => { if (!b.userData.counted) return; const p = new V3().fromArray(b.userData.p0); if (okP(p)) items.push({ y: p.y, type: 'bone' }); });
    if (A.hidden) items.push({ y: A.movers[A.movers.length - 1].userData.p0[1], type: 'object' });
    items.sort((a, b) => b.y - a.y);
    const sz = bounds.getSize(new V3());
    scanner.scale.set(sz.x * 1.35, 1, sz.z * 1.35); scanner.position.set(center.x, bounds.max.y, center.z); scanner.visible = true;
    st.scan = { t: 0, dur: 2.6 + Math.min(2.2, items.length / 400), items, idx: 0, seeds: 0, bones: 0, obj: 0, lastClick: 0 };
    st.counted = 0; ui.count.textContent = '0'; sfx.humStart(); setPressed('scan', true);
    st.dose += 0.4;
  }
  function stepScan(dt, now) {
    const S = st.scan; if (!S) return;
    S.t += dt; const k = clamp(S.t / S.dur, 0, 1);
    const y = bounds.max.y + 0.05 - (bounds.max.y - bounds.min.y + 0.1) * k;
    scanner.position.y = y; scanner.material.opacity = 0.8 + 0.2 * Math.sin(now * 0.03);
    let newSeeds = 0;
    while (S.idx < S.items.length && S.items[S.idx].y >= y) {
      const it = S.items[S.idx++];
      if (it.type === 'seed') { S.seeds++; newSeeds++; A.seedSets[it.si].glowArr[it.i] = 1; B.seedSets[it.si].glowArr[it.i] = 1; A.seedSets[it.si].glow.needsUpdate = B.seedSets[it.si].glow.needsUpdate = true; }
      else if (it.type === 'bone') { S.bones++; newSeeds++; }
      else { S.obj++; toast('⚠ Обнаружен посторонний предмет!'); sfx.done(); }
    }
    if (newSeeds && now - S.lastClick > 30) { S.lastClick = now; sfx.click(); }
    const found = S.seeds + S.bones; st.counted = found; ui.count.textContent = fmt(found);
    const parts = [`📡 Сканирование… ${Math.round(k * 100)}% · найдено ${fmt(S.seeds)} ${plural(S.seeds, KOST)}`];
    if (info.boneCount) parts.push(`${fmt(S.bones)} ${plural(S.bones, KOSTI)}`);
    ui.scanStat.textContent = parts.join(' и ');
    if (k >= 1) {
      st.scan = null; scanner.visible = false; sfx.humStop(); sfx.done(); setPressed('scan', false);
      let msg = `✅ Готово: ${fmt(found)} ${info.boneCount ? plural(found, KOSTI) : plural(found, KOST)} на снимке.`;
      if (st.type === 'seedless' && !found) msg = '✅ Костей не обнаружено. Бабушка поработала на совесть.';
      if (st.type === 'seedless' && found) msg = '⚠ Найдена 1 косточка! Бабушка, как так?!';
      if (S.obj) msg += ` + посторонний предмет: ${info.hidden.name}!`;
      if (st.type === 'pig') msg += ' Свинья подтверждена. НЕ ХАЛЯЛЬ.';
      ui.scanStat.textContent = msg; toast(msg.replace(/^. /, ''), 2600);
    }
  }
  function toggleSplit() {
    const on = !(st.splitTarget > 0); st.splitTarget = on ? 1 : 0; setPressed('split', on);
    ui.slice.disabled = on; if (on) { ui.slice.value = 50; ui.sliceVal.textContent = 'пополам'; } else { ui.slice.value = st.slice; ui.sliceVal.textContent = st.slice + '%'; }
    sfx.whoosh(); toast(on ? '🔪 Бабушка режет пополам…' : 'Склеиваем обратно скотчем…');
  }
  function toggleExplode() { st.exTarget = st.exTarget ? 0 : 1; st.exAnimating = true; setPressed('explode', !!st.exTarget); sfx.whoosh(); if (st.exTarget) toast(st.type === 'seedless' ? '💥 Взрывать особо нечего…' : '💥 Косточки разлетаются!'); }
  function togglePulse() { st.pulse = !st.pulse; setPressed('pulse', st.pulse); if (!st.pulse) { updateDynamics(0, true); ui.pulse.textContent = '0 уд/мин (норма)'; } else toast('💓 Косточки волнуются'); }
  function toggleRotate(v) { controls.autoRotate = v ?? !controls.autoRotate; setPressed('rotate', controls.autoRotate); }
  function toggleSound() { sfx.on = !sfx.on; if (!sfx.on) sfx.humStop(); const b = ui.root.querySelector('[data-act="sound"]'); b.textContent = sfx.on ? '🔊' : '🔇'; b.setAttribute('aria-pressed', String(sfx.on)); toast(sfx.on ? 'Звук включён' : 'Тишина в кабинете'); }
  function toggleHelp(v) { ui.help.hidden = v === undefined ? !ui.help.hidden : !v; }
  function isFs() { return document.fullscreenElement === ui.root || document.webkitFullscreenElement === ui.root || ui.root.classList.contains('is-pseudo-fs'); }
  function toggleFs() {
    if (isFs()) { if (ui.root.classList.contains('is-pseudo-fs')) { ui.root.classList.remove('is-pseudo-fs'); document.documentElement.classList.remove('xrl-noscroll'); onResize(); } else (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    const req = ui.root.requestFullscreen || ui.root.webkitRequestFullscreen;
    if (req) { Promise.resolve(req.call(ui.root)).catch(() => pseudo()); } else pseudo();
    function pseudo() { ui.root.classList.add('is-pseudo-fs'); document.documentElement.classList.add('xrl-noscroll'); onResize(); }
  }
  document.addEventListener('fullscreenchange', () => { ui.root.classList.toggle('is-fs', document.fullscreenElement === ui.root); setTimeout(onResize, 50); });

  /* ---------- snapshot */
  function snapshotCanvas() {
    render(performance.now());
    const W = canvas.width, H = canvas.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(canvas, 0, 0);
    const s = Math.max(1, W / 900), T = TYPES[st.type], dt = new Date();
    const d2 = (n) => String(n).padStart(2, '0');
    const dateStr = `${d2(dt.getDate())}.${d2(dt.getMonth() + 1)}.${dt.getFullYear()} ${d2(dt.getHours())}:${d2(dt.getMinutes())}`;
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, 64 * s);
    g.fillStyle = st.xray ? '#bfefff' : '#d9ffc0'; g.font = `700 ${18 * s}px ui-monospace, Menlo, Consolas, monospace`; g.textBaseline = 'top';
    g.fillText('РЕНТГЕН-КАБИНЕТ «PEREPRODAZHNIKI»', 14 * s, 10 * s);
    g.font = `${13 * s}px ui-monospace, Menlo, Consolas, monospace`;
    g.fillText(`Пациент: ${T.name} · Вес: ${T.weight} · Дата: ${dateStr}`, 14 * s, 36 * s);
    g.textAlign = 'right'; g.fillText(`Снимок №${(st.buildSeed % 9000) + 1000} · ${st.xray ? PALETTES[st.palette].name : 'фото'}`, W - 14 * s, 12 * s);
    g.fillText(`Костей на рентгене: ${fmt(totalCount())}`, W - 14 * s, 36 * s); g.textAlign = 'left';
    // diagnosis footer
    const words = (st.diagText || '').split(' '), lines = []; let line = '';
    g.font = `${13 * s}px system-ui, Segoe UI, Arial, sans-serif`;
    words.forEach((w) => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > W - 28 * s) { lines.push(line); line = w; } else line = t; }); if (line) lines.push(line);
    const fh = (lines.length * 18 + 30) * s; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, H - fh, W, fh);
    g.fillStyle = '#ffe9a8'; g.font = `700 ${12 * s}px system-ui, Segoe UI, Arial, sans-serif`; g.fillText('Заключение рентгенолога-бабушки:', 14 * s, H - fh + 6 * s);
    g.fillStyle = '#ffffff'; g.font = `${13 * s}px system-ui, Segoe UI, Arial, sans-serif`; lines.forEach((l, i) => g.fillText(l, 14 * s, H - fh + (24 + i * 18) * s));
    // L marker
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `900 ${34 * s}px Arial, sans-serif`; g.fillText('L', 16 * s, 76 * s);
    if (st.type === 'pig') {
      g.save(); g.translate(W - 140 * s, 130 * s); g.rotate(-0.2); g.strokeStyle = '#ff3b4a'; g.fillStyle = '#ff3b4a'; g.lineWidth = 4 * s;
      g.font = `900 ${26 * s}px Impact, Arial Black, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText('НЕ ХАЛЯЛЬ').width; g.strokeRect(-tw / 2 - 12 * s, -22 * s, tw + 24 * s, 44 * s); g.fillText('НЕ ХАЛЯЛЬ', 0, 1 * s); g.restore();
    }
    return c;
  }
  function download(c) {
    const name = `arbuz-xray-${st.type}-${Date.now()}.png`;
    const go = (url) => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
    if (c.toBlob) c.toBlob((b) => { const u = URL.createObjectURL(b); go(u); setTimeout(() => URL.revokeObjectURL(u), 4000); }, 'image/png'); else go(c.toDataURL('image/png'));
  }
  function doShot() { st.flash = 1; sfx.shutter(); download(snapshotCanvas()); toast('📸 Снимок сохранён. Покажите бабушке.'); st.dose += 0.1; }
  function doPrint() {
    st.flash = 1; sfx.shutter(); const url = snapshotCanvas().toDataURL('image/png');
    const w = window.open('', '_blank');
    if (!w) { toast('Браузер не пустил к принтеру — скачиваю снимок'); download(snapshotCanvas()); return; }
    w.document.write(`<!doctype html><title>Рентген арбуза</title><style>body{margin:0;display:flex;justify-content:center;background:#fff}img{max-width:100%;}</style><img src="${url}" onload="setTimeout(()=>{print()},200)">`);
    w.document.close();
  }

  /* ---------- events */
  ui.root.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-type]'); if (tab) { sfx.ui(); setType(tab.dataset.type); return; }
    const pal = e.target.closest('[data-pal]'); if (pal) { setPalette(pal.dataset.pal); return; }
    const axb = e.target.closest('[data-axis]'); if (axb) { st.axis = axb.dataset.axis; ui.axisSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b === axb)); updatePlanes(); sfx.ui(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act !== 'sound') sfx.ensure();
    ({
      xray: () => setXray(!st.xray), scan: startScan, split: toggleSplit, explode: toggleExplode, pulse: togglePulse,
      rotate: () => { toggleRotate(); sfx.ui(); }, reset: () => { resetCamera(); sfx.ui(); }, view: () => { goView(b.dataset.view); sfx.ui(); },
      shot: doShot, print: doPrint, sound: toggleSound, help: () => toggleHelp(), fs: toggleFs, diag: () => { newDiag(); sfx.ui(); }
    }[act] || (() => {}))();
  });
  const kvJ = (v) => v < 60 ? 'слабенько' : v < 100 ? 'по-бабушкиному' : v < 130 ? 'мощно' : 'сосед ругается';
  const maJ = (v) => v < 120 ? 'мутно, как компот' : v < 260 ? 'норм' : v < 340 ? 'резко' : 'глаза бабушки';
  function onSliders() {
    const kv = +ui.kv.value, ma = +ui.ma.value;
    U.intensity.value = kv / 80; post.uniforms.uContrast.value = ma / 200;
    ui.kvVal.textContent = kv + ' кВ'; ui.kvJoke.textContent = kvJ(kv); ui.maVal.textContent = ma + ' мА'; ui.maJoke.textContent = maJ(ma);
    if (!ui.slice.disabled) { st.slice = +ui.slice.value; ui.sliceVal.textContent = st.slice + '%'; }
    ui.hudParams.textContent = `${kv} кВ · ${ma} мА · срез ${ui.slice.disabled ? '50' : st.slice}%`;
    if (A) updatePlanes();
  }
  ['kv', 'ma', 'slice'].forEach((k) => ui[k].addEventListener('input', onSliders));
  ui.kv.addEventListener('change', () => { if (!st.xray) toast('Напряжение подаётся только в режиме рентгена (X)'); });

  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; sfx.ensure(); });
  canvas.addEventListener('pointerup', (e) => {
    if (!down) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (d < 7 && dt < 500) onPick(e.clientX, e.clientY);
  });
  controls.addEventListener('start', () => { camTween = null; });
  ui.root.addEventListener('pointerenter', () => (st.hover = true));
  ui.root.addEventListener('pointerleave', () => (st.hover = false));
  const onKey = (e) => {
    if (!(st.hover || isFs() || ui.root.contains(document.activeElement))) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tg = e.target; if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) && tg.type !== 'range') return;
    const c = e.code; let handled = true;
    if (c === 'KeyX') setXray(!st.xray);
    else if (c === 'KeyR') resetCamera();
    else if (c === 'Space') toggleRotate();
    else if (/^Digit[1-4]$/.test(c) || /^Numpad[1-4]$/.test(c)) setType(ORDER[+c.slice(-1) - 1]);
    else if (c === 'KeyS') doShot();
    else if (c === 'KeyQ') startScan();
    else if (c === 'KeyC') toggleSplit();
    else if (c === 'KeyE') toggleExplode();
    else if (c === 'KeyP') togglePulse();
    else if (c === 'KeyF') toggleFs();
    else if (c === 'KeyM') toggleSound();
    else if (c === 'KeyH' || e.key === '?') toggleHelp();
    else if (c === 'Escape') { toggleHelp(false); hideTip(); if (ui.root.classList.contains('is-pseudo-fs')) toggleFs(); handled = false; }
    else handled = false;
    if (handled) { e.preventDefault(); sfx.ensure(); }
  };
  window.addEventListener('keydown', onKey);

  /* ---------- resize / visibility */
  let visible = true;
  function onResize() {
    const r = ui.stage.getBoundingClientRect(); const w = Math.max(2, Math.floor(r.width)), h = Math.max(2, Math.floor(r.height));
    renderer.setSize(w, h, false); rt.setSize(Math.floor(w * PR), Math.floor(h * PR));
    post.uniforms.uRes.value.set(w * PR, h * PR); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = 'ResizeObserver' in window ? new ResizeObserver(onResize) : null; if (ro) ro.observe(ui.stage); else window.addEventListener('resize', onResize);

  /* ---------- loop */
  let last = performance.now(), raf = 0, lastBeat = 0, prevPh = 0, runningLoop = false;
  function wakeLoop() { if (runningLoop || !visible || document.hidden) return; runningLoop = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  function sleepLoop() { runningLoop = false; cancelAnimationFrame(raf); }
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible) wakeLoop(); else sleepLoop(); }, { rootMargin: '80px 0px' }).observe(ui.stage);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleepLoop(); else wakeLoop(); });
  const d2 = (n) => String(n).padStart(2, '0');
  function render(now) {
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  }
  function frame(now) {
    if (!runningLoop) return;
    if (!visible || document.hidden) { sleepLoop(); return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
    if (camTween) { camTween.t = Math.min(1, camTween.t + dt / 0.7); const k = ease(camTween.t); camera.position.lerpVectors(camTween.from, camTween.to, k); if (camTween.t >= 1) camTween = null; }
    controls.update();
    if (st.exAnimating) { st.ex += (st.exTarget - st.ex) * Math.min(1, dt * 3.2); if (Math.abs(st.ex - st.exTarget) < 0.002) { st.ex = st.exTarget; st.exAnimating = false; updateDynamics(t, true); } }
    const sOld = st.split; st.split += (st.splitTarget - st.split) * Math.min(1, dt * 3.5); if (Math.abs(st.split - st.splitTarget) < 0.002) st.split = st.splitTarget;
    if (st.split !== sOld || st.splitTarget) updatePlanes(); else if (sOld && !st.split) updatePlanes();
    updateDynamics(t, false);
    if (st.pulse) {
      const ph = (t * 1.2) % 1; if ((prevPh < 0.05 && ph >= 0.05) || (prevPh < 0.27 && ph >= 0.27)) sfx.thump(ph > 0.2); prevPh = ph;
      if (now - lastBeat > 500) { lastBeat = now; ui.pulse.textContent = `${70 + Math.floor(Math.random() * 6)} уд/мин (косточки волнуются)`; }
    }
    stepScan(dt, now); updateGlow(dt);
    if (st.xray) st.dose += dt * 0.05;
    if ((now | 0) % 6 === 0 || !frame.n) { const dd = new Date(); ui.hudClock.textContent = `${d2(dd.getDate())}.${d2(dd.getMonth() + 1)}.${dd.getFullYear()} ${d2(dd.getHours())}:${d2(dd.getMinutes())}:${d2(dd.getSeconds())}`; ui.dose.textContent = `${st.dose.toFixed(2).replace('.', ',')} мкЗв (≈ ${(st.dose / 0.1).toFixed(1).replace('.', ',')} 🍌)`; frame.n = 1; }
    st.flash = Math.max(0, st.flash - dt * 2.8); post.uniforms.uFlash.value = st.flash * st.flash * 0.9; post.uniforms.uTime.value = t;
    render(now);
  }

  /* ---------- go */
  onSliders();
  onResize();
  setType(opts.type && TYPES[opts.type] ? opts.type : 'pig', { silent: true });
  if (opts.xray) setXray(true);
  wakeLoop();

  const api = {
    setType, setXray, setPalette, startScan, toggleSplit, toggleExplode, togglePulse, toggleRotate, resetCamera, goView,
    snapshot: () => snapshotCanvas().toDataURL('image/png'),
    setSlice: (v, axis) => { if (axis) { st.axis = axis; ui.axisSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b.dataset.axis === axis)); } ui.slice.value = v; onSliders(); },
    state: st, get info() { return { type: st.type, seeds: info.seedCount, bones: info.boneCount, ghosts: info.ghostCount, hidden: info.hidden && info.hidden.name, egg: info.egg }; },
    destroy() { sleepLoop(); window.removeEventListener('keydown', onKey); if (ro) ro.disconnect(); disposeHalf(A); disposeHalf(B); controls.dispose(); renderer.dispose(); rt.dispose(); sfx.humStop(); ui.host.innerHTML = ''; ui.host.__xray = null; }
  };
  return api;
}

/* ------------------------------------------------------------------ auto-init */
if (typeof document !== 'undefined') {
  const go = () => { const el = document.getElementById('xray'); if (el && !el.hasAttribute('data-xray-manual')) initXray(el); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
}
