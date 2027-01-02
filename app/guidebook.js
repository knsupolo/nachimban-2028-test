/** PDF-only usage guide. Identical content, selected theme's visual treatment. */
const GUIDE_THEMES=Object.freeze({
 track:'트랙 오렌지',blue:'나침반 블루',night:'밤하늘 민트',soft:'말랑 파스텔',
 'char-a':'나침이 카드','char-b':'캐릭터 타일','char-c':'진로 지도','char-d':'말랑 스티커'
});
export function guidePdfFor(theme){
 const id=Object.prototype.hasOwnProperty.call(GUIDE_THEMES,theme)?theme:'char-d';
 return {id,name:GUIDE_THEMES[id],url:'./guides/guide-'+id+'.pdf?v=0.6.0-guide1',pages:17};
}
export function renderPdfGuide(root,theme){
 const g=guidePdfFor(theme);
 root.innerHTML=`<section class="card pdf-guide-card">
  <span class="badge">현재 테마 · ${g.name}</span>
  <h2 class="card-title">캐릭터와 함께하는 사용 가이드</h2>
  <p>PDF 17쪽 · 목차에서 원하는 기능을 찾아 읽어요.</p>
  <a class="btn btn-primary pdf-guide-link" href="${g.url}" target="_blank" rel="noopener noreferrer" aria-label="${g.name} PDF 가이드 전체 화면 열기">PDF 가이드 열기</a>
  <a class="btn pdf-guide-link" href="${g.url}" download="2028-입시나침반-가이드-${g.id}.pdf">PDF 파일 저장</a>
  <p class="muted">PDF를 연 뒤 앱으로 돌아올 수 있어요. 링크가 바로 열리지 않으면 위의 PDF 가이드 열기를 눌러 주세요.</p>
 </section>`;
}

// Direct native anchor navigation preserves the app's current route and DOM.
// Resolve the theme whenever needed, including an ordinary direct click.
export function bindGuideAnchor(link, getTheme, hasAccess){
 if(!link)return ()=>{};
 const sync=()=>{
  const g=guidePdfFor(getTheme());
  link.setAttribute('href',g.url);
  link.setAttribute('aria-label',g.name+' 가이드북 열기 (새 탭)');
 };
 link.addEventListener('click', event=>{
  if(!hasAccess()){event.preventDefault();return;}
  sync();
  // No navigate(), render, storage writes or programmatic popup.
 });
 sync();
 return sync;
}
