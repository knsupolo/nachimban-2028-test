/**
 * 2028 내 입시 나침반 — 대학별 입결 참고 (cutoffs.js)
 * - 대학 목록(data/admissions/index.json)은 처음에 불러옴
 * - 권역별 입결(data/cutoffs/{region}.json)은 탭 선택 시 나중에 지연 로딩!
 * - JSON에는 9등급 원값(p50·p70)만 두고, 5등급 환산값은 실시간 계산 + '(보간)' 표시
 */
import { nineToFive, formatG5 } from '../convert.js?v=0.5.0';

const regionCache = new Map();
let activeRegion = 'capital';
let cutoffSearch = '';
let mode = 'cutoffs'; // 'cutoffs' | 'campuses'

export async function loadRegionCutoffs(regionKey) {
  if (regionCache.has(regionKey)) return regionCache.get(regionKey);
  const res = await fetch(`./data/cutoffs/${regionKey}.json?v=0.5.0`, { cache: 'default' });
  if (!res.ok) throw new Error(`${regionKey} 입결을 불러오지 못했어요.`);
  const data = await res.json();
  regionCache.set(regionKey, data);
  return data;
}

export function formatCutoffRow(row, conversion) {
  const raw9 = row.p70 != null ? row.p70 : row.p50;
  const g5Res = raw9 != null && conversion ? nineToFive(Number(raw9), conversion) : null;
  return {
    metricLabel: row.p70 != null ? '70% 컷' : row.p50 != null ? '50% 컷' : '준비 중',
    raw9,
    g5Text: g5Res ? formatG5(g5Res) : '-'
  };
}

export async function renderCutoffsView(root, ctx) {
  const { escapeHtml, admissionsIndex, conversion } = ctx;
  const regions = admissionsIndex?.regions || [
    { id: 'capital', name: '수도권' },
    { id: 'chungcheong', name: '충청권' },
    { id: 'gangwon', name: '강원권' },
    { id: 'yeongnam', name: '영남권' },
    { id: 'honam', name: '호남권' },
    { id: 'jeju', name: '제주권' }
  ];

  root.innerHTML = `
    <div class="notice-bar">참고용, 합격 예측 아님. 전년도(2026) 9등급 원값만 저장하고 5등급 환산은 앱이 실시간으로 계산해요.</div>

    <section class="card">
      <div class="seg-tabs" role="tablist" aria-label="입결 보기 모드">
        <button class="seg-btn" type="button" data-cmode="cutoffs" aria-selected="${mode === 'cutoffs'}">권역별 입결</button>
        <button class="seg-btn" type="button" data-cmode="campuses" aria-selected="${mode === 'campuses'}">전체 대학 (${admissionsIndex?.campusCount || 202})</button>
      </div>
      <div class="field">
        <label for="cutoff-search">대학·전형·모집단위 검색</label>
        <input id="cutoff-search" type="text" placeholder="예: 서울대, 컴퓨터, 교과" value="${escapeHtml(cutoffSearch)}" />
      </div>
      <div class="chip-row" role="tablist" aria-label="권역 선택">
        ${regions
          .map(
            (r) => `<button class="chip-btn ${activeRegion === r.id ? 'active' : ''}" type="button" data-creg="${escapeHtml(r.id)}">
              ${escapeHtml(r.name)}
            </button>`
          )
          .join('')}
      </div>
      <div class="card-foot" id="cutoff-status">불러오는 중...</div>
    </section>

    <div class="list-stack" id="cutoff-list"></div>
  `;

  const statusEl = root.querySelector('#cutoff-status');
  const listEl = root.querySelector('#cutoff-list');

  root.querySelectorAll('[data-cmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.cmode;
      renderCutoffsView(root, ctx);
    });
  });

  root.querySelectorAll('[data-creg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRegion = btn.dataset.creg;
      renderCutoffsView(root, ctx);
    });
  });

  root.querySelector('#cutoff-search').addEventListener('input', (e) => {
    cutoffSearch = e.target.value;
    renderCutoffsListOnly();
  });

  let loadedData = null;
  if (mode === 'cutoffs') {
    try {
      loadedData = await loadRegionCutoffs(activeRegion);
    } catch {
      statusEl.textContent = '이 권역 입결 파일을 아직 불러오지 못했어요.';
      return;
    }
  }

  function renderCutoffsListOnly() {
    const q = cutoffSearch.trim().toLowerCase();
    if (mode === 'campuses') {
      const campuses = (admissionsIndex?.campuses || []).filter((c) => {
        if (c.region !== activeRegion) return false;
        if (!q) return true;
        return `${c.univ} ${c.campus} ${c.regionName}`.toLowerCase().includes(q);
      });
      statusEl.textContent = `${campuses.length}개 캠퍼스 표시 중 (어디가 공식 목록)`;
      listEl.innerHTML = campuses.length
        ? campuses
            .map(
              (c) => `
            <div class="row-item">
              <div>
                <strong>${escapeHtml(c.univ)}</strong> <span class="muted">(${escapeHtml(c.campus)})</span><br />
                <span class="muted" style="font-size:0.82rem;">${c.hasCutoffs ? '수시 입결 포함됨' : '입결 준비 중'}</span>
              </div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;">
                ${c.gradeAndAchievement ? '<span class="badge">성취도 반영</span>' : ''}
                ${c.hasCutoffs ? '<span class="badge">예상</span>' : '<span class="badge">준비 중</span>'}
              </div>
            </div>`
            )
            .join('')
        : '<section class="card"><p class="muted">검색 결과가 없어요.</p></section>';
      return;
    }

    const items = (loadedData?.items || []).filter((row) => {
      if (!q) return true;
      return `${row.univ} ${row.track} ${row.trackName} ${row.unit}`.toLowerCase().includes(q);
    });
    const shown = items.slice(0, 60);
    statusEl.textContent = `${loadedData?.regionName || ''} ${items.length}행 중 ${shown.length}행 표시 (9등급 원값 → 5등급 실시간 환산)`;

    listEl.innerHTML = shown.length
      ? shown
          .map((row) => {
            const fmt = formatCutoffRow(row, conversion);
            return `
              <article class="card">
                <div class="card-head">
                  <div>
                    <h3 class="card-title">${escapeHtml(row.univ)} · ${escapeHtml(row.unit || '전체')}</h3>
                    <span class="muted" style="font-size:0.82rem;">${escapeHtml(row.trackName)} (${escapeHtml(row.track)})</span>
                  </div>
                  <span class="badge">${escapeHtml(row.status || '예상')}</span>
                </div>
                <div class="kpi-row">
                  <div class="kpi-box">
                    <span class="kpi-label">${escapeHtml(fmt.metricLabel)} (9등급)</span>
                    <strong class="kpi-val">${fmt.raw9 != null ? Number(fmt.raw9).toFixed(2) : '-'}</strong>
                  </div>
                  <div class="kpi-box">
                    <span class="kpi-label">5등급 환산</span>
                    <strong class="kpi-val" style="font-size:1.05rem;">${escapeHtml(fmt.g5Text)}</strong>
                  </div>
                  <div class="kpi-box">
                    <span class="kpi-label">경쟁률</span>
                    <strong class="kpi-val" style="font-size:1.05rem;">${row.competition != null ? escapeHtml(String(row.competition)) : '-'}</strong>
                  </div>
                </div>
                <div class="chip-row">
                  ${row.track === '종합' ? '<span class="badge">종합은 등급만으로 판단 어려워요</span>' : ''}
                  ${row.gradeAndAchievement ? '<span class="badge">성취도 반영 대학</span>' : ''}
                </div>
                <div class="card-foot">${escapeHtml(row.year)}학년도 · ${escapeHtml(row.source)} · 확인 ${escapeHtml(row.checked)}</div>
              </article>`;
          })
          .join('')
      : '<section class="card"><p class="muted">검색 결과가 없어요.</p></section>';
  }

  renderCutoffsListOnly();
}
