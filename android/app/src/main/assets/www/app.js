(() => {
  'use strict';

  const STORAGE_KEYS = {
    settings: 'alex_settings_v1',
    tasks: 'alex_tasks_v1',
    alarms: 'alex_alarms_v1',
    sites: 'alex_sites_v1',
    chat: 'alex_chat_v1',
    weather: 'alex_weather_cache_v1',
    journal: 'alex_journal_v1'
  };

  const DEFAULT_SETTINGS = {
    userName: '',
    city: 'İstanbul',
    geminiKey: '',
    voiceAuto: false
  };

  const state = {
    settings: loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
    tasks: loadJson(STORAGE_KEYS.tasks, []),
    alarms: loadJson(STORAGE_KEYS.alarms, []),
    sites: loadJson(STORAGE_KEYS.sites, window.ALEX_DATA.defaultSites),
    chat: loadJson(STORAGE_KEYS.chat, []),
    weather: loadJson(STORAGE_KEYS.weather, null),
    taskFilter: 'all',
    recipeCategory: 'Tümü',
    deferredPrompt: null,
    timerInterval: null,
    timerRemainingSec: 0,
    audioCtx: null,
    ringInterval: null,
    breathRunning: false,
    breathTimeout: null
  };

  const isAndroidApp = typeof window.AlexBridge !== 'undefined';

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota errors cleanly
    }
  }

  function uid(prefix = 'id') {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function formatTimeShort(dateInput = new Date()) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------- Navigation ----------
  function switchView(viewName) {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    const view = document.getElementById(`view-${viewName}`);
    const nav = document.querySelector(`.nav-btn[data-view="${viewName}"]`);
    if (view) view.classList.add('active');
    if (nav) nav.classList.add('active');
  }

  function setupNavigation() {
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.querySelectorAll('.summary-pill[data-goto]').forEach((pill) => {
      pill.addEventListener('click', () => switchView(pill.dataset.goto));
    });
    document.querySelectorAll('.seg-btn[data-subtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const parent = btn.closest('.view');
        parent.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
        parent.querySelectorAll('.subpanel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.subtab).classList.add('active');
      });
    });
    document.querySelectorAll('.seg-btn[data-caretab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const parent = btn.closest('.view');
        parent.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
        parent.querySelectorAll('.subpanel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.caretab).classList.add('active');
      });
    });
  }

  // ---------- Notifications & Audio ----------
  function notifyUser(title, body) {
    if (isAndroidApp && typeof window.AlexBridge.showNotification === 'function') {
      window.AlexBridge.showNotification(title, body);
      return;
    }
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(title, { body, icon: './icons/icon-192.png' });
      } else if (Notification.permission === 'default') {
        Notification.requestPermission();
      }
    }
  }

  function playBeepPattern() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!state.audioCtx) state.audioCtx = new Ctx();
      if (state.audioCtx.state === 'suspended') state.audioCtx.resume();

      const now = state.audioCtx.currentTime;
      [0, 0.22, 0.44].forEach((offset, idx) => {
        const osc = state.audioCtx.createOscillator();
        const gain = state.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 2 ? 880 : 660, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
        osc.connect(gain);
        gain.connect(state.audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.19);
      });
    } catch {
      // Audio blocked before user interaction
    }
  }

  function triggerAlarmModal(title, timeText) {
    document.getElementById('ringingTitle').textContent = title || 'Alex Alarmı';
    document.getElementById('ringingTime').textContent = timeText || formatTimeShort();
    document.getElementById('alarmRingModal').hidden = false;
    playBeepPattern();
    clearInterval(state.ringInterval);
    state.ringInterval = setInterval(playBeepPattern, 1500);
    notifyUser(title || 'Alex Alarmı', `Saat ${timeText}`);
  }

  function stopAlarmModal() {
    clearInterval(state.ringInterval);
    state.ringInterval = null;
    document.getElementById('alarmRingModal').hidden = true;
  }

  // ---------- Speech (STT & TTS) ----------
  function speakText(text) {
    if (!state.settings.voiceAuto || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const clean = text.replace(/[*#•`]/g, ' ').slice(0, 400);
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = 'tr-TR';
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech error
    }
  }

  function setupSpeechInput() {
    const micBtn = document.getElementById('micBtn');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      micBtn.addEventListener('click', () => {
        appendAlexMessage('Tarayıcınız sesle yazmayı desteklemiyor; klavyenin mikrofon tuşunu veya yazıyı kullanabilirsiniz.');
      });
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'tr-TR';
    rec.interimResults = false;
    let listening = false;

    micBtn.addEventListener('click', () => {
      if (listening) {
        rec.stop();
        return;
      }
      try {
        listening = true;
        micBtn.classList.add('listening');
        rec.start();
      } catch {
        listening = false;
        micBtn.classList.remove('listening');
      }
    });

    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      document.getElementById('chatInput').value = transcript;
      handleUserChat(transcript);
    };
    rec.onerror = () => {
      listening = false;
      micBtn.classList.remove('listening');
    };
    rec.onend = () => {
      listening = false;
      micBtn.classList.remove('listening');
    };
  }

  // ---------- Tasks ----------
  function addTask(title, due = '', category = 'Kişisel') {
    const task = {
      id: uid('task'),
      title: title.trim(),
      due,
      category,
      done: false,
      notified: false,
      createdAt: Date.now()
    };
    state.tasks.unshift(task);
    saveJson(STORAGE_KEYS.tasks, state.tasks);
    renderTasks();
    return task;
  }

  function renderTasks() {
    const list = document.getElementById('taskList');
    const pendingCount = state.tasks.filter((t) => !t.done).length;
    document.getElementById('miniTasksText').textContent = `${pendingCount} görev`;

    const filtered = state.tasks.filter((t) => {
      if (state.taskFilter === 'pending') return !t.done;
      if (state.taskFilter === 'done') return t.done;
      return true;
    });

    if (!filtered.length) {
      list.innerHTML = '<div class="card"><p class="hint-text">Henüz burada görev yok. Yukarıdan ekleyebilir veya Alex\'e "yarın ödevimi hatırlat" diyebilirsin.</p></div>';
      return;
    }

    list.innerHTML = filtered
      .map((t) => {
        const dueLabel = t.due ? new Date(t.due).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : 'Tarih belirtilmedi';
        return `
          <div class="list-item ${t.done ? 'done' : ''}" data-id="${t.id}">
            <div class="item-main">
              <input type="checkbox" class="task-toggle" ${t.done ? 'checked' : ''} aria-label="Tamamla" />
              <div>
                <div class="item-title">${escapeHtml(t.title)}</div>
                <div class="item-sub"><span class="badge">${escapeHtml(t.category)}</span> • ${escapeHtml(dueLabel)}</div>
              </div>
            </div>
            <button class="icon-btn task-del" title="Sil">🗑️</button>
          </div>
        `;
      })
      .join('');

    list.querySelectorAll('.task-toggle').forEach((cb) => {
      cb.addEventListener('change', (e) => {
        const id = e.target.closest('.list-item').dataset.id;
        const item = state.tasks.find((x) => x.id === id);
        if (item) item.done = e.target.checked;
        saveJson(STORAGE_KEYS.tasks, state.tasks);
        renderTasks();
      });
    });

    list.querySelectorAll('.task-del').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = e.target.closest('.list-item').dataset.id;
        state.tasks = state.tasks.filter((x) => x.id !== id);
        saveJson(STORAGE_KEYS.tasks, state.tasks);
        renderTasks();
      });
    });
  }

  // ---------- Alarms & Timers ----------
  function addAlarm(timeStr, label = 'Alex Alarmı') {
    const [hh, mm] = timeStr.split(':').map((n) => parseInt(n, 10));
    if (Number.isNaN(hh) || Number.isNaN(mm)) return null;

    const alarm = {
      id: uid('alm'),
      time: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
      label: label.trim() || 'Alex Alarmı',
      enabled: true,
      lastFiredDate: ''
    };
    state.alarms.unshift(alarm);
    saveJson(STORAGE_KEYS.alarms, state.alarms);
    renderAlarms();

    if (isAndroidApp && typeof window.AlexBridge.setSystemAlarm === 'function') {
      window.AlexBridge.setSystemAlarm(hh, mm, alarm.label);
    }
    return alarm;
  }

  function renderAlarms() {
    const hint = document.getElementById('alarmEnvHint');
    hint.textContent = isAndroidApp
      ? 'Android APK modu aktif: Kurulan alarmlar doğrudan telefonun sistem Saat uygulamasına da eklenir.'
      : 'Web/PWA modu: Alarm zamanı geldiğinde uygulama içi sesli uyarı ve bildirim çalar (uygulama arka planda kapatılırsa tarayıcı kısıtlayabilir).';

    const list = document.getElementById('alarmList');
    if (!state.alarms.length) {
      list.innerHTML = '<div class="card"><p class="hint-text">Kayıtlı alarm yok.</p></div>';
      return;
    }

    list.innerHTML = state.alarms
      .map(
        (a) => `
      <div class="list-item" data-id="${a.id}">
        <div class="item-main">
          <div>
            <div class="item-title">⏰ ${escapeHtml(a.time)} — ${escapeHtml(a.label)}</div>
            <div class="item-sub">${a.enabled ? 'Aktif' : 'Kapalı'}</div>
          </div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <input type="checkbox" class="alarm-toggle" ${a.enabled ? 'checked' : ''} />
          <button class="icon-btn alarm-del" title="Sil">🗑️</button>
        </div>
      </div>`
      )
      .join('');

    list.querySelectorAll('.alarm-toggle').forEach((cb) => {
      cb.addEventListener('change', (e) => {
        const id = e.target.closest('.list-item').dataset.id;
        const alm = state.alarms.find((x) => x.id === id);
        if (alm) alm.enabled = e.target.checked;
        saveJson(STORAGE_KEYS.alarms, state.alarms);
        renderAlarms();
      });
    });

    list.querySelectorAll('.alarm-del').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = e.target.closest('.list-item').dataset.id;
        state.alarms = state.alarms.filter((x) => x.id !== id);
        saveJson(STORAGE_KEYS.alarms, state.alarms);
        renderAlarms();
      });
    });
  }

  function startCountdown(minutes) {
    clearInterval(state.timerInterval);
    state.timerRemainingSec = Math.max(1, Math.round(minutes * 60));
    const box = document.getElementById('countdownBox');
    const disp = document.getElementById('countdownDisplay');
    box.hidden = false;

    const tick = () => {
      const m = Math.floor(state.timerRemainingSec / 60);
      const s = state.timerRemainingSec % 60;
      disp.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      if (state.timerRemainingSec <= 0) {
        clearInterval(state.timerInterval);
        box.hidden = true;
        triggerAlarmModal(`${minutes} Dakikalık Sayaç Doldu!`, formatTimeShort());
        return;
      }
      state.timerRemainingSec -= 1;
    };
    tick();
    state.timerInterval = setInterval(tick, 1000);
  }

  function checkScheduledItems() {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const today = now.toISOString().slice(0, 10);

    let alarmChanged = false;
    state.alarms.forEach((a) => {
      if (a.enabled && a.time === hhmm && a.lastFiredDate !== today) {
        a.lastFiredDate = today;
        alarmChanged = true;
        triggerAlarmModal(a.label, a.time);
      }
    });
    if (alarmChanged) saveJson(STORAGE_KEYS.alarms, state.alarms);

    let taskChanged = false;
    state.tasks.forEach((t) => {
      if (!t.done && t.due && !t.notified) {
        const dueTime = new Date(t.due).getTime();
        if (!Number.isNaN(dueTime) && now.getTime() >= dueTime && now.getTime() - dueTime < 120000) {
          t.notified = true;
          taskChanged = true;
          playBeepPattern();
          notifyUser('📌 Alex Görev Hatırlatıcısı', t.title);
        }
      }
    });
    if (taskChanged) saveJson(STORAGE_KEYS.tasks, state.tasks);
  }

  // ---------- Weather (Open-Meteo) ----------
  function weatherAdvice(temp, code) {
    const rainy = [51, 53, 55, 61, 63, 65, 80, 81, 95].includes(code);
    const snowy = [71, 73, 75].includes(code);
    const parts = [];
    if (temp <= 7) parts.push('Hava oldukça soğuk; kalın mont, atkı ve katmanlı giyinmeni öneririm.');
    else if (temp <= 15) parts.push('Hava serin; yanına bir ceket veya hırka alman iyi olur.');
    else if (temp <= 24) parts.push('Hava ideal ve ılık; hafif bir üst yeterli.');
    else parts.push('Hava sıcak; ince, nefes alan kıyafetler seç ve bol su içmeyi unutma.');

    if (rainy) parts.push('Yağış görünüyor, şemsiyeni yanına al!');
    if (snowy) parts.push('Kar yağışı bekleniyor; kaymaz tabanlı ayakkabı tercih et.');
    return parts.join(' ');
  }

  async function fetchWeather(cityName = state.settings.city || 'İstanbul') {
    const hero = document.getElementById('weatherHero');
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=tr&format=json`;
      const geoResp = await fetch(geoUrl);
      const geoData = await geoResp.json();
      if (!geoData.results || !geoData.results.length) {
        throw new Error(`"${cityName}" şehri bulunamadı.`);
      }
      const loc = geoData.results[0];
      const fcUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
      const fcResp = await fetch(fcUrl);
      const fcData = await fcResp.json();

      const payload = {
        city: `${loc.name}${loc.country ? ', ' + loc.country : ''}`,
        current: fcData.current,
        daily: fcData.daily,
        updatedAt: Date.now()
      };
      state.weather = payload;
      saveJson(STORAGE_KEYS.weather, payload);
      renderWeather();
      return payload;
    } catch (err) {
      if (state.weather) {
        renderWeather(true);
      } else {
        hero.innerHTML = `<div class="weather-loading">Hava durumu alınamadı (${escapeHtml(err.message || 'bağlantı hatası')}). İnternet bağlantını kontrol et.</div>`;
        document.getElementById('miniWeatherText').textContent = 'Çevrimdışı';
      }
      return null;
    }
  }

  function renderWeather(isCached = false) {
    const w = state.weather;
    if (!w || !w.current) return;
    const info = window.ALEX_DATA.weatherCodes[w.current.weather_code] || { label: 'Değişken', icon: '⛅' };
    const temp = Math.round(w.current.temperature_2m);

    document.getElementById('miniWeatherIcon').textContent = info.icon;
    document.getElementById('miniWeatherText').textContent = `${w.city.split(',')[0]} ${temp}°C`;

    document.getElementById('weatherHero').innerHTML = `
      <div class="weather-top">
        <div>
          <div style="font-weight:700;font-size:1.1rem;">${escapeHtml(w.city)}</div>
          <div class="hint-text">${escapeHtml(info.label)}${isCached ? ' (Önbellek)' : ''}</div>
        </div>
        <div class="weather-emoji">${info.icon}</div>
      </div>
      <div class="weather-temp">${temp}°C</div>
      <div class="weather-metrics">
        <div>🌡️ Hissedilen: ${Math.round(w.current.apparent_temperature)}°C</div>
        <div>💧 Nem: %${w.current.relative_humidity_2m}</div>
        <div>💨 Rüzgar: ${Math.round(w.current.wind_speed_10m)} km/s</div>
      </div>
    `;

    document.getElementById('weatherAdviceText').textContent = weatherAdvice(temp, w.current.weather_code);

    const fcList = document.getElementById('forecastList');
    if (w.daily && w.daily.time) {
      fcList.innerHTML = w.daily.time
        .map((dateStr, i) => {
          const d = new Date(dateStr);
          const dayName = i === 0 ? 'Bugün' : d.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' });
          const dc = window.ALEX_DATA.weatherCodes[w.daily.weather_code[i]] || { label: '', icon: '⛅' };
          return `
            <div class="forecast-row">
              <span>${escapeHtml(dayName)}</span>
              <span>${dc.icon} ${escapeHtml(dc.label)}</span>
              <strong>${Math.round(w.daily.temperature_2m_min[i])}° / ${Math.round(w.daily.temperature_2m_max[i])}°</strong>
            </div>
          `;
        })
        .join('');
    }
  }

  // ---------- Browser & Saved Sites ----------
  function openExternalUrl(rawInput, title = 'Tarayıcı') {
    let url = rawInput.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      if (url.includes('.') && !url.includes(' ')) {
        url = 'https://' + url;
      } else {
        url = `https://www.google.com/search?q=${encodeURIComponent(url)}`;
      }
    }

    if (isAndroidApp && typeof window.AlexBridge.openInAppBrowser === 'function') {
      window.AlexBridge.openInAppBrowser(url, title);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  function renderSites() {
    const list = document.getElementById('siteList');
    list.innerHTML = state.sites
      .map((s) => {
        const checkedText = s.lastChecked
          ? `Son kontrol: ${new Date(s.lastChecked).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}`
          : 'Henüz kontrol edilmedi';
        return `
          <div class="site-card" data-id="${s.id}">
            <div class="site-card-top">
              <div>
                <div class="item-title">${escapeHtml(s.name)}</div>
                <div class="item-sub">${escapeHtml(s.url)}</div>
              </div>
              <button class="icon-btn site-del" title="Sil">🗑️</button>
            </div>
            ${s.note ? `<div class="hint-text">📝 ${escapeHtml(s.note)}</div>` : ''}
            <div class="hint-text">🕒 ${escapeHtml(checkedText)}</div>
            <div class="site-actions">
              <button class="primary-btn small-btn site-open">🌐 Siteyi Aç</button>
              <button class="secondary-btn small-btn site-mark">✓ Kontrol Edildi</button>
            </div>
          </div>
        `;
      })
      .join('');

    list.querySelectorAll('.site-open').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = e.target.closest('.site-card').dataset.id;
        const site = state.sites.find((x) => x.id === id);
        if (!site) return;
        site.lastChecked = Date.now();
        saveJson(STORAGE_KEYS.sites, state.sites);
        renderSites();
        openExternalUrl(site.url, site.name);
      });
    });

    list.querySelectorAll('.site-mark').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = e.target.closest('.site-card').dataset.id;
        const site = state.sites.find((x) => x.id === id);
        if (site) site.lastChecked = Date.now();
        saveJson(STORAGE_KEYS.sites, state.sites);
        renderSites();
      });
    });

    list.querySelectorAll('.site-del').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = e.target.closest('.site-card').dataset.id;
        state.sites = state.sites.filter((x) => x.id !== id);
        saveJson(STORAGE_KEYS.sites, state.sites);
        renderSites();
      });
    });
  }

  // ---------- Care: Recipes, Breathing & Advice ----------
  function renderRecipes() {
    const list = document.getElementById('recipeList');
    const items = window.ALEX_DATA.recipes.filter(
      (r) => state.recipeCategory === 'Tümü' || r.category === state.recipeCategory
    );
    list.innerHTML = items
      .map(
        (r) => `
      <div class="card">
        <div class="recipe-meta">${escapeHtml(r.category)} • ⏱️ ${escapeHtml(r.time)}</div>
        <h3>${escapeHtml(r.title)}</h3>
        <div class="hint-text"><strong>Malzemeler:</strong> ${escapeHtml(r.ingredients)}</div>
        <p class="advice-copy">${escapeHtml(r.steps)}</p>
      </div>`
      )
      .join('');
  }

  function setupCarePanel() {
    renderRecipes();
    document.querySelectorAll('#recipeFilters .filter-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('#recipeFilters .filter-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        state.recipeCategory = pill.dataset.rcat;
        renderRecipes();
      });
    });

    const moodGrid = document.getElementById('moodGrid');
    const moodResp = document.getElementById('moodResponse');
    moodGrid.innerHTML = window.ALEX_DATA.moods
      .map((m) => `<button type="button" class="chip" data-mood="${m.id}">${escapeHtml(m.label)}</button>`)
      .join('');
    moodGrid.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = window.ALEX_DATA.moods.find((m) => m.id === btn.dataset.mood);
        if (found) {
          moodResp.hidden = false;
          moodResp.textContent = found.advice;
        }
      });
    });

    // Breathing 4-7-8 exercise
    const breathBtn = document.getElementById('breathBtn');
    const circle = document.getElementById('breathCircle');
    const status = document.getElementById('breathStatus');

    function stopBreath() {
      state.breathRunning = false;
      clearTimeout(state.breathTimeout);
      circle.className = 'breath-circle';
      circle.textContent = 'Hazır';
      status.textContent = 'Başlamak için dokun';
      breathBtn.textContent = 'Nefes Egzersizini Başlat';
    }

    function runPhase(stepIdx) {
      if (!state.breathRunning) return;
      const phases = [
        { cls: 'inhale', label: 'Nefes Al (4 sn)', ms: 4000, msg: 'Burnundan sakince nefes al...' },
        { cls: 'hold', label: 'Tut (7 sn)', ms: 7000, msg: 'Nefesini rahatça tut...' },
        { cls: 'exhale', label: 'Ver (8 sn)', ms: 8000, msg: 'Ağzından yavaşça nefes ver...' }
      ];
      const p = phases[stepIdx % phases.length];
      circle.className = `breath-circle ${p.cls}`;
      circle.textContent = p.label;
      status.textContent = p.msg;
      state.breathTimeout = setTimeout(() => runPhase(stepIdx + 1), p.ms);
    }

    breathBtn.addEventListener('click', () => {
      if (state.breathRunning) {
        stopBreath();
      } else {
        state.breathRunning = true;
        breathBtn.textContent = 'Durdur';
        runPhase(0);
      }
    });

    // Journal
    const journalInput = document.getElementById('journalInput');
    journalInput.value = localStorage.getItem(STORAGE_KEYS.journal) || '';
    document.getElementById('saveJournalBtn').addEventListener('click', () => {
      localStorage.setItem(STORAGE_KEYS.journal, journalInput.value);
      document.getElementById('journalSavedMsg').textContent = `Kaydedildi (${formatTimeShort()})`;
    });
  }

  // ---------- Chat & Hybrid AI ----------
  function renderChat() {
    const box = document.getElementById('chatMessages');
    box.innerHTML = '';
    state.chat.forEach((m) => {
      const div = document.createElement('div');
      div.className = `msg ${m.role}`;
      div.textContent = m.text;

      if (m.action) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'msg-action-btn';
        btn.textContent = m.action.label;
        btn.addEventListener('click', () => executeActionButton(m.action));
        div.appendChild(document.createElement('br'));
        div.appendChild(btn);
      }

      const meta = document.createElement('div');
      meta.className = 'msg-meta';
      meta.textContent = m.time || '';
      div.appendChild(meta);
      box.appendChild(div);
    });
    box.scrollTop = box.scrollHeight;
  }

  function executeActionButton(action) {
    if (action.type === 'open_url') {
      openExternalUrl(action.url, action.title || 'Site');
    } else if (action.type === 'goto') {
      switchView(action.view);
    }
  }

  function appendMessage(role, text, action = null) {
    const entry = { role, text, time: formatTimeShort(), action };
    state.chat.push(entry);
    if (state.chat.length > 60) state.chat = state.chat.slice(-60);
    saveJson(STORAGE_KEYS.chat, state.chat);
    renderChat();
    if (role === 'alex') speakText(text);
  }

  function appendAlexMessage(text, action = null) {
    appendMessage('alex', text, action);
  }

  async function processLocalIntent(rawText) {
    const lower = rawText.toLocaleLowerCase('tr-TR');
    const namePrefix = state.settings.userName ? `${state.settings.userName}, ` : '';

    // 1. Alarm or Timer intent
    const timerMatch = lower.match(/(\d+)\s*(?:dk|dakika)\s*(?:sonra|sayaç|alarm|uyandır)/);
    if (timerMatch) {
      const mins = parseInt(timerMatch[1], 10);
      startCountdown(mins);
      return {
        text: `${namePrefix}${mins} dakikalık geri sayım başlattım! Süre dolunca seni sesli uyaracağım.`,
        action: { type: 'goto', view: 'tasks', label: '⏱️ Sayacı Gör' }
      };
    }

    const alarmMatch = lower.match(/(\d{1,2})[:.](\d{2})/);
    if (alarmMatch && (lower.includes('alarm') || lower.includes('uyandır') || lower.includes('kur'))) {
      const hh = String(Math.min(23, parseInt(alarmMatch[1], 10))).padStart(2, '0');
      const mm = String(Math.min(59, parseInt(alarmMatch[2], 10))).padStart(2, '0');
      const label = lower.includes('okul') ? 'Okul' : lower.includes('ilaç') ? 'İlaç' : 'Alex Alarmı';
      addAlarm(`${hh}:${mm}`, label);
      return {
        text: `${namePrefix}${hh}:${mm} için "${label}" alarmını kurdum.${isAndroidApp ? ' Android Saat uygulamasına da iletildi.' : ''}`,
        action: { type: 'goto', view: 'tasks', label: '⏰ Alarmları Gör' }
      };
    }

    // 2. e-Okul & Websites
    if (lower.includes('e-okul') || lower.includes('e okul') || lower.includes('notlar') || lower.includes('devamsızlık')) {
      return {
        text: `${namePrefix}e-Okul girişinde güvenlik doğrulaması olduğu için şifreni senin yerine otomatik girmem güvenli değil; ancak aşağıdaki düğmeden tek dokunuşla açabilirsin. Kontrol ettikten sonra Tarayıcı sekmesinden "Kontrol Edildi" olarak işaretleyebilirsin.`,
        action: { type: 'open_url', url: 'https://e-okul.meb.gov.tr/', title: 'e-Okul VBS' }
      };
    }

    if (lower.includes('e-devlet') || lower.includes('edevlet')) {
      return {
        text: 'e-Devlet Kapısı bağlantısını hazırladım:',
        action: { type: 'open_url', url: 'https://www.turkiye.gov.tr/', title: 'e-Devlet' }
      };
    }

    const urlMatch = rawText.match(/(https?:\/\/[^\s]+|[a-zA-Z0-9-]+\.(?:com|org|net|gov\.tr|edu\.tr|tr)[^\s]*)/i);
    if (urlMatch && (lower.includes('aç') || lower.includes('gir') || lower.includes('git'))) {
      const target = urlMatch[1].startsWith('http') ? urlMatch[1] : `https://${urlMatch[1]}`;
      return {
        text: `${target} adresini açmaya hazırım:`,
        action: { type: 'open_url', url: target, title: urlMatch[1] }
      };
    }

    // 3. Task reminder
    if (lower.includes('hatırlat') || lower.includes('görev') || lower.includes('ekle')) {
      let cleanTitle = rawText
        .replace(/hatırlatıcı(sı)?\s*ekle/gi, '')
        .replace(/görev\s*ekle/gi, '')
        .replace(/bana|lütfen|ekle|hatırlat/gi, '')
        .trim();
      if (cleanTitle.length < 2) cleanTitle = rawText;
      const dueTomorrow = lower.includes('yarın')
        ? new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 16)
        : '';
      const cat = lower.includes('ödev') || lower.includes('ders') || lower.includes('okul') ? 'Okul' : 'Kişisel';
      addTask(cleanTitle, dueTomorrow, cat);
      return {
        text: `${namePrefix}"${cleanTitle}" görevini ${cat} kategorisine ekledim.`,
        action: { type: 'goto', view: 'tasks', label: '📌 Görevlere Bak' }
      };
    }

    // 4. Weather
    if (lower.includes('hava') || lower.includes('yağmur') || lower.includes('sıcaklık') || lower.includes('derece')) {
      const cityCandidate = rawText
        .replace(/bugün|yarın|hava|durumu|nasıl|kaç|derece|yağmur|var mı|\?/gi, '')
        .trim();
      const targetCity = cityCandidate.length >= 2 && cityCandidate.length <= 25 ? cityCandidate : (state.settings.city || 'İstanbul');
      const w = await fetchWeather(targetCity);
      if (w && w.current) {
        const info = window.ALEX_DATA.weatherCodes[w.current.weather_code] || { label: 'Değişken', icon: '⛅' };
        const t = Math.round(w.current.temperature_2m);
        return {
          text: `${w.city} şu an ${t}°C ve ${info.label.toLowerCase()} ${info.icon}\n${weatherAdvice(t, w.current.weather_code)}`,
          action: { type: 'goto', view: 'weather', label: '⛅ 5 Günlük Tahmin' }
        };
      }
      return { text: 'Şu an hava durumu servisine ulaşılamadı, internet bağlantını kontrol edebilir misin?' };
    }

    // 5. Sick recipes
    if (
      lower.includes('hasta') ||
      lower.includes('boğaz') ||
      lower.includes('öksür') ||
      lower.includes('grip') ||
      lower.includes('mide') ||
      lower.includes('ateş') ||
      lower.includes('başım ağr') ||
      lower.includes('tarif')
    ) {
      let recipe = window.ALEX_DATA.recipes[0];
      if (lower.includes('mide') || lower.includes('bulan')) recipe = window.ALEX_DATA.recipes[4];
      else if (lower.includes('grip') || lower.includes('soğuk') || lower.includes('üşüt')) recipe = window.ALEX_DATA.recipes[2];
      else if (lower.includes('baş') || lower.includes('yorgun')) recipe = window.ALEX_DATA.recipes[5];

      return {
        text: `Geçmiş olsun ${namePrefix}❤️ Kendine iyi bakman önemli. Evde destek için:\n\n🍵 ${recipe.title} (${recipe.time})\nMalzemeler: ${recipe.ingredients}\nYapılışı: ${recipe.steps}\n\n🩺 Not: Ateşin yükselirse veya şikayetlerin uzarsa mutlaka doktora görün.`,
        action: { type: 'goto', view: 'care', label: '🍵 Tüm Tarifleri Gör' }
      };
    }

    // 6. Mood / Bad times advice
    if (
      lower.includes('moral') ||
      lower.includes('üzgün') ||
      lower.includes('stres') ||
      lower.includes('kötü') ||
      lower.includes('bunal') ||
      lower.includes('yalnız') ||
      lower.includes('tavsiye')
    ) {
      const mood = lower.includes('sınav') || lower.includes('okul')
        ? window.ALEX_DATA.moods[1]
        : lower.includes('stres') || lower.includes('kaygı')
          ? window.ALEX_DATA.moods[0]
          : window.ALEX_DATA.moods[2];
      return {
        text: `${namePrefix}senin yanındayım.\n\n${mood.advice}`,
        action: { type: 'goto', view: 'care', label: '🌬️ 4-7-8 Nefes Egzersizi' }
      };
    }

    // 7. Greeting / Smalltalk
    if (lower.includes('merhaba') || lower.includes('selam') || lower.includes('nasılsın')) {
      return {
        text: `Merhaba ${state.settings.userName || 'dostum'}! Ben Alex, buradayım ve iyiyim. Hava durumuna bakabilir, alarm veya hatırlatıcı kurabilir, sitelerini açabilir ya da hasta/moralsiz hissettiğinde sana destek olabilirim. Bugün ne yapalım?`
      };
    }

    return null;
  }

  async function callGemini(userMessage) {
    const key = (state.settings.geminiKey || '').trim();
    if (!key) return null;

    const systemInstruction = `Senin adın Alex. Kullanıcının (${state.settings.userName || 'kullanıcı'}) samimi, güvenilir, Türkçe konuşan kişisel asistanısın. Kısa, sıcak ve pratik cevaplar ver. Hastalık durumunda sadece evde destekleyici basit öneriler sun ve tıbbi muayene uyarısı ekle. Kullanıcının şu an ${state.tasks.filter((t) => !t.done).length} bekleyen görevi var. Varsayılan şehir: ${state.settings.city}.`;

    const history = state.chat.slice(-8).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    }));
    history.push({ role: 'user', parts: [{ text: userMessage }] });

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: history,
          generationConfig: { temperature: 0.7, maxOutputTokens: 450 }
        })
      }
    );

    if (!resp.ok) throw new Error('Gemini API yanıt vermedi');
    const data = await resp.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  }

  async function handleUserChat(text) {
    const clean = text.trim();
    if (!clean) return;
    appendMessage('user', clean);

    // First execute concrete app intents (alarms, tasks, weather, quick browser)
    const localReply = await processLocalIntent(clean);
    if (localReply) {
      appendAlexMessage(localReply.text, localReply.action || null);
      return;
    }

    // If Gemini API key is configured, use full conversational AI
    if ((state.settings.geminiKey || '').trim()) {
      try {
        const aiText = await callGemini(clean);
        if (aiText) {
          appendAlexMessage(aiText.trim());
          return;
        }
      } catch {
        // Fallback below
      }
    }

    appendAlexMessage(
      'Bunu daha doğal sohbetle yanıtlamam için Ayarlar (⚙️) bölümüne ücretsiz Gemini API anahtarı ekleyebilirsin; ya da şu komutları hemen kullanabilirsin:\n• "07:30\'a alarm kur"\n• "Ödev hatırlatıcısı ekle"\n• "Hava nasıl?"\n• "e-Okul\'u aç"\n• "Boğazım ağrıyor" veya "Moralim bozuk"'
    );
  }

  // ---------- Settings & PWA Install ----------
  function applySettingsUI() {
    document.getElementById('headerSubtitle').textContent = state.settings.userName
      ? `Merhaba ${state.settings.userName} • Hazırım`
      : 'Kişisel Asistanın';
    document.getElementById('voiceToggleIcon').textContent = state.settings.voiceAuto ? '🔊' : '🔇';
    document.getElementById('settingUserName').value = state.settings.userName || '';
    document.getElementById('settingCity').value = state.settings.city || 'İstanbul';
    document.getElementById('settingGeminiKey').value = state.settings.geminiKey || '';
    document.getElementById('settingVoiceAuto').checked = Boolean(state.settings.voiceAuto);

    const androidNote = document.getElementById('androidModeStatus');
    androidNote.textContent = isAndroidApp
      ? 'Şu anda Alex Android APK içinde çalışıyorsunuz (Sistem alarmı ve dahili WebView tarayıcı etkin).'
      : 'Telefonda Chrome ile açıp menüden "Ana Ekrana Ekle / Uygulamayı Yükle" diyerek kurabilir veya projedeki GitHub Actions ile APK oluşturabilirsiniz.';
  }

  function setupEvents() {
    document.getElementById('chatForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('chatInput');
      const val = input.value;
      input.value = '';
      handleUserChat(val);
    });

    document.querySelectorAll('#chatChips .chip').forEach((chip) => {
      chip.addEventListener('click', () => handleUserChat(chip.dataset.prompt));
    });

    document.getElementById('taskForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('taskTitle').value;
      const due = document.getElementById('taskDue').value;
      const cat = document.getElementById('taskCategory').value;
      if (!title.trim()) return;
      addTask(title, due, cat);
      e.target.reset();
    });

    document.querySelectorAll('#view-tasks .filter-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('#view-tasks .filter-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        state.taskFilter = pill.dataset.filter;
        renderTasks();
      });
    });

    document.getElementById('alarmForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const t = document.getElementById('alarmTime').value;
      const l = document.getElementById('alarmLabel').value;
      if (addAlarm(t, l)) e.target.reset();
    });

    document.getElementById('testRingBtn').addEventListener('click', () => {
      triggerAlarmModal('Ses Testi', formatTimeShort());
    });
    document.getElementById('stopRingBtn').addEventListener('click', stopAlarmModal);

    document.querySelectorAll('.timer-presets .chip').forEach((btn) => {
      btn.addEventListener('click', () => startCountdown(parseInt(btn.dataset.minutes, 10)));
    });
    document.getElementById('cancelTimerBtn').addEventListener('click', () => {
      clearInterval(state.timerInterval);
      document.getElementById('countdownBox').hidden = true;
    });

    document.getElementById('citySearchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const city = document.getElementById('cityInput').value.trim();
      if (!city) return;
      state.settings.city = city;
      saveJson(STORAGE_KEYS.settings, state.settings);
      fetchWeather(city);
    });

    document.getElementById('quickUrlForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('quickUrlInput').value;
      openExternalUrl(val, 'Web');
    });

    document.getElementById('toggleAddSiteBtn').addEventListener('click', () => {
      const f = document.getElementById('addSiteForm');
      f.hidden = !f.hidden;
    });

    document.getElementById('addSiteForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('siteNameInput').value.trim();
      const url = document.getElementById('siteUrlInput').value.trim();
      const note = document.getElementById('siteNoteInput').value.trim();
      if (!name || !url) return;
      state.sites.unshift({ id: uid('site'), name, url, note, lastChecked: null });
      saveJson(STORAGE_KEYS.sites, state.sites);
      renderSites();
      e.target.reset();
      e.target.hidden = true;
    });

    // Settings modal & Voice toggle
    document.getElementById('openSettingsBtn').addEventListener('click', () => {
      applySettingsUI();
      document.getElementById('settingsModal').hidden = false;
    });
    document.getElementById('closeSettingsBtn').addEventListener('click', () => {
      document.getElementById('settingsModal').hidden = true;
    });
    document.getElementById('voiceToggleBtn').addEventListener('click', () => {
      state.settings.voiceAuto = !state.settings.voiceAuto;
      saveJson(STORAGE_KEYS.settings, state.settings);
      applySettingsUI();
    });
    document.getElementById('settingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const prevCity = state.settings.city;
      state.settings.userName = document.getElementById('settingUserName').value.trim();
      state.settings.city = document.getElementById('settingCity').value.trim() || 'İstanbul';
      state.settings.geminiKey = document.getElementById('settingGeminiKey').value.trim();
      state.settings.voiceAuto = document.getElementById('settingVoiceAuto').checked;
      saveJson(STORAGE_KEYS.settings, state.settings);
      applySettingsUI();
      document.getElementById('settingsModal').hidden = true;
      if (state.settings.city !== prevCity) fetchWeather(state.settings.city);
    });

    // PWA install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredPrompt = e;
      document.getElementById('installPwaBtn').hidden = false;
    });
    document.getElementById('installPwaBtn').addEventListener('click', async () => {
      if (!state.deferredPrompt) return;
      state.deferredPrompt.prompt();
      await state.deferredPrompt.userChoice;
      state.deferredPrompt = null;
      document.getElementById('installPwaBtn').hidden = true;
    });
  }

  // ---------- Init ----------
  function init() {
    if ('serviceWorker' in navigator && !isAndroidApp && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    setupNavigation();
    setupSpeechInput();
    setupCarePanel();
    setupEvents();
    applySettingsUI();

    renderTasks();
    renderAlarms();
    renderSites();
    if (state.weather) renderWeather(true);
    fetchWeather(state.settings.city || 'İstanbul');

    if (!state.chat.length) {
      appendAlexMessage(
        'Merhaba! Ben Alex, kişisel asistanın. Seninle sohbet edebilir, görev ve alarm kurabilir, hava durumunu takip edebilir, e-Okul gibi sitelerini güvenle açabilir ve hasta ya da moralsiz olduğunda yanında olabilirim. Nereden başlayalım?'
      );
    } else {
      renderChat();
    }

    setInterval(checkScheduledItems, 15000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
