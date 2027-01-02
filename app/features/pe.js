/**
 * 2028 내 입시 나침반 — 체대 입시 바이블 & 실기 기록 (pe.js)
 * - 종목·반영 비율·공식 링크가 확인된 행만 수록 (pe.json, '예상' 표시)
 * - 종목별 준비 가이드 초안 ('초안 · 운용샘 감수 전' 배지)
 * - 내 실기 기록 기기 저장(dpa.student.pe)
 */
import { getStudentData, setStudentData } from '../storage.js?v=0.5.0';
import { renderPeExamView } from './pe_exam.js?v=0.5.0';

export const PE_EVENT_UNITS = {
  '제자리멀리뛰기': 'cm',
  '메디신볼 던지기': 'm',
  '20m 왕복달리기': '초',
  '10m 왕복달리기': '초',
  '윗몸일으키기': '회',
  '농구 레이업슛': '초',
  '배근력': 'kg',
  '좌전굴': 'cm'
};

export function filterPeItems(items, query, region, roundFilter) {
  const q = String(query || '').trim().toLowerCase();
  return (items || []).filter((it) => {
    if (region && region !== '전체' && it.region !== region) return false;
    if (roundFilter === '수시' && !String(it.round || '').includes('수시')) return false;
    if (roundFilter === '정시' && !String(it.round || '').includes('정시')) return false;
    if (!q) return true;
    return `${it.univ} ${it.dept} ${it.adm} ${it.events} ${it.ratio}`.toLowerCase().includes(q);
  });
}

let peQuery = '';
let peRegion = '전체';
let peRound = '전체';
let peTab = 'univs'; // 'univs' | 'guides' | 'records'

export function renderPeRecordsView(root, ctx) {
  const { escapeHtml, showToast } = ctx;
  const records = getStudentData('pe');
  const events = Object.keys(PE_EVENT_UNITS);

  root.innerHTML = `
    <section class="card">
      <div class="card-head">
        <h3 class="card-title">내 실기 기록 입력</h3>
        <span class="badge">${records.length}건</span>
      </div>
      <form id="pe-rec-form" class="sub-form">
        <div class="form-2col">
          <div class="field">
            <label for="pe-ev">종목</label>
            <select id="pe-ev">${events.map((ev) => `<option value="${ev}">${ev} (${PE_EVENT_UNITS[ev]})</option>`).join('')}</select>
          </div>
          <div class="field">
            <label for="pe-date">측정일</label>
            <input id="pe-date" type="date" value="${new Date().toISOString().slice(0, 10)}" required />
          </div>
        </div>
        <div class="field">
          <label for="pe-val">기록 숫자</label>
          <input id="pe-val" type="number" step="0.01" inputmode="decimal" placeholder="예: 255" required />
        </div>
        <button class="btn btn-primary" type="submit">실기 기록 저장</button>
      </form>
      <p class="muted" style="font-size:0.84rem;">배점표가 아직 없는 전형은 예상 실기 점수를 계산하지 않아요(2028 모집요강 발표 후 업데이트).</p>
    </section>

    <section class="card">
      <h3 class="card-title">저장된 실기 기록</h3>
      <div class="list-stack">
        ${
          records.length
            ? records
                .map((record, originalIndex) => ({ record, originalIndex }))
                .sort((a, b) => (b.record.date || '').localeCompare(a.record.date || ''))
                .map(
                  ({ record: r, originalIndex }) => `
                <div class="row-item">
                  <div>
                    <strong>${escapeHtml(r.event)} · ${escapeHtml(r.value)}${escapeHtml(r.unit || '')}</strong><br />
                    <span class="muted" style="font-size:0.82rem;">${escapeHtml(r.date)}</span>
                  </div>
                  <button class="icon-btn" type="button" data-del-pe="${originalIndex}">삭제</button>
                </div>`
                )
                .join('')
            : '<p class="muted">아직 저장한 실기 기록이 없어요.</p>'
        }
      </div>
    </section>
  `;

  root.querySelector('#pe-rec-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const ev = root.querySelector('#pe-ev').value;
    const item = {
      event: ev,
      unit: PE_EVENT_UNITS[ev] || '',
      date: root.querySelector('#pe-date').value,
      value: Number(root.querySelector('#pe-val').value)
    };
    setStudentData('pe', [...records, item]);
    showToast('실기 기록을 저장했어요.');
    renderPeRecordsView(root, ctx);
  });

  root.querySelectorAll('[data-del-pe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.delPe);
      setStudentData('pe', records.filter((_, i) => i !== idx));
      showToast('실기 기록을 삭제했어요.');
      renderPeRecordsView(root, ctx);
    });
  });
}

export function renderPeView(root, ctx) {
  const { escapeHtml, peData } = ctx;
  const profile = getStudentData('profile');
  const items = peData?.items || [];
  const guides = peData?.guides || [];
  const roadmap = peData?.roadmap || [];
  const regions = ['전체', ...new Set(items.map((x) => x.region).filter(Boolean))];

  const filtered = filterPeItems(items, peQuery, peRegion, peRound);
  const shown = filtered.slice(0, 60);

  root.innerHTML = `
    <div class="notice-bar">${escapeHtml(peData?.notice || '실기 실력이 비슷하면 내신·수능이 결과를 갈라요.')}</div>

    <div class="seg-tabs" role="tablist" aria-label="체대 바이블 메뉴">
      <button class="seg-btn" type="button" data-petab="univs" aria-selected="${peTab === 'univs'}">대학 전형 (${items.length})</button>
      <button class="seg-btn" type="button" data-petab="guides" aria-selected="${peTab === 'guides'}">종목 가이드</button>
      ${profile.isPe ? `<button class="seg-btn" type="button" data-petab="records" aria-selected="${peTab === 'records'}">내 실기 기록</button>` : ''}
      <button class="seg-btn" type="button" data-petab="exam" aria-selected="${peTab === 'exam'}">임용 안내</button>
    </div>

    <div id="pe-body" class="list-stack"></div>
  `;

  root.querySelectorAll('[data-petab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      peTab = btn.dataset.petab;
      renderPeView(root, ctx);
    });
  });

  const body = root.querySelector('#pe-body');
  if (peTab === 'exam') {
    renderPeExamView(body, ctx);
    return;
  }
  if (peTab === 'records' && profile.isPe) {
    renderPeRecordsView(body, ctx);
    return;
  }

  if (peTab === 'guides') {
    body.innerHTML = `
      <div class="list-stack">
        ${guides
          .map(
            (g) => `
          <article class="card">
            <div class="card-head">
              <h3 class="card-title">${escapeHtml(g.name)} (${escapeHtml(g.unit)})</h3>
              <span class="badge">${escapeHtml(g.status)}</span>
            </div>
            <div class="muted" style="font-size:0.86rem;"><strong>쓰이는 체력 요소:</strong> ${escapeHtml(g.element)}</div>
            <div class="preview-result"><strong>연습 팁</strong><span>${escapeHtml(g.practice)}</span></div>
            <div class="muted" style="font-size:0.84rem;">주의·부상 예방: ${escapeHtml(g.caution)}</div>
          </article>`
          )
          .join('')}
      </div>
      <section class="card">
        <h3 class="card-title">1년 준비 로드맵</h3>
        <div class="list-stack">
          ${roadmap
            .map(
              (r) => `<div class="row-item"><div><strong>${escapeHtml(r.month)}</strong> · ${escapeHtml(r.text)}</div></div>`
            )
            .join('')}
        </div>
      </section>
    `;
    return;
  }

  body.innerHTML = `
    <section class="card">
      <div class="field">
        <label for="pe-search">대학·학과·종목 검색</label>
        <input id="pe-search" type="text" placeholder="예: 체육교육, 제자리멀리뛰기" value="${escapeHtml(peQuery)}" />
      </div>
      <div class="form-2col">
        <div class="field">
          <label for="pe-region">지역</label>
          <select id="pe-region">
            ${regions.map((r) => `<option value="${escapeHtml(r)}" ${peRegion === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="pe-round">모집시기</label>
          <select id="pe-round">
            <option value="전체" ${peRound === '전체' ? 'selected' : ''}>전체</option>
            <option value="수시" ${peRound === '수시' ? 'selected' : ''}>수시</option>
            <option value="정시" ${peRound === '정시' ? 'selected' : ''}>정시</option>
          </select>
        </div>
      </div>
      <div class="card-foot">검색 결과 ${filtered.length}건 중 ${shown.length}건 표시 (공식 링크 확인 행만 수록)</div>
    </section>

    <div class="list-stack">
      ${shown.length
        ? shown
            .map(
              (it) => `
          <article class="card">
            <div class="card-head">
              <div>
                <h3 class="card-title">${escapeHtml(it.univ)} · ${escapeHtml(it.dept)}</h3>
                <span class="muted" style="font-size:0.82rem;">${escapeHtml(it.region)} · ${escapeHtml(it.round)} · ${escapeHtml(it.adm)}</span>
              </div>
              <span class="badge">${escapeHtml(it.status)}</span>
            </div>
            <div class="muted" style="font-size:0.88rem;"><strong>반영 비율:</strong> ${escapeHtml(it.ratio)}</div>
            <div class="preview-result"><span class="muted" style="font-size:0.78rem;">실기 종목</span><span>${escapeHtml(it.events)}</span></div>
            <div class="muted" style="font-size:0.84rem;">수능최저: ${escapeHtml(it.csat)} · 모집인원: ${escapeHtml(it.quota)}</div>
            <div class="card-foot">${escapeHtml(it.year)}학년도 · 배점표는 모집요강 발표 후 업데이트 · 확인 ${escapeHtml(it.checked)}</div>
          </article>`
            )
            .join('')
        : '<section class="card"><p class="muted">검색 조건에 맞는 전형이 없어요.</p></section>'}
    </div>
  `;

  body.querySelector('#pe-search').addEventListener('input', (e) => {
    peQuery = e.target.value;
    renderPeView(root, ctx);
    const inp = root.querySelector('#pe-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });
  body.querySelector('#pe-region').addEventListener('change', (e) => {
    peRegion = e.target.value;
    renderPeView(root, ctx);
  });
  body.querySelector('#pe-round').addEventListener('change', (e) => {
    peRound = e.target.value;
    renderPeView(root, ctx);
  });
}
