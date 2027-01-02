/**
 * 2028 내 입시 나침반 — 3단계 코어 (v0.3.0)
 * - 1·2·3단계 기능(내 성적·사전·일정·전형 한눈에·자가 진단·6장 카드·계열/전공·권역별 입결) 통합 라우팅
 * - v0.2.2 모든 개선 사항(테마 px 제거, 캐릭터명, 토스트 위치, 2단계 삭제 1초 지연, #settings 뒤로 가기) 유지
 */
import { CONFIG } from './config.js?v=0.6.0-menu1';
import {
  getSettings,
  updateSettings,
  getStudentData,
  setStudentData,
  exportBackupDownload,
  importBackupObject,
  clearAllStudentData,
  getAudioStats
} from './storage.js?v=0.6.0-menu1';
import {
  applyTheme,
  applyFontSize,
  getActiveThemeId,
  getThemeInfo,
  listThemes
} from './theme.js?v=0.6.0-menu1';
import { checkAccess, verifyPassword, isAuthConfigured } from './auth.js?v=0.6.0-menu1';
import { renderGradesView, getOverallAvg } from './features/grades.js?v=0.6.0-menu1';
import { renderDictView } from './features/dict.js?v=0.6.0-menu1';
import { renderScheduleView, getNextMyEvent } from './features/schedule.js?v=0.6.0-menu1';
import { renderGuideView, setGuideTab } from './features/guide.js?v=0.6.0-menu1';
import { renderQuizView } from './features/quiz.js?v=0.6.0-menu1';
import { renderCardsView, addInterest } from './features/cards.js?v=0.6.0-menu1';
import { renderMajorsView } from './features/majors.js?v=0.6.0-menu1';
import { renderCutoffsView, setCutoffQuery } from './features/cutoffs.js?v=0.6.0-menu1';
import { renderInterviewView, isInterviewAudioBusy, isInterviewViewActive, leaveInterviewView } from './features/interview.js?v=0.6.0-menu1';
import { renderPeView, setPeTab } from './features/pe.js?v=0.6.0-menu1';
import { guidePdfFor, renderPdfGuide } from './guidebook.js?v=0.6.0-guide1';
import { installStudentPageEnhancements, guideIcon } from './character-menu.js?v=0.6.0-menu1';

let accessGranted = false;
let renderGeneration = 0;

const state = {
  route: 'home',
  exploreSub: 'overview',   // 'overview' | 'guide' | 'majors' | 'cutoffs' | 'pe'
  practiceSub: 'cards',   // 'quiz' | 'cards' | 'interview'
  conversion: null,
  judgeSettings: CONFIG.DEFAULT_JUDGE,
  termsData: null,
  scheduleData: null,
  quizData: null,
  subjectsData: null,
  admissionsIndex: null,
  interviewData: null,
  peData: null,
  peExamData: null,
  meta: null,
  deleteStep: 0
};

/* ---------------- 공통 유틸 ---------------- */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function calcDday(targetDateStr = CONFIG.CSAT_DATE) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = targetDateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const diff = Math.round((target - today) / (24 * 60 * 60 * 1000));
  if (diff === 0) return 'D-DAY';
  return diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
}

let toastTimer = null;
export function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

export async function loadJsonData(relPath) {
  const res = await fetch(`./data/${relPath}`, { cache: 'default' });
  if (!res.ok) throw new Error(`${relPath} 불러오기 실패`);
  return res.json();
}

export function detectInAppBrowser() {
  const ua = navigator.userAgent || '';
  return /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line|DaumApps/i.test(ua);
}

function getFeatureCtx() {
  return {
    escapeHtml,
    calcDday,
    showToast,
    conversion: state.conversion,
    judgeSettings: state.judgeSettings,
    termsData: state.termsData,
    scheduleData: state.scheduleData,
    quizData: state.quizData,
    subjectsData: state.subjectsData,
    admissionsIndex: state.admissionsIndex,
    interviewData: state.interviewData,
    peData: state.peData,
    peExamData: state.peExamData,
    onSaveInterest: addInterest,
    onGoCutoffs: () => {
      state.exploreSub = 'cutoffs';
      navigate('explore');
    }
  };
}

/* ---------------- 라우팅 ---------------- */

export function navigate(route, push = true) {
  if (!accessGranted) return;
  const valid = ['home', 'grades', 'explore', 'practice', 'dict', 'schedule', 'settings', 'guidebook'];
  const next = valid.includes(route) ? route : 'home';
  const resetScroll = state.route !== next;
  if (next !== 'practice' || state.practiceSub !== 'interview') leaveInterviewView();
  state.route = next;
  if (location.hash !== `#${state.route}`) {
    if (push) history.pushState({ route: state.route }, '', `#${state.route}`);
    else history.replaceState({ route: state.route }, '', `#${state.route}`);
  }
  updateTabHighlight();
  if (resetScroll) window.scrollTo({top:0,behavior:'auto'});
  return renderCurrentRoute();
}

function updateTabHighlight() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.dataset.route === state.route;
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
    if (state.route === 'dict' && btn.dataset.route === 'explore') {
      btn.dataset.activeParent = 'true';
      btn.setAttribute('aria-current', 'location');
    } else delete btn.dataset.activeParent;
  });
  document.querySelectorAll('.app-header-actions [data-nav]').forEach(btn => {
    if (btn.dataset.nav === state.route) btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  });
}

/* ---------------- 화면 렌더링 ---------------- */

async function renderCurrentRoute() {
  if (!accessGranted) return;
  const root = document.getElementById('view-root');
  if (!root) return;
  const generation = ++renderGeneration;

  switch (state.route) {
    case 'home':
      await renderHome(root, generation);
      break;
    case 'grades':
      renderGradesView(root, getFeatureCtx());
      break;
    case 'explore':
      await renderExplore(root);
      break;
    case 'practice':
      renderPractice(root);
      break;
    case 'dict':
      renderDictView(root, getFeatureCtx());
      break;
    case 'schedule':
      renderScheduleView(root, getFeatureCtx());
      root.insertAdjacentHTML('afterbegin', '<p class="gb-breadcrumb">홈 › 입시 일정</p>');
      break;
    case 'settings':
      await renderSettings(root, generation);
      break;
    case 'guidebook': {
      renderPdfGuide(root, getActiveThemeId());
      break;
    }
    default:
      await renderHome(root, generation);
  }
}

function tileHtml(icon,title,sub,target,small=false){
  return `<button type="button" class="b-menu-tile ${small?'b-menu-small':''} b-tile-${icon}" data-menu-target="${target}"><span class="b-menu-art">${guideIcon(icon)}</span><strong>${title}</strong>${sub?`<span class="b-menu-desc">${sub}</span>`:''}</button>`;
}
function goMenu(target) {
  const [route,sub,sub2] = target.split(':');
  if(route==='explore'){
    state.exploreSub=sub||'overview';
    if(sub==='pe') setPeTab(sub2||'univs');
    if(sub==='guide' && sub2) setGuideTab(sub2);
  }
  if(route==='practice') state.practiceSub=sub||'cards';
  return navigate(route);
}
function bindMenu(root) {
  root.querySelectorAll('[data-menu-target]').forEach(btn=>btn.addEventListener('click',()=>goMenu(btn.dataset.menuTarget)));
}
async function renderHome(root, generation) {
  const theme = await getThemeInfo(getActiveThemeId());
  if (state.route !== 'home' || generation !== renderGeneration) return;
  const dday = calcDday(CONFIG.CSAT_DATE);
  const next = getNextMyEvent(getStudentData('schedule'));
  const avg=getOverallAvg(getStudentData('grades'));
  const plans=getStudentData('plans');
  const count=Array.isArray(plans?.interests)?plans.interests.length:0;
  const summary=avg.value==null?'내신·모의고사 입력':`내신 평균 ${avg.value.toFixed(2)} · 5등급`;
  root.innerHTML=`
    <section class="b-home-hero" aria-label="수능 디데이"><div><span>2028학년도 수능 · 2027.11.18.</span><h2>${escapeHtml(dday)} <small>수능</small></h2><p>${escapeHtml(theme.greeting)}</p></div>
    <img src="${escapeHtml(theme.characterPath)}" alt="${escapeHtml(theme.characterName)} 캐릭터"></section>
    <h2 class="b-section-title">무엇을 할까?</h2>
    <div class="b-main-grid" aria-label="주요 메뉴">
      ${tileHtml('grades','내 성적',summary,'grades')}
      ${tileHtml('cutoffs','대학 탐색','수시 · 정시 · 대학별 입결','explore:overview')}
      ${tileHtml('cards','지원 계획',count?`관심 대학 ${count}곳 · 지원 카드`:'관심 대학 · 지원 카드','practice:cards')}
      ${tileHtml('schedule','입시 일정','수능 · 원서접수 · 내 일정','schedule')}
    </div>
    <h2 class="b-section-title">더 알아보기</h2>
    <div class="b-more-grid">
      ${tileHtml('pe','체대 입시','','explore:pe:univs',true)}
      ${tileHtml('interview','면접 연습','','practice:interview',true)}
      ${tileHtml('dict','입시 사전','','dict',true)}
      ${tileHtml('quiz','자가 진단','','practice:quiz',true)}
    </div>
    <section class="card b-today"><div class="card-head"><h3 class="card-title">오늘 할 일</h3><button class="chip-btn" data-menu-target="${next?'schedule':'grades'}" type="button">${next?'내 일정 확인':'성적 확인'} ›</button></div>
    <p>${next?escapeHtml(`${calcDday(next.date)} · ${next.univ || ''} ${next.type || ''} (${next.date})`):'최근 성적이나 관심 대학을 확인해 보세요.'}</p></section>
    <p class="character-privacy">개인 기록은 내 기기에 저장 · 입시 정보는 참고용</p>`;
  bindMenu(root);
}
async function renderExplore(root) {
  const tabs=[['overview','빠른 탐색'],['guide','전형 안내'],['cutoffs','입결 검색'],['majors','계열·전공'],['pe','체대 입시']];
  root.innerHTML=`
    <div class="chip-row b-explore-tabs" role="tablist" aria-label="대학 탐색 메뉴">${tabs.map(([key,label])=>`<button role="tab" aria-selected="${state.exploreSub===key}" class="chip-btn ${state.exploreSub===key?'active':''}" type="button" data-ex="${key}">${label}</button>`).join('')}</div>
    <div id="explore-body" class="list-stack"></div>`;
  root.querySelectorAll('[data-ex]').forEach(btn=>btn.addEventListener('click',()=>{state.exploreSub=btn.dataset.ex; if(state.exploreSub==='pe')setPeTab('univs'); renderExplore(root);}));
  const body=root.querySelector('#explore-body'),ctx=getFeatureCtx();
  if(state.exploreSub==='overview'){
    const plans=getStudentData('plans');
    const interests=Array.isArray(plans?.interests)?plans.interests:[];
    body.innerHTML=`<section class="b-explore-heading"><h2>대학 탐색</h2><p>2026 실제 입결과 2028 전형을 따로 확인해요.</p></section>
      <form id="quick-school-search" class="b-search" role="search"><label class="sr-only" for="quick-school-query">대학명 또는 학과</label><span aria-hidden="true">${guideIcon('search')}</span><input id="quick-school-query" placeholder="대학명 또는 학과 검색" autocomplete="off"><button class="btn btn-primary" type="submit">검색</button></form>
      <div class="b-round-row" aria-label="전형 안내 바로가기"><button data-menu-target="explore:guide:susi" class="btn" type="button">수시 안내</button><button data-menu-target="explore:guide:jeongsi" class="btn" type="button">정시 안내</button></div>
      <h2 class="b-section-title">빠른 탐색</h2><div class="b-main-grid b-explore-grid">
        ${tileHtml('guide','전형 안내','2028 전형','explore:guide:overview')}
        ${tileHtml('cutoffs','입결 검색','2026 실제 결과','explore:cutoffs')}
        ${tileHtml('pe','체대 입시','실기 · 배점','explore:pe:univs')}
        ${tileHtml('major','임용 안내','진로 참고','explore:pe:exam')}
      </div>
      <section class="card b-today"><div class="card-head"><h3 class="card-title">관심 대학</h3><button class="chip-btn" data-menu-target="practice:cards" type="button">지원 계획 ›</button></div><p>${interests.length?`저장한 관심 대학 ${interests.length}곳이 있어요.`:'입결을 찾아보고 관심 대학을 저장하세요.'}</p></section>`;
    bindMenu(body);
    body.querySelector('#quick-school-search').addEventListener('submit',e=>{e.preventDefault();setCutoffQuery(body.querySelector('#quick-school-query').value);goMenu('explore:cutoffs');});
  } else if(state.exploreSub==='guide')renderGuideView(body,ctx);
  else if(state.exploreSub==='majors')renderMajorsView(body,ctx);
  else if(state.exploreSub==='cutoffs')await renderCutoffsView(body,ctx);
  else renderPeView(body,ctx);
}
function renderPractice(root) {
  if (state.practiceSub === 'interview' && isInterviewViewActive(root.querySelector('#practice-body'))) return;
  if (state.practiceSub !== 'interview') leaveInterviewView();
  const tabsHtml = `
    <div class="chip-row" role="tablist" aria-label="지원 계획 메뉴">
      <button class="chip-btn ${state.practiceSub === 'quiz' ? 'active' : ''}" type="button" data-pr="quiz">자가 진단</button>
      <button class="chip-btn ${state.practiceSub === 'cards' ? 'active' : ''}" type="button" data-pr="cards">지원 계획</button>
      <button class="chip-btn ${state.practiceSub === 'interview' ? 'active' : ''}" type="button" data-pr="interview">면접 연습</button>
    </div>
  `;

  root.innerHTML = `${tabsHtml}<div id="practice-body" class="list-stack"></div>`;
  root.querySelectorAll('[data-pr]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.practiceSub === btn.dataset.pr) return;
      if (state.practiceSub === 'interview') leaveInterviewView();
      state.practiceSub = btn.dataset.pr;
      renderPractice(root);
    });
  });

  const body = root.querySelector('#practice-body');
  const ctx = getFeatureCtx();
  if (state.practiceSub === 'quiz') {
    renderQuizView(body, ctx);
  } else if (state.practiceSub === 'cards') {
    renderCardsView(body, ctx);
  } else {
    renderInterviewView(body, ctx);
  }
}

async function renderSettings(root, generation) {
  const settings = getSettings();
  const profile = getStudentData('profile');
  const themes = await listThemes();
  const audio = await getAudioStats();
  if (state.route !== 'settings' || generation !== renderGeneration) return;
  const metaText = state.meta
    ? `앱 버전 ${CONFIG.APP_VERSION} · 안내 정보 기준일 ${state.meta.updated}`
    : `앱 버전 ${CONFIG.APP_VERSION}`;

  root.innerHTML = `
    <section class="card">
      <div class="card-head">
        <h3 class="card-title">테마 (바꿔도 내 기록은 그대로예요)</h3>
        <span class="badge">${themes.length}종</span>
      </div>
      <div class="theme-grid" role="group" aria-label="테마 선택">
        ${themes
          .map(
            (t) => `
          <button
            class="theme-card"
            type="button"
            data-theme-id="${escapeHtml(t.id)}"
            aria-pressed="${settings.theme === t.id ? 'true' : 'false'}"
          >
            <img src="${escapeHtml(t.characterPath)}" alt="${escapeHtml(t.characterName)} 캐릭터" />
            <div>
              <strong>${escapeHtml(t.name)}</strong><br />
              <span class="theme-swatch" style="background:${escapeHtml(t['--primary'])}"></span>
            </div>
          </button>`
          )
          .join('')}
      </div>
    </section>

    <section class="card">
      <h3 class="card-title">화면 · 프로필</h3>
      <div class="field">
        <label for="font-size-select">글자 크기</label>
        <select id="font-size-select">
          <option value="small" ${settings.fontSize === 'small' ? 'selected' : ''}>조금 작게</option>
          <option value="normal" ${settings.fontSize === 'normal' ? 'selected' : ''}>보통 (기본)</option>
          <option value="large" ${settings.fontSize === 'large' ? 'selected' : ''}>크게</option>
        </select>
      </div>
      <label style="display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer;">
        <input id="toggle-click-sound" type="checkbox" ${settings.clickSound !== false ? 'checked' : ''} style="width:20px;height:20px;" />
        <span><strong>버튼 클릭음</strong><br /><small class="muted">버튼을 누를 때 짧은 소리 (녹음 중에는 자동 무음)</small></span>
      </label>
      <label style="display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer;">
        <input id="toggle-pe" type="checkbox" ${profile.isPe ? 'checked' : ''} style="width:20px;height:20px;" />
        <span><strong>체대 준비 모드</strong> (끄면 실기 탭을 숨겨요)</span>
      </label>
    </section>

    <section class="card">
      <h3 class="card-title">내 기록 백업 / 복원</h3>
      <p class="muted">이 파일에는 내 성적이 들어 있어요. 다른 사람에게 보내지 마세요.</p>
      <p class="muted" style="font-size:0.86rem;"><strong>녹음은 새 폰으로 옮겨지지 않아요.</strong></p>
      <div class="btn-row">
        <button id="btn-export" class="btn btn-primary" type="button">백업 내보내기</button>
        <button id="btn-import-trigger" class="btn" type="button">백업 가져오기</button>
      </div>
      <input id="import-file-input" class="hidden" type="file" accept="application/json,.json" />
      <div class="divider-note">
        면접 녹음 보관함: ${audio.count}개 · ${(audio.bytes / 1024).toFixed(1)}KB (이 폰에만 저장)
      </div>
    </section>

    <section class="card">
      <h3 class="card-title">내 기록 모두 지우기</h3>
      <p class="muted">지우기 전에 백업을 먼저 저장해 두는 걸 권해요. 이 폰의 면접 녹음까지 함께 지워져요.</p>
      <button id="btn-delete-all" class="btn" type="button">내 기록 모두 지우기 (2단계 확인)</button>
    </section>

    <section class="card">
      <h3 class="card-title">버전 · 안내</h3>
      <p class="muted">${escapeHtml(metaText)}</p>
      <p class="muted">앱 비밀번호는 열기 장치일 뿐이에요. 내 기록을 지키는 건 휴대폰 잠금이에요.</p>
      <p class="muted">학교 와이파이에서 열리지 않으면 LTE나 집 와이파이로 한 번 열어 주세요.</p>
    </section>
  `;

  root.querySelectorAll('[data-theme-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextTheme = btn.dataset.themeId;
      await applyTheme(nextTheme, true);
      syncAuthCoverTheme(nextTheme);
      showToast('테마를 바꿨어요. 내 기록은 그대로예요.');
      if (state.route === 'settings' && generation === renderGeneration) await renderCurrentRoute();
    });
  });

  root.querySelector('#font-size-select').addEventListener('change', (e) => {
    applyFontSize(e.target.value, true);
    showToast('글자 크기를 바꿨어요.');
  });

  root.querySelector('#toggle-click-sound').addEventListener('change', (e) => {
    updateSettings({ clickSound: e.target.checked });
    if (e.target.checked) playButtonClick();
    showToast(e.target.checked ? '버튼 클릭음을 켰어요.' : '버튼 클릭음을 껐어요.');
  });

  root.querySelector('#toggle-pe').addEventListener('change', (e) => {
    const cur = getStudentData('profile');
    setStudentData('profile', { ...cur, isPe: e.target.checked });
    showToast(e.target.checked ? '체대 준비 모드를 켰어요.' : '체대 준비 모드를 껐어요.');
  });

  root.querySelector('#btn-export').addEventListener('click', () => {
    exportBackupDownload();
    showToast('백업 파일을 저장했어요. 다른 사람에게 보내지 마세요.');
  });

  const fileInput = root.querySelector('#import-file-input');
  root.querySelector('#btn-import-trigger').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const restored = importBackupObject(json);
      if (restored.settings?.theme) await applyTheme(restored.settings.theme, false);
      if (restored.settings?.fontSize) applyFontSize(restored.settings.fontSize, false);
      showToast('백업과 테마를 복원했어요.');
      if (state.route === 'settings' && generation === renderGeneration) await renderCurrentRoute();
    } catch (err) {
      showToast(err.message || '백업 파일을 읽지 못했어요.');
    } finally {
      fileInput.value = '';
    }
  });

  root.querySelector('#btn-delete-all').addEventListener('click', () => openDeleteModal());
}


/* ---------------- v0.4.2 테마별 풀스크린 비밀번호 표지 ---------------- */

const AUTH_DECOR_SVG = {
  track: '',
  blue: `<svg viewBox="0 0 360 360" width="100%" height="50%" preserveAspectRatio="xMidYMin slice" style="opacity:0.18"><circle cx="180" cy="140" r="110" fill="none" stroke="#FFFFFF" stroke-width="1.5"/><circle cx="180" cy="140" r="76" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-dasharray="6 6"/><line x1="180" y1="12" x2="180" y2="268" stroke="#FFFFFF" stroke-width="1"/><line x1="52" y1="140" x2="308" y2="140" stroke="#FFFFFF" stroke-width="1"/></svg>`,
  night: `<svg viewBox="0 0 360 640" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="opacity:0.35"><ellipse cx="180" cy="190" rx="150" ry="62" fill="none" stroke="#5EEAD4" stroke-width="1" stroke-dasharray="4 6"/><circle cx="62" cy="96" r="2" fill="#FDE68A"/><circle cx="304" cy="130" r="2.5" fill="#5EEAD4"/><circle cx="88" cy="280" r="1.8" fill="#FFFFFF"/><circle cx="288" cy="340" r="2" fill="#FDE68A"/><circle cx="52" cy="480" r="2" fill="#5EEAD4"/><circle cx="312" cy="520" r="1.8" fill="#FFFFFF"/></svg>`,
  soft: `<svg viewBox="0 0 360 280" width="100%" height="260" preserveAspectRatio="none" style="position:absolute;top:0;left:0;"><path d="M0,0 L360,0 L360,196 Q270,248 180,210 Q90,172 0,224 Z" fill="#FFE4D6"/></svg>`
};

const AUTH_CHAR_MAP = {
  track: './assets/characters/stopi.svg',
  blue: './assets/characters/nachimi.svg',
  night: './assets/characters/byeori.svg',
  soft: './assets/characters/eongi.svg',
  'char-a': './assets/characters/nachimi-sticker.svg',
  'char-b': './assets/characters/nachimi-sticker.svg',
  'char-c': './assets/characters/nachimi-sticker.svg',
  'char-d': './assets/characters/nachimi-sticker.svg'
};

function syncAuthCoverTheme(themeId) {
  const safeId = AUTH_CHAR_MAP[themeId] ? themeId : 'char-d';
  const mascot = document.getElementById('auth-mascot');
  const decor = document.getElementById('auth-decor');
  const submitBtn = document.getElementById('auth-submit');
  if (mascot) mascot.setAttribute('src', AUTH_CHAR_MAP[safeId]);
  if (decor) decor.innerHTML = AUTH_DECOR_SVG[safeId] || '';
  if (submitBtn) submitBtn.textContent = safeId === 'night' ? '시작하기' : '입장하기';
}

function syncPinBoxes(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 6);
  const boxes = document.querySelectorAll('#pin-boxes .pin-box');
  boxes.forEach((box, idx) => {
    box.textContent = idx < digits.length ? '•' : '';
    box.classList.toggle('is-active', idx === Math.min(digits.length, 5));
  });
}

async function enterApp(inputEl) {
  accessGranted = true;
  const initialHash = (location.hash || '#home').replace('#', '');
  try {
    await navigate(initialHash, false);
  } catch {
    document.getElementById('view-root').textContent = '화면을 불러오지 못했어요. 다시 시도해 주세요.';
  }
  unlockScreen(inputEl);
  maybeShowOnboarding();
}

function unlockScreen(inputEl) {
  if (inputEl && typeof inputEl.blur === 'function') inputEl.blur();
  document.body.classList.remove('auth-locked');
  document.getElementById('auth-overlay').classList.add('hidden');
  window.scrollTo(0, 0);
  setTimeout(() => window.scrollTo(0, 0), 150);
}

/* ---------------- 오버레이 제어 ---------------- */

let deleteEnableTimer = null;

function openDeleteModal() {
  clearTimeout(deleteEnableTimer);
  state.deleteStep = 1;
  const overlay = document.getElementById('delete-overlay');
  const title = document.getElementById('delete-title');
  const body = document.getElementById('delete-body');
  const cancelBtn = document.getElementById('delete-cancel-btn');
  const nextBtn = document.getElementById('delete-confirm-btn');
  title.textContent = '1단계 확인: 정말 모두 지울까요?';
  body.textContent = '내신·모의고사·실기·6장 판·일정·면접 기록과 녹음이 모두 사라져요. 먼저 백업을 저장해 두는 걸 권해요.';
  nextBtn.disabled = false;
  nextBtn.textContent = '다음 확인으로';
  overlay.classList.remove('hidden');
  cancelBtn.focus();
}

/* ---------------- 공통 버튼 키감 · 짧은 클릭음 ---------------- */

// 별도 음원 다운로드 없이 38ms 길이의 작은 클릭 소리만 생성합니다.
// 입력란·비밀번호 숫자·녹음 중·녹음 시작 버튼에는 소리를 내지 않아요.
let clickContext = null;
let clickBuffer = null;
let lastClickAt = -Infinity;
const PRESS_TARGET = 'button, summary, [role="button"]';

function canClickSound() {
  return getSettings().clickSound !== false &&
    !isInterviewAudioBusy() &&
    !Array.from(document.querySelectorAll('audio')).some((audio) => !audio.paused && !audio.ended);
}

function playButtonClick() {
  if (!canClickSound()) return;
  const now = performance.now();
  if (now - lastClickAt < 45) return;
  lastClickAt = now;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!clickContext || clickContext.state === 'closed') {
      clickContext = new AudioCtx();
      clickBuffer = null;
    }
    const ctx = clickContext;
    if (!clickBuffer) {
      const count = Math.round(ctx.sampleRate * 0.038);
      clickBuffer = ctx.createBuffer(1, count, ctx.sampleRate);
      const samples = clickBuffer.getChannelData(0);
      let previous = 0;
      for (let i = 0; i < count; i++) {
        const t = i / ctx.sampleRate;
        const noise = Math.random() * 2 - 1;
        const high = noise - previous;
        previous = noise;
        const envelope = Math.min(1, t / 0.001) * Math.exp(-t / 0.006);
        samples[i] = 0.32 * high * envelope;
      }
    }
    const emit = () => {
      if (ctx.state !== 'running' || performance.now() - now > 200 || !canClickSound()) return;
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = clickBuffer;
      gain.gain.value = 0.16;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.start();
    };
    if (ctx.state === 'running') emit();
    else ctx.resume().then(emit).catch(() => {});
  } catch { /* 브라우저 무음/오디오 미지원 상황에서도 버튼 기능은 정상 */ }
}

function setupButtonFeedback() {
  const pressed = new Map();
  const targetOf = (event) => {
    const target = event.target?.closest?.(PRESS_TARGET);
    return target && !target.matches(':disabled, [aria-disabled="true"]') ? target : null;
  };
  const release = (event) => {
    const target = pressed.get(event.pointerId);
    pressed.delete(event.pointerId);
    if (target && !Array.from(pressed.values()).includes(target)) target.classList.remove('is-key-pressed');
  };
  document.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const target = targetOf(event);
    if (!target) return;
    pressed.set(event.pointerId, target);
    target.classList.add('is-key-pressed');
  }, { capture: true, passive: true });
  document.addEventListener('pointerup', release, true);
  document.addEventListener('pointercancel', release, true);
  window.addEventListener('blur', () => {
    pressed.forEach((target) => target.classList.remove('is-key-pressed'));
    pressed.clear();
  });
  document.addEventListener('click', (event) => {
    if (!event.isTrusted) return; // .click()로 실행되는 내부 동작에 중복음 방지
    const target = targetOf(event);
    if (!target || target.id === 'btn-rec-toggle') return;
    playButtonClick();
  }, true);
}

function setupStaticBindings() {
  setupButtonFeedback();
  const topBtn=document.getElementById('back-to-top');
  const onScroll=()=>{if(topBtn)topBtn.classList.toggle('hidden',window.scrollY<520);};
  window.addEventListener('scroll',onScroll,{passive:true});
  topBtn?.addEventListener('click',()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  onScroll();
  installStudentPageEnhancements(document.getElementById('view-root'), () => state);
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      if (!accessGranted) return;
      if (el.dataset.nav==='guidebook') {
        // Native full-screen viewer triggered synchronously by the user's touch.
        // Keep the app route and a visible fallback link if a popup is blocked.
        const guide=guidePdfFor(getActiveThemeId());
        try { window.open(guide.url, '_blank', 'noopener,noreferrer'); } catch {}
        navigate('guidebook');
        return;
      }
      if(el.dataset.nav==='explore')state.exploreSub='overview';
      if(el.dataset.nav==='practice' && state.route!=='practice') state.practiceSub='cards';
      navigate(el.dataset.nav);
    });
  });

  if (detectInAppBrowser()) {
    const banner = document.getElementById('inapp-banner');
    banner.classList.remove('hidden');
    document.getElementById('btn-open-external').addEventListener('click', () => {
      const url = location.href;
      if (/android/i.test(navigator.userAgent)) {
        location.href = `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;end`;
      } else {
        showToast('오른쪽 아래 메뉴에서 Safari로 열기를 눌러 주세요.');
      }
    });
  }

  document.getElementById('onboarding-input-btn').addEventListener('click', () => {
    updateSettings({ onboardingDone: true });
    document.getElementById('onboarding-overlay').classList.add('hidden');
    navigate('grades');
  });
  document.getElementById('onboarding-browse-btn').addEventListener('click', () => {
    updateSettings({ onboardingDone: true });
    document.getElementById('onboarding-overlay').classList.add('hidden');
    navigate('home');
  });

  document.getElementById('delete-cancel-btn').addEventListener('click', () => {
    clearTimeout(deleteEnableTimer);
    state.deleteStep = 0;
    document.getElementById('delete-confirm-btn').disabled = false;
    document.getElementById('delete-overlay').classList.add('hidden');
  });
  document.getElementById('delete-confirm-btn').addEventListener('click', async () => {
    const confirmBtn = document.getElementById('delete-confirm-btn');
    if (state.deleteStep === 1) {
      state.deleteStep = 2;
      document.getElementById('delete-title').textContent = '2단계 최종 확인';
      document.getElementById('delete-body').textContent = '되돌릴 수 없어요. 이 기기의 모든 학생 기록과 녹음을 지금 바로 지울까요?';
      confirmBtn.disabled = true;
      confirmBtn.textContent = '잠시만요...';
      document.getElementById('delete-cancel-btn').focus();
      clearTimeout(deleteEnableTimer);
      deleteEnableTimer = setTimeout(() => {
        if (state.deleteStep === 2) {
          confirmBtn.disabled = false;
          confirmBtn.textContent = '지금 모두 지우기';
        }
      }, 1000);
      return;
    }
    clearTimeout(deleteEnableTimer);
    await clearAllStudentData();
    state.deleteStep = 0;
    document.getElementById('delete-overlay').classList.add('hidden');
    showToast('모든 기록과 녹음을 지웠어요.');
    if (state.route === 'settings') renderCurrentRoute();
  });

  const authInput = document.getElementById('auth-input');
  const pinBoxesWrap = document.getElementById('pin-boxes');
  if (pinBoxesWrap && authInput) {
    pinBoxesWrap.addEventListener('click', () => authInput.focus());
  }
  if (authInput) {
    authInput.addEventListener('input', () => {
      authInput.value = authInput.value.replace(/\D/g, '').slice(0, 6);
      syncPinBoxes(authInput.value);
    });
    authInput.addEventListener('focus', () => syncPinBoxes(authInput.value));
  }

  document.getElementById('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('auth-input');
    const msg = document.getElementById('auth-msg');
    const submitBtn = document.getElementById('auth-submit');
    const cleanPw = String(input.value || '').replace(/\D/g, '').slice(0, 6);
    input.value = cleanPw;
    syncPinBoxes(cleanPw);

    submitBtn.disabled = true;
    msg.textContent = '확인 중이에요...';
    const res = await verifyPassword(cleanPw);
    submitBtn.disabled = false;
    if (res.ok) {
      input.value = '';
      syncPinBoxes('');
      await enterApp(input);
    } else {
      msg.textContent = res.message;
    }
  });
}

function maybeShowOnboarding() {
  const settings = getSettings();
  if (!settings.onboardingDone) {
    document.getElementById('onboarding-overlay').classList.remove('hidden');
  }
}

/* ---------------- 부트스트랩 ---------------- */

async function init() {
  const settings = getSettings();
  applyFontSize(settings.fontSize, false);
  await applyTheme(settings.theme, false);

  try {
    const [conv, jset, terms, schedule, quiz, subjects, admIndex, interview, pe, peExam, meta] = await Promise.all([
      loadJsonData('conversion.json'),
      loadJsonData('settings.json'),
      loadJsonData('terms.json'),
      loadJsonData('schedule.json'),
      loadJsonData('quiz.json'),
      loadJsonData('subjects.json'),
      loadJsonData('admissions/index.json'),
      loadJsonData('interview.json'),
      loadJsonData('pe.json'),
      loadJsonData('pe_exam.json'),
      loadJsonData('meta.json')
    ]);
    state.conversion = conv;
    state.judgeSettings = jset;
    state.termsData = terms;
    state.scheduleData = schedule;
    state.quizData = quiz;
    state.subjectsData = subjects;
    state.admissionsIndex = admIndex;
    state.interviewData = interview;
    state.peData = pe;
    state.peExamData = peExam;
    state.meta = meta;
  } catch {
    // 오프라인/초기 로드 실패 시 기본값 유지
  }

  setupStaticBindings();

  const onRouteChange = () => {
    const nextRoute = (location.hash || '#home').replace('#', '');
    navigate(nextRoute, false);
  };
  window.addEventListener('hashchange', onRouteChange);
  window.addEventListener('popstate', onRouteChange);

  syncAuthCoverTheme(getActiveThemeId());
  syncPinBoxes('');

  const access = await checkAccess();
  if (!access.allowed && isAuthConfigured()) {
    const overlay = document.getElementById('auth-overlay');
    const msg = document.getElementById('auth-msg');
    if (access.reason === 'version_changed') {
      msg.textContent = '비밀번호가 바뀌었어요. 새 비밀번호를 입력해 주세요.';
    } else if (access.reason === 'offline_no_session') {
      msg.textContent = '앱을 새로 열 때는 인터넷 연결 후 비밀번호를 입력해 주세요.';
    } else {
      msg.textContent = '6자리 숫자 비밀번호를 입력해 주세요.';
    }
    document.body.classList.add('auth-locked');
    overlay.classList.remove('hidden');
    document.getElementById('auth-input').disabled = false;
    document.getElementById('auth-submit').disabled = false;
  } else {
    await enterApp();
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js?v=0.6.0-guide1').catch(() => {});
  }
}

init();
