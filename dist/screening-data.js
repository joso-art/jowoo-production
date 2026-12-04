window.JOU_SCREENING_PROJECTS = [
  { title: '어린이날', group: 'mongkwon', kind: 'OFFICIAL', label: '후편집본', description: '어린이날의 추억과 행복한 기억을 느낄 수 있습니다.', roles: ['기획', '연출', '제작', '편집'], poster: 'assets/posters/video-03-final.jpg', video: 'assets/videos/video-03-final.mp4', duration: 71.125, fps: 24, aspect: 964 / 720, aspectLabel: '4:3', alt: '어린이날 — OFFICIAL' },
  { title: '어른이날', group: 'mongkwon-raw', kind: 'RAW', label: '후편집본', description: '집단 환각, 환청이 의심되는 악몽이자 망상입니다.', roles: ['기획', '연출', '제작', '편집'], poster: 'assets/posters/video-03-raw.jpg', video: 'assets/videos/video-03-raw.mp4', duration: 73.728005, fps: 24, aspect: 964 / 720, aspectLabel: '4:3', alt: '어른이날 — RAW' }
];

// 작품 상세(영상 아래로 내리면 나오는 구역): 작품마다 적을 수 있는 칸
//   about: '긴 작품 소개'           (없으면 description을 씁니다)
//   posterArt: 'assets/posters/파일.jpg'   (세로 포스터. 없으면 '준비 중')
//   stills: ['assets/stills/파일1.jpg', ...] (스틸컷. 없으면 '준비 중')

// 영상 목록 상자. 작품의 group 값이 같은 상자에 들어갑니다. 영상이 없는 상자는 '영상 준비 중'으로 보입니다.
// 새 영상은 위 목록에 group: 'product'(제품 광고) 또는 group: 'brand'(기업 광고)를 적어 추가합니다.
window.JOU_FILM_GROUPS = [
  { id: 'mongkwon', title: '몽권거래소' },
  { id: 'mongkwon-raw', title: '몽권거래소를 고발합니다' },
  { id: 'product', title: '제품 광고' },
  { id: 'brand', title: '기업 광고' }
];

window.JOU_WORK_CHANNELS = [
  {
    title: '몽권거래소',
    links: [
      {label: 'INSTAGRAM', url: 'https://www.instagram.com/mong.g_official/'},
      {label: 'YOUTUBE', url: 'https://www.youtube.com/channel/UCcqSDMOp-_WCtb8fI_wtFGw'}
    ]
  },
  {
    title: '몽권거래소를 고발합니다',
    links: [
      {label: 'INSTAGRAM', url: 'https://www.instagram.com/mong.g_raw.film/'},
      {label: 'YOUTUBE', url: 'https://www.youtube.com/channel/UCK3ltx--BiCCpmHhEW1r16g'}
    ]
  }
];
