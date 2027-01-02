/**
 * 2028 내 입시 나침반 — 내 성적 (내신 5등급·성취도 / 모의고사 9등급 / 수능최저 계산기 / 실기 탭 토글)
 */
import { getStudentData, setStudentData } from '../storage.js?v=0.6.0-menu1';
import { renderPeRecordsView } from './pe.js?v=0.6.0-guide4';
import { fiveToNine, gradeAvg, formatRange, r2 } from '../convert.js?v=0.6.0-menu1';

export const SEMESTERS = ['1-1', '1-2', '2-1', '2-2', '3-1'];
export const SUBJECT_GROUPS = ['국어', '수학', '영어', '사회', '과학', '기타'];
export const ACHIEVEMENTS = ['A', 'B', 'C', 'D', 'E'];

export const GROUP_FILTERS = [
  { id: 'all', label: '전과목', groups: null },
  { id: 'kemssc', label: '국·영·수·사·과', groups: ['국어', '영어', '수학', '사회', '과학'] },
  { id: 'kems', label: '국·영·수·사', groups: ['국어', '영어', '수학', '사회'] },
  { id: 'kemsc', label: '국·영·수·과', groups: ['국어', '영어', '수학', '과학'] }
];

/* ---------------- 순수 계산 함수 (단위 테스트 가능) ---------------- */

export function flattenDetailSubjects(detailMap, groupFilterId = 'all') {
  const filter = GROUP_FILTERS.find((g) => g.id === groupFilterId) || GROUP_FILTERS[0];
  const all = [];
  SEMESTERS.forEach((sem) => {
    const list = (detailMap && Array.isArray(detailMap[sem])) ? detailMap[sem] : [];
    list.forEach((row) => {
      if (row && (!filter.groups || filter.groups.includes(row.group))) {
        all.push({ ...row, semester: sem });
      }
    });
  });
  return all;
}

function validNumber(value, min, max, integer = false) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n)) ? n : null;
}

function validDetailSubjects(rows) {
  return rows.filter(Boolean).flatMap(row => {
    const grade = validNumber(row.grade, 1, 5, true);
    const credit = validNumber(row.credit, 1, 10, true);
    return grade != null && credit != null ? [{ ...row, grade, credit }] : [];
  });
}

export function calcDetailAvg(detailMap, groupFilterId = 'all') {
  return gradeAvg(validDetailSubjects(flattenDetailSubjects(detailMap, groupFilterId)));
}

export function calcAchievementARatio(detailMap, groupFilterId = 'all') {
  const subjects = flattenDetailSubjects(detailMap, groupFilterId).filter(
    (x) => x.achievement && ACHIEVEMENTS.includes(x.achievement)
  );
  if (!subjects.length) return null;
  const aCount = subjects.filter((x) => x.achievement === 'A').length;
  return r2((aCount / subjects.length) * 100);
}

export function getEffectiveSemesterAvg(gradesData, sem, groupFilterId = 'all') {
  const rows = validDetailSubjects(flattenDetailSubjects({ [sem]: gradesData?.detail?.[sem] }, groupFilterId));
  const dAvg = gradeAvg(rows);
  if (dAvg != null) return { value: dAvg, source: 'detail', count: rows.length };
  if (groupFilterId === 'all') {
    const num = validNumber(gradesData?.simple?.[sem], 1, 5);
    if (num != null) return { value: r2(num), source: 'simple', count: 1 };
  }
  return { value: null, source: 'none', count: 0 };
}

export function summarizeGradeRecords(gradesData, groupFilterId = 'all') {
  const detailRows = validDetailSubjects(flattenDetailSubjects(gradesData?.detail, groupFilterId));
  const points = SEMESTERS.map(sem => ({ sem, ...getEffectiveSemesterAvg(gradesData, sem, groupFilterId) }));
  const detailPoints = points.filter(p => p.source === 'detail');
  // Keep each method's entire entered dataset visible, including overlapping
  // semesters; never merge their averages or double-count into one metric.
  const simplePoints = groupFilterId === 'all' ? SEMESTERS.flatMap(sem => {
    const value = validNumber(gradesData?.simple?.[sem],1,5);
    return value != null ? [{sem,value}] : [];
  }) : [];
  const overlap = groupFilterId === 'all' ? detailPoints.filter(p => validNumber(gradesData?.simple?.[p.sem], 1, 5) != null) : [];
  const simpleAvg = simplePoints.length ? r2(simplePoints.reduce((sum,p)=>sum+p.value,0) / simplePoints.length) : null;
  const detailAvg = gradeAvg(detailRows);
  const source = simplePoints.length && detailRows.length ? 'mixed' : detailRows.length ? 'detail' : simplePoints.length ? 'simple' : 'none';
  const value = source === 'detail' ? detailAvg : source === 'simple' ? simpleAvg : null;
  const ach = flattenDetailSubjects(gradesData?.detail, groupFilterId).filter(x => ACHIEVEMENTS.includes(x.achievement));
  const groups = SUBJECT_GROUPS.filter(g => g !== '기타').flatMap(name => {
    const rows = detailRows.filter(r => r.group === name);
    return rows.length ? [{ name, count: rows.length, value: gradeAvg(rows) }] : [];
  }).sort((a,b)=>a.value-b.value || a.name.localeCompare(b.name));
  const latest = points.filter(p => p.value != null).at(-1);
  const previous = latest && points.filter(p => p.value != null && p.sem !== latest.sem).at(-1);
  const trend = !latest || !previous ? null : {
    latest, previous, delta: latest.source === previous.source ? r2(latest.value-previous.value) : null
  };
  return {
    value, source, detailAvg, simpleAvg, detailCount:detailRows.length,
    detailSemesters:detailPoints.length, simpleSemesters:simplePoints.length,
    overlap:overlap.length, points, groups, trend,
    achievementCount:ach.length, achievementA:ach.filter(x=>x.achievement==='A').length
  };
}

export function getOverallAvg(gradesData, groupFilterId = 'all') {
  const { value, source } = summarizeGradeRecords(gradesData, groupFilterId);
  return { value, source };
}

const MOCK_AREAS = [['kor','국어'], ['math','수학'], ['eng','영어'], ['soc','통합사회'], ['sci','통합과학'], ['his','한국사']];
function validMockDate(record) {
  const d = record?.date;
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = Date.parse(d);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === d;
}

export function summarizeMocks(records) {
  const ordered = (Array.isArray(records) ? records : []).filter(validMockDate).slice().reverse().sort((a,b)=>b.date.localeCompare(a.date));
  const latest = ordered[0] || null;
  const previous = latest ? ordered.find(r => r.date !== latest.date) || null : null;
  const areas = MOCK_AREAS.map(([key,name]) => {
    const current = validNumber(latest?.[key],1,9,true);
    const prior = validNumber(previous?.[key],1,9,true);
    return { name, current, prior, delta: current != null && prior != null ? current-prior : null };
  });
  return { latest, previous, areas };
}

/**
 * 수능최저 계산기 (최근 모의고사 1회 기준)
 * @param {object} mock { kor, math, eng, soc, sci, his }
 * @param {object} cond { n, k, includeEnglish, inquiryMode: 'best1'|'avg2', historyMax }
 */
export function calcCsatMin(mock, cond) {
  if (!mock) return { ok: false, reason: 'no_mock', message: '모의고사 성적을 먼저 입력해 주세요.' };
  const n = validNumber(cond.n ?? 3,1,4,true);
  const k = validNumber(cond.k ?? 7,1,36,true);
  if (n == null || k == null) return { ok:false, reason:'invalid_condition', message:'영역 수와 등급 합 기준을 확인하세요.' };
  const includeEnglish = Boolean(cond.includeEnglish);
  const inquiryMode = cond.inquiryMode === 'avg2' ? 'avg2' : 'best1';
  const historyMax = Number(cond.historyMax || 0);

  const hisVal = validNumber(mock.his, 1, 9, true);
  if (historyMax > 0) {
    if (hisVal == null || hisVal > historyMax) {
      return {
        ok: false,
        reason: 'history_fail',
        message: `한국사 ${historyMax}등급 이내 조건을 확인해 주세요 (현재 ${hisVal ?? '미입력'}).`
      };
    }
  }

  const pool = [];
  for (const [key,name] of MOCK_AREAS.slice(0,3)) {
    const value = validNumber(mock[key],1,9,true);
    if (value != null && (key !== 'eng' || includeEnglish)) pool.push({ name, val: value });
  }

  const soc = validNumber(mock.soc,1,9,true);
  const sci = validNumber(mock.sci,1,9,true);
  if (inquiryMode === 'avg2') {
    if (soc != null && sci != null) {
      pool.push({ name: '탐구평균', val: r2((soc + sci) / 2) });
    }
  } else {
    const validInq = [soc, sci].filter((x) => x != null);
    if (validInq.length) {
      pool.push({ name: '탐구(1)', val: Math.min(...validInq) });
    }
  }

  if (pool.length < n) {
    return {
      ok: false,
      reason: 'insufficient_areas',
      message: `비교할 영역이 부족해요 (${pool.length}/${n}개 입력됨).`
    };
  }

  const picked = [...pool].sort((a, b) => a.val - b.val).slice(0, n);
  const sum = r2(picked.reduce((a, x) => a + x.val, 0));
  const diff = r2(sum - k);
  const ok = sum <= k;
  return {
    ok,
    sum,
    target: k,
    diff,
    picked,
    message: ok
      ? `연습 기준 이내 (${n}합 ${sum} ≤ ${k})`
      : `연습 기준보다 ${diff.toFixed(2)}등급 높아요. (${n}합 ${sum} / 기준 ${k})`
  };
}

/* ---------------- 순수 SVG 추이 그래프 ---------------- */

function buildTrendSvg(points) {
  const valid = points.filter((p) => p.value != null);
  if (!valid.length) {
    return '<p class="muted" style="text-align:center;padding:12px 0;">학기별 평균등급을 넣으면 추이 그래프가 그려져요.</p>';
  }
  const W = 320;
  const H = 136;
  const padX = 28;
  const padY = 20;
  const stepX = points.length > 1 ? (W - padX * 2) / (points.length - 1) : 0;

  // 1등급이 위, 5등급이 아래
  const toY = (v) => padY + ((v - 1) / 4) * (H - padY * 2);

  const coords = points
    .map((p, idx) => (p.value == null ? null : { x: padX + idx * stepX, y: toY(p.value), ...p }))
    .filter(Boolean);

  // Do not draw a continuous trend across gaps or between different calculation methods.
  const segments = coords.slice(1).flatMap((c,i) => {
    const prev = coords[i];
    return prev.source === c.source && c.x-prev.x <= stepX+0.01
      ? [`<line x1="${prev.x}" y1="${prev.y}" x2="${c.x}" y2="${c.y}" stroke="var(--primary)" stroke-width="2.5"/>`]
      : [];
  }).join('');
  const grid = [1, 2, 3, 4, 5]
    .map((g) => {
      const y = toY(g).toFixed(1);
      return `<line x1="${padX}" y1="${y}" x2="${W - padX}" y2="${y}" stroke="var(--line)" stroke-width="1" stroke-dasharray="3 3"/>
        <text x="6" y="${Number(y) + 4}" font-size="10" fill="var(--muted)">${g}</text>`;
    })
    .join('');

  const dots = coords
    .map(
      (c) => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="var(--primary)" stroke="var(--bg)" stroke-width="1.5"/>
        <text x="${c.x.toFixed(1)}" y="${(c.y - 8).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text)">${c.value.toFixed(2)}</text>`
    )
    .join('');

  const labels = points
    .map(
      (p, idx) =>
        `<text x="${(padX + idx * stepX).toFixed(1)}" y="${H - 4}" text-anchor="middle" font-size="10" fill="var(--muted)">${p.sem}</text>`
    )
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" class="trend-svg" role="img" aria-label="학기별 내신 평균 추이 그래프">
    ${grid}
    ${segments}
    ${dots}
    ${labels}
  </svg>`;
}

/* ---------------- 화면 렌더링 ---------------- */

let activeSubTab = 'naesin'; // 'naesin' | 'mock' | 'pe'
let activeGroupFilter = 'all';
let activeSem = '2-1';
let lastCut9 = null;
let lastCond = { n: 3, k: 7, includeEnglish: true, inquiryMode: 'best1', historyMax: 4 };

function describeChange(delta) {
  return delta === 0 ? '변화 없음' : `${Math.abs(delta).toFixed(Number.isInteger(delta)?0:2)}등급 ${delta<0?'향상':'하락'}`;
}

function matchedSearchHtml(ctx, profile, round) {
  const esc = ctx.escapeHtml;
  const regions = Array.isArray(ctx.admissionsIndex?.regions) ? ctx.admissionsIndex.regions : [];
  return `<section class="card">
    <div class="card-head"><h3 class="card-title">맞춤 대학 탐색</h3><span class="badge">관심 조건</span></div>
    <p>가고 싶은 학과와 지역을 골라 지원 후보를 찾아보세요.</p>
    <form id="matched-search-form" class="sub-form">
      <div class="field"><label for="matched-query">희망 대학·학과 (선택)</label>
        <input id="matched-query" type="search" placeholder="예: 체육교육, 컴퓨터" value="${esc(profile?.major || '')}" autocomplete="off"></div>
      <div class="form-2col">
        <div class="field"><label for="matched-region">희망 지역</label><select id="matched-region"><option value="all">전국</option>${regions.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="matched-round">모집 구분</label><select id="matched-round"><option value="susi" ${round==='susi'?'selected':''}>수시</option><option value="jeongsi" ${round==='jeongsi'?'selected':''}>정시</option></select></div>
      </div>
      <button class="btn btn-primary" type="submit">관심 조건으로 대학 찾아보기</button>
    </form>
    <p class="muted" style="font-size:.84rem;">2026 실제 입결은 별도 참고자료예요. 내신 5등급·수능 9등급을 과거 입결에 직접 대입해 합격 가능성을 계산하지 않아요. 성적은 검색 서버로 전송하지 않아요.</p>
    <p><a href="https://www.adiga.kr/" target="_blank" rel="noopener noreferrer">대입정보포털에서 2028 전형 확인 ↗</a></p>
  </section>`;
}

export function renderGradesView(root, ctx) {
  const { escapeHtml, showToast, conversion, judgeSettings } = ctx;
  const profile = getStudentData('profile');
  const grades = getStudentData('grades');
  const mocks = getStudentData('mocks');

  if (activeSubTab === 'pe' && !profile.isPe) activeSubTab = 'naesin';

  const mode = grades.mode === 'detail' ? 'detail' : 'simple';
  const overall = summarizeGradeRecords(grades, activeGroupFilter);
  const aRatio = overall.achievementCount ? r2(overall.achievementA/overall.achievementCount*100) : null;
  const myRange = overall.value != null && conversion ? fiveToNine(overall.value, conversion) : null;

  const semPoints = overall.points;

  const subTabsHtml = `
    <div class="seg-tabs" role="tablist" aria-label="성적 구분">
      <button class="seg-btn" type="button" role="tab" data-sub="naesin" aria-selected="${activeSubTab === 'naesin'}">내신 5등급</button>
      <button class="seg-btn" type="button" role="tab" data-sub="mock" aria-selected="${activeSubTab === 'mock'}">모의고사 9등급</button>
      ${profile.isPe ? `<button class="seg-btn" type="button" role="tab" data-sub="pe" aria-selected="${activeSubTab === 'pe'}">실기 기록</button>` : ''}
    </div>
  `;

  if (activeSubTab === 'naesin') {
    const semRows = grades.detail?.[activeSem] || [];
    root.innerHTML = `
      <div class="notice-bar">참고용, 합격 예측 아님. 원서는 선생님과 상담해요.</div>
      ${subTabsHtml}

      <section class="card">
        <div class="card-head">
          <h3 class="card-title">내 성적 분석 · 내신</h3>
          <span class="badge">${overall.source === 'detail' ? '상세 계산' : overall.source === 'simple' ? '간편 평균' : overall.source === 'mixed' ? '별도 계산' : '미입력'}</span>
        </div>
        <div class="kpi-row" style="grid-template-columns:repeat(2,minmax(0,1fr))">
          <div class="kpi-box"><span class="kpi-label">상세 학점 가중 평균 · 5등급</span><strong class="kpi-val">${overall.detailAvg?.toFixed(2) ?? '-'}</strong><small class="muted">${overall.detailSemesters}학기 · ${overall.detailCount}과목</small></div>
          <div class="kpi-box"><span class="kpi-label">간편 학기 평균 · 5등급</span><strong class="kpi-val">${overall.simpleAvg?.toFixed(2) ?? '-'}</strong><small class="muted">${overall.simpleSemesters}학기</small></div>
        </div>
        ${overall.source === 'mixed' ? '<p class="muted">간편·상세 기록은 계산 기준이 달라 하나의 평균으로 합치지 않아요.</p>' : ''}
        ${overall.overlap ? '<p class="muted">간편과 상세가 같은 학기에 있으면 추이 그래프는 입력된 상세 과목을 우선 표시해요. 두 계산 결과는 위에 각각 표시합니다. 일부 과목만 등록했다면 학기 전체 평균이 아니에요.</p>' : ''}
        ${buildTrendSvg(semPoints)}
        <p class="muted" style="font-size:.84rem;">${semPoints.filter(p=>p.value!=null).map(p=>`${p.sem}: ${p.source==='detail'?'상세 '+p.count+'과목':'간편'}`).join(' · ') || '등급을 입력하면 분석할 수 있어요.'}</p>
        ${overall.trend ? `<p><strong>최근 변화</strong> · ${overall.trend.previous.sem} → ${overall.trend.latest.sem}: ${overall.trend.delta==null?'간편·상세 방식이 달라 직접 비교하지 않아요.':describeChange(overall.trend.delta)}</p>` : '<p class="muted">두 학기 이상 입력하면 최근 변화를 확인할 수 있어요.</p>'}
        ${overall.groups.length ? `<div class="list-stack">
          ${overall.groups.length>1 && overall.groups[0].value<overall.groups.at(-1).value ? `<p><strong>강점 교과</strong> ${overall.groups.filter(g=>g.value===overall.groups[0].value).map(g=>g.name).join('·')} · <strong>집중할 교과</strong> ${overall.groups.filter(g=>g.value===overall.groups.at(-1).value).map(g=>g.name).join('·')}</p>` : '<p class="muted">입력 교과 간 강점·보완 구분에 필요한 차이가 부족해요.</p>'}
          ${overall.groups.map(g=>`<div class="row-item"><span>${g.name} <small class="muted">(${g.count}과목)</small></span><strong>${g.value.toFixed(2)}등급</strong></div>`).join('')}
          <p class="muted" style="font-size:.84rem;">입력한 상세 과목의 학점 가중 평균 비교예요. 과목 구성에 따라 달라질 수 있어요.</p>
        </div>` : '<p class="muted">상세 과목을 입력하면 교과별 강점과 보완점을 확인할 수 있어요.</p>'}
        <p><strong>성취도 A 비율</strong> · ${aRatio != null ? `${aRatio.toFixed(1)}% (${overall.achievementA}/${overall.achievementCount}과목)` : '미입력'}</p>
        <div class="field">
          <label for="group-filter">상세 반영 교과 조합</label>
          <select id="group-filter">
            ${GROUP_FILTERS.map((g) => `<option value="${g.id}" ${activeGroupFilter === g.id ? 'selected' : ''}>${g.label}</option>`).join('')}
          </select>
        </div>
        <p class="muted" style="font-size:0.84rem;">입력한 기록에 한한 분석이에요. 낮은 등급 숫자가 더 좋은 성적이며, 대학별 반영식이 아니에요. 성취도만 있는 과목은 평균에서 제외합니다. 상세 교과 조합을 고르면 간편 평균은 비교하지 않아요.</p>
      </section>

      <section class="card">
        <div class="card-head">
          <h3 class="card-title">내신 입력</h3>
          <div class="mode-switch">
            <button class="chip-btn ${mode === 'simple' ? 'active' : ''}" type="button" data-mode="simple">간편</button>
            <button class="chip-btn ${mode === 'detail' ? 'active' : ''}" type="button" data-mode="detail">상세</button>
          </div>
        </div>

        ${
          mode === 'simple'
            ? `
          <p class="muted">학기별 전과목 평균등급(1.00~5.00)을 기록하고 변화 추이를 확인해요.</p>
          <div class="sem-grid">
            ${SEMESTERS.map(
              (sem) => `
              <div class="field">
                <label for="simple-${sem}">${sem} 학기</label>
                <input id="simple-${sem}" data-simple-sem="${sem}" type="number" step="0.01" min="1" max="5" inputmode="decimal"
                  placeholder="예: 2.18" value="${escapeHtml(grades.simple?.[sem] ?? '')}" />
              </div>`
            ).join('')}
          </div>
          <button id="btn-save-simple" class="btn btn-primary" type="button">간편 평균 저장</button>
        `
            : `
          <div class="chip-row" role="tablist" aria-label="학기 선택">
            ${SEMESTERS.map(
              (sem) => `<button class="chip-btn ${activeSem === sem ? 'active' : ''}" type="button" data-sem="${sem}">${sem}</button>`
            ).join('')}
          </div>
          <p class="muted" style="font-size:0.84rem;">성취도만 있는 과목(석차등급 없음)은 평균 계산에서 자동으로 빠져요.</p>
          <form id="detail-add-form" class="sub-form">
            <div class="form-2col">
              <div class="field">
                <label for="d-group">교과</label>
                <select id="d-group">${SUBJECT_GROUPS.map((g) => `<option value="${g}">${g}</option>`).join('')}</select>
              </div>
              <div class="field">
                <label for="d-name">과목명</label>
                <input id="d-name" type="text" placeholder="예: 공통국어1" required />
              </div>
            </div>
            <div class="form-3col">
              <div class="field">
                <label for="d-credit">학점</label>
                <input id="d-credit" type="number" min="1" max="10" step="1" value="3" required />
              </div>
              <div class="field">
                <label for="d-grade">석차등급</label>
                <select id="d-grade">
                  <option value="">등급 없음</option>
                  <option value="1">1등급</option>
                  <option value="2">2등급</option>
                  <option value="3">3등급</option>
                  <option value="4">4등급</option>
                  <option value="5">5등급</option>
                </select>
              </div>
              <div class="field">
                <label for="d-ach">성취도</label>
                <select id="d-ach">${ACHIEVEMENTS.map((a) => `<option value="${a}">${a}</option>`).join('')}</select>
              </div>
            </div>
            <details class="opt-details">
              <summary>선택 항목 (원점수 · 과목평균 · 수강자 수)</summary>
              <div class="form-3col" style="margin-top:8px;">
                <div class="field"><label for="d-raw">원점수</label><input id="d-raw" type="number" step="0.1" inputmode="decimal" /></div>
                <div class="field"><label for="d-avg">과목평균</label><input id="d-avg" type="number" step="0.1" inputmode="decimal" /></div>
                <div class="field"><label for="d-cnt">수강자 수</label><input id="d-cnt" type="number" step="1" inputmode="numeric" /></div>
              </div>
            </details>
            <button class="btn btn-primary" type="submit">${activeSem} 과목 추가</button>
          </form>

          <div class="list-stack">
            ${
              semRows.length
                ? semRows
                    .map(
                      (r, idx) => `
                  <div class="row-item">
                    <div>
                      <strong>${escapeHtml(r.name)}</strong> <span class="muted">(${escapeHtml(r.group)} · ${escapeHtml(r.credit)}학점)</span><br />
                      <span class="muted" style="font-size:0.84rem;">등급: ${r.grade ? `${r.grade}등급` : '없음(평균 제외)'} · 성취도: ${escapeHtml(r.achievement || '-')}</span>
                    </div>
                    <button class="icon-btn" type="button" data-del-row="${idx}" aria-label="과목 삭제">삭제</button>
                  </div>`
                    )
                    .join('')
                : '<p class="muted">아직 추가된 과목이 없어요.</p>'
            }
          </div>
        `
        }
      </section>

      ${matchedSearchHtml(ctx, profile, 'susi')}
      <section class="card">
        <details class="opt-details"><summary>과거 9등급 참고 범위 (선택)</summary>
        <div class="card-head">
          <h3 class="card-title">과거 9등급 입결 참고</h3>
          <span class="badge">참고 · 예측 아님</span>
        </div>
        <div class="field">
          <label for="quick-cut9">공식 과거 입결의 내신 9등급 컷 (1.00~9.00)</label>
          <input id="quick-cut9" type="number" step="0.01" min="1" max="9" placeholder="예: 3.90" value="${escapeHtml(lastCut9 ?? '')}" inputmode="decimal" />
        </div>
        <button id="btn-check-cut" class="btn" type="button">참고 수치 표시</button>
        <div class="preview-result">
          ${
            myRange && lastCut9!=null
              ? `<div><strong>내신 9등급 참고 범위</strong> ${escapeHtml(formatRange(myRange))}<br><strong>직접 입력한 과거 컷</strong> ${escapeHtml(lastCut9.toFixed(2))}<br><span class="muted">서로 다른 기준이므로 합격 여부를 판정하거나 직접 비교할 수 없어요.</span></div>`
              : '<span class="muted">내신과 공식 과거 컷을 입력하면 참고 수치만 표시해요.</span>'
          }
        </div>
        <div class="card-foot">참고 범위 출처: 경기도교육청 수시NAVI · 공식 2028 등급 환산 기준이 아니며 합격선 예측에 쓰지 않아요.</div>
        </details>
      </section>
    `;

    root.querySelector('#group-filter').addEventListener('change', (e) => {
      activeGroupFilter = e.target.value;
      renderGradesView(root, ctx);
    });

    root.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setStudentData('grades', { ...grades, mode: btn.dataset.mode });
        renderGradesView(root, ctx);
      });
    });

    if (mode === 'simple') {
      root.querySelector('#btn-save-simple').addEventListener('click', () => {
        const nextSimple = { ...(grades.simple || {}) };
        let invalid = false;
        root.querySelectorAll('[data-simple-sem]').forEach((inp) => {
          const val = inp.value.trim();
          if (!val) {
            delete nextSimple[inp.dataset.simpleSem];
          } else {
            const num = Number(val);
            if (Number.isNaN(num) || num < 1 || num > 5) invalid = true;
            else nextSimple[inp.dataset.simpleSem] = r2(num);
          }
        });
        if (invalid) {
          showToast('5등급 평균은 1.00~5.00 사이로 입력해 주세요.');
          return;
        }
        setStudentData('grades', { ...grades, simple: nextSimple });
        showToast('간편 내신 평균을 저장했어요.');
        renderGradesView(root, ctx);
      });
    } else {
      root.querySelectorAll('[data-sem]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeSem = btn.dataset.sem;
          renderGradesView(root, ctx);
        });
      });

      root.querySelector('#detail-add-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const row = {
          group: root.querySelector('#d-group').value,
          name: root.querySelector('#d-name').value.trim(),
          credit: Number(root.querySelector('#d-credit').value || 1),
          grade: root.querySelector('#d-grade').value ? Number(root.querySelector('#d-grade').value) : null,
          achievement: root.querySelector('#d-ach').value,
          rawScore: root.querySelector('#d-raw').value ? Number(root.querySelector('#d-raw').value) : null,
          subjectAvg: root.querySelector('#d-avg').value ? Number(root.querySelector('#d-avg').value) : null,
          students: root.querySelector('#d-cnt').value ? Number(root.querySelector('#d-cnt').value) : null
        };
        const nextDetail = { ...(grades.detail || {}) };
        nextDetail[activeSem] = [...(nextDetail[activeSem] || []), row];
        setStudentData('grades', { ...grades, detail: nextDetail });
        showToast(`${activeSem} 과목을 추가했어요.`);
        renderGradesView(root, ctx);
      });

      root.querySelectorAll('[data-del-row]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.delRow);
          const nextDetail = { ...(grades.detail || {}) };
          nextDetail[activeSem] = (nextDetail[activeSem] || []).filter((_, i) => i !== idx);
          setStudentData('grades', { ...grades, detail: nextDetail });
          showToast('과목을 삭제했어요.');
          renderGradesView(root, ctx);
        });
      });
    }

    root.querySelector('#btn-check-cut').addEventListener('click', () => {
      const rawVal = Number(root.querySelector('#quick-cut9').value);
      if (Number.isNaN(rawVal) || rawVal < 1 || rawVal > 9) {
        showToast('입결 9등급 컷은 1.00~9.00 사이로 입력해 주세요.');
        return;
      }
      lastCut9 = r2(rawVal);
      renderGradesView(root, ctx);
    });
  } else if (activeSubTab === 'mock') {
    const mockSummary = summarizeMocks(mocks);
    const latestMock = mockSummary.latest;
    const minRes = calcCsatMin(latestMock, lastCond);

    root.innerHTML = `
      <div class="notice-bar">모의고사 성적은 내 기기에만 저장돼요. 대학별 수능최저는 공식 모집요강에서 확인해요.</div>
      ${subTabsHtml}

      <section class="card">
        <div class="card-head"><h3 class="card-title">내 성적 분석 · 모의고사</h3><span class="badge">9등급</span></div>
        ${latestMock ? `<p><strong>${escapeHtml(latestMock.name)}</strong> (${escapeHtml(latestMock.date)})</p>
          <p class="muted">${mockSummary.previous ? `이전 회차: ${escapeHtml(mockSummary.previous.name)} (${escapeHtml(mockSummary.previous.date)})` : '다른 날짜의 회차를 추가하면 영역별 변화를 표시해요.'}</p>
          <div class="list-stack">${mockSummary.areas.map(a=>`<div class="row-item"><strong>${a.name}</strong><span>${a.current==null?'미입력':a.current+'등급'} <small class="muted">${a.delta==null?'':`· ${describeChange(a.delta)}`}</small></span></div>`).join('')}</div>
          <p class="muted" style="font-size:.84rem;">같은 영역의 등급 변화만 비교해요. 숫자가 작을수록 좋은 등급이며 시험 난이도 차이를 반영한 분석은 아니에요.</p>` : '<p class="muted">시험일과 성적을 입력하면 영역별 성적을 분석할 수 있어요.</p>'}
      </section>
      ${matchedSearchHtml(ctx, profile, 'jeongsi')}
      <section class="card">
        <div class="card-head">
          <h3 class="card-title">수능최저 연습 계산기</h3>
          <span class="badge">참고 · 예측 아님</span>
        </div>
        <p class="notice-bar">입력한 조건에서 좋은 영역부터 단순 합산하는 연습이에요. 필수 수학·영어 조건, 통합사회·통합과학 별도 반영, 대학별 소수 처리 등을 검사하지 않아요. 계산 결과가 기준 이내여도 실제 대학의 수능최저 충족을 보장하지 않아요.</p>
        <p class="muted">${latestMock ? `최근 회차 기준: ${escapeHtml(latestMock.name)} (${escapeHtml(latestMock.date)})` : '아래에서 모의고사 회차를 추가해 주세요.'}</p>
        <div class="form-2col">
          <div class="field">
            <label for="c-n">반영 영역 수 (n)</label>
            <select id="c-n">
              ${[1, 2, 3, 4].map((v) => `<option value="${v}" ${lastCond.n === v ? 'selected' : ''}>${v}개 영역</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="c-k">등급 합 기준 (k 이하)</label>
            <input id="c-k" type="number" min="1" max="36" value="${lastCond.k}" inputmode="numeric" />
          </div>
        </div>
        <div class="form-2col">
          <div class="field">
            <label for="c-inq">탐구 반영</label>
            <select id="c-inq">
              <option value="best1" ${lastCond.inquiryMode === 'best1' ? 'selected' : ''}>잘 본 1과목</option>
              <option value="avg2" ${lastCond.inquiryMode === 'avg2' ? 'selected' : ''}>2과목 평균</option>
            </select>
          </div>
          <div class="field">
            <label for="c-his">한국사 조건 (m등급 이내)</label>
            <select id="c-his">
              <option value="0" ${lastCond.historyMax === 0 ? 'selected' : ''}>조건 없음</option>
              ${[1, 2, 3, 4, 5].map((v) => `<option value="${v}" ${lastCond.historyMax === v ? 'selected' : ''}>${v}등급 이내</option>`).join('')}
            </select>
          </div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer;">
          <input id="c-eng" type="checkbox" ${lastCond.includeEnglish ? 'checked' : ''} style="width:18px;height:18px;" />
          <span>영어 영역 포함</span>
        </label>
        <button id="btn-calc-min" class="btn btn-primary" type="button">연습 조건 계산</button>
        <div class="preview-result">
          <strong>${escapeHtml(minRes.message)}</strong>
          ${minRes.picked ? `<span class="muted" style="font-size:0.84rem;">선택 영역: ${minRes.picked.map((p) => `${escapeHtml(p.name)} ${p.val}`).join(' + ')}</span>` : ''}
        </div>
      </section>

      <section class="card">
        <h3 class="card-title">모의고사 9등급 입력</h3>
        <form id="mock-add-form" class="sub-form">
          <div class="form-2col">
            <div class="field"><label for="m-date">시험일</label><input id="m-date" type="date" value="2027-03-25" required /></div>
            <div class="field"><label for="m-name">회차명</label><input id="m-name" type="text" placeholder="예: 3월 학력평가" required /></div>
          </div>
          <div class="form-3col">
            <div class="field"><label for="m-kor">국어(1~9)</label><input id="m-kor" type="number" min="1" max="9" required /></div>
            <div class="field"><label for="m-math">수학(1~9)</label><input id="m-math" type="number" min="1" max="9" required /></div>
            <div class="field"><label for="m-eng">영어(1~9)</label><input id="m-eng" type="number" min="1" max="9" required /></div>
          </div>
          <div class="form-3col">
            <div class="field"><label for="m-soc">통합사회</label><input id="m-soc" type="number" min="1" max="9" required /></div>
            <div class="field"><label for="m-sci">통합과학</label><input id="m-sci" type="number" min="1" max="9" required /></div>
            <div class="field"><label for="m-his">한국사</label><input id="m-his" type="number" min="1" max="9" required /></div>
          </div>
          <details class="opt-details">
            <summary>백분위 입력 (선택)</summary>
            <div class="form-2col" style="margin-top:8px;">
              <div class="field"><label for="m-p-kor">국어 백분위</label><input id="m-p-kor" type="number" min="0" max="100" /></div>
              <div class="field"><label for="m-p-math">수학 백분위</label><input id="m-p-math" type="number" min="0" max="100" /></div>
            </div>
          </details>
          <button class="btn btn-primary" type="submit">모의고사 저장</button>
        </form>
      </section>

      <section class="card">
        <h3 class="card-title">저장된 회차 (${mocks.length}건)</h3>
        <div class="list-stack">
          ${
            mocks.length
              ? mocks
                  .map(
                    (m, idx) => `
                <div class="row-item">
                  <div>
                    <strong>${escapeHtml(m.name)}</strong> <span class="muted">(${escapeHtml(m.date)})</span><br />
                    <span class="muted" style="font-size:0.84rem;">국 ${m.kor} · 수 ${m.math} · 영 ${m.eng} · 사 ${m.soc} · 과 ${m.sci} · 한 ${m.his}</span>
                  </div>
                  <button class="icon-btn" type="button" data-del-mock="${idx}">삭제</button>
                </div>`
                  )
                  .join('')
              : '<p class="muted">저장된 모의고사가 없어요.</p>'
          }
        </div>
      </section>
    `;

    root.querySelector('#btn-calc-min').addEventListener('click', () => {
      lastCond = {
        n: Number(root.querySelector('#c-n').value),
        k: Number(root.querySelector('#c-k').value),
        inquiryMode: root.querySelector('#c-inq').value,
        historyMax: Number(root.querySelector('#c-his').value),
        includeEnglish: root.querySelector('#c-eng').checked
      };
      renderGradesView(root, ctx);
    });

    root.querySelector('#mock-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const item = {
        date: root.querySelector('#m-date').value,
        name: root.querySelector('#m-name').value.trim(),
        kor: Number(root.querySelector('#m-kor').value),
        math: Number(root.querySelector('#m-math').value),
        eng: Number(root.querySelector('#m-eng').value),
        soc: Number(root.querySelector('#m-soc').value),
        sci: Number(root.querySelector('#m-sci').value),
        his: Number(root.querySelector('#m-his').value),
        pctKor: root.querySelector('#m-p-kor').value ? Number(root.querySelector('#m-p-kor').value) : null,
        pctMath: root.querySelector('#m-p-math').value ? Number(root.querySelector('#m-p-math').value) : null
      };
      setStudentData('mocks', [...mocks, item]);
      showToast('모의고사 성적을 저장했어요.');
      renderGradesView(root, ctx);
    });

    root.querySelectorAll('[data-del-mock]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.delMock);
        setStudentData('mocks', mocks.filter((_, i) => i !== idx));
        showToast('모의고사 기록을 삭제했어요.');
        renderGradesView(root, ctx);
      });
    });
  } else {
    root.innerHTML = `${subTabsHtml}<div id="grades-pe-slot" class="list-stack"></div>`;
    renderPeRecordsView(root.querySelector('#grades-pe-slot'), ctx);
  }

  const searchForm = root.querySelector('#matched-search-form');
  searchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    ctx.onGoCutoffs?.(root.querySelector('#matched-query').value.trim(), {
      round:root.querySelector('#matched-round').value,
      region:root.querySelector('#matched-region').value
    });
  });
  root.querySelectorAll('[data-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSubTab = btn.dataset.sub;
      renderGradesView(root, ctx);
    });
  });
}
