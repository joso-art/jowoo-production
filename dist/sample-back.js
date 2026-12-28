// 작품 창 위에 문의 창이 열렸을 때 '뒤로 가기'는 문의 창만 닫습니다.
// 등록한 순서대로 실행되므로 portfolio.js보다 먼저 불러와야 합니다.
addEventListener('popstate', event => {
  const film = document.getElementById('film-dialog');
  const contact = document.getElementById('contact-dialog');
  if (!film?.open || !contact?.open) return;
  event.stopImmediatePropagation();
  history.pushState({jowooDialog: true}, '', film.dataset.link);
  contact.close();
});
