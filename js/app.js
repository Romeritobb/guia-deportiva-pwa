(function () {
  'use strict';

  const MADRID_TZ = 'Europe/Madrid';
  const STORAGE_FAVS_KEY = 'guiaDeportiva:favorites';
  const STORAGE_EVENTS_KEY = 'guiaDeportiva:eventsCache';

  const { SPORTS, PLATFORMS, COMPETITIONS } = window.GUIA_CATALOG;

  const state = {
    events: [],
    actualizado: null,
    logosMap: {},
    favorites: loadFavorites(),
    filters: {
      day: 'hoy',
      sport: 'all',
      competition: 'all',
      platform: 'all',
      search: '',
      onlyLive: false,
      onlyFavorites: false,
      includePast: false
    },
    deferredInstallPrompt: null,
    usingCacheFallback: false,
    loadError: null
  };

  // DOM References
  const els = {
    madridClock: document.getElementById('madridClock'),
    btnLiveToggle: document.getElementById('btnLiveToggle'),
    headerLiveDot: document.getElementById('headerLiveDot'),
    liveCountBadge: document.getElementById('liveCountBadge'),
    btnFavToggle: document.getElementById('btnFavToggle'),
    favCountBadge: document.getElementById('favCountBadge'),
    btnRefresh: document.getElementById('btnRefresh'),
    refreshIcon: document.getElementById('refreshIcon'),
    btnInstall: document.getElementById('btnInstall'),
    installModal: document.getElementById('installModal'),
    btnCloseInstallModal: document.getElementById('btnCloseInstallModal'),
    btnInstallModalOk: document.getElementById('btnInstallModalOk'),
    statusBanner: document.getElementById('statusBanner'),
    statusBannerText: document.getElementById('statusBannerText'),
    btnBannerRetry: document.getElementById('btnBannerRetry'),
    searchInput: document.getElementById('searchInput'),
    btnClearSearch: document.getElementById('btnClearSearch'),
    compSelect: document.getElementById('compSelect'),
    dayPills: document.getElementById('dayPills'),
    dayPill3: document.getElementById('dayPill3'),
    dayPill4: document.getElementById('dayPill4'),
    sportPills: document.getElementById('sportPills'),
    platformPills: document.getElementById('platformPills'),
    summaryText: document.getElementById('summaryText'),
    btnTogglePast: document.getElementById('btnTogglePast'),
    btnResetFilters: document.getElementById('btnResetFilters'),
    scheduleContainer: document.getElementById('scheduleContainer'),
    lastUpdatedText: document.getElementById('lastUpdatedText')
  };

  // Intl Formatters pinned to Europe/Madrid
  const madridPartsFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: MADRID_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const madridClockFmt = new Intl.DateTimeFormat('es-ES', {
    timeZone: MADRID_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const madridShortDayFmt = new Intl.DateTimeFormat('es-ES', {
    timeZone: MADRID_TZ,
    weekday: 'short',
    day: 'numeric'
  });

  const madridDayHeadingFmt = new Intl.DateTimeFormat('es-ES', {
    timeZone: MADRID_TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  const madridUpdatedFmt = new Intl.DateTimeFormat('es-ES', {
    timeZone: MADRID_TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const madridTzNameFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: MADRID_TZ,
    timeZoneName: 'shortOffset'
  });

  function getMadridParts(date) {
    const parts = madridPartsFmt.formatToParts(date);
    const map = {};
    for (const part of parts) {
      if (part.type !== 'literal') {
        map[part.type] = part.value;
      }
    }
    const hour = map.hour === '24' ? '00' : map.hour;
    return {
      dateKey: `${map.year}-${map.month}-${map.day}`,
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      timeStr: `${hour}:${map.minute}`
    };
  }

  function getMadridTzAbbr(date) {
    // Madrid uses UTC+1 (CET) in winter and UTC+2 (CEST) in summer
    const parts = madridTzNameFmt.formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName');
    if (tzPart && tzPart.value.includes('+2')) {
      return 'CEST';
    }
    return 'CET';
  }

  function shiftDateKey(dateKey, deltaDays) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const utcDate = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
    const yy = utcDate.getUTCFullYear();
    const mm = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(utcDate.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  function getDayWindowKeys(now) {
    const todayKey = getMadridParts(now).dateKey;
    return {
      todayKey,
      tomorrowKey: shiftDateKey(todayKey, 1),
      dayAfterKey: shiftDateKey(todayKey, 2),
      day3Key: shiftDateKey(todayKey, 3),
      day4Key: shiftDateKey(todayKey, 4)
    };
  }

  function formatShortDayPill(dateKey) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const noonDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const parts = madridShortDayFmt.formatToParts(noonDate);
    const wdRaw = (parts.find((p) => p.type === 'weekday')?.value || '').replace(/\./g, '').trim();
    const dayNum = parts.find((p) => p.type === 'day')?.value || String(d);
    const wdCap = wdRaw ? wdRaw.charAt(0).toUpperCase() + wdRaw.slice(1) : '';
    return `${wdCap} ${dayNum}`.trim();
  }

  function updateDayPillLabels(dayWindow) {
    if (els.dayPill3) {
      els.dayPill3.textContent = formatShortDayPill(dayWindow.day3Key);
      els.dayPill3.title = formatDayHeading(dayWindow.day3Key, dayWindow);
    }
    if (els.dayPill4) {
      els.dayPill4.textContent = formatShortDayPill(dayWindow.day4Key);
      els.dayPill4.title = formatDayHeading(dayWindow.day4Key, dayWindow);
    }
  }

  function normalizeText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function loadFavorites() {
    try {
      const raw = localStorage.getItem(STORAGE_FAVS_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
      return new Set();
    }
  }

  function saveFavorites() {
    try {
      localStorage.setItem(STORAGE_FAVS_KEY, JSON.stringify([...state.favorites]));
    } catch {
      // Ignore storage quota errors
    }
  }

  function saveEventsCache(payload) {
    try {
      localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadEventsCache() {
    try {
      const raw = localStorage.getItem(STORAGE_EVENTS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function getEventDurationMin(ev) {
    if (typeof ev.duracionMin === 'number' && ev.duracionMin > 0) {
      return ev.duracionMin;
    }
    const comp = COMPETITIONS[ev.competicion];
    if (comp && comp.duracionDefaultMin) {
      return comp.duracionDefaultMin;
    }
    const sport = SPORTS[ev.deporte];
    return sport ? sport.duracionDefaultMin : 120;
  }

  function getEventStatus(ev, nowMs) {
    const startMs = ev._startMs;
    const endMs = startMs + getEventDurationMin(ev) * 60 * 1000;
    if (nowMs >= startMs && nowMs < endMs) return 'live';
    if (nowMs >= endMs) return 'finished';
    return 'upcoming';
  }

  function prepareEvents(rawEvents) {
    if (!Array.isArray(rawEvents)) return [];
    const prepared = [];

    for (const ev of rawEvents) {
      const startDate = new Date(ev.fechaHora);
      if (Number.isNaN(startDate.getTime())) continue;

      const madrid = getMadridParts(startDate);
      const tzAbbr = getMadridTzAbbr(startDate);
      const comp = COMPETITIONS[ev.competicion] || {
        id: ev.competicion || 'desconocida',
        nombre: ev.competicion || 'Competición',
        deporte: ev.deporte || 'futbol',
        siglas: 'DEP',
        color: '#38bdf8'
      };
      const sport = SPORTS[ev.deporte] || { id: ev.deporte, nombre: ev.deporte || 'Deporte', icono: '🏅' };

      // Sort broadcasts: Spanish no-VPN platforms first, MEGOGO after
      const emisiones = Array.isArray(ev.emisiones)
        ? [...ev.emisiones]
            .filter((em) => em && PLATFORMS[em.plataforma])
            .sort((a, b) => PLATFORMS[a.plataforma].prioridad - PLATFORMS[b.plataforma].prioridad)
        : [];

      if (emisiones.length === 0) continue;

      const searchParts = [
        ev.titulo,
        Array.isArray(ev.participantes) ? ev.participantes.join(' ') : '',
        comp.nombre,
        comp.siglas,
        sport.nombre,
        ev.jornada,
        ev.notas,
        emisiones.map((e) => `${PLATFORMS[e.plataforma].nombre} ${e.canal || ''}`).join(' ')
      ];

      prepared.push({
        ...ev,
        _startDate: startDate,
        _startMs: startDate.getTime(),
        _dateKey: madrid.dateKey,
        _timeStr: madrid.timeStr,
        _tzAbbr: tzAbbr,
        _comp: comp,
        _sport: sport,
        _emisiones: emisiones,
        _searchText: normalizeText(searchParts.join(' '))
      });
    }

    prepared.sort((a, b) => a._startMs - b._startMs || String(a.titulo).localeCompare(String(b.titulo), 'es'));
    return prepared;
  }

  function formatDayHeading(dateKey, dayWindow) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const noonDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const formatted = madridDayHeadingFmt.format(noonDate);
    if (dateKey === dayWindow.todayKey) {
      return `Hoy · ${formatted}`;
    }
    if (dateKey === dayWindow.tomorrowKey) {
      return `Mañana · ${formatted}`;
    }
    if (dateKey === dayWindow.dayAfterKey) {
      return `Pasado · ${formatted}`;
    }
    return formatted;
  }

  function populateCompetitionSelect() {
    const currentVal = state.filters.competition;
    const sportFilter = state.filters.sport;
    const counts = {};

    for (const ev of state.events) {
      if (sportFilter !== 'all' && ev.deporte !== sportFilter) continue;
      counts[ev.competicion] = (counts[ev.competicion] || 0) + 1;
    }

    els.compSelect.innerHTML = '';
    const defaultOpt = document.createElement('option');
    defaultOpt.value = 'all';
    defaultOpt.textContent =
      sportFilter === 'all'
        ? 'Todas las competiciones'
        : `Todas (${SPORTS[sportFilter]?.nombre || sportFilter})`;
    els.compSelect.appendChild(defaultOpt);

    const sportOrder = sportFilter === 'all' ? Object.keys(SPORTS) : [sportFilter];

    for (const sportId of sportOrder) {
      const comps = Object.values(COMPETITIONS).filter((c) => c.deporte === sportId);
      if (comps.length === 0) continue;

      let parent = els.compSelect;
      if (sportFilter === 'all') {
        const group = document.createElement('optgroup');
        group.label = `${SPORTS[sportId].icono} ${SPORTS[sportId].nombre}`;
        els.compSelect.appendChild(group);
        parent = group;
      }

      for (const comp of comps) {
        const opt = document.createElement('option');
        opt.value = comp.id;
        const n = counts[comp.id] || 0;
        opt.textContent = n > 0 ? `${comp.nombre} (${n})` : comp.nombre;
        parent.appendChild(opt);
      }
    }

    // Preserve selection if still valid for current sport
    const isValid =
      currentVal === 'all' ||
      (COMPETITIONS[currentVal] && (sportFilter === 'all' || COMPETITIONS[currentVal].deporte === sportFilter));

    if (isValid) {
      els.compSelect.value = currentVal;
    } else {
      state.filters.competition = 'all';
      els.compSelect.value = 'all';
    }
  }

  function updateClockAndCounts(now = new Date()) {
    const timeStr = madridClockFmt.format(now);
    const tzAbbr = getMadridTzAbbr(now);
    els.madridClock.textContent = `${timeStr} ${tzAbbr}`;

    const nowMs = now.getTime();
    let liveCount = 0;
    for (const ev of state.events) {
      if (getEventStatus(ev, nowMs) === 'live') {
        liveCount++;
      }
    }

    els.liveCountBadge.textContent = String(liveCount);
    els.headerLiveDot.classList.toggle('is-idle', liveCount === 0);

    // Prune favorites that no longer exist only if events are loaded
    let activeFavCount = 0;
    if (state.events.length > 0) {
      const ids = new Set(state.events.map((e) => e.id));
      for (const id of state.favorites) {
        if (ids.has(id)) activeFavCount++;
      }
    } else {
      activeFavCount = state.favorites.size;
    }
    els.favCountBadge.textContent = String(activeFavCount);
  }

  function getFilteredEvents(now = new Date()) {
    const nowMs = now.getTime();
    const dayWindow = getDayWindowKeys(now);
    const searchNorm = normalizeText(state.filters.search);
    const f = state.filters;

    return state.events.filter((ev) => {
      const status = getEventStatus(ev, nowMs);

      if (f.onlyLive && status !== 'live') return false;
      if (f.onlyFavorites && !state.favorites.has(ev.id)) return false;

      // Day filter applies unless user explicitly toggled "En directo"
      if (!f.onlyLive) {
        if (f.day === 'hoy' && ev._dateKey !== dayWindow.todayKey) return false;
        if (f.day === 'manana' && ev._dateKey !== dayWindow.tomorrowKey) return false;
        if (f.day === 'pasado' && ev._dateKey !== dayWindow.dayAfterKey) return false;
        if (f.day === 'dia3' && ev._dateKey !== dayWindow.day3Key) return false;
        if (f.day === 'dia4' && ev._dateKey !== dayWindow.day4Key) return false;
        if (f.day === 'todos' && !f.includePast && ev._dateKey < dayWindow.todayKey) return false;
      }

      if (f.sport !== 'all' && ev.deporte !== f.sport) return false;
      if (f.competition !== 'all' && ev.competicion !== f.competition) return false;

      if (f.platform !== 'all') {
        const hasPlatform = ev._emisiones.some((em) => em.plataforma === f.platform);
        if (!hasPlatform) return false;
      }

      if (searchNorm && !ev._searchText.includes(searchNorm)) return false;

      return true;
    });
  }

  function hasAnyActiveFilter() {
    const f = state.filters;
    return (
      f.day !== 'hoy' ||
      f.sport !== 'all' ||
      f.competition !== 'all' ||
      f.platform !== 'all' ||
      f.search.trim() !== '' ||
      f.onlyLive ||
      f.onlyFavorites ||
      f.includePast
    );
  }

  function createCompetitionBadge(ev) {
    const comp = ev._comp;
    const badge = document.createElement('div');
    badge.className = 'comp-badge';

    const logoFile = ev.logo || state.logosMap[comp.id];
    if (logoFile) {
      badge.classList.add('has-logo');
      const img = document.createElement('img');
      img.src = logoFile.startsWith('logos/') || logoFile.startsWith('./') ? logoFile : `./logos/${logoFile}`;
      img.alt = comp.nombre;
      img.loading = 'lazy';
      img.onerror = () => {
        badge.classList.remove('has-logo');
        badge.textContent = comp.siglas;
      };
      badge.appendChild(img);
    } else {
      badge.textContent = comp.siglas;
    }

    return badge;
  }

  function createEventCard(ev, nowMs) {
    const status = getEventStatus(ev, nowMs);
    const isFav = state.favorites.has(ev.id);
    const comp = ev._comp;

    const card = document.createElement('article');
    card.className = 'event-card';
    if (status === 'live') card.classList.add('is-live');
    if (status === 'finished') card.classList.add('is-finished');
    card.style.setProperty('--comp-color', comp.color);

    // Top Row
    const top = document.createElement('div');
    top.className = 'card-top';

    const compInfo = document.createElement('div');
    compInfo.className = 'comp-info';
    compInfo.appendChild(createCompetitionBadge(ev));

    const compText = document.createElement('div');
    compText.className = 'comp-text';

    const compName = document.createElement('span');
    compName.className = 'comp-name';
    compName.textContent = `${ev._sport.icono} ${comp.nombre}`;
    compText.appendChild(compName);

    if (ev.jornada) {
      const compRound = document.createElement('span');
      compRound.className = 'comp-round';
      compRound.textContent = ev.jornada;
      compText.appendChild(compRound);
    }

    compInfo.appendChild(compText);
    top.appendChild(compInfo);

    const topRight = document.createElement('div');
    topRight.className = 'card-top-right';

    if (status === 'live') {
      const livePill = document.createElement('span');
      livePill.className = 'status-pill is-live';
      const dot = document.createElement('span');
      dot.className = 'live-dot';
      const lbl = document.createElement('span');
      lbl.textContent = 'En directo';
      livePill.append(dot, lbl);
      topRight.appendChild(livePill);
    } else if (status === 'finished') {
      const finPill = document.createElement('span');
      finPill.className = 'status-pill is-finished';
      finPill.textContent = 'Finalizado';
      topRight.appendChild(finPill);
    }

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = `fav-btn${isFav ? ' is-fav' : ''}`;
    favBtn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
    favBtn.setAttribute('aria-label', isFav ? `Quitar ${ev.titulo} de Mi agenda` : `Guardar ${ev.titulo} en Mi agenda`);
    favBtn.title = isFav ? 'En Mi agenda' : 'Añadir a Mi agenda';
    favBtn.textContent = isFav ? '★' : '☆';
    favBtn.addEventListener('click', () => {
      if (state.favorites.has(ev.id)) {
        state.favorites.delete(ev.id);
      } else {
        state.favorites.add(ev.id);
      }
      saveFavorites();
      render();
    });
    topRight.appendChild(favBtn);

    top.appendChild(topRight);
    card.appendChild(top);

    // Body Row (Time + Title)
    const body = document.createElement('div');
    body.className = 'card-body';

    const timeCol = document.createElement('div');
    timeCol.className = 'time-col';
    const timeEl = document.createElement('span');
    timeEl.className = 'event-time';
    timeEl.textContent = ev._timeStr;
    const tzEl = document.createElement('span');
    tzEl.className = 'event-tz';
    tzEl.textContent = ev._tzAbbr;
    timeCol.append(timeEl, tzEl);

    const titleCol = document.createElement('div');
    titleCol.className = 'title-col';
    const titleEl = document.createElement('h3');
    titleEl.className = 'event-title';
    titleEl.textContent = ev.titulo;
    titleCol.appendChild(titleEl);

    if (ev.notas) {
      const notesEl = document.createElement('p');
      notesEl.className = 'event-notes';
      notesEl.textContent = ev.notas;
      titleCol.appendChild(notesEl);
    }

    body.append(timeCol, titleCol);
    card.appendChild(body);

    // Platforms Row
    const platRow = document.createElement('div');
    platRow.className = 'card-platforms';

    for (const em of ev._emisiones) {
      const pInfo = PLATFORMS[em.plataforma];
      if (!pInfo) continue;

      const chip = document.createElement('span');
      chip.className = `platform-chip platform-${pInfo.id}`;

      const nameSpan = document.createElement('span');
      nameSpan.textContent = pInfo.nombreCorto;
      chip.appendChild(nameSpan);

      if (em.canal && normalizeText(em.canal) !== normalizeText(pInfo.nombreCorto)) {
        const channelSpan = document.createElement('span');
        channelSpan.className = 'platform-channel';
        channelSpan.textContent = `· ${em.canal}`;
        chip.appendChild(channelSpan);
      }

      if (pInfo.requiereVpn) {
        const vpnBadge = document.createElement('span');
        vpnBadge.className = 'vpn-badge';
        vpnBadge.textContent = `🛡 ${pInfo.vpnLabel || 'VPN Ucrania'}`;
        chip.appendChild(vpnBadge);
      }

      platRow.appendChild(chip);
    }

    card.appendChild(platRow);
    return card;
  }

  function syncFilterControlsUI() {
    for (const btn of els.dayPills.querySelectorAll('.filter-pill')) {
      btn.classList.toggle('is-active', btn.dataset.day === state.filters.day);
    }
    for (const btn of els.sportPills.querySelectorAll('.filter-pill')) {
      btn.classList.toggle('is-active', btn.dataset.sport === state.filters.sport);
    }
    for (const btn of els.platformPills.querySelectorAll('.filter-pill')) {
      btn.classList.toggle('is-active', btn.dataset.platform === state.filters.platform);
    }

    els.btnLiveToggle.classList.toggle('is-active', state.filters.onlyLive);
    els.btnLiveToggle.setAttribute('aria-pressed', state.filters.onlyLive ? 'true' : 'false');

    els.btnFavToggle.classList.toggle('is-active', state.filters.onlyFavorites);
    els.btnFavToggle.setAttribute('aria-pressed', state.filters.onlyFavorites ? 'true' : 'false');

    els.btnClearSearch.hidden = state.filters.search.length === 0;
    els.btnResetFilters.hidden = !hasAnyActiveFilter();

    const showPastToggle = state.filters.day === 'todos' && !state.filters.onlyLive;
    els.btnTogglePast.hidden = !showPastToggle;
    if (showPastToggle) {
      els.btnTogglePast.textContent = state.filters.includePast
        ? 'Ocultar días anteriores'
        : 'Incluir días anteriores';
    }
  }

  function renderStatusBanner() {
    if (state.loadError && state.events.length === 0) {
      els.statusBanner.hidden = false;
      els.statusBanner.classList.add('is-error');
      els.statusBannerText.textContent = state.loadError;
      return;
    }

    if (!navigator.onLine || state.usingCacheFallback) {
      els.statusBanner.hidden = false;
      els.statusBanner.classList.remove('is-error');
      els.statusBannerText.textContent = !navigator.onLine
        ? 'Modo sin conexión: mostrando la última programación guardada en tu dispositivo.'
        : 'No se pudo contactar con el servidor; mostrando la última programación guardada.';
      return;
    }

    els.statusBanner.hidden = true;
  }

  function render() {
    const now = new Date();
    const nowMs = now.getTime();
    const dayWindow = getDayWindowKeys(now);

    updateClockAndCounts(now);
    updateDayPillLabels(dayWindow);
    syncFilterControlsUI();
    renderStatusBanner();

    const filtered = getFilteredEvents(now);

    // Summary line
    const totalLoaded = state.events.length;
    if (totalLoaded === 0) {
      els.summaryText.textContent = 'Sin eventos cargados.';
    } else {
      const noun = filtered.length === 1 ? 'evento' : 'eventos';
      els.summaryText.innerHTML = `Mostrando <strong>${filtered.length}</strong> ${noun}`;
    }

    els.scheduleContainer.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';

      const h2 = document.createElement('h2');
      const p = document.createElement('p');

      if (state.filters.onlyLive) {
        h2.textContent = 'No hay ningún evento en directo en este momento';
        p.textContent = 'Desactiva el filtro "En directo" para consultar los próximos partidos del día o del fin de semana.';
      } else if (state.filters.onlyFavorites) {
        h2.textContent = 'Tu agenda no tiene eventos con estos filtros';
        p.textContent = 'Pulsa la estrella ☆ en cualquier partido para guardarlo en Mi agenda o limpia los filtros activos.';
      } else {
        h2.textContent = 'No hay eventos que coincidan con tu selección';
        p.textContent = 'Prueba otro día (como "Mañana", "Pasado" o "Todos"), cambia de competición o limpia la búsqueda.';
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-primary';
      btn.textContent = state.filters.day === 'hoy' && !hasAnyActiveFilter() ? 'Ver todos los próximos días' : 'Restablecer filtros';
      btn.addEventListener('click', () => {
        if (state.filters.day === 'hoy' && !hasAnyActiveFilter()) {
          state.filters.day = 'todos';
        } else {
          resetAllFilters();
        }
        render();
      });

      empty.append(h2, p, btn);
      els.scheduleContainer.appendChild(empty);
      return;
    }

    // Group by Madrid calendar day
    const groups = new Map();
    for (const ev of filtered) {
      if (!groups.has(ev._dateKey)) {
        groups.set(ev._dateKey, []);
      }
      groups.get(ev._dateKey).push(ev);
    }

    for (const [dateKey, dayEvents] of groups.entries()) {
      const section = document.createElement('section');
      section.className = 'day-section';

      const header = document.createElement('div');
      header.className = 'day-header';

      const title = document.createElement('h2');
      title.className = 'day-title';
      title.textContent = formatDayHeading(dateKey, dayWindow);

      const count = document.createElement('span');
      count.className = 'day-count';
      count.textContent = dayEvents.length === 1 ? '1 evento' : `${dayEvents.length} eventos`;

      header.append(title, count);
      section.appendChild(header);

      const grid = document.createElement('div');
      grid.className = 'cards-grid';
      for (const ev of dayEvents) {
        grid.appendChild(createEventCard(ev, nowMs));
      }

      section.appendChild(grid);
      els.scheduleContainer.appendChild(section);
    }
  }

  function resetAllFilters() {
    state.filters = {
      day: 'hoy',
      sport: 'all',
      competition: 'all',
      platform: 'all',
      search: '',
      onlyLive: false,
      onlyFavorites: false,
      includePast: false
    };
    els.searchInput.value = '';
    populateCompetitionSelect();
  }

  function updateFooterTimestamp() {
    if (state.actualizado) {
      const d = new Date(state.actualizado);
      if (!Number.isNaN(d.getTime())) {
        els.lastUpdatedText.textContent = `Programación actualizada: ${madridUpdatedFmt.format(d)} (${getMadridTzAbbr(d)})`;
        return;
      }
    }
    els.lastUpdatedText.textContent = 'Programación cargada desde eventos.json';
  }

  async function loadLogosMap() {
    try {
      const res = await fetch('./logos/logos.json');
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          state.logosMap = data;
        }
      }
    } catch {
      // Optional file: keep empty map cleanly
    }
  }

  async function loadEvents({ forceNetwork = false } = {}) {
    state.loadError = null;
    if (forceNetwork) {
      els.refreshIcon.classList.add('spin');
    }

    try {
      const url = forceNetwork ? `./eventos.json?t=${Date.now()}` : './eventos.json';
      const res = await fetch(url, forceNetwork ? { cache: 'no-store' } : {});
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      state.events = prepareEvents(data.eventos);
      state.actualizado = data.actualizado || null;
      state.usingCacheFallback = false;
      saveEventsCache(data);
    } catch (err) {
      const cached = loadEventsCache();
      if (cached && Array.isArray(cached.eventos)) {
        state.events = prepareEvents(cached.eventos);
        state.actualizado = cached.actualizado || null;
        state.usingCacheFallback = true;
      } else {
        state.events = [];
        state.loadError =
          'No se pudo cargar eventos.json. Si estás abriendo index.html directamente como file://, usa un servidor local (por ejemplo python -m http.server).';
      }
    } finally {
      els.refreshIcon.classList.remove('spin');
      populateCompetitionSelect();
      updateFooterTimestamp();
      render();
    }
  }

  function isStandaloneMode() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function updateInstallButtonVisibility() {
    if (!els.btnInstall) return;
    els.btnInstall.hidden = isStandaloneMode();
  }

  function detectClientPlatform() {
    const ua = navigator.userAgent || '';
    const isIos =
      /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIos) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }

  function openInstallModal() {
    if (!els.installModal) return;
    const os = detectClientPlatform();
    for (const step of els.installModal.querySelectorAll('.install-step')) {
      step.classList.toggle('is-current', step.dataset.os === os);
    }
    els.installModal.hidden = false;
    els.btnInstallModalOk.focus();
  }

  function closeInstallModal() {
    if (!els.installModal) return;
    els.installModal.hidden = true;
    if (els.btnInstall && !els.btnInstall.hidden) {
      els.btnInstall.focus();
    }
  }

  function bindEvents() {
    els.dayPills.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-day]');
      if (!btn) return;
      state.filters.day = btn.dataset.day;
      state.filters.onlyLive = false;
      render();
    });

    els.sportPills.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-sport]');
      if (!btn) return;
      state.filters.sport = btn.dataset.sport;
      populateCompetitionSelect();
      render();
    });

    els.platformPills.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-platform]');
      if (!btn) return;
      state.filters.platform = btn.dataset.platform;
      render();
    });

    els.compSelect.addEventListener('change', () => {
      state.filters.competition = els.compSelect.value;
      render();
    });

    els.searchInput.addEventListener('input', () => {
      state.filters.search = els.searchInput.value;
      render();
    });

    els.btnClearSearch.addEventListener('click', () => {
      state.filters.search = '';
      els.searchInput.value = '';
      els.searchInput.focus();
      render();
    });

    els.btnLiveToggle.addEventListener('click', () => {
      state.filters.onlyLive = !state.filters.onlyLive;
      render();
    });

    els.btnFavToggle.addEventListener('click', () => {
      state.filters.onlyFavorites = !state.filters.onlyFavorites;
      render();
    });

    els.btnResetFilters.addEventListener('click', () => {
      resetAllFilters();
      render();
    });

    els.btnTogglePast.addEventListener('click', () => {
      state.filters.includePast = !state.filters.includePast;
      render();
    });

    els.btnRefresh.addEventListener('click', () => {
      loadEvents({ forceNetwork: true });
    });

    els.btnBannerRetry.addEventListener('click', () => {
      loadEvents({ forceNetwork: true });
    });

    window.addEventListener('online', () => {
      loadEvents({ forceNetwork: true });
    });

    window.addEventListener('offline', () => {
      renderStatusBanner();
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      updateInstallButtonVisibility();
    });

    els.btnInstall.addEventListener('click', async () => {
      if (state.deferredInstallPrompt) {
        state.deferredInstallPrompt.prompt();
        const choice = await state.deferredInstallPrompt.userChoice;
        state.deferredInstallPrompt = null;
        if (choice && choice.outcome === 'accepted') {
          els.btnInstall.hidden = true;
        } else {
          updateInstallButtonVisibility();
        }
        return;
      }
      openInstallModal();
    });

    els.btnCloseInstallModal.addEventListener('click', closeInstallModal);
    els.btnInstallModalOk.addEventListener('click', closeInstallModal);
    els.installModal.addEventListener('click', (e) => {
      if (e.target === els.installModal) closeInstallModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.installModal.hidden) {
        closeInstallModal();
      }
    });

    const standaloneMq = window.matchMedia('(display-mode: standalone)');
    if (standaloneMq && typeof standaloneMq.addEventListener === 'function') {
      standaloneMq.addEventListener('change', updateInstallButtonVisibility);
    }

    window.addEventListener('appinstalled', () => {
      state.deferredInstallPrompt = null;
      els.btnInstall.hidden = true;
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
          // Ignore SW registration failure on unsupported local origins
        });
      });
    }
  }

  async function init() {
    updateInstallButtonVisibility();
    bindEvents();
    registerServiceWorker();
    await loadLogosMap();
    await loadEvents();

    // Refresh live clock and event statuses every 30 seconds
    setInterval(() => {
      render();
    }, 30000);
  }

  init();
})();
