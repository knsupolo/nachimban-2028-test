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
    return `${r.region} ${r.group} ${r.events || ''} ${r.schedule || ''} ${r.to || ''} ${r.competition || ''} ${r.firstPass || ''}`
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
  const groups = [...new Set(filtered.map(r=>r.group||'지역 미분류'))];

  root.innerHTML = `
    <div class="notice-bar">
      <span class="badge">${escapeHtml(peExamData?.badge || '진로 확장 · 참고용')}</span>
      ${escapeHtml(peExamData?.notice || '체육교사 임용시험 절차·실기 참고용 안내예요.')}
    </div>

    <section class="card">
      <div class="card-head"><h3 class="card-title">2027학년도 체육교사 임용 진행 현황</h3><span class="badge">2027.01.02 기준</span></div>
      <p>2026년 중 1차 시행·합격 발표, 2027년 1월 중 2차 일정이 진행되는 학년도입니다. 실제 응시인원, 선발예정 인원, 1차 합격 인원은 서로 다른 수치입니다.</p>
      <p class="muted">지역별 공식 확인 항목만 표시합니다. 공립·일반/장애 구분과 집계 기준이 다를 수 있어요.</p>
      <div class="list-stack">
        <div class="preview-result"><strong>서울 · 일반 응시 383명</strong><span class="muted">일반 선발예정 46명 · 응시 경쟁률 8.33:1. 전체 접수 429명과 구분합니다.</span></div>
        <div class="preview-result"><strong>경기 · 공립 체육 선발예정 137명</strong><span class="muted">일반 127명 + 장애 10명. 응시 인원은 확인 필요.</span></div>
        <div class="preview-result"><strong>강원 · 공립 체육 1차 합격 23명</strong><span class="muted">공립 선발예정 15명. 합격 인원은 응시 인원과 다릅니다.</span></div>
      </div>
      <p class="card-foot">출처: <a href="https://www.goe.go.kr/goe/na/ntt/selectNttInfo.do?nttSn=2375830" target="_blank" rel="noopener noreferrer">경기교육청 공식 선발표</a> · <a href="https://www.gwe.go.kr/promotion/bbs/view.do?bbsSn=59021&amp;key=m2611029338660" target="_blank" rel="noopener noreferrer">강원교육청 1차 결과</a> · <a href="https://www.sen.go.kr/component/file/ND_fileDownload.do?q_fileSn=2289598&amp;q_fileId=821281b9-dc5b-4cf9-b664-7e5a6de1a047" target="_blank" rel="noopener noreferrer">서울 응시현황</a></p>
    </section>
    <section class="card">
      <div class="card-head"><h3 class="card-title">2028학년도 임용 공고 예상</h3><span class="badge">예상 · 미확정</span></div>
      <div class="list-stack">
        <div class="preview-result"><strong>2027년 하반기 사전예고 예상</strong><span class="muted">선발 규모 예고. 확정 인원이 아닙니다.</span></div>
        <div class="preview-result"><strong>2027년 하반기 본공고 예상</strong><span class="muted">실제 접수·시험 일정 및 과목별 선발 인원은 발표 이후 확인해야 합니다.</span></div>
      </div>
      <p class="muted">이 예상은 이전 학년도 경기교육청 2026.8.5. 사전예고, 2026.9.30. 본공고 사례를 참고한 것이며 2028학년도 공식 발표가 아닙니다. 날짜·인원·시험 방식은 미확정입니다.</p>
      <div class="card-foot"><a href="https://www.goe.go.kr/goe/na/ntt/selectNttInfo.do?mi=10961&amp;nttSn=2361847" target="_blank" rel="noopener noreferrer">2027학년도 사전예고 사례 ↗</a> · <a href="https://www.goe.go.kr/goe/na/ntt/selectNttInfo.do?mi=11038&amp;nttSn=2375824" target="_blank" rel="noopener noreferrer">2027학년도 본공고 사례 ↗</a> · <a href="https://edurecruit.go.kr/" target="_blank" rel="noopener noreferrer">온라인 교직원 채용 ↗</a></div>
    </section>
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
        <h3 class="card-title">2027학년도 전국 17개 시·도교육청 공고 확인 현황</h3>
        <span class="badge">확인 ${confirmedCount} · 대기 ${pendingCount}</span>
      </div>
      <div class="field">
        <label for="pe-exam-search">지역·종목 검색</label>
        <input id="pe-exam-search" type="text" placeholder="예: 서울, 경기, 허들" value="${escapeHtml(examQuery)}" />
      </div>
      <div class="chip-row" role="tablist" aria-label="공고 상태 필터">
        <button class="chip-btn ${examStatus === 'all' ? 'active' : ''}" type="button" data-es="all">전체 (${regions.length})</button>
        <button class="chip-btn ${examStatus === 'confirmed' ? 'active' : ''}" type="button" data-es="confirmed">공식·일부 확인 (${confirmedCount})</button>
        <button class="chip-btn ${examStatus === 'pending' ? 'active' : ''}" type="button" data-es="pending">공고 확인 필요 (${pendingCount})</button>
      </div>
    </section>

    <div class="list-stack">
      ${groups.map(group=>`<details class="card" ${examQuery||examStatus!=='all'?'open':''}><summary><strong>${escapeHtml(group)} · ${filtered.filter(r=>(r.group||'지역 미분류')===group).length}개 교육청</strong> (펼쳐 보기)</summary><div class="list-stack">${filtered.filter(r=>(r.group||'지역 미분류')===group)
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
            <div><strong>접수·응시/경쟁률:</strong> ${escapeHtml(displayOrPending(r.competition))}</div>
            <div><strong>1차 합격 현황:</strong> ${escapeHtml(displayOrPending(r.firstPass))}</div>
            <div><strong>합격선:</strong> ${escapeHtml(displayOrPending(r.cutoff))}</div>
          </div>
          <div class="card-foot">
            출처: ${escapeHtml(r.source)} · 확인 ${escapeHtml(r.checked)}${/^https:\/\//i.test(r.url||'')?` · <a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">공식 원문 ↗</a>`:''}
          </div>
        </article>`
        )
        .join('')}</div></details>`).join('') || '<section class="card"><p class="muted">검색 조건에 맞는 교육청이 없어요.</p></section>'}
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
