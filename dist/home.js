(() => {
  const films = window.JOU_SCREENING_PROJECTS;
  const groups = window.JOU_FILM_GROUPS;
  const channels = window.JOU_WORK_CHANNELS;
  const get = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clock = value => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(Math.floor(value % 60)).padStart(2, '0')}`;
  const fileName = film => film.video.split('/').pop();
  const slug = film => fileName(film).replace('.mp4', '');
  const groupTitle = film => groups.find(group => group.id === film.group)?.title || '';
  // 공개 서버가 영상 부분 요청(Range)을 지원하지 않아, 파일을 받은 뒤 Blob 주소로 재생합니다(지금 홈페이지의 prepareVideo와 같은 이유).
  const fetchBlobUrl = async (url, signal) => {
    const response = await fetch(url, {signal});
    if (!response.ok) throw new Error(response.status);
    return URL.createObjectURL(new Blob([await response.blob()], {type: 'video/mp4'}));
  };
  const clipUrls = new Map();
  const clipUrl = url => {
    if (!clipUrls.has(url)) clipUrls.set(url, fetchBlobUrl(url).catch(error => { clipUrls.delete(url); throw error; }));
    return clipUrls.get(url);
  };
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  /* ---------- 첫 화면: 「맞바람」 프리비즈와 완성 장면을 밀어서 비교 ---------- */
  const compare = get('compare');
  const compareLine = get('compare-line');
  let comparing = false;
  let compareStart = null;
  // 글씨를 프리비즈 층에도 똑같이 깔아서, 경계선을 따라 글씨색이 갈립니다.
  const copyTwin = get('studio').cloneNode(true);
  copyTwin.querySelectorAll('[id]').forEach(item => item.removeAttribute('id'));
  copyTwin.removeAttribute('id');
  const twinTitle = make('div', 's-title');
  twinTitle.append(...copyTwin.querySelector('h1').childNodes);
  copyTwin.querySelector('h1').replaceWith(twinTitle);
  get('compare-previz').append(copyTwin);
  function setCompare(value) {
    const at = Math.max(0, Math.min(100, value));
    compare.style.setProperty('--at', `${at}%`);
    compareLine.setAttribute('aria-valuenow', Math.round(at));
    compareLine.setAttribute('aria-valuetext', `프리비즈 ${Math.round(at)}%, 완성 장면 ${100 - Math.round(at)}%`);
  }
  const compareTo = event => {
    const box = compare.getBoundingClientRect();
    setCompare((event.clientX - box.left) / box.width * 100);
  };
  const stopIntro = () => compare.classList.remove('is-intro');
  compare.addEventListener('pointerdown', event => {
    if (event.button || event.target.closest('button,a')) return;
    stopIntro();
    // 손가락은 위아래로 넘기는 중일 수 있어, 손잡이를 잡았거나 옆으로 움직일 때만 선을 옮깁니다.
    compareStart = {x: event.clientX, y: event.clientY};
    if (event.pointerType === 'mouse' || event.target.closest('.s-line')) {
      comparing = true;
      compareTo(event);
      compare.setPointerCapture(event.pointerId);
    }
  });
  compare.addEventListener('pointermove', event => {
    if (!comparing && compareStart && event.pointerType !== 'mouse') {
      const x = Math.abs(event.clientX - compareStart.x);
      if (x > 8 && x > Math.abs(event.clientY - compareStart.y)) comparing = true;
    }
    if (comparing) compareTo(event);
  });
  ['pointerup', 'pointercancel'].forEach(name => compare.addEventListener(name, () => { comparing = false; compareStart = null; }));
  compareLine.addEventListener('keydown', event => {
    const now = Number(compareLine.getAttribute('aria-valuenow'));
    const next = {ArrowLeft: now - 5, ArrowDown: now - 5, ArrowRight: now + 5, ArrowUp: now + 5, Home: 0, End: 100}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    stopIntro();
    setCompare(next);
  });
  get('compare-film').addEventListener('click', () => openFilm(films.findIndex(film => film.title === '맞바람')));
  // 처음에는 경계선이 화면 정확히 한가운데에 섭니다.
  const compareRest = 50;
  setCompare(compareRest);
  // 처음 한 번: 프리비즈가 가득 찬 화면에서 완성 장면이 밀려 들어옵니다.
  if (!calm.matches) {
    const images = [...compare.querySelectorAll('img')];
    setCompare(100);
    Promise.all(images.map(image => image.decode().catch(() => {}))).then(() => {
      if (comparing || compareLine.getAttribute('aria-valuenow') !== '100') return;
      compare.classList.add('is-intro');
      requestAnimationFrame(() => setCompare(compareRest));
      setTimeout(stopIntro, 1800);
    });
  }

  // 지금 보고 있는 구역을 메뉴에 표시합니다.
  const navLinks = [...document.querySelectorAll('.s-nav a')];
  const markNav = () => {
    const line = innerHeight * .4;
    const here = navLinks.find(link => {
      const box = document.querySelector(link.hash).getBoundingClientRect();
      return box.top <= line && box.bottom > line;
    });
    navLinks.forEach(link => link.setAttribute('aria-current', link === here));
  };
  let navFrame = 0;
  addEventListener('scroll', () => { if (!navFrame) navFrame = requestAnimationFrame(() => { navFrame = 0; markNav(); }); }, {passive: true});

  /* ---------- 작품 목록: 자르지 않고 한 줄 높이를 맞춥니다 ---------- */
  const wall = get('wall');
  let activeGroup = 'all';
  let shown = films;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const cards = new Map(films.map((film, index) => {
    const card = make('button', `s-card${film.aspect < 1 ? ' s-card-tall' : ''}`);
    card.setAttribute('aria-label', `${film.title}, ${groupTitle(film)}, ${clock(film.duration)}, 재생`);
    const frame = make('span', 's-card-frame');
    frame.style.aspectRatio = film.aspect;
    const image = make('img');
    image.src = film.poster;
    image.alt = '';
    image.loading = 'lazy';
    frame.append(image);
    const text = make('span', 's-card-text');
    text.append(make('strong', '', film.title), make('small', '', clock(film.duration)), make('p', '', film.description));
    card.append(frame, text);
    // 마우스를 올리면 소리 없는 4초 장면이 나옵니다(올렸을 때만 받음).
    let clip;
    let timer;
    card.addEventListener('pointerenter', () => {
      if (!canHover.matches || calm.matches) return;
      timer = setTimeout(() => {
        clip = make('video');
        clip.muted = true;
        clip.loop = true;
        clip.playsInline = true;
        clip.style.opacity = 0;
        clip.addEventListener('playing', event => { event.target.style.opacity = 1; });
        const mine = clip;
        clipUrl(`clips/card/${fileName(film)}`).then(url => {
          if (clip !== mine) return;
          mine.src = url;
          frame.append(mine);
          mine.play().catch(() => {});
        }).catch(() => {});
      }, 120);
    });
    card.addEventListener('pointerleave', () => { clearTimeout(timer); clip?.remove(); clip = null; });
    card.addEventListener('click', () => openFilm(index));
    return [film, card];
  }));
  function layoutWall() {
    const width = wall.clientWidth;
    if (!width) return;
    const style = getComputedStyle(wall);
    const gap = parseFloat(style.columnGap) || 0;
    const target = width < 560 ? 150 : width < 960 ? 190 : 262;
    let row = [];
    const flush = last => {
      const total = row.reduce((sum, film) => sum + film.aspect, 0);
      const fit = (width - gap * (row.length - 1)) / total;
      const height = last ? Math.min(fit, target * 1.15) : fit;
      row.forEach(film => { cards.get(film).style.width = `${Math.floor(height * film.aspect * 100) / 100 - .02}px`; });
      row = [];
    };
    shown.forEach(film => {
      const before = row.reduce((sum, item) => sum + item.aspect, 0);
      const after = before + film.aspect;
      const heightBefore = (width - gap * (row.length - 1)) / before;
      const heightAfter = (width - gap * row.length) / after;
      // 이 작품을 넣었을 때 목표 높이에서 더 멀어지면 줄을 바꿉니다.
      if (width < 560 && row.length === 2) flush(false);
      else if (row.length && width >= 560 && heightAfter < target && target - heightAfter > heightBefore - target) flush(false);
      row.push(film);
    });
    if (row.length) flush(true);
  }
  function showGroup(id) {
    activeGroup = id;
    shown = id === 'all' ? films : films.filter(film => film.group === id);
    wall.replaceChildren(...shown.map(film => cards.get(film)));
    get('filters').querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', button.dataset.group === id));
    layoutWall();
    if (!calm.matches) wall.animate([{opacity: .2}, {opacity: 1}], {duration: 220, easing: 'ease-out'});
  }
  [{id: 'all', title: '전체'}, ...groups].forEach(group => {
    const count = group.id === 'all' ? films.length : films.filter(film => film.group === group.id).length;
    if (!count) return;
    const button = make('button', '', group.title);
    button.dataset.group = group.id;
    button.append(make('span', '', count));
    button.addEventListener('click', () => { showGroup(group.id); get('works-live').textContent = `${group.title} ${count}편`; });
    get('filters').append(button);
  });
  showGroup(activeGroup);
  let wallWidth = 0;
  new ResizeObserver(() => { if (wall.clientWidth !== wallWidth) { wallWidth = wall.clientWidth; layoutWall(); } }).observe(wall);

  /* ---------- 작품 창 ---------- */
  const privacy = get('privacy-dialog');
  get('privacy-open').addEventListener('click', () => {
    privacy.showModal();
    document.body.classList.add('modal-open');
  });

  const dialog = get('film-dialog');
  const video = get('film-video');
  const player = video.closest('.s-player');
  const seek = get('film-seek');
  let current = 0;
  // 브라우저가 소리를 막아서 꺼진 상태인지(사용자가 직접 끈 것과 구분합니다)
  let soundBlocked = false;
  let dragging = false;
  let filmUrl = null;
  let filmRequest = null;
  const clearFilm = () => {
    filmRequest?.abort();
    filmRequest = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (filmUrl) URL.revokeObjectURL(filmUrl);
    filmUrl = null;
    player.classList.remove('is-loading');
  };
  const showFilmError = () => {
    player.classList.remove('is-loading');
    player.classList.add('has-error');
    get('film-error').hidden = false;
  };
  const volume = get('film-volume');
  const syncSound = () => {
    const level = video.muted ? 0 : Math.round(video.volume * 100);
    volume.value = level;
    volume.style.setProperty('--progress', `${level}%`);
    volume.setAttribute('aria-valuetext', level ? `${level}%` : '소리 꺼짐');
    player.classList.toggle('is-muted', !level);
    get('film-sound').setAttribute('aria-label', level ? '소리 끄기' : '소리 켜기');
    if (level) get('film-sound-hint').hidden = true;
  };
  // 아이폰은 웹에서 볼륨을 바꿀 수 없어(옆면 단추로만 조절) 막대를 숨깁니다.
  const volumeTest = make('video');
  volumeTest.volume = .5;
  volume.hidden = volumeTest.volume !== .5;
  const syncPlay = () => {
    player.classList.toggle('is-playing', !video.paused);
    get('film-play').setAttribute('aria-label', video.paused ? '재생' : '일시정지');
  };
  const syncTime = () => {
    const length = video.duration || films[current].duration;
    if (!dragging) seek.value = Math.round(video.currentTime / length * 1000);
    seek.style.setProperty('--progress', `${seek.value / 10}%`);
    seek.setAttribute('aria-valuetext', `${clock(video.currentTime)}, 전체 ${clock(length)}`);
    get('film-time').textContent = `${clock(video.currentTime)} / ${clock(length)}`;
  };
  async function playFilm() {
    const source = video.src;
    try { await video.play(); }
    catch (error) {
      // 소리를 켠 재생이 막히면(주로 아이폰) 소리를 끄고 다시 재생합니다.
      if (error.name !== 'NotAllowedError' || video.src !== source) return;
      video.muted = true;
      soundBlocked = true;
      syncSound();
      video.play().then(() => { get('film-sound-hint').hidden = !video.muted; }).catch(() => {});
    }
  }
  const neighbour = step => {
    const list = shown.includes(films[current]) && shown.length > 1 ? shown : films;
    return list[(list.indexOf(films[current]) + step + list.length) % list.length];
  };
  const fillMove = (button, label, film) => {
    const image = make('img');
    image.src = film.poster;
    image.alt = '';
    const text = make('span');
    text.append(make('small', '', label), make('strong', '', film.title));
    button.replaceChildren(image, text);
  };
  async function loadFilm(index) {
    clearFilm();
    current = index;
    const film = films[index];
    player.classList.remove('has-error');
    get('film-error').hidden = true;
    dialog.style.setProperty('--film-aspect', film.aspect);
    get('film-body').classList.toggle('is-tall', film.aspect < 1);
    get('film-title').textContent = film.title;
    dialog.dataset.link = `?film=${slug(film)}`;
    // 소개 글은 그대로 두고, 첫 줄(「슬로건」)과 끝 줄(조우프로덕션 ㅣ ...)만 따로 보여 줍니다.
    const lines = (film.about || film.description).split('\n');
    get('film-lead').textContent = /^「.*」$/.test(lines[0]) ? lines.shift() : '';
    get('film-sign').textContent = /^조우프로덕션/.test(lines.at(-1)) ? lines.pop() : '';
    get('film-about').textContent = lines.join('\n').trim();
    ['film-lead', 'film-sign', 'film-about'].forEach(id => { get(id).hidden = !get(id).textContent; });
    get('film-meta').replaceChildren(...[['분류', groupTitle(film)], ['길이', clock(film.duration)], ['비율', film.aspectLabel || '4:3'], ['작업', film.roles.join(', ')]].map(([name, value]) => {
      const row = make('div');
      row.append(make('dt', '', name), make('dd', '', value));
      return row;
    }));
    get('film-ended').hidden = true;
    get('film-sound-hint').hidden = true;
    player.classList.remove('has-ended');
    fillMove(get('film-prev'), '이전 작품', neighbour(-1));
    fillMove(get('film-next'), '다음 작품', neighbour(1));
    get('film-onward').textContent = `다음 작품: ${neighbour(1).title}`;
    get('film-copy').textContent = '작품 링크 복사';
    setTimeout(() => { if (dialog.open && films[current] === film) history.replaceState(history.state, '', `?film=${slug(film)}`); });
    const links = channels.find(channel => channel.title === groupTitle(film))?.links || [];
    get('film-links').hidden = !links.length;
    get('film-links').replaceChildren(...links.map(link => {
      const anchor = make('a', '', link.label === 'YOUTUBE' ? '유튜브' : '인스타그램');
      anchor.href = link.url;
      anchor.target = '_blank';
      anchor.rel = 'noopener';
      return anchor;
    }));
    video.setAttribute('aria-label', film.alt || film.title);
    video.poster = film.poster;
    // 작품을 열 때마다 소리는 켜진 채로 시작합니다.
    soundBlocked = false;
    video.muted = false;
    if (!video.volume) video.volume = .5;
    syncSound();
    syncTime();
    dialog.scrollTop = 0;
    player.classList.add('is-loading');
    const request = filmRequest = new AbortController();
    try {
      const url = await fetchBlobUrl(film.video, request.signal);
      if (filmRequest !== request) { URL.revokeObjectURL(url); return; }
      filmUrl = url;
      video.src = url;
      player.classList.remove('is-loading');
      if (!get('contact-dialog').open) playFilm();
    } catch (error) {
      if (filmRequest === request) showFilmError();
    }
  }
  function openFilm(index) {
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('modal-open');
    loadFilm(index);
    get('film-play').focus({preventScroll: true});
  }
  const move = step => loadFilm(films.indexOf(neighbour(step)));
  const toggle = () => !filmUrl ? undefined : video.paused ? playFilm() : video.pause();
  get('film-play').addEventListener('click', toggle);
  get('film-big-play').addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  get('film-prev').addEventListener('click', () => move(-1));
  get('film-next').addEventListener('click', () => move(1));
  get('film-onward').addEventListener('click', () => { move(1); get('film-play').focus({preventScroll: true}); });
  get('film-again').addEventListener('click', () => { video.currentTime = 0; playFilm(); get('film-play').focus({preventScroll: true}); });
  video.addEventListener('ended', () => { if (!document.fullscreenElement) { get('film-ended').hidden = false; player.classList.add('has-ended'); } });
  ['play', 'seeking'].forEach(name => video.addEventListener(name, () => { get('film-ended').hidden = true; player.classList.remove('has-ended'); }));
  get('film-copy').addEventListener('click', async () => {
    const link = `${location.origin}${location.pathname}?film=${slug(films[current])}`;
    try { await navigator.clipboard.writeText(link); get('film-copy').textContent = '복사했습니다'; }
    catch { get('film-copy').textContent = '주소창의 주소를 복사해 주세요'; }
  });
  // 단축키: 스페이스(재생·정지), 좌우(5초), F(전체화면). 단추나 재생바에 있을 때는 원래 동작을 따릅니다.
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !filmUrl || event.target === volume) return;
    const onSeek = event.target === seek;
    if (event.key === ' ' && !event.target.closest('button,a')) toggle();
    else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') ) video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + (event.key === 'ArrowRight' ? 5 : -5)));
    else if ((event.code === 'KeyF' || event.key.toLowerCase() === 'f') && !onSeek) get('film-full').click();
    else return;
    event.preventDefault();
  });
  get('film-retry').addEventListener('click', () => loadFilm(current));
  get('film-sound').addEventListener('click', () => {
    const silent = video.muted || !video.volume;
    if (silent && !video.volume) video.volume = .5;
    video.muted = !silent;
    soundBlocked = false;
    syncSound();
  });
  get('film-sound-hint').addEventListener('click', () => {
    if (!video.volume) video.volume = .5;
    video.muted = false;
    soundBlocked = false;
    syncSound();
    get('film-play').focus({preventScroll: true});
  });
  // 브라우저가 소리를 막았으면, 작품 창에서 처음 누르는 순간 소리를 켭니다.
  const unblockSound = event => {
    if (!soundBlocked || event.key === 'Escape' || event.target.closest?.('#film-sound,#film-sound-hint,#film-volume')) return;
    soundBlocked = false;
    video.muted = false;
    syncSound();
    // 영상을 눌렀을 때는 멈추지 않고 소리만 켭니다.
    if (event.type === 'click' && event.target === video) event.stopPropagation();
  };
  dialog.addEventListener('click', unblockSound, true);
  dialog.addEventListener('keydown', unblockSound, true);
  volume.addEventListener('input', () => {
    video.volume = volume.value / 100;
    video.muted = !video.volume;
    soundBlocked = false;
    syncSound();
  });
  video.addEventListener('volumechange', syncSound);
  get('film-full').addEventListener('click', () => {
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else video.webkitEnterFullscreen?.();
  });
  document.addEventListener('fullscreenchange', () => { video.controls = document.fullscreenElement === video; });
  seek.addEventListener('input', () => {
    if (!filmUrl) { syncTime(); return; }
    dragging = true;
    const length = video.duration || films[current].duration;
    video.currentTime = seek.value / 1000 * length;
  });
  seek.addEventListener('change', () => { dragging = false; });
  ['play', 'pause', 'ended', 'emptied'].forEach(name => video.addEventListener(name, syncPlay));
  ['timeupdate', 'loadedmetadata', 'seeked'].forEach(name => video.addEventListener(name, syncTime));
  video.addEventListener('error', () => {
    if (!video.getAttribute('src')) return;
    showFilmError();
  });
  dialog.addEventListener('close', () => {
    clearFilm();
  });
  // 작품을 보다가 문의하면 문의 창이 위에 열리고, 어떤 작품을 보고 있었는지 적어 둡니다.
  get('film-ask').addEventListener('click', () => {
    video.pause();
    const form = get('contact-form');
    const wanted = films[current].group.startsWith('mongkwon') ? '숏폼 · 릴스' : '시네마틱 AI 광고';
    const message = form.elements.message;
    // 이미 쓰던 글이 있으면 문의 종류와 내용을 바꾸지 않습니다.
    if (!message.value.trim() || message.value === message.dataset.auto) {
      form.querySelectorAll('[name=category]').forEach(radio => { radio.checked = radio.value === wanted; });
      message.value = `「${films[current].title}」 같은 영상을 생각하고 있습니다.\n`;
      message.dataset.auto = message.value;
    }
  });
  // 작품에서 자동으로 적어 둔 문장을 고치지 않았다면, 다른 문의 단추로 열 때는 지웁니다.
  document.querySelectorAll('[data-contact]:not(#film-ask)').forEach(button => button.addEventListener('click', () => {
    const form = get('contact-form');
    const message = form.elements.message;
    if (!message.value || message.value !== message.dataset.auto) return;
    message.value = '';
    form.elements.category[0].checked = true;
  }));
  get('contact-dialog').addEventListener('close', () => {
    if (dialog.open) document.body.classList.add('modal-open');
  });

  markNav();
  // 작품 링크(?film=이름)로 들어오면 그 작품을 바로 엽니다.
  const wantedFilm = films.findIndex(film => slug(film) === new URLSearchParams(location.search).get('film'));
  if (wantedFilm >= 0) {
    history.replaceState(null, '', location.pathname);
    openFilm(wantedFilm);
  }
})();
