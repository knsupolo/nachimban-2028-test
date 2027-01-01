/**
 * 2028 내 입시 나침반 — 2028 전형 한눈에 (guide.js)
 * 순수 CSS 막대 그래프 (외부 라이브러리 0건)
 */

function barRow(label, pct, subText, escapeHtml) {
  return `
    <div class="stat-bar-row">
      <div class="stat-bar-head">
        <strong>${escapeHtml(label)}</strong>
        <span class="muted">${escapeHtml(subText)}</span>
      </div>
      <div class="stat-bar-track" role="img" aria-label="${escapeHtml(label)} ${pct}%">
        <div class="stat-bar-fill" style="width:${Math.max(2, Math.min(100, pct))}%"></div>
      </div>
    </div>
  `;
}

export function renderGuideView(root, ctx) {
  const { escapeHtml } = ctx;

  root.innerHTML = `
    <div class="notice-bar">참고용, 공식 자료(2028 대입시행계획 관련 내용·경기진협 자료) 기준이에요. 지원 대학 모집요강을 꼭 다시 확인하세요.</div>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">수시 vs 정시 모집 규모 (2028)</h3>
        <span class="badge">참고용</span>
      </div>
      <div class="list-stack">
        ${barRow('수시 모집', 80.8, '281,895명 (80.8%)', escapeHtml)}
        ${barRow('정시 모집', 19.2, '66,894명 (19.2%)', escapeHtml)}
      </div>
      <div class="card-foot">출처: 2028학년도 대입시행계획 관련 내용</div>
    </section>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">수시 안에서 전형별 비율</h3>
        <span class="badge">참고용</span>
      </div>
      <div class="list-stack">
        ${barRow('학생부교과', 56.0, '56.0%', escapeHtml)}
        ${barRow('학생부종합', 30.0, '30.0%', escapeHtml)}
        ${barRow('실기/실적', 7.8, '7.8%', escapeHtml)}
        ${barRow('논술', 4.5, '4.5%', escapeHtml)}
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">수도권 vs 비수도권 특징</h3>
        <span class="badge">참고용</span>
      </div>
      <div class="list-stack">
        ${barRow('수도권 — 학생부종합', 45.1, '45.1%', escapeHtml)}
        ${barRow('비수도권 — 학생부교과', 67.9, '67.9%', escapeHtml)}
      </div>
      <p class="muted" style="font-size:0.86rem;">수시 6장 중 1곳이라도 합격하면(충원 합격 포함) 정시와 추가모집에 지원할 수 없어요.</p>
    </section>

    <section class="card">
      <h3 class="card-title">2028에 달라지는 점</h3>
      <div class="list-stack">
        <div class="preview-result">
          <strong>교과전형 정성평가 확대</strong>
          <span class="muted">내신 등급만 보던 교과전형에서도 생기부(세특·교과 이수)를 함께 보는 대학이 늘어나고 있어요.</span>
        </div>
        <div class="preview-result">
          <strong>수능최저 변화</strong>
          <span class="muted">대학·전형별로 수능최저 신설·강화·완화가 섞여 있으니 지원 전에 최신 요강을 꼭 확인해야 해요.</span>
        </div>
        <div class="preview-result">
          <strong>출결 반영 신설·강화</strong>
          <span class="muted">지각·결석 같은 출결 성실도를 반영하는 대학이 늘어나고 있어요.</span>
        </div>
        <div class="preview-result">
          <strong>내신 5등급제 · 수능 공통 통합형</strong>
          <span class="muted">고교 내신은 5등급+성취도(A~E)이고, 수능은 국·수 공통, 탐구 통합사회·통합과학 공통 체계예요.</span>
        </div>
      </div>
    </section>
  `;
}
