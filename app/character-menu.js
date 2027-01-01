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
