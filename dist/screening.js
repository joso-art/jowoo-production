(() => {
  const films = window.JOU_SCREENING_PROJECTS;
  if (!Array.isArray(films) || !films.length) return;
  const get = id => document.getElementById(id);
  const video = get('screen-video');
  const poster = get('screen-poster');
  const seek = get('seek');
  const viewer = get('viewer');
  const indexDialog = get('index-dialog');
  const teamDialog = get('team-dialog');
  const filmListDialog = get('film-list-dialog');
  let selected = 0;
  let elapsed = 0;
  let wantsPlayback = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = false;
  let soundOn = true;
  let loading = false;
  let failed = false;
  let changingSource = false;
  let selectionVersion = 0;
  let playRequest = 0;
  let pendingSeek = null;
  let sourceRequest = null;
  let sourceObjectUrl = null;
  let lastFrame = -1;
  let lastDialogFocus;
  const two = value => String(Math.floor(value)).padStart(2, '0');
  const clock = seconds => `${two(seconds / 60)}:${two(seconds % 60)}`;
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, character => `&#${character.charCodeAt(0)};`);
  const film = () => films[selected];
  const fps = () => Math.round(film().fps || 24);
  const timecode = seconds => `00:${clock(seconds)}:${two((seconds % 1) * fps())}`;
  const duration = () => Number.isFinite(video.duration) && video.duration > 0 ? video.duration : film().duration;
  const currentVideoMatches = () => sourceObjectUrl && video.currentSrc === sourceObjectUrl;

  function updateClock() {
    get('local-clock').textContent = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Seoul', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'}).format(new Date());
  }
  updateClock();
  setInterval(updateClock, 1000);
  get('project-total').textContent = two(films.length);

  function syncPlayback() {
    get('play-symbol').classList.toggle('is-playing', wantsPlayback);
    get('toggle-play').setAttribute('aria-label', wantsPlayback ? '영상 일시정지' : '영상 재생');
    get('playback-status').textContent = failed ? 'UNAVAILABLE' : loading ? 'LOADING' : playing ? 'PLAYING' : 'PAUSED';
    viewer.dataset.playing = String(playing);
    viewer.dataset.loading = String(loading && !failed);
    get('screen-error').hidden = !failed;
    const liveText = failed ? '영상을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도 버튼을 눌러 주세요.' : loading ? `${film().title} 불러오는 중` : playing ? `${film().title} 재생 중` : '일시정지';
    if (get('playback-live').textContent !== liveText) get('playback-live').textContent = liveText;
  }

  function syncSound() {
    get('toggle-sound').disabled = !film().video;
    get('toggle-sound').innerHTML = film().video ? `SOUND<br> ${soundOn ? 'ON' : 'OFF'}` : 'NO<br> AUDIO';
    get('toggle-sound').setAttribute('aria-label', film().video ? (soundOn ? '소리 끄기' : '소리 켜기') : '이 작업물에는 음성이 없습니다');
    video.muted = !soundOn;
  }

  function renderProgress(force = false) {
    const total = duration();
    const frame = Math.floor(elapsed * fps());
    if (!force && frame === lastFrame) return;
    lastFrame = frame;
    const progress = Math.max(0, Math.min(1, elapsed / total));
    seek.value = String(Math.round(progress * 1000));
    seek.style.setProperty('--progress', `${progress * 100}%`);
    seek.setAttribute('aria-valuetext', `${Math.floor(elapsed)}초 / ${Math.round(total)}초`);
    get('elapsed-time').textContent = clock(elapsed);
    get('total-time').textContent = clock(total);
    get('screen-timecode').textContent = timecode(elapsed);
  }

  async function startVideo() {
    wantsPlayback = true;
    failed = false;
    if (!video.getAttribute('src')) {
      if (!sourceRequest) prepareVideo(film(), selectionVersion);
      loading = true;
      syncPlayback();
      return;
    }
    const version = selectionVersion;
    const request = ++playRequest;
    wantsPlayback = true;
    loading = true;
    syncPlayback();
    try {
      await video.play();
    } catch (error) {
      // 소리가 켜진 채 재생을 막는 브라우저(주로 아이폰)에서는 소리를 끄고 다시 재생합니다.
      if (version === selectionVersion && request === playRequest && error?.name === 'NotAllowedError' && !video.muted) {
        soundOn = false;
        syncSound();
        try { await video.play(); } catch {}
      }
    }
    if (version !== selectionVersion || request !== playRequest) return;
    playing = !video.paused;
    wantsPlayback = playing;
    loading = false;
    syncPlayback();
  }

  async function prepareVideo(current, version) {
    const controller = new AbortController();
    sourceRequest = controller;
    loading = true;
    syncPlayback();
    try {
      // A complete local Blob remains seekable when the host ignores HTTP Range requests.
      const response = await fetch(current.video, {signal: controller.signal});
      if (!response.ok) throw new Error(`Video request failed: ${response.status}`);
      const media = await response.blob();
      if (controller.signal.aborted || version !== selectionVersion) return;
      sourceObjectUrl = URL.createObjectURL(media);
      video.src = sourceObjectUrl;
      video.load();
      get('media-note').textContent = current.description || '조우 프로덕션 작업 영상';
      get('footer-note').textContent = `${current.title} / ${current.label} / 조우 프로덕션`; get('footer-note').classList.remove('is-error');
      loading = wantsPlayback;
      if (wantsPlayback) startVideo();
      else syncPlayback();
    } catch (error) {
      if (controller.signal.aborted || version !== selectionVersion) return;
      loading = false;
      failed = true;
      wantsPlayback = false;
      syncPlayback();
      get('media-note').textContent = '영상에 연결할 수 없습니다';
      get('footer-note').textContent = '영상을 불러오지 못했습니다. 재생 버튼을 눌러 다시 시도해 주세요.';
      get('footer-note').classList.add('is-error');
    } finally {
      if (sourceRequest === controller) sourceRequest = null;
    }
  }

  function loadFilm(index) {
    const shouldPlay = wantsPlayback;
    selectionVersion++;
    playRequest++;
    changingSource = true;
    video.pause();
    video.removeAttribute('src');
    video.load();
    sourceRequest?.abort();
    sourceRequest = null;
    if (sourceObjectUrl) URL.revokeObjectURL(sourceObjectUrl);
    sourceObjectUrl = null;
    selected = (index + films.length) % films.length;
    elapsed = 0;
    lastFrame = -1;
    pendingSeek = null;
    playing = false;
    failed = false;
    loading = false;
    wantsPlayback = shouldPlay;
    const current = film();
    const number = two(selected + 1);
    poster.src = current.poster;
    poster.alt = current.alt;
    poster.style.transform = 'none';
    viewer.dataset.media = current.video ? 'video' : 'poster';
    viewer.style.setProperty('--media-aspect', String(current.aspect || 4 / 3));
    get('project-number').textContent = number;
    get('project-kind').textContent = current.kind;
    get('project-version').textContent = current.label;
    get('current-title').textContent = current.title;
    get('seek-caption').textContent = `${current.title} / ${current.kind}`;
    get('media-note').textContent = current.description || '조우 프로덕션 작업 영상';
    get('footer-note').textContent = `${current.title} / ${current.label} / 조우 프로덕션`; get('footer-note').classList.remove('is-error');
    get('original-frame-label').textContent = current.aspectLabel || '원본';
    video.hidden = !current.video;
    video.poster = current.poster;
    syncSound();
    if (current.video) {
      prepareVideo(current, selectionVersion);
    } else {
      changingSource = false;
      wantsPlayback = false;
    }
    document.querySelectorAll('[data-scene]').forEach(button => button.setAttribute('aria-current', String(Number(button.dataset.scene) === selected)));
    // 영상이 바뀌면 그 영상이 든 폴더만 열고 나머지는 닫습니다(이전·다음으로 넘어가도 목록이 길어지지 않도록).
    document.querySelectorAll('.film-folder').forEach(folder => {
      const has = !!folder.querySelector('[aria-current=true]');
      folder.classList.toggle('has-current', has);
      folder.open = has;
    });
    renderProgress(true);
    syncPlayback();
    renderDetail();
  }

  function togglePlay() {
    if (!film().video) return;
    if (wantsPlayback) {
      playRequest++;
      wantsPlayback = false;
      playing = false;
      loading = false;
      video.pause();
      syncPlayback();
    } else startVideo();
  }

  function moveTo(seconds) {
    elapsed = Math.max(0, Math.min(duration() - 0.01, seconds));
    if (video.readyState >= 1) video.currentTime = elapsed;
    else pendingSeek = elapsed;
    renderProgress(true);
  }

  get('toggle-play').addEventListener('click', togglePlay);
  get('toggle-sound').addEventListener('click', () => { soundOn = !soundOn; syncSound(); });
  get('back-five').addEventListener('click', () => moveTo(elapsed - 5));
  get('forward-five').addEventListener('click', () => moveTo(elapsed + 5));
  get('previous-project').addEventListener('click', () => loadFilm(selected - 1));
  get('next-project').addEventListener('click', () => loadFilm(selected + 1));
  seek.addEventListener('input', () => moveTo(Number(seek.value) / 1000 * duration()));

  // 전체화면은 video 요소 자체를 키우고, 그동안만 브라우저 기본 조작줄을 보여 줍니다.
  function toggleFullscreen() {
    if (!film().video) return;
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else if (video.webkitEnterFullscreen) { try { video.webkitEnterFullscreen(); } catch {} }
  }
  get('toggle-fullscreen').hidden = !(video.requestFullscreen || video.webkitEnterFullscreen);
  get('toggle-fullscreen').addEventListener('click', toggleFullscreen);
  get('room-screen').addEventListener('click', event => { if (!document.fullscreenElement && !event.target.closest('.screen-error')) togglePlay(); });
  // 오류 뒤 '다시 시도': 같은 영상을 처음부터 다시 받아 재생합니다.
  get('retry-video').addEventListener('click', () => { wantsPlayback = true; loadFilm(selected); get('room-screen').focus(); });
  get('room-screen').addEventListener('dblclick', event => { if (!document.fullscreenElement && !event.target.closest('.screen-error')) toggleFullscreen(); });
  document.addEventListener('fullscreenchange', () => { video.controls = document.fullscreenElement === video; });
  // 전체화면의 기본 조작줄에서 재생·소리를 바꿔도 화면의 버튼 상태가 맞도록 합니다.
  video.addEventListener('play', () => {
    if (changingSource || !currentVideoMatches() || wantsPlayback) return;
    wantsPlayback = true;
    syncPlayback();
  });
  video.addEventListener('volumechange', () => {
    if (soundOn !== video.muted) return;
    soundOn = !video.muted;
    syncSound();
  });

  video.addEventListener('loadedmetadata', () => {
    if (!currentVideoMatches()) return;
    changingSource = false;
    if (video.videoWidth && video.videoHeight) viewer.style.setProperty('--media-aspect', String(video.videoWidth / video.videoHeight));
    if (pendingSeek !== null) { video.currentTime = pendingSeek; pendingSeek = null; }
    renderProgress(true);
  });
  video.addEventListener('playing', () => {
    if (!currentVideoMatches()) return;
    loading = false;
    playing = !video.paused;
    syncPlayback();
  });
  video.addEventListener('pause', () => {
    if (changingSource) return;
    playing = false;
    wantsPlayback = false;
    loading = false;
    syncPlayback();
  });
  video.addEventListener('waiting', () => { if (wantsPlayback) { loading = true; syncPlayback(); } });
  video.addEventListener('error', () => {
    if (!film().video || !video.getAttribute('src')) return;
    wantsPlayback = false;
    playing = false;
    loading = false;
    failed = true;
    syncPlayback();
    get('media-note').textContent = '영상에 연결할 수 없습니다';
    get('footer-note').textContent = '영상에 연결할 수 없습니다. 잠시 후 다시 재생해 주세요.';
    get('footer-note').classList.add('is-error');
  });

  // 담당 작업이 모든 작품에서 같으면 창 머리에 한 번만, 다르면 카드마다 보여 줍니다.
  const sharedRoles = films.every(item => (item.roles || []).join('/') === (films[0].roles || []).join('/')) && films[0].roles?.length ? films[0].roles.join(' / ') : '';
  const indexCredits = get('index-credits');
  if (indexCredits) {
    indexCredits.hidden = !sharedRoles;
    if (sharedRoles) indexCredits.lastChild.textContent = `${films.length === 4 ? '네 작품' : '작품'} 모두 ${sharedRoles}`;
  }
  // PROJECTS 창: 작품 카드는 아래 상자(몽권거래소 / 고발합니다 / 제품 광고 / 기업 광고) 안에 들어갑니다.
  const projectCard = (item, index) => `<article class="room-project-card"><button class="room-project" data-scene="${index}" aria-label="${escapeHTML(item.title)} ${escapeHTML(item.kind)} 재생"><span class="room-project-image"><img src="${escapeHTML(item.poster)}" alt="${escapeHTML(item.alt)}" width="964" height="720"><span>${two(index + 1)}</span></span><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.kind)} · ${clock(item.duration)} <span aria-hidden="true">↗</span></small></button>${item.description ? `<p class="room-project-description">${escapeHTML(item.description)}</p>` : ''}${item.roles?.length && !sharedRoles ? `<p class="room-project-credits"><span>조우 프로덕션</span>${escapeHTML(item.roles.join(' / '))}</p>` : ''}</article>`;
  get('room-project-list').hidden = true;

  // 영상 목록은 screening-data.js의 JOU_FILM_GROUPS 상자 순서대로, 같은 group 값끼리 한 상자에 묶습니다.
  // 영상이 없는 상자는 '영상 준비 중'으로, 상자가 정해지지 않은 작품은 맨 아래 혼자 한 상자로 보입니다.
  const filmRow = (item, index) => `<button class="film-list-item" data-scene="${index}" aria-label="${escapeHTML(item.title)} ${escapeHTML(item.kind)} 재생"><span class="film-list-copy"><small>${escapeHTML(item.kind)}</small><strong>${escapeHTML(item.title)}</strong></span><span class="film-list-time">${clock(item.duration)}</span></button>`;
  const groupDefs = Array.isArray(window.JOU_FILM_GROUPS) ? window.JOU_FILM_GROUPS : [];
  const filmGroups = groupDefs.map(group => ({title: group.title, rows: films.map((item, index) => item.group === group.id ? filmRow(item, index) : '').filter(Boolean)}));
  films.forEach((item, index) => { if (!groupDefs.some(group => group.id === item.group)) filmGroups.push({title: '', rows: [filmRow(item, index)]}); });
  // 2026-12-23: 상자마다 열고 닫는 폴더(details)로 보여 줍니다. 처음에는 지금 보는 영상이 든 폴더만 열립니다.
  const folderIcon = '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 3.5V14a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H9.2L7.4 1.6A1 1 0 0 0 6.6 1H2a1 1 0 0 0-1 1z"/></svg>';
  const filmListMarkup = filmGroups.map(group => group.title
    ? `<details class="film-pair film-folder${group.rows.length ? '' : ' is-empty'}"><summary class="film-folder-head"><span class="film-folder-icon">${folderIcon}</span><span class="film-folder-name">${escapeHTML(group.title)}</span><span class="film-folder-count">${group.rows.length ? `${group.rows.length}<span class="sr-only">편</span>` : '준비 중'}</span><span class="film-folder-chevron" aria-hidden="true"></span></summary><div class="film-folder-body" role="group" aria-label="${escapeHTML(group.title)}">${group.rows.join('') || '<span class="film-list-empty">준비 중</span>'}</div></details>`
    : `<div class="film-pair" role="group">${group.rows.join('')}</div>`).join('');
  document.querySelectorAll('[data-film-list]').forEach(list => list.innerHTML = filmListMarkup);

  const channelList = get('room-channel-list');
  if (channelList) {
    const channels = window.JOU_WORK_CHANNELS || [];
    const channelLinks = channel => `<div class="room-channel-links">${channel.links.map(item => `<a href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(channel.title)} ${escapeHTML(item.label)} 새 창으로 열기"><span>${escapeHTML(item.label)}</span><span aria-hidden="true">↗</span></a>`).join('')}</div>`;
    const workGroups = groupDefs.map(group => ({title: group.title, channel: channels.find(channel => channel.title === group.title), cards: films.map((item, index) => item.group === group.id ? projectCard(item, index) : '').filter(Boolean)}));
    films.forEach((item, index) => { if (!groupDefs.some(group => group.id === item.group)) workGroups.push({title: item.title, cards: [projectCard(item, index)]}); });
    channels.forEach(channel => { if (!workGroups.some(group => group.channel === channel)) workGroups.push({title: channel.title, channel, cards: []}); });
    // 2026-12-23: PROJECTS 창의 네 칸도 영상 목록처럼 열고 닫는 폴더입니다.
    channelList.innerHTML = workGroups.map(group => `<details class="room-channel room-work-group room-folder film-folder${group.cards.length ? '' : ' is-empty'}"><summary class="room-folder-head"><span class="film-folder-icon">${folderIcon}</span><h3>${escapeHTML(group.title)}</h3><span class="film-folder-count">${group.cards.length ? `${group.cards.length}<span class="sr-only">편</span>` : '준비 중'}</span><span class="film-folder-chevron" aria-hidden="true"></span></summary><div class="room-folder-body">${group.channel ? channelLinks(group.channel) : ''}<div class="room-work-cards">${group.cards.join('') || '<div class="room-project-empty"><span>준비 중</span></div>'}</div></div></details>`).join('');
  }

  function openDialog(dialog) {
    lastDialogFocus = document.activeElement;
    dialog.showModal();
    document.body.classList.add('modal-open');
  }
  get('open-index').addEventListener('click', () => openDialog(indexDialog));
  get('all-work').addEventListener('click', () => openDialog(indexDialog));
  get('open-team').addEventListener('click', () => openDialog(teamDialog));
  get('open-film-list')?.addEventListener('click', () => openDialog(filmListDialog));
  get('team-contact').addEventListener('click', () => {
    teamDialog.close();
    document.querySelector('[data-contact]').click();
  });
  document.querySelectorAll('[data-scene]').forEach(button => button.addEventListener('click', () => {
    loadFilm(Number(button.dataset.scene));
    if (indexDialog.open) indexDialog.close();
    if (filmListDialog?.open) filmListDialog.close();
  }));
  [indexDialog, teamDialog, filmListDialog].filter(Boolean).forEach(dialog => dialog.addEventListener('close', () => lastDialogFocus?.focus()));
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
    if (event.target.closest('input,select,textarea')) return;
    if (event.code === 'KeyF') { event.preventDefault(); toggleFullscreen(); return; }
    if (document.fullscreenElement) return;
    if (!screenInView) return;
    if (event.code === 'Space') {
      if (event.target.closest('button,a')) return;
      event.preventDefault();
      togglePlay();
    }
    if (event.code === 'ArrowLeft') { event.preventDefault(); moveTo(elapsed - 5); }
    if (event.code === 'ArrowRight') { event.preventDefault(); moveTo(elapsed + 5); }
  });
  const bar = document.querySelector('.design-switcher');
  if (bar) new ResizeObserver(() => document.documentElement.style.setProperty('--design-bar', `${bar.getBoundingClientRect().height}px`)).observe(bar);
  else document.documentElement.style.setProperty('--design-bar', '0px');
  function tick() {
    if (video.readyState >= 1 && pendingSeek === null) elapsed = video.currentTime;
    renderProgress();
    requestAnimationFrame(tick);
  }
  // ===== 작품 상세: 영상 아래로 내리면 나오는 구역 (프로젝트 개요 / 다른 영상 / 포스터 / 스틸컷) =====
  function renderDetail() {
    if (!get('work-detail')) return;
    const current = film();
    const groupTitle = (groupDefs.find(group => group.id === current.group) || {}).title || '';
    const channel = (window.JOU_WORK_CHANNELS || []).find(item => item.title === groupTitle);
    get('detail-title').textContent = `${current.title} 작품 상세`;
    get('detail-about').textContent = current.about || current.description || '';
    const info = [
      ['작품', escapeHTML(current.title)],
      ['분류', escapeHTML(groupTitle || '-')],
      ['버전', `${escapeHTML(current.kind)} · ${clock(current.duration)}`],
      ['작업', escapeHTML((current.roles || []).join(' / '))]
    ];
    if (channel) info.push(['채널', channel.links.map(item => `<a href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(channel.title)} ${escapeHTML(item.label)} 새 창으로 열기">${escapeHTML(item.label)} <span aria-hidden="true">↗</span></a>`).join('')]);
    get('detail-info').innerHTML = info.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
    get('detail-more').innerHTML = films.map((item, index) => `<button class="detail-film" data-detail-scene="${index}" aria-current="${index === selected}" aria-label="${escapeHTML(item.title)} ${escapeHTML(item.kind)} 보기"><span class="detail-film-frame"><img src="${escapeHTML(item.poster)}" alt="" width="964" height="720" loading="lazy"><span class="detail-ratio" aria-hidden="true">${escapeHTML(item.aspectLabel || '4:3')}</span></span><strong>${escapeHTML(item.title)} <small>${escapeHTML(item.kind)}</small></strong></button>`).join('');
  }
  get('detail-more')?.addEventListener('click', event => {
    const button = event.target.closest('[data-detail-scene]');
    if (!button) return;
    loadFilm(Number(button.dataset.detailScene));
    window.scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  });
  // 아래로 내려서 영상 칸이 대부분 화면 밖으로 나가면 재생을 멈춥니다(다시 올라와도 저절로 재생하지 않음).
  let screenInView = true;
  let screenCheck = 0;
  const checkScreenInView = () => {
    screenCheck = 0;
    const box = get('room-screen').getBoundingClientRect();
    const shown = Math.max(0, Math.min(box.bottom, innerHeight) - Math.max(box.top, 0));
    screenInView = !box.height || shown / box.height >= 0.4;
    if (!screenInView && wantsPlayback && !document.fullscreenElement) togglePlay();
  };
  addEventListener('scroll', () => { if (!screenCheck) screenCheck = requestAnimationFrame(checkScreenInView); }, {passive: true});
  addEventListener('resize', () => { if (!screenCheck) screenCheck = requestAnimationFrame(checkScreenInView); });

  loadFilm(0);
  viewer.dataset.ratio = 'original';
  requestAnimationFrame(tick);
})();
