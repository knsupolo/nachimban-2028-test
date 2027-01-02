/**
 * 2028 내 입시 나침반 — 체대 입시 바이블 & 실기 기록 (pe.js)
 * - 종목·반영 비율·공식 링크가 확인된 행만 수록 (pe.json, '예상' 표시)
 * - 종목별 공식 배점표는 별도 모듈에서 주입
 * - 내 실기 기록 기기 저장(dpa.student.pe)
 */
import { getStudentData, setStudentData } from '../storage.js?v=0.6.0-menu1';
import { renderPeExamView } from './pe_exam.js?v=0.6.0-menu1';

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
let peTab = 'univs';
export function setPeTab(tab) { if (['univs','guides','records','exam'].includes(tab)) peTab=tab; }

/* Per-event history is a view over the original flat records array.
 * Keep event+unit separate (including imported/legacy units) and never
 * reinterpret or migrate existing measurements.
 */
const peGroupKey = (event, unit) => JSON.stringify([event, unit]);
const measurementDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const timestamp = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value ? value : '';
};
const measurementNumber = (value) => {
  if (!(typeof value === 'number' || (typeof value === 'string' && value.trim() !== ''))) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};
const formatNumber = (n) => Number.isFinite(n) ? (Math.abs(n) < 1e21 ? String(Number(n.toFixed(2))) : String(n)) : '—';
const formatDelta = (n) => Number.isFinite(n) ? (n > 0 ? '+' : '') + formatNumber(n) : '—';

export function groupPeRecords(records) {
  const groups = new Map();
  (Array.isArray(records) ? records : []).forEach((record, originalIndex) => {
    const data = record && typeof record === 'object' ? record : {};
    const event = typeof data.event === 'string' && data.event.trim() ? data.event : '종목 미기록';
    const unit = typeof data.unit === 'string' ? data.unit : '';
    const key = peGroupKey(event, unit);
    if (!groups.has(key)) groups.set(key, { key, event, unit, entries: [] });
    const date = measurementDate(data.date);
    const value = measurementNumber(data.value);
    groups.get(key).entries.push({ record: data, originalIndex, date, value });
  });
  return [...groups.values()].map((group) => {
    // Break ties with storage index so repeated same-day attempts stay ordered.
    group.entries.sort((a, b) => {
      if (!!a.date !== !!b.date) return a.date ? -1 : 1;
      return a.date.localeCompare(b.date) || a.originalIndex - b.originalIndex;
    });
    const points = group.entries.filter((entry) => entry.date && entry.value !== null);
    const first = points[0] || null;
    const latest = points[points.length - 1] || null;
    const previous = points.length > 1 ? points[points.length - 2] : null;
    return {
      ...group,
      points,
      first,
      latest,
      firstDelta: first && latest && points.length > 1 ? latest.value - first.value : null,
      previousDelta: previous && latest ? latest.value - previous.value : null
    };
  });
}

export function samePeSnapshot(a, b) {
  // Exact snapshot comparison; an unrelated replacement must not be deleted.
  return JSON.stringify(a) === JSON.stringify(b);
}

function buildPeTrendSvg(group, escapeHtml) {
  const points = group.points.slice(-12);
  if (points.length < 2) return '<p class="muted" style="text-align:center;font-size:.85rem;">측정 기록을 2회 이상 저장하면 변화 그래프가 보여요.</p>';
  const W = 320, H = 134, left = 46, right = 20, top = 18, bottom = 26;
  const values = points.map((point) => point.value);
  const min = Math.min(...values), max = Math.max(...values);
  // Normalized numerical range avoids Infinity with a malformed imported outlier.
  const scale = Math.max(Math.abs(min), Math.abs(max), 1);
  const normMin = min / scale, normMax = max / scale;
  const range = normMax - normMin;
  const y = value => range > 0 ? top + (normMax - value / scale) / range * (H - top - bottom) : (H + top - bottom)/2;
  const x = i => left + (W - left - right) * i / (points.length - 1);
  const coords = points.map((point, i) => [x(i), y(point.value)]);
  const ticks = min === max ? [min] : [max, min];
  const grid = ticks.map(value => `<line x1="${left}" y1="${y(value).toFixed(2)}" x2="${W-right}" y2="${y(value).toFixed(2)}" stroke="var(--line)" stroke-dasharray="4 4"/><text x="${left-4}" y="${(y(value)+4).toFixed(2)}" text-anchor="end" font-size="10" fill="var(--muted)">${escapeHtml(formatNumber(value))}</text>`).join('');
  const labels = [...new Set([0, Math.floor((points.length-1)/2), points.length-1])]
    .map(i => `<text x="${x(i).toFixed(2)}" y="${H-7}" text-anchor="middle" font-size="10" fill="var(--muted)">${escapeHtml(points[i].date.slice(5).replace('-', '/'))}</text>`).join('');
  const dots = coords.map(([cx, cy], i) => `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${i===coords.length-1?4.6:3.4}" fill="var(--primary)" stroke="var(--bg)" stroke-width="1.5"><title>${escapeHtml(points[i].date)}: ${escapeHtml(formatNumber(points[i].value))} ${escapeHtml(group.unit)}</title></circle>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="trend-svg" role="img" aria-label="${escapeHtml(group.event)} ${escapeHtml(group.unit || '단위 미기록')} 측정 기록 변화 그래프">
    ${grid}<polyline points="${coords.map(([cx,cy])=>cx.toFixed(2)+','+cy.toFixed(2)).join(' ')}" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}${labels}
  </svg><p class="muted" style="font-size:.78rem;">최근 ${points.length}회 · 측정일 오름차순 (같은 날짜도 측정 1회씩 표시)</p>`;
}

let selectedPeEvent = Object.keys(PE_EVENT_UNITS)[0];
let expandedPeGroups = null;
const recentPeDate = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
};

export function renderPeRecordsView(root, ctx, draft = null) {
  const { escapeHtml, showToast } = ctx;
  const stored = getStudentData('pe');
  const records = Array.isArray(stored) ? stored : [];
  const events = Object.keys(PE_EVENT_UNITS);
  const groups = groupPeRecords(records);
  const selected = events.includes(draft?.event) ? draft.event : selectedPeEvent;
  // Open the most recent saved category on the first visit.
  if (expandedPeGroups === null) {
    expandedPeGroups = new Set();
    const newest = groups.find(group => group.entries.some(entry => entry.originalIndex === records.length-1));
    if (newest) expandedPeGroups.add(newest.key);
  }
  const unitLabel = unit => unit ? unit : '단위 미기록';
  const displayValue = (point, unit) => point ? escapeHtml(formatNumber(point.value)) + (unit ? ' ' + escapeHtml(unit) : '') : '—';
  const displayDelta = (delta, unit) => delta === null || !Number.isFinite(delta) ? '—' : escapeHtml(formatDelta(delta)) + (unit ? ' ' + escapeHtml(unit) : '');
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
            <select id="pe-ev">${events.map((ev) => `<option value="${escapeHtml(ev)}"${ev === selected ? ' selected' : ''}>${escapeHtml(ev)} (${escapeHtml(PE_EVENT_UNITS[ev])})</option>`).join('')}</select>
          </div>
          <div class="field">
            <label for="pe-date">측정일</label>
            <input id="pe-date" type="date" value="${escapeHtml(draft?.date ?? recentPeDate())}" required />
          </div>
        </div>
        <div class="field">
          <label for="pe-val" id="pe-val-label">기록 숫자 (${escapeHtml(PE_EVENT_UNITS[selected])})</label>
          <input id="pe-val" type="number" step="0.01" inputmode="decimal" placeholder="측정 기록 입력" value="${escapeHtml(draft?.value ?? '')}" required />
        </div>
        <button class="btn btn-primary" type="submit">실기 기록 저장</button>
      </form>
      <p class="muted" style="font-size:0.84rem;">종목별 기록으로 자동 분류돼요. 대학별 배점과 측정 기준은 공식 공고를 확인하세요.</p>
    </section>

    <section class="card">
      <div class="card-head"><h3 class="card-title">종목별 실기 기록 변화</h3><span class="badge">${groups.length}개 종목·단위</span></div>
      <p class="muted" style="font-size:.84rem;">종목을 펼치면 첫 측정부터 최근 측정까지의 변화와 날짜별 기록을 볼 수 있어요. 시간 종목은 기록이 줄수록 빠른 것이며, 예전 기록과 단위가 다르면 따로 표시해요.</p>
      <div class="list-stack">
        ${groups.length ? groups.map((group, gi) => `
          <details class="card" data-pe-group="${gi}" ${expandedPeGroups.has(group.key) ? 'open' : ''}>
            <summary style="cursor:pointer;min-height:44px;">
              <strong>${escapeHtml(group.event)} (${escapeHtml(unitLabel(group.unit))})</strong>
              <span class="badge">${group.entries.length}회</span>
              <br/><span class="muted" style="font-size:.83rem;">최근 ${displayValue(group.latest, group.unit)} · ${group.latest ? escapeHtml(group.latest.date) : '측정일 확인 필요'}</span>
            </summary>
            <div class="list-stack" style="margin-top:12px;">
              <div class="kpi-row">
                <div class="kpi-box"><span class="kpi-label">첫 기록</span><strong style="font-size:1rem;overflow-wrap:anywhere;">${displayValue(group.first, group.unit)}</strong></div>
                <div class="kpi-box"><span class="kpi-label">최근 기록</span><strong style="font-size:1rem;overflow-wrap:anywhere;">${displayValue(group.latest, group.unit)}</strong></div>
                <div class="kpi-box"><span class="kpi-label">첫 기록 대비</span><strong style="font-size:1rem;overflow-wrap:anywhere;">${displayDelta(group.firstDelta, group.unit)}</strong></div>
              </div>
              <p class="muted" style="font-size:.85rem;">직전 측정 대비 ${displayDelta(group.previousDelta, group.unit)}</p>
              ${buildPeTrendSvg(group, escapeHtml)}
              <h4 style="margin:6px 0 0;">날짜별 측정 기록</h4>
              ${group.entries.map(({ record, originalIndex, date, value }) => `
                <div class="row-item">
                  <div style="min-width:0;overflow-wrap:anywhere;">
                    <strong>${value === null ? '기록값 확인 필요' : escapeHtml(formatNumber(value)) + ' ' + escapeHtml(group.unit)}</strong><br />
                    <span class="muted" style="font-size:0.82rem;">${escapeHtml(date || (typeof record.date === 'string' && record.date ? record.date + ' (날짜 확인 필요)' : '측정일 미기록'))}</span>
                  </div>
                  <button class="icon-btn" type="button" data-del-pe="${originalIndex}" aria-label="${escapeHtml(group.event)} ${escapeHtml(date || '측정일 미기록')} 기록 삭제">삭제</button>
                </div>`).join('')}
            </div>
          </details>`).join('') : '<p class="muted">아직 저장한 실기 기록이 없어요. 위에서 첫 측정을 기록해 보세요.</p>'}
      </div>
    </section>
  `;
  const captureDraft = () => ({
    event: root.querySelector('#pe-ev').value,
    date: root.querySelector('#pe-date').value,
    value: root.querySelector('#pe-val').value
  });
  const rememberOpen = () => {
    expandedPeGroups = new Set([...root.querySelectorAll('[data-pe-group]')].filter(el=>el.open).map(el=>groups[Number(el.dataset.peGroup)]?.key).filter(Boolean));
  };
  root.querySelector('#pe-ev').addEventListener('change', (e) => {
    selectedPeEvent = e.target.value;
    root.querySelector('#pe-val-label').textContent = `기록 숫자 (${PE_EVENT_UNITS[selectedPeEvent] || ''})`;
  });
  root.querySelector('#pe-rec-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = captureDraft();
    const value = measurementNumber(input.value);
    if (!events.includes(input.event) || !measurementDate(input.date) || value === null) {
      showToast('종목, 측정일, 숫자 기록을 확인해 주세요.');
      return;
    }
    // Re-read storage before append to preserve changes from another screen/tab.
    const latestStored = getStudentData('pe');
    if (!Array.isArray(latestStored)) {
      showToast('기존 실기 기록 형식을 확인해 주세요. 기록을 변경하지 않았어요.');
      return;
    }
    const item = { event: input.event, unit: PE_EVENT_UNITS[input.event], date: input.date, value };
    rememberOpen();
    expandedPeGroups.add(peGroupKey(item.event, item.unit));
    selectedPeEvent = item.event;
    setStudentData('pe', [...latestStored, item]);
    showToast('실기 기록을 저장했어요.');
    renderPeRecordsView(root, ctx, { ...input, value: '' });
  });
  root.querySelectorAll('[data-del-pe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.delPe);
      const savedNow = getStudentData('pe');
      const currentDraft = captureDraft();
      rememberOpen();
      // The sorted/grouped display retains the *storage* index. If another
      // screen changed the array, refresh without deleting a different record.
      if (!Array.isArray(savedNow) || !Number.isInteger(idx) || idx < 0 || idx >= records.length || idx >= savedNow.length || !samePeSnapshot(records, savedNow)) {
        showToast('다른 화면에서 기록이 변경되었어요. 다시 확인해 주세요.');
        renderPeRecordsView(root, ctx, currentDraft);
        return;
      }
      setStudentData('pe', savedNow.filter((_, i) => i !== idx));
      showToast('실기 기록을 삭제했어요.');
      renderPeRecordsView(root, ctx, currentDraft);
    });
  });
}

export function renderPeView(root, ctx) {
  const { escapeHtml, peData } = ctx;
  const profile = getStudentData('profile');
  const items = peData?.items || [];
  const regions = ['전체', ...new Set(items.map((x) => x.region).filter(Boolean))];

  const filtered = filterPeItems(items, peQuery, peRegion, peRound);
  const shown = filtered;
  const groups = [...new Set(shown.map(it=>it.region||'지역 미분류'))];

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
    body.innerHTML = `<div class="notice-bar">대학별 공식 실기 배점표는 항목을 펼쳐서 확인하세요. 2027학년도 공식 사례와 2028학년도 확정 기준은 달라요.</div>`;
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
      <div class="card-foot">검색 결과 ${filtered.length}건 · 지역별로 펼쳐 보기 (공식 링크 확인 행만 수록)</div>
    </section>

    <div class="list-stack">
      ${shown.length
        ? groups.map(group=>`<details class="card" ${peQuery||peRegion!=='전체'?'open':''}><summary><strong>${escapeHtml(group)} · ${shown.filter(it=>(it.region||'지역 미분류')===group).length}개 전형</strong> (펼쳐 보기)</summary><div class="list-stack">${shown.filter(it=>(it.region||'지역 미분류')===group)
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
            <div class="card-foot">${escapeHtml(it.year)}학년도 · 확인 ${escapeHtml(it.checked)} · ${ /^https:\/\//i.test(it.url||'') ? `<a href="${escapeHtml(it.url)}" target="_blank" rel="noopener noreferrer">공식 자료 ↗</a>` : '공식 링크 확인 필요'}</div>
          </article>`
            )
            .join('')}</div></details>`).join('')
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
