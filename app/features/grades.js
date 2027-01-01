/**
 * 2028 내 입시 나침반 — 내 성적 (내신 5등급·성취도 / 모의고사 9등급 / 수능최저 계산기 / 실기 탭 토글)
 */
import { getStudentData, setStudentData } from '../storage.js?v=0.3.0';
import { fiveToNine, judge, gradeAvg, formatRange, r2 } from '../convert.js?v=0.3.0';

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
      if (!filter.groups || filter.groups.includes(row.group)) {
        all.push({ ...row, semester: sem });
      }
    });
  });
  return all;
}

export function calcDetailAvg(detailMap, groupFilterId = 'all') {
  const subjects = flattenDetailSubjects(detailMap, groupFilterId).map((x) => ({
    grade: x.grade === '' || x.grade == null ? null : Number(x.grade),
    credit: Number(x.credit || 0)
  }));
  return gradeAvg(subjects);
}

export function calcAchievementARatio(detailMap, groupFilterId = 'all') {
  const subjects = flattenDetailSubjects(detailMap, groupFilterId).filter(
    (x) => x.achievement && ACHIEVEMENTS.includes(x.achievement)
  );
  if (!subjects.length) return null;
  const aCount = subjects.filter((x) => x.achievement === 'A').length;
  return r2((aCount / subjects.length) * 100);
}

export function getEffectiveSemesterAvg(gradesData, sem) {
  const detailRows = gradesData?.detail?.[sem] || [];
  const dAvg = gradeAvg(
    detailRows.map((x) => ({
      grade: x.grade === '' || x.grade == null ? null : Number(x.grade),
      credit: Number(x.credit || 0)
    }))
  );
  if (dAvg != null) return { value: dAvg, source: 'detail' };

  const simpleVal = gradesData?.simple?.[sem];
  if (simpleVal !== '' && simpleVal != null) {
    const num = Number(simpleVal);
    if (!Number.isNaN(num) && num >= 1 && num <= 5) return { value: r2(num), source: 'simple' };
  }
  return { value: null, source: 'none' };
}

export function getOverallAvg(gradesData, groupFilterId = 'all') {
  const hasDetail = flattenDetailSubjects(gradesData?.detail, groupFilterId).some(
    (x) => x.grade !== '' && x.grade != null && Number(x.grade) >= 1 && Number(x.grade) <= 5
  );
  if (hasDetail) {
    return { value: calcDetailAvg(gradesData.detail, groupFilterId), source: 'detail' };
  }
  const simpleVals = SEMESTERS.map((s) => gradesData?.simple?.[s])
    .filter((v) => v !== '' && v != null)
    .map(Number)
    .filter((n) => !Number.isNaN(n) && n >= 1 && n <= 5);
  if (!simpleVals.length) return { value: null, source: 'none' };
  return {
    value: r2(simpleVals.reduce((a, b) => a + b, 0) / simpleVals.length),
    source: 'simple'
  };
}

/**
 * 수능최저 계산기 (최근 모의고사 1회 기준)
 * @param {object} mock { kor, math, eng, soc, sci, his }
 * @param {object} cond { n, k, includeEnglish, inquiryMode: 'best1'|'avg2', historyMax }
 */
export function calcCsatMin(mock, cond) {
  if (!mock) return { ok: false, reason: 'no_mock', message: '모의고사 성적을 먼저 입력해 주세요.' };
  const n = Math.max(1, Math.min(4, Number(cond.n || 3)));
  const k = Number(cond.k || 7);
  const includeEnglish = Boolean(cond.includeEnglish);
  const inquiryMode = cond.inquiryMode === 'avg2' ? 'avg2' : 'best1';
  const historyMax = Number(cond.historyMax || 0);

  const hisVal = mock.his != null && mock.his !== '' ? Number(mock.his) : null;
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
  if (mock.kor != null && mock.kor !== '') pool.push({ name: '국어', val: Number(mock.kor) });
  if (mock.math != null && mock.math !== '') pool.push({ name: '수학', val: Number(mock.math) });
  if (includeEnglish && mock.eng != null && mock.eng !== '') {
    pool.push({ name: '영어', val: Number(mock.eng) });
  }

  const soc = mock.soc != null && mock.soc !== '' ? Number(mock.soc) : null;
  const sci = mock.sci != null && mock.sci !== '' ? Number(mock.sci) : null;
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
      ? `충족했어요! (${n}합 ${sum} ≤ ${k})`
      : `최저까지 ${diff.toFixed(2)}등급 남았어요. (${n}합 ${sum} / 기준 ${k})`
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

  const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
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
    ${coords.length > 1 ? `<polyline fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${poly}"/>` : ''}
    ${dots}
    ${labels}
  </svg>`;
}

/* ---------------- 화면 렌더링 ---------------- */

let activeSubTab = 'naesin'; // 'naesin' | 'mock' | 'pe'
let activeGroupFilter = 'all';
let activeSem = '2-1';
let lastCut9 = 3.9;
let lastCond = { n: 3, k: 7, includeEnglish: true, inquiryMode: 'best1', historyMax: 4 };

export function renderGradesView(root, ctx) {
  const { escapeHtml, showToast, conversion, judgeSettings } = ctx;
  const profile = getStudentData('profile');
  const grades = getStudentData('grades');
  const mocks = getStudentData('mocks');

  if (activeSubTab === 'pe' && !profile.isPe) activeSubTab = 'naesin';

  const mode = grades.mode === 'detail' ? 'detail' : 'simple';
  const overall = getOverallAvg(grades, activeGroupFilter);
  const aRatio = calcAchievementARatio(grades.detail, activeGroupFilter);
  const myRange = overall.value != null && conversion ? fiveToNine(overall.value, conversion) : null;

  const semPoints = SEMESTERS.map((sem) => {
    const eff = getEffectiveSemesterAvg(grades, sem);
    return { sem, value: eff.value, source: eff.source };
  });

  const subTabsHtml = `
    <div class="seg-tabs" role="tablist" aria-label="성적 구분">
      <button class="seg-btn" type="button" role="tab" data-sub="naesin" aria-selected="${activeSubTab === 'naesin'}">내신 5등급</button>
      <button class="seg-btn" type="button" role="tab" data-sub="mock" aria-selected="${activeSubTab === 'mock'}">모의고사 9등급</button>
      ${profile.isPe ? `<button class="seg-btn" type="button" role="tab" data-sub="pe" aria-selected="${activeSubTab === 'pe'}">실기 기록</button>` : ''}
    </div>
  `;

  if (activeSubTab === 'naesin') {
    const semRows = grades.detail?.[activeSem] || [];
    const jRes = myRange ? judge(Number.isNaN(lastCut9) ? null : lastCut9, myRange, judgeSettings) : null;
    const jBadgeClass =
      jRes?.label === '안정'
        ? 'badge-verdict-safe'
        : jRes?.label === '적정'
        ? 'badge-verdict-fit'
        : 'badge-verdict-reach';

    root.innerHTML = `
      <div class="notice-bar">참고용, 합격 예측 아님. 원서는 선생님과 상담해요.</div>
      ${subTabsHtml}

      <section class="card">
        <div class="card-head">
          <h3 class="card-title">내신 요약</h3>
          <span class="badge">${overall.source === 'detail' ? '상세 계산' : overall.source === 'simple' ? '간편 평균' : '미입력'}</span>
        </div>
        <div class="kpi-row">
          <div class="kpi-box">
            <span class="kpi-label">평균 등급</span>
            <strong class="kpi-val">${overall.value != null ? overall.value.toFixed(2) : '-'}</strong>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">9등급 환산</span>
            <strong class="kpi-val" style="font-size:1.05rem;">${myRange ? escapeHtml(formatRange(myRange)) : '-'}</strong>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">성취도 A 비율</span>
            <strong class="kpi-val">${aRatio != null ? `${aRatio.toFixed(1)}%` : '-'}</strong>
          </div>
        </div>
        ${buildTrendSvg(semPoints)}
        <div class="field">
          <label for="group-filter">상세 반영 교과 조합</label>
          <select id="group-filter">
            ${GROUP_FILTERS.map((g) => `<option value="${g.id}" ${activeGroupFilter === g.id ? 'selected' : ''}>${g.label}</option>`).join('')}
          </select>
        </div>
        <p class="muted" style="font-size:0.84rem;">대학마다 반영 교과와 성취도 반영 방식이 달라요. 성취도만 있는 과목은 평균에서 빠져요.</p>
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
          <p class="muted">학기별 전과목 평균등급(1.00~5.00)만 넣어도 바로 환산·판정할 수 있어요.</p>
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

      <section class="card">
        <div class="card-head">
          <h3 class="card-title">입결 9등급 컷 비교 체험</h3>
          <span class="badge">확정</span>
        </div>
        <div class="field">
          <label for="quick-cut9">비교할 입결 9등급 컷 (1.00~9.00, 예: 3.90)</label>
          <input id="quick-cut9" type="number" step="0.01" min="1" max="9" value="${escapeHtml(lastCut9)}" inputmode="decimal" />
        </div>
        <button id="btn-check-cut" class="btn" type="button">판정 확인</button>
        <div class="preview-result">
          ${
            jRes
              ? `<div>판정: <span class="badge ${jBadgeClass}">${escapeHtml(jRes.label)}</span>
                ${jRes.d != null ? `<span class="muted"> (차이 ${jRes.d > 0 ? '+' : ''}${jRes.d.toFixed(2)})</span>` : ''}
                ${jRes.note ? ` <span class="text-accent">${escapeHtml(jRes.note)}</span>` : ''}</div>`
              : '<span class="muted">내신 평균등급을 먼저 입력하면 판정이 표시돼요.</span>'
          }
        </div>
        <div class="card-foot">출처: 경기도교육청 수시NAVI · 전수조사 자료가 아니므로 고교 특성에 따라 차이가 있을 수 있어요.</div>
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
    const latestMock = mocks.length ? [...mocks].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0] : null;
    const minRes = calcCsatMin(latestMock, lastCond);

    root.innerHTML = `
      <div class="notice-bar">모의고사 성적은 이 폰에만 저장돼요. 수능최저 충족 여부는 참고용이에요.</div>
      ${subTabsHtml}

      <section class="card">
        <div class="card-head">
          <h3 class="card-title">수능최저 계산기</h3>
          <span class="badge">확정</span>
        </div>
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
        <button id="btn-calc-min" class="btn btn-primary" type="button">충족 여부 계산</button>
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
    root.innerHTML = `
      ${subTabsHtml}
      <section class="card">
        <div class="card-head">
          <h3 class="card-title">체대 실기 기록</h3>
        </div>
        <p class="muted">실기 기록 입력·추이 그래프와 체대 바이블 상세는 3단계에서 연결할게요.</p>
      </section>
    `;
  }

  root.querySelectorAll('[data-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSubTab = btn.dataset.sub;
      renderGradesView(root, ctx);
    });
  });
}
