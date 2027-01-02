/* Theme-matched illustrated guidebook. Instructions only; no student data reads or writes. */
const chapters = [
  ['start','home','처음 시작','홈 화면과 비밀번호','home',
    [['입장하기','처음 앱을 열면 6자리 앱 비밀번호를 입력해요.'],['홈 화면','수능 D-day와 그림 메뉴를 확인해요.'],['Safari 홈 화면 추가','Safari 공유 메뉴에서 홈 화면에 추가하면 편하게 다시 열 수 있어요.'],['테마 선택','상단 설정에서 원하는 테마를 바꿀 수 있어요.']],
    '비밀번호와 개인 기록은 친구에게 공유하지 마세요. 홈 화면 바로가기를 새로 만들기 전 기존 기록은 백업해 두세요.'],
  ['naesin','grades','내신 성적','내신 5등급 입력','grades',
    [['내 성적','홈 또는 하단 내 성적 메뉴를 열어요.'],['내신 5등급','내신 탭에서 간편 또는 상세를 선택해요.'],['간편 평균 / 상세 과목','학기별 평균(1~5) 또는 교과·학점·석차등급·성취도를 입력해요.'],['저장','간편 평균 저장 또는 해당 학기 과목 추가를 눌러요.']],
    '내신 5등급과 기존 9등급 입결을 비교한 값은 참고용이에요. 대학의 2028학년도 반영 기준을 우선 확인하세요.'],
  ['mock','grades','모의고사','모의고사 9등급 입력','grades',
    [['내 성적','하단 내 성적 메뉴를 열어요.'],['모의고사 9등급','내신이 아닌 모의고사 탭을 선택해요.'],['성적표 확인','실제 시험일·회차명·국어·수학·영어·통합사회·통합과학·한국사 등급을 입력해요.'],['모의고사 저장','저장된 회차를 확인하고 수능최저 계산기에 활용해요.']],
    '성적표 날짜가 기본값과 같지 않으면 실제 시험일로 수정하세요. 내신은 5등급, 2028 수능은 9등급제로 구분해요.'],
  ['minimum','quiz','수능최저','충족 여부 미리 확인','grades',
    [['모의고사 저장','내 성적 → 모의고사 9등급에 성적을 저장해요.'],['수능최저 계산기','반영 영역 수와 등급 합 기준을 설정해요.'],['탐구·한국사 조건','대학의 실제 전형 조건대로 선택해요.'],['충족 여부 계산','가장 최근 저장 성적의 충족 여부를 참고해요.']],
    '모의고사 결과는 연습용이에요. 실제 수능최저 적용 조건과 등급 계산법은 해당 대학 공고에서 확인하세요.'],
  ['cutoffs','cutoffs','대학 입결','대학과 전형 검색','cutoffs',
    [['대학 입결','홈 그림 메뉴 또는 탐색 → 대학별 입결을 열어요.'],['권역별 입결 / 전체 대학','지역이나 전체 대학 탭을 선택해요.'],['대학·전형 검색','대학명과 모집단위를 검색하고 공식 입결을 확인해요.'],['비교 참고','과거 입결과 내신 환산 결과는 참고로만 확인해요.']],
    '2028학년도 첫 개편 세대이므로 과거 9등급 입결은 합격 보장이나 확정 컷이 아니에요.'],
  ['guide','guide','전형 안내','수시·정시와 계열 탐색','guide',
    [['전형 안내','홈의 전형 안내 또는 탐색 → 전형 한눈에를 열어요.'],['모집 유형','수시·정시 규모와 학생부·수능 등 전형별 특징을 읽어요.'],['계열·전공','탐색의 계열·전공 메뉴에서 관심 학과를 찾아봐요.'],['공식 모집요강','관심 대학 최신 공고·반영 방법을 다시 확인해요.']],
    '전형 내용은 공고 시점마다 달라질 수 있어요.'],
  ['pe','pe','체대 바이블','실기 종목과 대학 전형','pe',
    [['대학 전형','체대 바이블에서 대학·학과·종목을 검색해요.'],['종목 가이드','실기 종목 그림과 대학별 참고 배점표를 펼쳐요.'],['내 실기 기록','설정에서 체대 준비 모드를 켜면 개인 실기 기록을 입력할 수 있어요.'],['임용 안내','체육교사 진로 정보는 참고용으로 공고 확인 상태를 읽어요.']],
    '실기 배점은 대학·모집연도·종목별로 달라요. 예시 기준표로 2028 합격을 확정할 수 없어요.'],
  ['cards','cards','수시 6장','관심 대학 카드 정리','cards',
    [['수시 6장','홈 수시 6장 또는 연습 → 수시 6장 카드를 열어요.'],['카드 고르기','대학·전형 검색과 권역 필터로 후보를 찾아요.'],['내 수시 6장 판','희망 후보를 추가하거나 판에서 빼요.'],['결과 요약 복사','정리한 내용을 복사해 상담할 때 참고해요.']],
    '이 화면은 실제 원서접수가 아니에요. 수시 지원 횟수와 예외는 실제 모집요강에서 확인하세요.'],
  ['interview','interview','면접 연습','질문·타이머·녹음','interview',
    [['면접 연습','홈 또는 연습 → 면접 연습을 열어요.'],['예상 질문','질문 은행이나 랜덤 질문 뽑기로 연습할 질문을 선택해요.'],['생각·답변 타이머','타이머를 시작하고, 원할 때만 답변 녹음 시작을 눌러요.'],['녹음 멈추기 및 저장','녹음을 멈춰 보관함을 확인하고 자기 점검 후 연습 기록을 저장해요.']],
    '녹음은 이 기기에만 저장돼요. 화면을 떠나면 부분 답변이 저장되고 마이크는 종료돼요. JSON 백업에는 녹음이 포함되지 않아요.'],
  ['dict','dict','입시 사전','입시 용어 찾기','dict',
    [['입시 사전','홈 또는 하단 사전 메뉴를 열어요.'],['용어 검색','입시 용어나 초성을 입력해 찾아요.'],['용어 펼치기','카드를 펼쳐 뜻·관련 용어를 함께 확인해요.'],['즐겨찾기','별표를 눌러 다시 보고 싶은 용어를 표시해요.']],
    '용어의 적용 방식은 대학이나 전형에 따라 다를 수 있어요.'],
  ['schedule','schedule','입시 일정','공식 일정과 내 일정','schedule',
    [['입시 일정','홈의 입시 일정 또는 일정 전체를 열어요.'],['내 일정 추가','대학명·종류·실제 날짜와 필요하면 시각·메모를 입력해요.'],['내 일정 저장','내가 등록한 일정에서 내용과 날짜를 다시 확인해요.'],['캘린더 저장','필요한 일정의 .ics 캘린더 저장을 눌러 캘린더로 가져와요.']],
    '공식 타임라인은 계획 참고용이에요. 개별 대학 일정을 다시 확인하고 .ics를 가져온 뒤 날짜와 시각을 확인하세요.'],
  ['quiz','quiz','자가 진단','나에게 맞는 전형 살펴보기','quiz',
    [['자가 진단','홈 또는 연습 → 자가 진단을 열어요.'],['질문 답하기','그렇다·보통·아니다 중 내 상황에 맞게 답해요.'],['결과 보기','유형별 점수를 확인해요.'],['상담 활용','결과를 참고하고, 필요한 경우 다시 풀어봐요.']],
    '진단 결과는 참고용으로, 대학 합격 가능성이나 진학을 확정하는 검사가 아니에요.'],
  ['settings','settings','설정과 백업','테마·클릭음·기록 보호','settings',
    [['설정 열기','상단 설정 버튼을 눌러요.'],['내 테마 선택','테마·글자 크기·버튼 클릭음·체대 준비 모드를 원하는 대로 조절해요.'],['백업 내보내기','성적·일정 등 개인 기록의 JSON 백업 파일을 안전한 곳에 저장해요.'],['백업 가져오기','같은 앱의 설정에서 백업 파일을 선택해 복원해요.']],
    '백업 파일에는 개인 성적이 있으니 공유하지 마세요. 녹음은 이 기기에만 남으며, 모든 기록 지우기나 사이트 데이터 삭제 전 주의하세요.']
];

let selected = 'start';
const byKey = new Map(chapters.map(c => [c[0], c]));
const chapterGroups = [
 ['시작과 내 기록',['start','naesin','mock','minimum']],
 ['대학·전형 탐색',['cutoffs','guide','pe']],
 ['입시 준비',['cards','interview','dict','schedule','quiz']],
 ['내 기기 관리',['settings']]
];

export function renderGuidebook(root, ctx) {
  const {escapeHtml: esc, icon, mascotPath, version, onOpen} = ctx;
  const chapter=byKey.get(selected)||chapters[0];
  const [id,key,label,title,route,steps,note]=chapter;
  const index=chapters.indexOf(chapter);
  const art=(k)=>icon(k);
  const tab=(c)=>`<button type="button" class="gb-chapter" data-gb-select="${c[0]}" aria-pressed="${c[0]===id}"><span class="gb-art">${art(c[1])}</span><span>${esc(c[2])}</span></button>`;
  root.innerHTML = `<div class="guidebook" aria-label="가이드북">
    <section class="gb-cover"><div><span class="gb-eyebrow">2028 내 입시 나침반 · v${esc(version)}</span><h2>가이드북</h2><p>그림으로 순서대로 따라 해 봐요.</p><span class="gb-cover-tag">내 기록은 내 기기에만 저장</span></div><img src="${esc(mascotPath)}" alt="" /></section>
    <nav class="gb-toc" aria-label="가이드 목차">
      ${chapterGroups.map(([name,keys])=>`<section class="gb-group"><h3>${name}</h3><div class="gb-chapters">${keys.map(k=>tab(byKey.get(k))).join('')}</div></section>`).join('')}
    </nav>
    <section class="gb-lesson" id="gb-lesson" tabindex="-1" aria-labelledby="gb-lesson-title">
      <div class="gb-lesson-header"><span class="gb-art">${art(key)}</span><div><span class="gb-eyebrow">${index+1} / ${chapters.length} · ${esc(label)}</span><h3 id="gb-lesson-title">${esc(title)}</h3></div></div>
      <ol class="gb-steps">${steps.map(([label,body],i)=>`<li class="gb-step"><span class="gb-number">${i+1}</span><div><strong>${esc(label)}</strong><p>${esc(body)}</p></div><span class="gb-step-art" aria-hidden="true">${art(i===3?'exam':key)}</span></li>`).join('')}</ol>
      ${id==='mock'?'<aside class="gb-grade-compare"><div><strong>내신 5등급</strong><span>학교 성적</span></div><div><strong>모의고사 9등급</strong><span>수능 대비 성적</span></div></aside>':''}
      <div class="gb-note"><strong>꼭 확인해요</strong><p>${esc(note)}</p></div>
      <button class="btn btn-primary gb-open" type="button" data-gb-open="${route}">해당 메뉴 열기 →</button>
      <div class="gb-pages"><button type="button" class="btn" data-gb-page="-1" ${index===0?'disabled':''}>‹ 이전</button><span>${index+1} / ${chapters.length}</span><button type="button" class="btn" data-gb-page="1" ${index===chapters.length-1?'disabled':''}>다음 ›</button></div>
    </section>
    <p class="gb-foot">2028학년도 안내 정보는 참고용이에요. 대학별 최신 공식 모집요강을 확인하세요.</p>
  </div>`;
  const move=(id) => {
    if(!byKey.has(id))return;
    selected=id;
    renderGuidebook(root,ctx);
    const lesson=root.querySelector('#gb-lesson');
    if(lesson){lesson.focus({preventScroll:true});lesson.scrollIntoView({block:'start',behavior:'auto'});}
  };
  root.querySelectorAll('[data-gb-select]').forEach(btn=>btn.addEventListener('click',()=>move(btn.dataset.gbSelect)));
  root.querySelectorAll('[data-gb-page]').forEach(btn=>btn.addEventListener('click',()=>{const next=chapters[index+Number(btn.dataset.gbPage)];if(next)move(next[0]);}));
  root.querySelector('[data-gb-open]').addEventListener('click',()=>onOpen(route,id));
}
