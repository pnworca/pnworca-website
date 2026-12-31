// Race day weather on race pages. Forecast: Open-Meteo, free for non-commercial sites, no key.
// Reads the place, date and hours from the .wx block. If anything fails, the block keeps
// the plain forecast link that the page was built with.
(function () {
  var box = document.getElementById('weather');
  if (!box || !window.fetch) return;
  var body = box.querySelector('.wx-body');
  var plain = body.innerHTML;
  var d = box.dataset;
  var FROM = +d.from, TO = +d.to;
  var STARTS = d.starts ? d.starts.split(',').map(Number) : [];
  var RANGE = 10; // days ahead that a race day forecast is shown
  var POINTS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  var SHORT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

  function day(iso, opts) { return new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'UTC' }, opts)).format(new Date(iso + 'T00:00:00Z')); }
  function apart(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  function shift(iso, n) { return new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function clock(h) { return (h % 12 || 12) + (h < 12 ? ' AM' : ' PM'); }
  function point(deg) { return Math.round((((deg % 360) + 360) % 360) / 45) % 8; }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function span(a, b, unit) { return a === b ? a + unit : a + ' to ' + b + unit; }

  // WMO weather codes, as Open-Meteo returns them.
  function sky(c) {
    if (c === 0) return ['Clear', 'sun'];
    if (c === 1) return ['Mostly clear', 'sun'];
    if (c === 2) return ['Partly cloudy', 'part'];
    if (c === 3) return ['Overcast', 'cloud'];
    if (c === 45 || c === 48) return ['Fog', 'fog'];
    if (c >= 51 && c <= 57) return ['Drizzle', 'rain'];
    if (c === 61) return ['Light rain', 'rain'];
    if (c === 63) return ['Rain', 'rain'];
    if (c === 65) return ['Heavy rain', 'rain'];
    if (c === 66 || c === 67) return ['Freezing rain', 'rain'];
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['Snow', 'snow'];
    if (c >= 80 && c <= 82) return ['Showers', 'rain'];
    if (c >= 95) return ['Thunderstorms', 'storm'];
    return ['', 'cloud'];
  }
  var CLOUD = '<path d="M7 17a4 4 0 0 1-.5-7.97A6 6 0 0 1 18 8.6 4.2 4.2 0 0 1 17.5 17z"></path>';
  var ICON = {
    sun: '<circle cx="12" cy="12" r="4"></circle><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"></path>',
    part: '<path d="M8 3.5v1.6M3.4 8H5M4.8 4.8l1.1 1.1M11.3 4.8l-1 1M5.4 10.6A3.3 3.3 0 0 1 11 7"></path><path d="M9 19a3.6 3.6 0 0 1-.4-7.2 5 5 0 0 1 9.6-.3A3.8 3.8 0 0 1 18 19z"></path>',
    cloud: CLOUD,
    fog: '<path d="M4 9h13M7 13h13M4 17h11"></path>',
    rain: '<g transform="translate(0 -3)">' + CLOUD + '</g><path d="M8 17.5 7 20M12.5 17.5l-1 2.5M17 17.5 16 20"></path>',
    snow: '<g transform="translate(0 -3)">' + CLOUD + '</g><path d="M8 18.5v.01M12 20.5v.01M16 18.5v.01"></path>',
    storm: '<g transform="translate(0 -3)">' + CLOUD + '</g><path d="m13 15-3 3.5h3.5L11 22"></path>'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[name] + '</svg>'; }
  // Points the way the wind is going: direction data says where it comes from.
  function arrow(deg) { return '<svg class="wx-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path transform="rotate(' + (Math.round(deg) + 540) % 360 + ' 12 12)" d="M12 20V4M6 10l6-6 6 6"></path></svg>'; }

  function hoursOf(w, date) {
    var out = [];
    w.hourly.time.forEach(function (t, i) {
      var h = +t.slice(11, 13), H = w.hourly;
      if (t.slice(0, 10) !== date || h < FROM || h > TO) return;
      if (![H.wind_speed_10m[i], H.wind_gusts_10m[i], H.wind_direction_10m[i], H.temperature_2m[i]].every(num)) return;
      out.push({ h: h, wind: Math.round(H.wind_speed_10m[i]), gust: Math.round(H.wind_gusts_10m[i]), dir: H.wind_direction_10m[i], temp: Math.round(H.temperature_2m[i]), rain: H.precipitation_probability[i] || 0, code: H.weather_code[i] || 0 });
    });
    return out;
  }
  function raceDay(hs) {
    var x = 0, y = 0, by = function (k) { return hs.map(function (o) { return o[k]; }); };
    hs.forEach(function (o) { var r = o.dir * Math.PI / 180; x += o.wind * Math.sin(r); y += o.wind * Math.cos(r); });
    var max = function (k) { return Math.max.apply(null, by(k)); }, min = function (k) { return Math.min.apply(null, by(k)); };
    return { lo: min('wind'), hi: max('wind'), gust: max('gust'), dir: Math.atan2(x, y) * 180 / Math.PI, cold: min('temp'), warm: max('temp'), rain: max('rain'), sky: sky(max('code')) };
  }

  function raceCard(hs, s, left) {
    var top = Math.max(s.gust, 12);
    var cols = hs.map(function (o) {
      var start = STARTS.indexOf(o.h) > -1;
      return '<li' + (start ? ' class="is-start"' : '') + '><span class="sr-only">' + clock(o.h) + (start ? ', race start' : '') + ': wind ' + o.wind + ' miles per hour from the ' + POINTS[point(o.dir)] + ', gusts to ' + o.gust + ', ' + o.temp + ' degrees.</span>' +
        '<span aria-hidden="true">' + arrow(o.dir) + '<span class="wx-bar"><i style="height: ' + Math.round(o.gust / top * 100) + '%"></i><b style="height: ' + Math.round(o.wind / top * 100) + '%"></b></span>' +
        '<strong class="cond">' + o.wind + '</strong><span class="wx-temp">' + o.temp + '&deg;</span><span class="wx-hour">' + clock(o.h) + '</span>' + (start ? '<span class="wx-start">Start</span>' : '') + '</span></li>';
    }).join('');
    var when = day(d.date, { weekday: 'long', month: 'long', day: 'numeric' });
    return '<div class="wx-race"><p class="wx-when">' + (left === 0 ? 'Today, ' : left === 1 ? 'Tomorrow, ' : '') + when + '</p>' +
      '<div class="wx-sum"><div><p class="wx-big cond">' + span(s.lo, s.hi, '') + ' <span>mph</span></p><p class="wx-note">' + arrow(s.dir) + 'Wind from the ' + POINTS[point(s.dir)] + ', gusts to ' + s.gust + '</p></div>' +
      '<div><p class="wx-big cond">' + span(s.cold, s.warm, '&deg;') + ' <span>F</span></p><p class="wx-note">' + icon(s.sky[1]) + s.sky[0] + (s.rain >= 10 ? ', ' + s.rain + '% chance' + (s.sky[1] === 'rain' || s.sky[1] === 'snow' || s.sky[1] === 'storm' ? '' : ' of rain') : '') + '</p></div></div>' +
      '<ol class="wx-hours" style="--n: ' + hs.length + '">' + cols + '</ol>' +
      '<p class="wx-key" aria-hidden="true"><span><b></b>Wind, mph</span><span><i></i>Gusts</span></p></div>';
  }
  function dayRows(w, today, days) {
    var D = w.daily;
    return '<ul class="wx-days">' + days.map(function (iso) {
      var i = D.time.indexOf(iso);
      if (i < 0 || !num(D.wind_speed_10m_max[i]) || !num(D.temperature_2m_max[i])) return '';
      var s = sky(D.weather_code[i]), p = point(D.wind_direction_10m_dominant[i]);
      return '<li><span class="wx-day cond">' + (iso === today ? 'Today' : day(iso, { weekday: 'long' })) + '</span>' +
        '<span class="wx-sky">' + icon(s[1]) + '<span>' + s[0] + '</span></span>' +
        '<span class="wx-t">' + Math.round(D.temperature_2m_max[i]) + '&deg;<span class="sr-only"> high,</span> <small>' + Math.round(D.temperature_2m_min[i]) + '&deg;<span class="sr-only"> low</span></small></span>' +
        '<span class="wx-w">' + arrow(D.wind_direction_10m_dominant[i]) + '<span><span class="sr-only">Wind up to </span>' + SHORT[p] + ' ' + Math.round(D.wind_speed_10m_max[i]) + ' mph <small>gusts ' + Math.round(D.wind_gusts_10m_max[i]) + '</small></span></span></li>';
    }).join('') + '</ul>';
  }
  function credit(w) {
    var t = w.current.time;
    return '<p class="wx-credit">Updated ' + (+t.slice(11, 13) % 12 || 12) + ':' + t.slice(14, 16) + (+t.slice(11, 13) < 12 ? ' AM' : ' PM') + ' at the race site. Forecast by <a href="https://open-meteo.com/">Open-Meteo.com</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Numbers are rounded.</p>';
  }
  // The hero strip has room for one more fact when it holds an odd number: phones show two a row.
  function heroFact(s) {
    var facts = document.getElementById('race-facts');
    if (!facts || facts.children.length % 2 === 0 || facts.children.length > 4) return;
    var a = facts.firstElementChild.cloneNode(true), parts = a.children;
    parts[0].textContent = 'Race day wind';
    parts[1].innerHTML = '<a href="#weather" style="color: inherit">' + (s.lo === s.hi ? s.hi : s.lo + '-' + s.hi) + ' mph</a>';
    if (parts[2]) parts[2].textContent = SHORT[point(s.dir)] + ', gusts to ' + s.gust;
    facts.appendChild(a);
  }

  function show(w) {
    var today = w.current.time.slice(0, 10), left = apart(today, d.date);
    if (left < 0) { box.remove(); return; }
    var hs = left <= RANGE ? hoursOf(w, d.date) : [];
    var next = [0, 1, 2, 3].map(function (n) { return shift(today, n); }).filter(function (iso) { return iso < d.date; });
    var html = '';
    if (hs.length > 2) {
      var s = raceDay(hs);
      html = raceCard(hs, s, left);
      if (next.length) html += '<h3 class="wx-sub cond">Before the race</h3>' + dayRows(w, today, next);
      heroFact(s);
    } else {
      document.getElementById('wx-title').innerHTML = 'On the water <span style="color: #283485">this week</span>';
      html = (left > RANGE ? '<p class="wx-plain">The race day forecast starts here on ' + day(shift(d.date, -RANGE), { weekday: 'long', month: 'long', day: 'numeric' }) + '.</p>' : '') + dayRows(w, today, next);
    }
    body.innerHTML = html + credit(w);
    box.removeAttribute('data-state');
  }
  function fail() { body.innerHTML = plain; box.removeAttribute('data-state'); }

  var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + d.lat + '&longitude=' + d.lon +
    '&current=temperature_2m,wind_speed_10m' +
    '&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant' +
    '&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=' + (RANGE + 1);
  var KEY = 'wx:' + d.lat + ',' + d.lon, saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { /* storage off */ }
  if (saved && Date.now() - saved.at < 18e5) {
    try { show(saved.w); return; } catch (e) { fail(); }
  }
  box.setAttribute('data-state', 'loading');
  body.innerHTML = '<p class="wx-plain" role="status">Loading the forecast</p>';
  var stop = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (stop) stop.abort(); else fail(); }, 8000);
  fetch(url, stop ? { signal: stop.signal } : {})
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (w) {
      clearTimeout(timer);
      show(w);
      try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), w: w })); } catch (e) { /* storage off */ }
    })
    .catch(function () { clearTimeout(timer); fail(); });
})();
