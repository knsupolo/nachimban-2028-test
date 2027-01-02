/** 2028 전형 안내. 대교협 기본사항 및 시행계획을 구별해 표시. */
const BASIC='https://www.kcue.or.kr/_upload/news/2026/03/25/application_d20f2c72036e8a66a2a8db5524077d74.pdf#page=38';
const PLAN='https://www.kcue.or.kr/news/sub02/sub01.php?at=view&idx=2765091&pagenumber=';
const ADIGA='https://www.adiga.kr/';
let guideTab='overview';
export function setGuideTab(tab){if(['overview','susi','jeongsi'].includes(tab))guideTab=tab;}
function bar(label,count,total,esc){
 const pct=Math.round(count/total*1000)/10;
 return `<div class="stat-bar-row"><div class="stat-bar-head"><strong>${esc(label)}</strong><span class="muted">${count.toLocaleString('ko-KR')}명 (${pct.toFixed(1)}%)</span></div><div class="stat-bar-track" role="img" aria-label="${esc(label)} ${pct}%"><div class="stat-bar-fill" style="width:${Math.min(100,pct)}%"></div></div></div>`;
}
const cards=items=>items.map(([head,body])=>`<div class="preview-result"><strong>${head}</strong><span class="muted">${body}</span></div>`).join('');
const links=`<div class="card-foot">공식 원문 · <a href="${BASIC}" target="_blank" rel="noopener noreferrer">대교협 2028 전형 기본사항 ↗</a> · <a href="${PLAN}" target="_blank" rel="noopener noreferrer">2028 시행계획 주요사항(2026.4.29.) ↗</a> · <a href="${ADIGA}" target="_blank" rel="noopener noreferrer">대입정보포털 어디가 ↗</a></div>`;
const common=`<section class="card"><h3 class="card-title">2028학년도 성적과 입결 확인</h3>${cards([
['학교 내신과 수능은 다르게 확인','학교 내신은 5등급·성취도, 수능은 9등급 체계예요. 과거 9등급 내신 입결을 현재 내신과 그대로 비교하지 않아요.'],
['과거 입결은 참고용','2026·2027학년도 합격 결과는 당시 전형과 기준의 결과이며, 2028학년도 예상·확정 합격선이 아니에요. 대학별 2028 반영과목·점수 환산·실기·학생부 반영 기준을 확인해요.']
])}${links}</section>`;
export function renderGuideView(root, ctx){
 const esc=ctx.escapeHtml;
 const overview=`<section class="card"><div class="card-head"><h3 class="card-title">2028 수시·정시 모집 규모</h3><span class="badge">시행계획</span></div><p class="muted">2026.4.29. 발표 기준 전국 모집 계획 348,789명. 실제 모집요강 및 수시 이월에 따라 변동될 수 있어요.</p>${bar('수시',281895,348789,esc)}${bar('정시',66894,348789,esc)}${links}</section>
 <section class="card"><h3 class="card-title">어떤 전형을 선택할까요?</h3>${cards([['수시','학생부 교과·종합, 논술, 실기/실적 등. 수능최저가 있는 경우 수능 준비도 병행해요.'],['정시','수능 점수가 중심인 경우가 많지만 실기, 학생부, 면접 등 반영은 대학별로 달라요.'],['공통 지원 제한','수시 최초 합격 또는 충원 합격 시 등록 여부와 관계없이 정시·추가모집 지원이 제한돼요. 특수한 대학·전형의 예외는 모집요강과 기본사항을 반드시 확인해요.']])}<div class="btn-row"><button type="button" class="btn btn-primary" data-gt="susi">수시 지원 방법 보기</button><button type="button" class="btn" data-gt="jeongsi">정시 지원 방법 보기</button></div></section>`;
 const susi=`<section class="card"><div class="card-head"><h3 class="card-title">수시 모집 281,895명</h3><span class="badge">시행계획 · 수시 내 비율</span></div>${[['학생부교과',157991],['학생부종합',84704],['논술',12727],['실기/실적',21848],['기타',4625]].map(([l,n])=>bar(l,n,281895,esc)).join('')}${links}</section>
 <section class="card"><h3 class="card-title">수시 지원 순서</h3>${cards([['1. 지원자격·전형요소 확인','학생부 반영과목, 교과/종합 평가, 논술·면접·실기, 수능최저와 제출 서류를 모집요강에서 확인해요.'],['2. 지원 카드 정리','일반대학 수시는 전형별 지원 횟수가 합계 6회 이내예요. 산업대·전문대 등 예외는 별도로 확인해요.'],['3. 원서 접수','2027년 9월 20~23일 중 대학별 3일 이상. 마감 시간은 대학마다 달라요.'],['4. 대학별 전형 응시','2027년 9월 24일~12월 20일. 수능최저 등 해당 전형 조건을 마지막까지 챙겨요.'],['5. 발표·등록','합격 발표 12월 21일까지, 등록 12월 22~24일. 충원 통보 12월 30일까지(18시 마감), 충원 등록 12월 31일 18시까지.'],['주의','수시 최초·충원 합격은 등록 여부와 무관하게 정시 및 추가모집 지원 제한이 있어요. 재외국민·외국인 특별전형 등 별도 일정은 공식 원문 확인.']])}${links}</section>`;
 const jeongsi=`<section class="card"><div class="card-head"><h3 class="card-title">정시 모집 66,894명</h3><span class="badge">시행계획 · 정시 내 비율</span></div>${[['수능위주',61779],['실기/실적',4484],['학생부교과',510],['학생부종합',102],['기타',19]].map(([l,n])=>bar(l,n,66894,esc)).join('')}${links}</section>
 <section class="card"><h3 class="card-title">정시 지원 순서</h3>${cards([['1. 지원 가능 여부 확인','수시에 합격한 경우 정시 지원이 제한돼요. 실제 지원 자격은 모집요강에서 확인해요.'],['2. 대학별 환산 방식 확인','수능 영역별 반영비율·표준점수·백분위·등급 환산, 학생부·실기 반영을 대학별로 확인해요.'],['3. 가·나·다군 정리','군별 모집 대학은 해당 군에서 1회씩 지원 가능해요. 산업대·전문대 등은 군 제한 예외가 있으므로 모집요강을 확인해요.'],['4. 정시 원서 접수','2028년 1월 3~6일 중 대학별 3일 이상. 모집요강과 수시 이월 인원의 최종 모집인원을 확인해요.'],['5. 군별 전형','가군 1월 10~17일, 나군 1월 18~25일, 다군 1월 31일~2월 7일.'],['6. 발표·등록','2028년 2월 10일까지 합격 발표, 2월 11~14일 등록. 추가모집은 등록 상태에 따른 지원 제한을 공식 안내로 확인해요.']])}${links}</section>`;
 root.innerHTML=`<div class="notice-bar">2028학년도 지원 방법 · 대교협 공식 기본사항 및 시행계획 참고. 개별 대학 최종 모집요강을 확인하세요.</div><div class="seg-tabs" role="tablist" aria-label="전형 안내">${[['overview','한눈에'],['susi','수시'],['jeongsi','정시']].map(([id,label])=>`<button class="seg-btn" type="button" role="tab" data-gt="${id}" aria-selected="${id===guideTab}">${label}</button>`).join('')}</div>${guideTab==='susi'?susi:guideTab==='jeongsi'?jeongsi:overview}${common}`;
 root.querySelectorAll('[data-gt]').forEach(b=>b.addEventListener('click',()=>{setGuideTab(b.dataset.gt);renderGuideView(root,ctx);}));
}
