// Bard page logic shared by every page variant: data, i18n, rendering into #week, #places, #past, #loc.
// Stretches of coast: forecast point at sea, and distinct tracked turtles within 30 km
const PLACES = [
  { id: 'bu_tinah', lat: 24.62, lon: 53.04, turtles: 36 },
  { id: 'mirfa', lat: 24.29, lon: 53.46, turtles: 17 },
  { id: 'ruwais', lat: 24.29, lon: 52.63, turtles: 13 },
  { id: 'sir_bani_yas', lat: 24.38, lon: 52.54, turtles: 9 },
  { id: 'dalma', lat: 24.54, lon: 52.29, turtles: 5 },
  { id: 'yasat', lat: 24.29, lon: 51.96, turtles: 2 },
  { id: 'sila', lat: 24.21, lon: 51.88, turtles: 2 },
];

const T = {
  en: {
    brand: 'Bard', foundBtn: 'Found a turtle?', langBtn: 'العربية',
    title: 'Will the cold stun turtles on the Al Dhafra coast this week?',
    lede: 'Sudden cold water and strong wind leave sea turtles too weak to swim. They float or wash ashore and die unless someone finds them. Bard shows which days to watch and where to look.',
    weekH: 'This week, worst stretch of coast each day',
    weekSub: 'Risk rises when the sea cools fast, the water is cold for the Gulf, and strong wind blows toward the shore.',
    placesH: 'Where to look first today', placesSub: 'Highest risk first, then where the most tracked turtles live.',
    foundH: 'Found a weak or stranded turtle?',
    s1: 'Keep your distance. Handling it can make injuries worse.', s2: 'Do not pull off barnacles.',
    s3: 'Call 800555 (Abu Dhabi Government) and say exactly where you are.',
    s4: 'Stay nearby and follow their instructions until the rescue team arrives.',
    call: 'Call 800555', whereBtn: 'Show my location to read out',
    locWait: 'Finding your location...', locNo: 'Location is off. Describe the nearest landmark instead.',
    locIs: (la, lo) => `Latitude ${la}, longitude ${lo}`,
    pastH: 'Test it on a real cold spell: January 2025',
    pastSub: 'Around 20 to 22 January 2025, high winds and cold water washed turtles ashore on UAE beaches (Khaleej Times, 22 Jan 2025). This is what Bard would have shown for the Al Dhafra coast.',
    how: 'How the risk is worked out: each day gets points for cooling (0.5 C or more below the warmest of the 4 days before), for cold water (21 C or less, 19 C or less), and for strong wind blowing ashore (28 km/h or more, 38 km/h or more). 0 to 1 points is Low alert (✓), 2 to 3 is Stay alert (!), 4 or more is High alert (!!), but only when the water is cold. These are rules of thumb tuned on one known cold spell. Forecasts are for the open sea; shallow lagoons get colder.',
    data: 'Data: sea temperature and wind from Open-Meteo (CC BY 4.0). Turtle locations from the Gulf Green Turtle Project 2016 to 2019 (N. Pilcher, Marine Research Foundation, via OBIS-SEAMAP, CC BY 4.0). Bard is not an EAD service. For any stranded turtle, call 800555.',
    low: '✓ Low alert', watch: '! Stay alert', high: '!! High alert', unknown: '? No data',
    today: 'Today', turtles: (n) => `${n} tracked turtles nearby`,
    why: { cooling: 'sea cooling', cold: 'cold water for the Gulf', wind: 'strong wind toward shore' },
    calm: 'calm, warm water', at: 'at',
    loadErr: 'Could not load the forecast. Check your connection.', retry: 'Try again',
    places: { bu_tinah: 'Bu Tinah and Marawah', mirfa: 'Al Mirfa', ruwais: 'Ruwais and Jebel Dhanna', sir_bani_yas: 'Sir Bani Yas', dalma: 'Dalma', yasat: 'Al Yasat islands', sila: 'Al Sila' },
  },
  ar: {
    brand: 'برد', foundBtn: 'وجدت سلحفاة؟', langBtn: 'English',
    title: 'هل سيصيب البرد السلاحف على ساحل الظفرة هذا الأسبوع؟',
    lede: 'برودة البحر المفاجئة والرياح القوية تُضعف السلاحف البحرية فلا تستطيع السباحة. تطفو أو يقذفها الموج إلى الشاطئ وتموت إن لم يجدها أحد. يوضح «برد» الأيام التي تستحق المراقبة وأين تبحث.',
    weekH: 'هذا الأسبوع: أسوأ جزء من الساحل كل يوم',
    weekSub: 'يرتفع الخطر عندما يبرد البحر بسرعة، وتكون المياه باردة بالنسبة للخليج، وتهب رياح قوية نحو الشاطئ.',
    placesH: 'أين تبحث أولًا اليوم', placesSub: 'الأعلى خطرًا أولًا، ثم الأماكن التي تعيش فيها أكثر السلاحف المتتبَّعة.',
    foundH: 'وجدت سلحفاة ضعيفة أو عالقة على الشاطئ؟',
    s1: 'ابقَ على مسافة منها. لمسها قد يزيد إصاباتها سوءًا.', s2: 'لا تنزع الأصداف (البرنقيل) عنها.',
    s3: 'اتصل بالرقم 800555 (حكومة أبوظبي) وحدد مكانك بدقة.',
    s4: 'ابقَ قريبًا واتبع تعليماتهم حتى يصل فريق الإنقاذ.',
    call: 'اتصل بـ 800555', whereBtn: 'اعرض موقعي لأقرأه لهم',
    locWait: 'جارٍ تحديد موقعك...', locNo: 'خدمة الموقع مغلقة. صف أقرب معلم بدلًا من ذلك.',
    locIs: (la, lo) => `خط العرض ${la}، خط الطول ${lo}`,
    pastH: 'جرّبه على موجة برد حقيقية: يناير 2025',
    pastSub: 'بين 20 و22 يناير 2025 تقريبًا، قذفت الرياح القوية والمياه الباردة سلاحف إلى شواطئ الإمارات (خليج تايمز، 22 يناير 2025). هذا ما كان «برد» سيعرضه لساحل الظفرة.',
    how: 'كيف يُحسب الخطر: يحصل كل يوم على نقاط عند تبريد البحر (0.5 درجة أو أكثر تحت أدفأ يوم في الأيام الأربعة السابقة)، وعند برودة المياه (21 درجة أو أقل، 19 درجة أو أقل)، وعند هبوب رياح قوية نحو الشاطئ (28 كم/س أو أكثر، 38 كم/س أو أكثر). من 0 إلى 1 نقطة: تنبيه منخفض (✓)، من 2 إلى 3: ابقَ متيقظًا (!)، 4 أو أكثر: تنبيه مرتفع (!!)، بشرط أن تكون المياه باردة. هذه قواعد تقريبية ضُبطت على موجة برد واحدة معروفة. التوقعات للبحر المفتوح، والبحيرات الضحلة تبرد أكثر.',
    data: 'البيانات: حرارة البحر والرياح من Open-Meteo (CC BY 4.0). مواقع السلاحف من مشروع سلاحف الخليج الخضراء 2016 إلى 2019 (ن. بيلشر، مؤسسة الأبحاث البحرية، عبر OBIS-SEAMAP، CC BY 4.0). «برد» ليس خدمة تابعة لهيئة البيئة. لأي سلحفاة عالقة اتصل بالرقم 800555.',
    low: '✓ تنبيه منخفض', watch: '! ابقَ متيقظًا', high: '!! تنبيه مرتفع', unknown: '? لا بيانات',
    today: 'اليوم', turtles: (n) => `${n} سلاحف متتبَّعة قريبة`,
    why: { cooling: 'البحر يبرد', cold: 'مياه باردة بالنسبة للخليج', wind: 'رياح قوية نحو الشاطئ' },
    calm: 'مياه هادئة ودافئة', at: 'في',
    loadErr: 'تعذّر تحميل التوقعات. تحقق من الاتصال.', retry: 'حاول مجددًا',
    places: { bu_tinah: 'بوطينة ومروح', mirfa: 'المرفأ', ruwais: 'الرويس وجبل الظنة', sir_bani_yas: 'صير بني ياس', dalma: 'دلما', yasat: 'جزر الياسات', sila: 'السلع' },
  },
};

const $ = (id) => document.getElementById(id);
let lang = 'en', forecast = null, past = null;
const t = () => T[lang];
const ll = (k) => (k === 'unknown' ? t().unknown : t()[k]);
const fmtDay = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const reasons = (d) => (d.reasons.length ? d.reasons.map((r) => t().why[r]).join(', ') : t().calm);

// One Open-Meteo call per API for all stretches; arrays come back in the same order
async function load(params) {
  const lat = PLACES.map((p) => p.lat).join(','), lon = PLACES.map((p) => p.lon).join(',');
  const q = `latitude=${lat}&longitude=${lon}&timezone=Asia%2FDubai&${params.range}`;
  const [m, w] = await Promise.all([
    fetch(`https://marine-api.open-meteo.com/v1/marine?${q}&daily=sea_surface_temperature_min`).then((r) => r.json()),
    fetch(`${params.windApi}?${q}&daily=wind_speed_10m_max,wind_direction_10m_dominant`).then((r) => r.json()),
  ]);
  if (!Array.isArray(m) || !Array.isArray(w)) throw new Error((m && m.reason) || (w && w.reason) || 'bad response');
  return PLACES.map((p, i) => ({
    ...p,
    days: Bard.series({ time: m[i].daily.time, sst: m[i].daily.sea_surface_temperature_min, wind: w[i].daily.wind_speed_10m_max, dir: w[i].daily.wind_direction_10m_dominant }),
  }));
}

// Worst stretch for each date
function worst(places, from, to) {
  return places[0].days.map((_, i) => {
    let best = null;
    places.forEach((p) => { const d = p.days[i]; if (d.level !== 'unknown' && (!best || d.points > best.d.points)) best = { d, p }; });
    return best ? { ...best.d, place: best.p.id } : { ...places[0].days[i], place: null };
  }).filter((d) => d.date >= from && d.date <= to);
}

function strip(el, days, todayIso) {
  el.innerHTML = days.map((d) => `
    <div class="day" data-l="${d.level}" data-p="${d.points}" ${d.date === todayIso ? 'data-today' : ''}>
      <span class="d">${d.date === todayIso ? t().today : fmtDay(d.date)}</span>
      <b>${ll(d.level)}</b>
      <span class="t">${d.sst != null ? `<bdi dir="ltr">${d.sst.toFixed(1)} °C</bdi>` : ''}${d.place ? ` ${t().at} ${t().places[d.place]}` : ''}</span>
    </div>`).join('');
}

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' });
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

function render() {
  const now = today();
  if (forecast) {
    strip($('week'), worst(forecast, now, addDays(now, 6)), now);
    const ranked = Bard.rank(forecast.map((p) => ({ ...p, today: p.days.find((d) => d.date === now) || p.days[4] })));
    $('places').innerHTML = ranked.map((p) => `
      <li class="place">
        <span class="n">${t().places[p.id]}</span>
        <span class="lv" data-l="${p.today.level}">${ll(p.today.level)}</span>
        <span class="why">${reasons(p.today)}. ${t().turtles(p.turtles)}.</span>
      </li>`).join('');
  }
  if (past) strip($('past'), worst(past, '2025-01-15', '2025-01-25'), null);
  // Optional hooks for page variants: map markers and charts
  if (forecast) document.querySelectorAll('[data-place]').forEach((el) => {
    const p = forecast.find((f) => f.id === el.dataset.place);
    const d = p && (p.days.find((x) => x.date === now) || p.days[4]);
    if (d) { el.dataset.l = d.level; el.querySelector('title') && (el.querySelector('title').textContent = `${t().places[p.id]}: ${ll(d.level)}`); }
  });
  if (window.bardHook) window.bardHook({ lang, t: t(), ll, fmtDay, reasons, now, forecast, past, week: forecast && worst(forecast, now, addDays(now, 6)), past7: past && worst(past, '2025-01-15', '2025-01-25'), weekDates: Array.from({ length: 7 }, (_, i) => addDays(now, i)) });
}

function fail(el, again) {
  el.innerHTML = `<p class="msg err">${t().loadErr} <button type="button">${t().retry}</button></p>`;
  el.querySelector('button').onclick = again;
}

function loadForecast() {
  load({ range: 'past_days=4&forecast_days=7', windApi: 'https://api.open-meteo.com/v1/forecast' })
    .then((r) => { forecast = r; render(); })
    .catch(() => { fail($('week'), loadForecast); $('places').innerHTML = ''; });
}
function loadPast() {
  // 4 extra days before the window so the first shown day has its cooling history
  load({ range: 'start_date=2025-01-11&end_date=2025-01-25', windApi: 'https://archive-api.open-meteo.com/v1/archive' })
    .then((r) => { past = r; render(); })
    .catch(() => fail($('past'), loadPast));
}

function setLang(l) {
  lang = l;
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach((el) => { const v = t()[el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
  $('lang').textContent = t().langBtn;
  $('lang').setAttribute('aria-label', l === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
  render();
}

$('lang').onclick = () => setLang(lang === 'en' ? 'ar' : 'en');
$('where').onclick = () => {
  const out = $('loc');
  if (!navigator.geolocation) { out.textContent = t().locNo; return; }
  out.textContent = t().locWait;
  navigator.geolocation.getCurrentPosition(
    (p) => { out.textContent = t().locIs(p.coords.latitude.toFixed(5), p.coords.longitude.toFixed(5)); },
    () => { out.textContent = t().locNo; },
    { enableHighAccuracy: true, timeout: 15000 },
  );
};

setLang(new URLSearchParams(location.search).get('lang') === 'ar' ? 'ar' : 'en');
loadForecast();
loadPast();
