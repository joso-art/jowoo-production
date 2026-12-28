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

  /* ---------- 첫 화면: 대표작 5편이 8초씩 돌아갑니다 ---------- */
  const heroFilms = ['한 바퀴 더', '맞바람', 'Stay in the day.', '할아버지는 다 된대.', '이름대로'].map(title => films.find(film => film.title === title)).filter(Boolean);
  const heroScreen = get('hero-open');
  const heroLayers = [...heroScreen.querySelectorAll('video')];
  const heroPoster = get('hero-poster');
  const heroMotion = get('hero-motion');
  const heroClip = index => `clips/hero/${fileName(heroFilms[(index + heroFilms.length) % heroFilms.length])}`;
  let heroLayer = heroLayers[0];
  let heroIndex = 0;
  let heroPaused = calm.matches;
  let heroVisible = true;
  heroFilms.forEach((film, index) => {
    const item = make('li');
    const button = make('button');
    const line = make('strong');
    line.append(make('span', '', film.title), make('time', '', clock(film.duration)));
    button.append(make('i'), line, make('p', '', film.description));
    button.addEventListener('click', () => index === heroIndex ? openFilm(films.indexOf(film)) : showHero(index));
    item.append(button);
    get('hero-list').append(item);
  });
  const heroButtons = [...get('hero-list').querySelectorAll('button')];
  function playHero() {
    if (!heroPaused && heroVisible && heroLayer.src && !document.querySelector('dialog[open]')) heroLayer.play().catch(() => {});
    else heroLayer.pause();
  }
  // 두 겹을 번갈아 써서 다음 작품이 준비된 뒤에 천천히 겹쳐 바뀝니다.
  function showHero(index) {
    heroIndex = (index + heroFilms.length) % heroFilms.length;
    const film = heroFilms[heroIndex];
    heroScreen.setAttribute('aria-label', `${film.title} 전체 영상 보기`);
    heroButtons.forEach((button, i) => {
      button.setAttribute('aria-current', i === heroIndex);
      button.querySelector('i').style.transform = '';
    });
    if (heroPaused) {
      heroPoster.src = film.poster;
      heroLayers.forEach(layer => { layer.pause(); layer.classList.remove('is-on'); });
      return;
    }
    clipUrl(heroClip(heroIndex)).then(url => {
      if (heroFilms[heroIndex] !== film || heroPaused) return;
      heroLayer = heroLayers.find(layer => layer !== heroLayer);
      heroLayer.src = url;
      playHero();
      clipUrl(heroClip(heroIndex + 1)).catch(() => {});
    }).catch(() => {});
  }
  heroLayers.forEach(layer => {
    layer.addEventListener('playing', () => {
      if (layer !== heroLayer) return;
      heroLayers.forEach(other => { other.classList.toggle('is-on', other === layer); if (other !== layer) other.pause(); });
    });
    layer.addEventListener('timeupdate', () => {
      if (layer === heroLayer && layer.duration) heroButtons[heroIndex].querySelector('i').style.transform = `scaleX(${layer.currentTime / layer.duration})`;
    });
    layer.addEventListener('ended', () => { if (layer === heroLayer) showHero(heroIndex + 1); });
  });
  const labelMotion = () => { heroMotion.textContent = heroPaused ? '화면 움직이기' : '화면 멈추기'; };
  heroMotion.addEventListener('click', () => {
    heroPaused = !heroPaused;
    labelMotion();
    if (!heroPaused && !heroLayer.classList.contains('is-on')) showHero(heroIndex);
    else playHero();
  });
  heroScreen.addEventListener('click', () => openFilm(films.indexOf(heroFilms[heroIndex])));
  new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; playHero(); }, {threshold: .25}).observe(heroScreen);
  labelMotion();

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

  /* ---------- 작품의 색: 누른 지점부터 재생 ---------- */
  const stripUrl = film => `url("colors/${slug(film)}.png")`;
  ['한 바퀴 더', '맞바람', 'Stay in the day.', '이름대로', '먼저 일어선 사람', 'HALB SCHATTEN', '햇반 30주년', '볕결에너지'].forEach(title => {
    const film = films.find(item => item.title === title);
    if (!film) return;
    const row = make('button');
    const strip = make('span');
    row.setAttribute('aria-label', `${film.title} 재생`);
    strip.style.backgroundImage = stripUrl(film);
    row.append(make('span', '', film.title), strip);
    row.addEventListener('click', event => {
      const box = strip.getBoundingClientRect();
      const part = event.detail && event.clientX >= box.left ? (event.clientX - box.left) / box.width : 0;
      openFilm(films.indexOf(film), Math.min(part, .97) * film.duration);
    });
    get('colors').append(row);
  });

  /* ---------- 작품 창 ---------- */
  const dialog = get('film-dialog');
  const video = get('film-video');
  const player = video.closest('.s-player');
  const seek = get('film-seek');
  let current = 0;
  let soundOn = true;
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
  const syncSound = () => {
    get('film-sound').textContent = video.muted ? '소리 꺼짐' : '소리 켜짐';
    get('film-sound').setAttribute('aria-pressed', !video.muted);
  };
  const syncPlay = () => {
    player.classList.toggle('is-playing', !video.paused);
    get('film-play').setAttribute('aria-label', video.paused ? '재생' : '일시정지');
  };
  const syncTime = () => {
    const length = video.duration || films[current].duration;
    if (!dragging) seek.value = Math.round(video.currentTime / length * 1000);
    get('film-strip').style.setProperty('--at', `${seek.value / 10}%`);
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
      syncSound();
      video.play().catch(() => {});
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
  async function loadFilm(index, from = 0) {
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
    get('film-strip').style.setProperty('--strip', stripUrl(film));
    get('film-ended').hidden = true;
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
    video.muted = !soundOn;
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
      if (from) video.currentTime = from;
      player.classList.remove('is-loading');
      if (!get('contact-dialog').open) playFilm();
    } catch (error) {
      if (filmRequest === request) showFilmError();
    }
  }
  function openFilm(index, from = 0) {
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('modal-open');
    heroLayer.pause();
    loadFilm(index, from);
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
    if (event.altKey || event.ctrlKey || event.metaKey || !filmUrl) return;
    const onSeek = event.target === seek;
    if (event.key === ' ' && !event.target.closest('button,a')) toggle();
    else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') ) video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + (event.key === 'ArrowRight' ? 5 : -5)));
    else if (event.key.toLowerCase() === 'f' && !onSeek) get('film-full').click();
    else return;
    event.preventDefault();
  });
  get('film-retry').addEventListener('click', () => loadFilm(current));
  get('film-sound').addEventListener('click', () => { video.muted = !video.muted; soundOn = !video.muted; syncSound(); });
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
    playHero();
  });
  // 작품을 보다가 문의하면 문의 창이 위에 열리고, 어떤 작품을 보고 있었는지 적어 둡니다.
  get('film-ask').addEventListener('click', () => {
    video.pause();
    const form = get('contact-form');
    const wanted = films[current].group.startsWith('mongkwon') ? '숏폼 · 릴스' : '시네마틱 AI 광고';
    form.querySelectorAll('[name=category]').forEach(radio => { radio.checked = radio.value === wanted; });
    const message = form.elements.message;
    if (!message.value.trim() || message.value === message.dataset.auto) {
      message.value = `「${films[current].title}」 같은 영상을 생각하고 있습니다.\n`;
      message.dataset.auto = message.value;
    }
  });
  get('contact-dialog').addEventListener('close', () => {
    if (dialog.open) document.body.classList.add('modal-open');
    else playHero();
  });

  showHero(0);
  markNav();
  // 작품 링크(?film=이름)로 들어오면 그 작품을 바로 엽니다.
  const wantedFilm = films.findIndex(film => slug(film) === new URLSearchParams(location.search).get('film'));
  if (wantedFilm >= 0) {
    history.replaceState(null, '', location.pathname);
    openFilm(wantedFilm);
  }
})();
