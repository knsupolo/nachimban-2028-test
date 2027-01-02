/** Student-only character menu. Existing destinations, no new data or storage. */
const makeIcon = (inside) => `<svg class="character-icon" aria-hidden="true" focusable="false" viewBox="0 0 72 64" xmlns="http://www.w3.org/2000/svg"><g stroke="#2d4376" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${inside}</g></svg>`;
const icons = {
 grades: makeIcon('<rect x="15" y="6" width="43" height="52" rx="6" fill="#fff"/><path d="M23 16h24M23 23h15" stroke="#a6b9df"/><rect x="23" y="42" width="7" height="8" rx="1" fill="#77bbff"/><rect x="34" y="34" width="7" height="16" rx="1" fill="#4e87ee"/><rect x="45" y="28" width="7" height="22" rx="1" fill="#2354b7"/><path d="m24 33 10-4 8-9 8 2" fill="none" stroke="#ed775c"/>'),
 cutoffs: makeIcon('<path d="M8 24 36 8l28 16z" fill="#99c6f9"/><path d="M15 24h42v29H15z" fill="#fff8ed"/><path d="M21 29h6v23h-6zm12 0h6v23h-6zm12 0h6v23h-6z" fill="#679be9"/><path d="M9 53h54v6H9z" fill="#c5ddff"/><path d="M36 8V3h13v9H36" fill="#ef856c"/><circle cx="10" cy="47" r="7" fill="#7cc99c"/><circle cx="62" cy="47" r="7" fill="#7cc99c"/>'),
 guide: makeIcon('<rect x="8" y="9" width="40" height="48" rx="5" fill="#fff"/><path d="M20 19h21M20 28h18M20 37h15" stroke="#87a9e9"/><path d="M14 19h.1M14 28h.1M14 37h.1" stroke-width="5" stroke="#4e86db"/><path d="m35 37 13-4 15 5v18l-15-5-13 5z" fill="#97e1c3"/><path d="M48 33v18" stroke="#64ab91"/><path d="M48 18c-7 0-10 5-10 10 0 8 10 16 10 16s10-8 10-16c0-5-3-10-10-10z" fill="#ef766d"/><circle cx="48" cy="28" r="3" fill="#fff"/>'),
 pe: makeIcon('<path d="M6 42c8-4 15-9 19-21l9-8 7 9-1 9 13 3c5 1 11 5 11 13v6H8q-5-6-2-11z" fill="#78b5f7"/><path d="M8 48h49l7 3v5H8q-5-2 0-8z" fill="#fff"/><path d="M22 28l9 4m-5-10 9 4m-2 10 8 3" stroke="#fff" stroke-width="4"/><circle cx="55" cy="44" r="13" fill="#fff"/><path d="M55 34v10l5 4" fill="none"/><path d="M52 29h6v-5h-6z" fill="#bfdaff"/>'),
 cards: makeIcon('<rect x="8" y="12" width="31" height="44" rx="5" transform="rotate(-15 23 34)" fill="#c1d8fa"/><rect x="19" y="9" width="31" height="46" rx="5" transform="rotate(-7 34 32)" fill="#e6dbfb"/><rect x="31" y="9" width="32" height="46" rx="5" transform="rotate(10 47 32)" fill="#637fe5"/><text x="47" y="42" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="27" fill="#fff" stroke="none">6</text>'),
 interview: makeIcon('<path d="M30 9c11-6 19 2 19 10v15c0 9-6 15-13 15s-13-6-13-15V21c0-6 2-9 7-12z" fill="#8ba1ee"/><path d="M23 21h26M23 28h26M23 35h26" stroke="#536bc3"/><path d="M17 29v5c0 13 8 21 19 21s19-8 19-21v-5" fill="none"/><path d="M36 55v6m-12 0h24"/><path d="M56 12l7-4m-7 12 10 1M15 12l-6-4" stroke="#f4b453" stroke-width="3"/>'),
 dict: makeIcon('<path d="M36 14Q21 4 7 11v42q15-7 29 0 15-7 29 0V11q-15-7-29 3z" fill="#fff8e9"/><path d="M36 14v39M13 20q9-3 17 1M13 29q9-3 17 1M13 38q9-3 17 1M42 21q9-4 17-1M42 30q9-4 17-1M42 39q9-4 17-1" stroke="#a4b8da"/><path d="M48 9v26l5-5 5 5V8" fill="#f3ae59"/>'),
 schedule: makeIcon('<rect x="8" y="12" width="56" height="47" rx="7" fill="#fff"/><path d="M8 19q0-7 7-7h42q7 0 7 7v9H8z" fill="#ee9288"/><path d="M22 7v13M50 7v13" stroke-width="5" stroke="#4969af"/><path d="M17 34h8v7h-8zm13 0h8v7h-8zm13 0h8v7h-8zm-26 12h8v7h-8zm13 0h8v7h-8z" fill="#a5bcea" stroke="none"/><circle cx="53" cy="48" r="10" fill="#72bd9c"/><path d="m49 48 3 3 5-6" stroke="#fff" stroke-width="3" fill="none"/>'),
 quiz: makeIcon('<rect x="12" y="11" width="48" height="48" rx="6" fill="#fff"/><rect x="24" y="5" width="24" height="13" rx="4" fill="#a3c4f8"/><path d="m20 29 3 3 6-7m-9 17 3 3 6-7m-9 17 3 3 6-7" fill="none" stroke="#62b58a" stroke-width="3"/><path d="M36 29h15M36 42h15M36 54h15" stroke="#9ab1db"/>')
};
const MENU = [
 ['grades','내 성적','#FFE3D7','grades'],
 ['cutoffs','대학 입결','#EDDDF9','explore','cutoffs'],
 ['guide','전형 안내','#FFF2CE','explore','guide'],
 ['pe','체대 바이블','#DDF4E6','explore','pe'],
 ['cards','수시 6장','#EEE0FA','practice','cards'],
 ['interview','면접 연습','#FCE0E9','practice','interview'],
 ['dict','입시 사전','#DFE9FD','dict'],
 ['schedule','입시 일정','#FFF0CE','schedule'],
 ['quiz','자가 진단','#ECE0FA','practice','quiz']
];
const byId = new Map(MENU.map((item) => [item[0],item]));
export function guideIcon(id) { return icons[id] || icons.guide; }
export function isCharacterTheme(id) { return /^char-[abcd]$/.test(id); }
export function openCharacterShortcut(id,state,navigate) {
 const item=byId.get(id); if (!item) return;
 const [, , , route, sub]=item;
 if(route==='explore') state.exploreSub=sub;
 if(route==='practice') state.practiceSub=sub;
 return navigate(route);
}
function tile(item) {
 const [id,label,color] = item;
 return `<button type="button" class="character-tile tile-${id}" data-shortcut="${id}" style="--tile-color:${color}"><span class="character-icon-wrap">${icons[id]}</span><span class="character-label">${label}</span></button>`;
}
export function renderCharacterMenu(themeId) {
 if(themeId==='char-c') {
  const groups=[['내 기록',['grades','schedule','quiz']],['대학 탐색',['cutoffs','guide','pe']],['입시 준비',['cards','interview','dict']]];
  return `<section class="character-menu grouped-menu" aria-label="그림 메뉴">${groups.map(([name,ids])=>`<section class="character-group"><h3>${name}</h3><div class="character-grid">${ids.map(id=>tile(byId.get(id))).join('')}</div></section>`).join('')}</section>`;
 }
 return `<section class="character-menu" aria-label="그림 메뉴"><div class="character-grid">${MENU.map(tile).join('')}</div></section>`;
}
export function renderCharacterHero(theme,dday,overall,escapeHtml) {
 const avg=overall.value!=null?`평균 ${overall.value.toFixed(2)}`:'미입력';
 return `<section class="character-hero" aria-label="수능 D-day"><div class="character-hero-copy"><span class="character-eyebrow">2028학년도 수능 · 2027.11.18.</span><h2>수능 <strong>${escapeHtml(dday)}</strong></h2><button type="button" class="hero-grade-pill" data-go="grades">내 성적 · ${escapeHtml(avg)} <span aria-hidden="true">›</span></button></div><img class="hero-nachimi" src="${escapeHtml(theme.characterPath)}" alt="나침이"/><p class="character-speech">${escapeHtml(theme.greeting)}</p></section><p class="character-privacy">성적은 내 기기만 저장 · 입시 정보는 참고용</p>`;
}

/* Secondary pages: actual navigation labels remain editable and clickable; icons are decorative. */
import { renderPracticalStandards } from './pe-standards.js?v=0.6.0-menu1';
const shadeIcon=(inside)=>makeIcon(inside);
Object.assign(icons,{
 home:shadeIcon('<path d="M7 28 36 5l29 23v30H7z" fill="#b5d5fc"/><path d="M28 58V36h16v22" fill="#fff"/><path d="m5 29 31-24 31 24" fill="none" stroke-width="5"/>'),
 settings:shadeIcon('<circle cx="36" cy="32" r="22" fill="#aebdea"/><path d="M31 7h10l3 8 8-1 7 7-4 8 7 4-1 10-8 3-4 8-9-1-5 7-9-5-2-8-9-1-4-9 6-6-1-9 8-5 7 3z" fill="#aabcec"/><circle cx="36" cy="32" r="9" fill="#fff"/>'),
 major:shadeIcon('<path d="m9 24 27-15 27 15-27 15z" fill="#b9b4f6"/><path d="M20 33v14q16 11 32 0V33" fill="#85a6e9"/><path d="M62 24v22" stroke="#efaa52" stroke-width="4"/>'),
 exam:shadeIcon('<rect x="12" y="8" width="48" height="48" rx="6" fill="#dbf4e7"/><path d="M21 19h29M21 27h22M21 36h16" stroke="#73b7aa"/><path d="m37 44 6 6 14-16" stroke="#2b9072" stroke-width="4" fill="none"/>'),
 search:shadeIcon('<circle cx="30" cy="26" r="19" fill="#dbe9fc"/><circle cx="30" cy="26" r="13" fill="#fff"/><path d="m44 41 19 18" stroke="#567dc7" stroke-width="9"/>'),
 download:shadeIcon('<path d="M15 40v15h42V40" fill="#b9d4fb"/><path d="M36 9v31m-12-12 12 12 12-12" stroke="#4268be" stroke-width="6" fill="none"/>'),
 font:shadeIcon('<rect x="10" y="10" width="52" height="44" rx="6" fill="#fae5c9"/><path d="m20 43 11-25 11 25m-18-8h14M44 43h11M49.5 28v15" fill="none" stroke="#805a9f" stroke-width="3"/>'),
 jump:shadeIcon('<circle cx="45" cy="12" r="7" fill="#f9caac"/><path d="M43 20 34 34l-13 8-12-4m25-4 10 8 17-1M43 21l-14 3-11-8m26 7 10 4 8-6" fill="none" stroke="#2851a1" stroke-width="6"/><path d="M8 54h56" stroke="#efb85a" stroke-width="5"/><path d="M15 48v10m12-7v7m12-7v7m12-7v7" stroke="#fff"/>'),
 ball:shadeIcon('<circle cx="34" cy="14" r="7" fill="#f8c9aa"/><path d="M30 23q-10 10-9 25l-6 12m12-13 14 13M30 24l12-6 10 2M31 27l13 3 10-10" fill="none" stroke="#3265c4" stroke-width="6"/><circle cx="57" cy="14" r="11" fill="#a981df"/><path d="M50 7q9 3 12 12" stroke="#dbcaf9" fill="none"/>'),
 run:shadeIcon('<circle cx="44" cy="12" r="7" fill="#f8c9aa"/><path d="m40 22-10 14 13 8-8 14m-5-22-11 10-13 1M39 23l11 8 10-6m-22-1-13 1-10 10" fill="none" stroke="#2d60b7" stroke-width="6"/><path d="M5 27h10M5 33h7" stroke="#5eadec" stroke-width="3"/><path d="m62 42-8 17h15z" fill="#f4b65b"/>'),
 situp:shadeIcon('<path d="M7 55h58" stroke="#6ca8ed" stroke-width="6"/><circle cx="29" cy="19" r="7" fill="#f8c9aa"/><path d="M28 28 39 43l11-16 11 24M28 28l9 8-2 7M39 43l-17 5-13-1" stroke="#3469c7" stroke-width="6" fill="none"/><path d="M37 14q12 5 9 14" fill="none" stroke="#f2b35d" stroke-width="3"/>'),
 basket:shadeIcon('<circle cx="23" cy="22" r="7" fill="#f8c9aa"/><path d="m23 31-1 15-11 13m11-13 13 13m-10-26 12-12 6-10" stroke="#3265c4" stroke-width="6" fill="none"/><circle cx="46" cy="9" r="8" fill="#f5a954"/><path d="m40 4 12 11m-12 0 12-11" fill="none" stroke="#a95b35" stroke-width="1.5"/><path d="M52 17h15v20H52z" fill="#e7f2ff"/><path d="M50 33h17m-15 0 4 12h7l4-12m-4-16v42" fill="none" stroke="#d97b5d" stroke-width="3"/>'),
 star:shadeIcon('<path d="m36 4 9 18 20 3-15 14 4 21-18-10-18 10 4-21L7 25l20-3z" fill="#ffd276"/>')
});
const ROUTES={
 home:['홈','나침이와 오늘의 입시 준비','home'],
 grades:['내 성적','내신과 모의고사 성적을 기록해요.','grades'],
 explore:['대학 탐색','대학·전형·체대 입시를 찾아봐요.','cutoffs'],
 practice:['지원 계획','관심 대학, 수시·정시 지원과 면접을 준비해요.','cards'],
 dict:['입시 사전','궁금한 입시 용어를 찾아봐요.','dict'],
 schedule:['입시 일정','내 일정과 공식 대입 일정을 확인해요.','schedule'],
 settings:['설정','나만의 화면과 기록을 관리해요.','settings']
};
const SUB_ICONS={
 'data-ex':{overview:'search',guide:'guide',majors:'major',cutoffs:'cutoffs',pe:'pe'},
 'data-pr':{quiz:'quiz',cards:'cards',interview:'interview'},
 'data-sub':{naesin:'grades',mock:'grades',pe:'pe'},
 'data-petab':{univs:'cutoffs',guides:'pe',records:'grades',exam:'exam'},
 'data-cmode':{cutoffs:'grades',campuses:'cutoffs'},
 'data-tmode':{think:'quiz',answer:'interview'},
 'data-go':{home:'home',grades:'grades',explore:'guide',practice:'cards',dict:'dict',settings:'settings',schedule:'schedule'}
};
export function headingIcon(title, route, sub=''){
 if(/멀리뛰기/.test(title))return 'jump';
 if(/메디신볼/.test(title))return 'ball';
 if(/왕복달리기|왕복 달리기/.test(title))return 'run';
 if(/윗몸/.test(title))return 'situp';
 if(/농구|레이업/.test(title))return 'basket';
 if(/실기|배점|체대/.test(title))return 'pe';
 if(/임용|공고 현황/.test(title))return 'exam';
 if(/백업|복원|내보내기|가져오기/.test(title))return 'download';
 if(/글자|화면|테마|프로필/.test(title))return 'settings';
 if(/일정|타임라인|로드맵/.test(title))return 'schedule';
 if(/면접|녹음|질문/.test(title))return 'interview';
 if(/자가 진단|점검|체크리스트/.test(title))return 'quiz';
 if(/수시 6장|카드 고르기/.test(title))return 'cards';
 if(/계열|전공/.test(title))return 'major';
 if(/입결|대학|수도권/.test(title))return 'cutoffs';
 if(/내신|성적|모의고사|수능최저|저장된 회차/.test(title))return 'grades';
 if(/비율|전형|모집|달라지는/.test(title))return 'guide';
 if(route==='practice')return {quiz:'quiz',cards:'cards',interview:'interview'}[sub]||'quiz';
 if(route==='explore')return {guide:'guide',majors:'major',cutoffs:'cutoffs',pe:'pe'}[sub]||'guide';
 return ROUTES[route]?.[2]||'guide';
}
const addIcon=(node,key)=>{
 if(!node||!icons[key]||node.querySelector(':scope > .page-illustration'))return;
 node.dataset.pageArt=key;
 node.insertAdjacentHTML('afterbegin',`<span class="page-illustration" aria-hidden="true">${icons[key]}</span>`);
};
const originals=new WeakMap();
function applyTabArt(theme){
 document.querySelectorAll('.tab-btn[data-route]').forEach(btn=>{
  const el=btn.querySelector('.tab-icon');
  if(!el)return;
  const route=btn.dataset.route,key=ROUTES[route]?.[2]||'guide';
  if(!originals.has(el))originals.set(el,el.innerHTML);
  if(theme){if(!el.classList.contains('illustrated-tab')){el.innerHTML=icons[key];el.classList.add('illustrated-tab');}}
  else if(el.classList.contains('illustrated-tab')){el.innerHTML=originals.get(el);el.classList.remove('illustrated-tab');}
 });
}
export function installStudentPageEnhancements(root,getView){
 if(!root||typeof MutationObserver==='undefined')return;
 let queued=false;
 const decorate=()=>{
  queued=false;
  if(document.body.classList.contains('auth-locked'))return;
  const view=getView(),route=view.route,sub=route==='explore'?view.exploreSub:route==='practice'?view.practiceSub:'';
  const character=isCharacterTheme(document.documentElement.getAttribute('data-theme'));
  const guideTab=root.querySelector('[data-petab="guides"][aria-selected="true"]');
  const peBody=root.querySelector('#pe-body');
  if(route==='explore'&&sub==='pe'&&guideTab&&peBody&&!peBody.querySelector('[data-pe-standards]')){
    peBody.insertAdjacentHTML('afterbegin',renderPracticalStandards());
  }
  applyTabArt(character);
  if(route==='guidebook'){root.querySelector(':scope > .character-page-banner')?.remove();return;}
  if(!character){
    root.querySelectorAll('.page-illustration,.character-page-banner').forEach(el=>el.remove());
    root.querySelectorAll('[data-page-art]').forEach(el=>delete el.dataset.pageArt);
    return;
  }
  let banner=root.querySelector(':scope > .character-page-banner');
  if(route==='home'||(route==='explore'&&sub==='overview')){if(banner)banner.remove();}
  else {
   const info=ROUTES[route]||ROUTES.explore;
   const pageKey=route==='explore'&&sub==='pe'?'pe':route;
   const pageInfo=pageKey==='pe'?['체대 바이블','대학별 전형과 실기 종목을 확인해요.','pe']:info;
   // Compact page identity; does not shift the first action below a large hero.
   if(!banner||banner.dataset.pageRoute!==route||banner.dataset.pageKey!==pageKey){
    if(banner)banner.remove();
    root.insertAdjacentHTML('afterbegin',`<header class="character-page-banner" data-page-route="${route}" data-page-key="${pageKey}"><span class="character-page-art">${icons[pageInfo[2]]}</span><div><h2>${pageInfo[0]}</h2><p>${pageInfo[1]}</p></div><img class="page-nachimi" src="./assets/characters/nachimi.svg" alt="" aria-hidden="true"/></header>`);
   }
  }
  for(const node of root.querySelectorAll('.card-title,.inline-related-title')){
   const key=headingIcon(node.textContent,route,sub);
   addIcon(node,key);
   const card=node.closest('.card');
   if(card&&!card.dataset.pageArt)card.dataset.pageArt=key;
  }
  for(const node of root.querySelectorAll('.pe-standard-detail summary')){
   const key=headingIcon(node.querySelector('.pe-standard-name')?.textContent||'',route,sub);
   addIcon(node,key);
  }
  for(const [attr,values] of Object.entries(SUB_ICONS)){
   for(const node of root.querySelectorAll(`button[${attr}]`)){
    if(node.classList.contains('hero-grade-pill'))continue;
    const icon=values[node.getAttribute(attr)]; if(icon)addIcon(node,icon);
   }
  }
 };
 const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(decorate);}};
 const observer=new MutationObserver(schedule);
 observer.observe(root,{childList:true,subtree:true});
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 observer.observe(document.body,{attributes:true,attributeFilter:['class']});
 schedule();
 return ()=>observer.disconnect();
}
