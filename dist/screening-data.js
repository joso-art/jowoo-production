window.JOU_SCREENING_PROJECTS = [
  { title: '어린이날', group: 'mongkwon', kind: 'OFFICIAL', label: '후편집본', description: '어린이날의 추억과 행복한 기억을 느낄 수 있습니다.', roles: ['기획', '연출', '제작', '편집'], poster: 'assets/posters/video-03-final.jpg', video: 'assets/videos/video-03-final.mp4', duration: 71.125, fps: 24, aspect: 964 / 720, aspectLabel: '4:3', alt: '어린이날 — OFFICIAL' },
  { title: '어른이날', group: 'mongkwon-raw', kind: 'RAW', label: '후편집본', description: '집단 환각, 환청이 의심되는 악몽이자 망상입니다.', roles: ['기획', '연출', '제작', '편집'], poster: 'assets/posters/video-03-raw.jpg', video: 'assets/videos/video-03-raw.mp4', duration: 73.728005, fps: 24, aspect: 964 / 720, aspectLabel: '4:3', alt: '어른이날 — RAW' },
  // 제품 광고: 생성형 AI로 만든 가상 브랜드 광고 (끝에 AI 고지 자막 있음). 2026-12-05 사용자 요청으로 바삭 A5만 남김
  // (귀담 버즈·반딧 L·해담기·금강 양갱 1978·바람결 미니는 파일만 assets에 남아 있음)
  { title: '바삭 A5', group: 'product', kind: 'AD', description: '소리까지 바삭.', about: '「소리까지 바삭.」\n바삭 A5를 주방 가전이 아니라 화보 속 오브제로 보여 줍니다. 크루아상, 감자, 새우튀김이 모델처럼 공중에 섭니다.\n조우프로덕션 ㅣ 가상브랜드', roles: ['기획', '연출', '제작', '편집'], poster: 'assets/posters/ad-13-basak.jpg', video: 'assets/videos/ad-13-basak-v2.mp4', duration: 21.013, fps: 30, aspect: 16 / 9, aspectLabel: '16:9', stills: ['assets/stills/ad-13-basak-1.jpg', 'assets/stills/ad-13-basak-2.jpg', 'assets/stills/ad-13-basak-3.jpg', 'assets/stills/ad-13-basak-4.jpg', 'assets/stills/ad-13-basak-5.jpg', 'assets/stills/ad-13-basak-6.jpg'], alt: '바삭 A5 — 광고' },
  { title: '고도 로스터스', group: 'product', kind: 'AD', description: '한 방울에 약 1900m.', about: '「한 방울에 약 1900m.」\n커피 광고는 대개 향과 분위기를 이야기합니다. 저희는 고도 로스터스의 커피 한 방울이 어디서 왔는지를 거꾸로 거슬러 올라가 보고 싶었습니다. 잔에 떨어지는 방울에서 시작해 드리퍼, 분쇄, 로스팅, 건조, 발효, 붉은 커피 체리를 지나 구름 위 해발 1,900m 농장에 닿은 뒤, 같은 길을 내려와 다시 그 한 방울로 돌아옵니다.\n조우프로덕션 ㅣ 가상브랜드', roles: ['기획', '연출', '제작', '편집'], poster: 'assets/posters/ad-24-godo.jpg', video: 'assets/videos/ad-24-godo.mp4', duration: 30, fps: 30, aspect: 16 / 9, aspectLabel: '16:9', stills: ['assets/stills/ad-24-godo-1.jpg'], alt: '고도 로스터스 — 광고' },
  // 기업 광고: 생성형 AI로 만든 가상 브랜드 기업 PR (끝에 AI 고지 자막 있음)
  { title: '바람길에너지', group: 'brand', kind: 'PR', description: '바람이 길을 내면, 바람길.', about: '「바람이 길을 내면, 바람길.」\n바람이 날개를 밀고, 날개는 축을 돌리고, 축은 쇠를 깨웁니다. 깨어난 힘은 바다 밑을 건너 오늘 밤 도시의 불빛에 닿습니다.\n조우프로덕션 ㅣ 가상브랜드', roles: ['기획', '연출', '제작', '편집'], poster: 'assets/posters/ad-brand-baramgil.jpg', video: 'assets/videos/ad-brand-baramgil.mp4', duration: 30.042, fps: 24, aspect: 16 / 9, aspectLabel: '16:9', stills: ['assets/stills/ad-brand-baramgil-1.jpg', 'assets/stills/ad-brand-baramgil-2.jpg', 'assets/stills/ad-brand-baramgil-3.jpg', 'assets/stills/ad-brand-baramgil-4.jpg', 'assets/stills/ad-brand-baramgil-5.jpg', 'assets/stills/ad-brand-baramgil-6.jpg'], alt: '바람길에너지 — 기업 광고' }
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
