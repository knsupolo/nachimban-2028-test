/**
 * 2028 내 입시 나침반 — 체육교사 임용 실기·절차 안내 (pe_exam.js)
 * - '진로 확장 · 참고용' 배지로 체대 입시 정보와 명확히 구분
 * - 시·도교육청 공식 공고에서 확인한 값만 표시, 미확인 값은 '확인 필요'로 표시
 */

export function filterPeExamRegions(regions, query, statusFilter) {
  const q = String(query || '').trim().toLowerCase();
  return (regions || []).filter((r) => {
    if (statusFilter === 'confirmed' && r.status === '공고 확인 필요') return false;
    if (statusFilter === 'pending' && r.status !== '공고 확인 필요') return false;
    if (!q) return true;
    return `${r.region} ${r.group} ${r.events || ''} ${r.schedule || ''} ${r.to || ''}`
      .toLowerCase()
      .includes(q);
  });
}

export function displayOrPending(val) {
  if (val == null || String(val).trim() === '') return '확인 필요';
  return String(val);
}

let examQuery = '';
let examStatus = 'all'; // 'all' | 'confirmed' | 'pending'

export function renderPeExamView(root, ctx) {
  const { escapeHtml, peExamData } = ctx;
  const steps = peExamData?.overviewSteps || [];
  const regions = peExamData?.regions || [];
  const filtered = filterPeExamRegions(regions, examQuery, examStatus);

  const confirmedCount = regions.filter((r) => r.status !== '공고 확인 필요').length;
  const pendingCount = regions.length - confirmedCount;

  root.innerHTML = `
    <div class="notice-bar">
      <span class="badge">${escapeHtml(peExamData?.badge || '진로 확장 · 참고용')}</span>
      ${escapeHtml(peExamData?.notice || '체육교사 임용시험 절차·실기 참고용 안내예요.')}
    </div>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">중등 체육교사 임용 절차 한눈에</h3>
        <span class="badge">참고용</span>
      </div>
      <div class="list-stack">
        ${steps
          .map(
            (s) => `
          <div class="row-item" style="flex-direction:column;align-items:stretch;">
            <strong>${escapeHtml(s.step)}</strong>
            <span class="muted" style="font-size:0.86rem;">${escapeHtml(s.desc)}</span>
          </div>`
          )
          .join('')}
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">전국 17개 시·도교육청 공고 현황</h3>
        <span class="badge">확인 ${confirmedCount} · 대기 ${pendingCount}</span>
      </div>
      <div class="field">
        <label for="pe-exam-search">지역·종목 검색</label>
        <input id="pe-exam-search" type="text" placeholder="예: 서울, 경기, 허들" value="${escapeHtml(examQuery)}" />
      </div>
      <div class="chip-row" role="tablist" aria-label="공고 상태 필터">
        <button class="chip-btn ${examStatus === 'all' ? 'active' : ''}" type="button" data-es="all">전체 (${regions.length})</button>
        <button class="chip-btn ${examStatus === 'confirmed' ? 'active' : ''}" type="button" data-es="confirmed">공고 확인 (${confirmedCount})</button>
        <button class="chip-btn ${examStatus === 'pending' ? 'active' : ''}" type="button" data-es="pending">공고 확인 필요 (${pendingCount})</button>
      </div>
    </section>

    <div class="list-stack">
      ${filtered
        .map(
          (r) => `
        <article class="card">
          <div class="card-head">
            <div>
              <h3 class="card-title">${escapeHtml(r.region)}</h3>
              <span class="muted" style="font-size:0.8rem;">${escapeHtml(r.group)} · ${escapeHtml(r.year)}학년도</span>
            </div>
            <span class="badge ${r.status === '공식 확인' ? 'badge-verdict-safe' : ''}">${escapeHtml(r.status)}</span>
          </div>
          <div class="preview-result" style="font-size:0.88rem;">
            <div><strong>일정:</strong> ${escapeHtml(displayOrPending(r.schedule))}</div>
            <div><strong>실기 종목:</strong> ${escapeHtml(displayOrPending(r.events))}</div>
            <div><strong>배점·구성:</strong> ${escapeHtml(displayOrPending(r.scoring))}</div>
            <div><strong>선발 TO:</strong> ${escapeHtml(displayOrPending(r.to))}</div>
            <div><strong>지원율/경쟁률:</strong> ${escapeHtml(displayOrPending(r.competition))}</div>
            <div><strong>합격선:</strong> ${escapeHtml(displayOrPending(r.cutoff))}</div>
          </div>
          <div class="card-foot">
            출처: ${escapeHtml(r.source)} · 확인 ${escapeHtml(r.checked)}
          </div>
        </article>`
        )
        .join('')}
    </div>
  `;

  root.querySelector('#pe-exam-search').addEventListener('input', (e) => {
    examQuery = e.target.value;
    renderPeExamView(root, ctx);
    const inp = root.querySelector('#pe-exam-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });

  root.querySelectorAll('[data-es]').forEach((btn) => {
    btn.addEventListener('click', () => {
      examStatus = btn.dataset.es;
      renderPeExamView(root, ctx);
    });
  });
}
