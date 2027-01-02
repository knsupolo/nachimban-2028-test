/**
 * 2028 내 입시 나침반 — 지원 계획
 * 관심 대학, 기존 수시 6장, 학생이 직접 기록하는 정시 가·나·다군 후보.
 * 과거 입결은 출처/연도 표시용으로 원본 레코드를 유지하며 합격 가능성을 계산하지 않는다.
 */
import { getStudentData, setStudentData } from '../storage.js?v=0.6.0-menu1';
import { getOverallAvg } from './grades.js?v=0.6.0-guide4';

export const MAX_CARDS = 6;
export const PLAN_STATUSES = Object.freeze(['관심', '요강 확인', '상담 예정']);
export const REGULAR_GROUPS = Object.freeze(['가', '나', '다']);

export function planStatus(card) {
  return PLAN_STATUSES.includes(card?.planStatus) ? card.planStatus : PLAN_STATUSES[0];
}

// Keep compatibility for importers, but no score-based verdict is computed.
export function judgeTrackCard(trackCard) {
  return { label: planStatus(trackCard), cut9: trackCard?.p70 ?? trackCard?.p50 ?? null };
}

function readPlans() {
  const p = getStudentData('plans');
  return {
    ...(p && !Array.isArray(p) && typeof p === 'object' ? p : {}),
    interests: Array.isArray(p?.interests) ? p.interests : [],
    regular: Array.isArray(p?.regular) ? p.regular : []
  };
}

function readBoards() {
  const b = getStudentData('boards');
  return Array.isArray(b) ? b : [];
}
function idOf(value) { return String(value?.id ?? ''); }
function candidateId(candidate) {
  if (idOf(candidate)) return idOf(candidate);
  return ['univ', 'name', 'unit', 'track', 'year'].map(k => String(candidate?.[k] ?? '').trim()).join('|');
}
function normalizeCandidate(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate) ||
      typeof candidate.univ !== 'string' || !candidate.univ.trim()) return null;
  return {...candidate, id: candidateId(candidate), planStatus: planStatus(candidate)};
}
export function addInterest(candidate) {
  const item = normalizeCandidate(candidate);
  if (!item) return false;
  const p = readPlans();
  if (p.interests.some(c => candidateId(c) === item.id)) return false;
  setStudentData('plans', {...p, interests: [...p.interests, item]});
  return true;
}
export function addBoardCandidate(candidate) {
  const item = normalizeCandidate(candidate);
  if (!item || item.round === '정시') return false;
  const b = readBoards();
  if (b.length >= MAX_CARDS || b.some(c => candidateId(c) === item.id)) return false;
  setStudentData('boards', [...b, item]);
  return true;
}
export function addRegularCandidate(group, univ, unit, memo = '') {
  if (!REGULAR_GROUPS.includes(group) || typeof univ !== 'string' || !univ.trim()) return false;
  const p = readPlans();
  const data = { group, univ: univ.trim(), unit: String(unit ?? '').trim(), memo: String(memo ?? '').trim() };
  if (p.regular.some(c => c?.group === data.group && c.univ === data.univ && c.unit === data.unit)) return false;
  const id = 'regular-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  setStudentData('plans', {...p, regular: [...p.regular, {id, ...data, planStatus:'관심'}]});
  return true;
}
function updateStatus(kind, index, status, expected) {
  if (!PLAN_STATUSES.includes(status)) return;
  if (kind === 'boards') {
    const boards = readBoards();
    if (boards[index] && typeof boards[index] === 'object' && candidateId(boards[index]) === candidateId(expected)) {
      boards[index] = {...boards[index], planStatus:status};
      setStudentData('boards', boards);
      return true;
    }
  } else if (kind === 'interests' || kind === 'regular') {
    const p = readPlans(), list = p[kind];
    if (list[index] && typeof list[index] === 'object' && candidateId(list[index]) === candidateId(expected)) {
      list[index] = {...list[index], planStatus:status};
      setStudentData('plans', {...p, [kind]:list});
      return true;
    }
  }
}
export function buildBoardSummaryText(cards, myAvg, includeGrade, _oldJudge, _oldConversion, todayStr, plans = {}) {
  const lines = ['[2028 내 입시 나침반 · 지원 계획]'];
  lines.push(includeGrade && Number.isFinite(myAvg) ? `내신 평균(5등급): ${myAvg.toFixed(2)}` : '(내 등급 숫자는 제외했어요)');
  const line = (c, i) => `${i+1}. ${c?.univ || ''} · ${c?.name || c?.unit || ''} [${planStatus(c)}]`;
  lines.push('\n수시 6장', ...(cards || []).map(line));
  if (Array.isArray(plans.interests) && plans.interests.length) lines.push('\n관심 대학', ...plans.interests.map(line));
  if (Array.isArray(plans.regular) && plans.regular.length) {
    lines.push('\n정시 가·나·다군 후보', ...plans.regular.map((c,i) => `${i+1}. ${c?.group || ''}군 · ${c?.univ || ''} · ${c?.unit || ''} [${planStatus(c)}]`));
  }
  lines.push(`\n지원 검토 메모 · 실제 접수 및 합격 예측 아님 · 기준일 ${todayStr || new Date().toISOString().slice(0,10)}`);
  return lines.join('\n');
}

let searchTxt = '', regionFilter = 'all', includeMyGrade = false;
export function renderCardsView(root, ctx) {
  const { escapeHtml: esc, showToast, admissionsIndex } = ctx;
  const safe = v => esc(String(v ?? ''));
  const boards = readBoards(); // Never silently truncate old backups.
  const p = readPlans();
  const overall = getOverallAvg(getStudentData('grades'));
  const featured = Array.isArray(admissionsIndex?.featuredTracks) ? admissionsIndex.featuredTracks : [];
  const regions = Array.isArray(admissionsIndex?.regions) ? admissionsIndex.regions : [];
  const query = searchTxt.trim().toLowerCase();
  const catalog = featured.filter(t => t && (regionFilter === 'all' || t.region === regionFilter) &&
    (!query || `${t.univ ?? ''} ${t.name ?? ''} ${t.track ?? ''} ${t.unit ?? ''}`.toLowerCase().includes(query)));
  const summary = buildBoardSummaryText(boards, overall?.value, includeMyGrade, null, null, null, p);
  const status = (c, kind, i) => `<label class="field"><span>나의 준비 상태</span><select data-plan-kind="${kind}" data-plan-index="${i}" aria-label="준비 상태">${PLAN_STATUSES.map(s=>`<option value="${s}" ${planStatus(c)===s?'selected':''}>${s}</option>`).join('')}</select></label>`;
  const saved = (list, c) => list.some(x => candidateId(x)===candidateId(c));
  const info = c => {
    // Historical cut fields remain stored, but are deliberately not displayed as an admission estimate.
    const source = c?.source || '';
    let url = '';
    try { const parsed = new URL(c?.sourceUrl || c?.url || ''); if (['http:', 'https:'].includes(parsed.protocol)) url = parsed.href; } catch {}
    const year = c?.year || '';
    return `<div class="muted" style="font-size:.86rem;">${safe(c?.name || c?.unit || '')}${c?.name && c?.unit ? ' · '+safe(c.unit):''}</div>${year||source||url?`<div class="muted" style="font-size:.82rem;">${year?safe(year)+'학년도 자료 · ':''}${safe(source)}${source?' · ':''}최신 모집요강 확인 필요${url?' · <a target="_blank" rel="noopener noreferrer" href="'+safe(url)+'">출처 열기</a>':''}</div>`:''}`;
  };
  const row = (c, kind, i) => `<div class="row-item" style="flex-direction:column;align-items:stretch">
    <div><strong>${kind==='boards'?(i+1)+'. ':''}${safe(c?.univ || '대학명 미입력')}</strong> <span class="muted">${safe(c?.track)}</span></div>
    ${info(c)}${status(c,kind,i)}
    <div class="btn-row">
      ${kind==='interests' && c?.round!=='정시'?'<button type="button" class="btn" data-to-board="'+i+'" '+(boards.length>=MAX_CARDS || saved(boards,c)?'disabled':'')+'>수시 6장에 담기</button>':''}
      <button type="button" class="btn" data-remove-kind="${kind}" data-remove-index="${i}">${kind==='boards'?'판에서 빼기':'목록에서 빼기'}</button>
    </div></div>`;
  root.innerHTML = `
    <div class="notice-bar">지원 계획은 개인 메모용이에요. 과거 입결을 내신과 자동 비교하거나 합격 가능성을 예측하지 않아요. 실제 지원 전 대학별 최신 모집요강을 확인하세요.</div>
    <section class="card">
      <div class="card-head"><h3 class="card-title">관심 대학 (${p.interests.length})</h3><span class="badge">탐색에서 저장</span></div>
      <p class="muted">입결 탐색이나 아래 대학·전형 목록에서 관심 대학을 모아 보고, 준비 상태를 직접 정리하세요.</p>
      <div class="list-stack">${p.interests.length?p.interests.map((c,i)=>row(c,'interests',i)).join(''):'<p class="muted">아직 담은 관심 대학이 없어요.</p>'}</div>
    </section>
    <section class="card">
      <div class="card-head"><h3 class="card-title">내 수시 6장 판 (${boards.length}/${MAX_CARDS})</h3><span class="badge">지원 후보</span></div>
      <p class="muted">기존에 담은 카드는 그대로 유지됩니다. 최대 6장까지 검토할 수 있으며 실제 지원 횟수의 예외는 최신 공고에서 확인하세요.</p>
      ${boards.length>MAX_CARDS?'<p class="muted">이전 기록에 6장을 넘는 후보가 있어 모두 표시했어요. 새 후보를 추가하기 전 목록을 정리하세요.</p>':''}
      <div class="list-stack">${boards.length?boards.map((c,i)=>row(c,'boards',i)).join(''):'<p class="muted">관심 대학이나 아래 목록에서 후보를 담아 보세요.</p>'}</div>
    </section>
    <section class="card">
      <div class="card-head"><h3 class="card-title">정시 가·나·다군 계획</h3><span class="badge">선택 입력</span></div>
      <p class="muted">공식 모집군과 모집단위를 직접 확인하고 후보를 기록하세요. 한 군의 여러 후보는 비교 메모이며 실제 원서접수는 아니에요.</p>
      <form id="regular-form" class="sub-form">
        <div class="form-2col"><label class="field"><span>모집군</span><select id="regular-group">${REGULAR_GROUPS.map(g=>`<option value="${g}">${g}군</option>`).join('')}</select></label>
        <label class="field"><span>대학명</span><input id="regular-univ" type="text" required maxlength="100" placeholder="대학명 직접 입력"/></label></div>
        <label class="field"><span>모집단위 (선택)</span><input id="regular-unit" type="text" maxlength="120" placeholder="학과·전공"/></label>
        <label class="field"><span>메모 (선택)</span><input id="regular-memo" type="text" maxlength="300" placeholder="최신 요강 확인 등"/></label>
        <button type="submit" class="btn btn-primary">정시 후보 추가</button>
      </form>
      ${REGULAR_GROUPS.map(g=>`<div class="divider-note"><strong>${g}군</strong><div class="list-stack">${p.regular.map((c,i)=>({c,i})).filter(({c})=>c?.group===g).map(({c,i})=>`<div class="row-item" style="flex-direction:column;align-items:stretch"><strong>${safe(c.univ)}</strong><span class="muted">${safe(c.unit)}</span>${c.memo?`<span>${safe(c.memo)}</span>`:''}${status(c,'regular',i)}<button type="button" class="btn" data-remove-kind="regular" data-remove-index="${i}">목록에서 빼기</button></div>`).join('') || '<p class="muted">후보 없음</p>'}</div></div>`).join('')}
      ${p.regular.some(c=>!REGULAR_GROUPS.includes(c?.group))?'<p class="muted">기존 기록 중 모집군을 확인할 수 없는 항목이 있어 삭제하지 않고 저장해 두었습니다.</p>':''}
    </section>
    <section class="card">
      <h3 class="card-title">대학·전형 후보 찾기</h3>
      <p class="muted">기존 자료로 검색할 수 있어요. 표시된 과거 자료는 2028학년도 확정 모집 정보가 아닐 수 있습니다.</p>
      <div class="form-2col"><label class="field"><span>대학·전형 검색</span><input id="card-search" type="text" value="${safe(searchTxt)}" placeholder="예: 대학명, 교과"/></label>
      <label class="field"><span>권역</span><select id="card-region"><option value="all" ${regionFilter==='all'?'selected':''}>전체</option>${regions.map(r=>`<option value="${safe(r.id)}" ${regionFilter===r.id?'selected':''}>${safe(r.name)}</option>`).join('')}</select></label></div>
      <div class="list-stack" id="card-catalog">${catalog.map((c,i)=>`<div class="row-item" style="flex-direction:column;align-items:stretch"><div><strong>${safe(c.univ)}</strong> <span class="muted">${safe(c.regionName)} · ${safe(c.track)}</span></div>${info(c)}<div class="btn-row">
        <button type="button" class="btn" data-interest="${i}" ${saved(p.interests,c)?'disabled':''}>${saved(p.interests,c)?'관심에 저장됨':'관심 대학 저장'}</button>
        <button type="button" class="btn btn-primary" data-add-card="${i}" ${boards.length>=MAX_CARDS||saved(boards,c)?'disabled':''}>${saved(boards,c)?'담겨 있음':'수시 6장에 담기'}</button>
      </div></div>`).join('')||'<p class="muted">검색 결과가 없어요.</p>'}</div>
    </section>
    <section class="card">
      <h3 class="card-title">상담용 요약</h3>
      <label style="display:flex;align-items:center;gap:8px;min-height:44px"><input id="toggle-inc-grade" type="checkbox" ${includeMyGrade?'checked':''} style="width:18px;height:18px"/><span>내신 평균 포함 (선택)</span></label>
      <pre class="summary-pre">${safe(summary)}</pre>
      <button type="button" id="btn-copy-summary" class="btn btn-primary">결과 요약 복사</button>
    </section>`;
  const el = sel => root.querySelector(sel);
  const bind = (sel, event, cb) => el(sel)?.addEventListener(event,cb);
  const rerender = message => { if(message)showToast(message); renderCardsView(root,ctx); };
  bind('#card-search','input',e=>{
    searchTxt=e.target.value; rerender(); const inp=el('#card-search'); inp?.focus(); inp?.setSelectionRange(searchTxt.length,searchTxt.length);
  });
  bind('#card-region','change',e=>{regionFilter=e.target.value;rerender();});
  bind('#regular-form','submit',e=>{
    e.preventDefault();
    const ok=addRegularCandidate(el('#regular-group').value,el('#regular-univ').value,el('#regular-unit').value,el('#regular-memo').value);
    if(ok)rerender('정시 후보를 추가했어요.');else showToast('대학명을 입력하거나 이미 추가된 후보인지 확인하세요.');
  });
  root.querySelectorAll('[data-plan-kind]').forEach(btn=>btn.addEventListener('change',e=>{
    const kind=btn.dataset.planKind,i=Number(btn.dataset.planIndex);
    const ok=updateStatus(kind,i,e.target.value,(kind==='boards'?boards:p[kind])?.[i]);
    rerender(ok?'준비 상태를 저장했어요.':'목록이 바뀌었어요. 다시 선택해 주세요.');
  }));
  root.querySelectorAll('[data-interest]').forEach(btn=>btn.addEventListener('click',()=>{
    if(addInterest(catalog[Number(btn.dataset.interest)]))rerender('관심 대학에 저장했어요.');else showToast('이미 저장했거나 후보를 찾을 수 없어요.');
  }));
  const add = c=>{if(addBoardCandidate(c))rerender('수시 6장 판에 담았어요.');else showToast('최대 6장까지 담을 수 있어요. 이미 담은 후보인지 확인하세요.');};
  root.querySelectorAll('[data-add-card]').forEach(btn=>btn.addEventListener('click',()=>add(catalog[Number(btn.dataset.addCard)])));
  root.querySelectorAll('[data-to-board]').forEach(btn=>btn.addEventListener('click',()=>add(p.interests[Number(btn.dataset.toBoard)])));
  root.querySelectorAll('[data-remove-kind]').forEach(btn=>btn.addEventListener('click',()=>{
    const kind=btn.dataset.removeKind,i=Number(btn.dataset.removeIndex);
    if(kind==='boards'){const list=readBoards();if(!list[i]||candidateId(list[i])!==candidateId(boards[i]))return rerender('목록이 바뀌었어요. 다시 선택해 주세요.');setStudentData('boards',list.filter((_,idx)=>idx!==i));}
    else if(kind==='regular'||kind==='interests'){const plan=readPlans();if(!plan[kind][i]||candidateId(plan[kind][i])!==candidateId(p[kind][i]))return rerender('목록이 바뀌었어요. 다시 선택해 주세요.');setStudentData('plans',{...plan,[kind]:plan[kind].filter((_,idx)=>idx!==i)});}
    rerender('선택한 후보만 목록에서 뺐어요.');
  }));
  bind('#toggle-inc-grade','change',e=>{includeMyGrade=e.target.checked;rerender();});
  bind('#btn-copy-summary','click',async()=>{
    try{await navigator.clipboard.writeText(summary);showToast('결과 요약을 복사했어요.');}
    catch{showToast('복사 권한이 없어요. 위 요약을 길게 눌러 복사해 주세요.');}
  });
}
