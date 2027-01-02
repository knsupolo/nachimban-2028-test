/** Theme-matched PDF reader: fixed modal, one page per slide, original form preserved. */
const GUIDE_THEMES=Object.freeze({
 track:'트랙 오렌지',blue:'나침반 블루',night:'밤하늘 민트',soft:'말랑 파스텔',
 'char-a':'나침이 카드','char-b':'캐릭터 타일','char-c':'진로 지도','char-d':'말랑 스티커'
});
const SECTION_NAMES=['앱 시작하기','내신 성적 간편 입력','내신 성적 상세 입력','모의고사 성적 입력','수능최저 계산기','전형 안내','입결 검색','입결 결과 읽기','수시 6장','정시 가나다군','입시 일정','체대 대학·배점','실기 기록·임용','면접 연습','입시 사전·자가 진단·계열','설정·백업·복원'];
let activeReader=null;
export function guidePdfFor(theme){
 const id=Object.prototype.hasOwnProperty.call(GUIDE_THEMES,theme)?theme:'char-d';
 return {id,name:GUIDE_THEMES[id],url:'./guides/guide-'+id+'.pdf?v=0.6.0-guide3',pages:17};
}
export function safePage(n,total){return Math.max(1,Math.min(total,Math.trunc(Number(n)||1)))}
export function swipePageDelta(dx,dy){return Math.abs(dx)>=52 && Math.abs(dx)>1.35*Math.abs(dy)?(dx<0?1:-1):0}
export async function destinationPage(pdf,dest){
 const resolved=typeof dest==='string'?await pdf.getDestination(dest):dest;
 if(!Array.isArray(resolved)||!resolved.length)return null;
 const ref=resolved[0];
 try{const idx=typeof ref==='number'?ref:await pdf.getPageIndex(ref);return Number.isInteger(idx)&&idx>=0&&idx<pdf.numPages?idx+1:null}catch{return null}
}
export function renderPdfGuide(root,theme){
 const g=guidePdfFor(theme);
 root.innerHTML=`<section class="card pdf-guide-card">
  <span class="badge">현재 테마 · ${g.name}</span>
  <h2 class="card-title">캐릭터와 함께하는 사용 가이드</h2>
  <button type="button" class="btn btn-primary pdf-guide-link" data-guide-modal>가이드북 열기</button>
  <a class="btn pdf-guide-link" href="${g.url}" download="2028-입시나침반-가이드-${g.id}.pdf">PDF 파일 저장</a>
 </section>`;
 root.querySelector('[data-guide-modal]')?.addEventListener('click',e=>openPdfReader(theme,e.currentTarget));
}
export async function openPdfReader(theme,origin){
 if(activeReader)return;
 const guide=guidePdfFor(theme), modal=document.createElement('dialog');
 modal.className='guide-reader';modal.setAttribute('aria-label',guide.name+' PDF 사용 가이드');
 modal.innerHTML=`<div class="gr-top"><button class="gr-pill" type="button" data-gr-home aria-label="첫 페이지 목차로 이동">⌂ 목차</button><strong class="gr-title">${guide.name}</strong><a class="gr-pill" href="${guide.url}" download="2028-입시나침반-가이드-${guide.id}.pdf" aria-label="PDF 저장">PDF ↓</a><button type="button" class="gr-close" aria-label="가이드 닫고 앱으로 돌아가기" data-gr-close>×</button></div>
 <div class="gr-stage" data-gr-stage><div class="gr-status" aria-live="polite">가이드 불러오는 중…</div><div class="gr-sheet" hidden><canvas aria-label="가이드 PDF 페이지"></canvas><div class="gr-links"></div></div></div>
 <div class="gr-bottom"><button data-gr-prev type="button" aria-label="이전 페이지">‹ 이전</button><span data-gr-count aria-live="polite">1 / 17</span><button data-gr-next type="button" aria-label="다음 페이지">다음 ›</button></div>`;
 document.body.append(modal);
 const stage=modal.querySelector('[data-gr-stage]'),sheet=modal.querySelector('.gr-sheet'),canvas=sheet.querySelector('canvas'),links=sheet.querySelector('.gr-links'),status=modal.querySelector('.gr-status'),prev=modal.querySelector('[data-gr-prev]'),next=modal.querySelector('[data-gr-next]'),count=modal.querySelector('[data-gr-count]'),closeBtn=modal.querySelector('[data-gr-close]');
 let pdf=null,task=null,renderTask=null,page=1,total=guide.pages,seq=0,closed=false,ro=null,start=null,suppressUntil=0;
 const savedOverflow=document.body.style.overflow;
 const reader={close:null};activeReader=reader;
 document.body.style.overflow='hidden';
 const isNative=typeof modal.showModal==='function';
 if(isNative){try{modal.showModal()}catch{modal.setAttribute('open','')}}else modal.setAttribute('open','');
 closeBtn.focus({preventScroll:true});
 function close(){
  if(closed)return;closed=true;++seq;
  if(renderTask)try{renderTask.cancel()}catch{}
  ro?.disconnect();window.removeEventListener('resize',resize);
  if(task)Promise.resolve(task.destroy()).catch(()=>{});
  if(isNative&&modal.open)try{modal.close()}catch{}
  modal.remove();document.body.style.overflow=savedOverflow;
  activeReader=null;
  try{origin?.focus({preventScroll:true})}catch{}
 }
 reader.close=close;
 closeBtn.addEventListener('click',close);
 modal.addEventListener('cancel',e=>{e.preventDefault();close()});
 function controls(){count.textContent=page+' / '+total;prev.disabled=!pdf||page<=1;next.disabled=!pdf||page>=total;modal.querySelector('[data-gr-home]').disabled=!pdf||page===1}
 function resize(){if(pdf&&!closed)void showPage(page);}
 function fail(){if(closed)return;sheet.hidden=true;status.hidden=false;status.innerHTML=`PDF를 불러오지 못했어요.<br><a href="${guide.url}" target="_blank" rel="noopener noreferrer">PDF 원본 열기</a><br>상단 ×를 누르면 앱으로 돌아갑니다.`;controls();}
 async function showPage(n){
  if(closed||!pdf)return;
  page=safePage(n,total);controls();
  const generation=++seq;
  if(renderTask){try{renderTask.cancel();await renderTask.promise}catch{} renderTask=null}
  if(closed||generation!==seq)return;
  try{
   const pg=await pdf.getPage(page);
   if(closed||generation!==seq)return;
   const original=pg.getViewport({scale:1});
   const width=Math.max(1,stage.clientWidth-8),height=Math.max(1,stage.clientHeight-8);
   const cssScale=Math.min(width/original.width,height/original.height);
   const viewport=pg.getViewport({scale:cssScale});
   const pixelRatio=Math.min(3,window.devicePixelRatio||1);
   canvas.width=Math.ceil(viewport.width*pixelRatio);canvas.height=Math.ceil(viewport.height*pixelRatio);
   sheet.style.width=viewport.width+'px';sheet.style.height=viewport.height+'px';
   const ctx=canvas.getContext('2d',{alpha:false});
   links.replaceChildren();
   const r=pg.render({canvasContext:ctx,viewport,transform:pixelRatio===1?null:[pixelRatio,0,0,pixelRatio,0,0]});renderTask=r;
   await r.promise;
   if(closed||generation!==seq)return;
   const annotations=await pg.getAnnotations({intent:'display'});
   if(closed||generation!==seq)return;
   for(const a of annotations){
    if(a.subtype!=='Link'||!a.dest||!a.rect)continue;
    const target=await destinationPage(pdf,a.dest);
    if(closed||generation!==seq)return;
    if(!target)continue;
    const [xa,ya,xb,yb]=viewport.convertToViewportRectangle(a.rect),x=Math.min(xa,xb),y=Math.min(ya,yb);
    const button=document.createElement('button');button.type='button';button.className='gr-page-link';
    button.setAttribute('aria-label',target===1?'목차로 돌아가기':SECTION_NAMES[target-2]||target+'쪽으로 이동');
    Object.assign(button.style,{left:x+'px',top:y+'px',width:Math.abs(xb-xa)+'px',height:Math.abs(yb-ya)+'px'});
    button.addEventListener('click',()=>void showPage(target));links.append(button);
   }
   status.hidden=true;sheet.hidden=false;
  }catch(e){if(!closed&&generation===seq&&e?.name!=='RenderingCancelledException')fail();}
 }
 prev.addEventListener('click',()=>void showPage(page-1));
 next.addEventListener('click',()=>void showPage(page+1));
 modal.querySelector('[data-gr-home]').addEventListener('click',()=>void showPage(1));
 modal.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();void showPage(page+(e.key==='ArrowRight'?1:-1))}});
 stage.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.pointerType!=='mouse')start={x:e.clientX,y:e.clientY,id:e.pointerId};});
 stage.addEventListener('pointercancel',()=>{start=null});
 stage.addEventListener('pointerup',e=>{if(!start||start.id!==e.pointerId)return;const delta=swipePageDelta(e.clientX-start.x,e.clientY-start.y);start=null;if(delta){suppressUntil=Date.now()+400;void showPage(page+delta)}});
 stage.addEventListener('click',e=>{if(Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
 if(typeof ResizeObserver==='function'){ro=new ResizeObserver(()=>{if(pdf&&!closed&&Math.abs(stage.clientWidth-(reader.lastWidth||0))+Math.abs(stage.clientHeight-(reader.lastHeight||0))>3){reader.lastWidth=stage.clientWidth;reader.lastHeight=stage.clientHeight;resize()}});ro.observe(stage)}
 window.addEventListener('resize',resize);
 controls();
 try{
  const lib=await import('../vendor/pdfjs/pdf.min.mjs');
  if(closed)return;
  lib.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdfjs/pdf.worker.min.mjs',import.meta.url).href;
  task=lib.getDocument({url:guide.url,isEvalSupported:false,enableXfa:false,useSystemFonts:true,disableAutoFetch:true,disableStream:true});
  pdf=await task.promise;
  if(closed)return;
  total=pdf.numPages;reader.lastWidth=stage.clientWidth;reader.lastHeight=stage.clientHeight;await showPage(1);
 }catch{fail()}
}
export function bindGuideAnchor(link,getTheme,hasAccess){
 if(!link)return ()=>{};
 const sync=()=>{const g=guidePdfFor(getTheme());link.setAttribute('href',g.url);link.setAttribute('aria-label',g.name+' 가이드북 열기')};
 link.addEventListener('click',event=>{
  event.preventDefault();
  if(!hasAccess())return;
  sync();void openPdfReader(getTheme(),link);
 });
 sync();return sync;
}
