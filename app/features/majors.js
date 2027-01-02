/**
 * 2028 내 입시 나침반 — 계열·전공 탐색 (majors.js)
 */
import { getStudentData } from '../storage.js?v=0.6.0-menu1';

let selectedFieldId = 'engineering';

export function renderMajorsView(root, ctx) {
  const { escapeHtml, subjectsData, onGoCutoffs } = ctx;
  const fields = subjectsData?.fields || [];
  const activeField = fields.find((f) => f.id === selectedFieldId) || fields[0];
  const grades = getStudentData('grades');
  const mySubjects = [];
  Object.values(grades?.detail || {}).forEach((list) => {
    (list || []).forEach((row) => {
      if (row.name) mySubjects.push(row.name.replace(/\s+/g, ''));
    });
  });

  const isTaken = (name) => {
    const target = String(name || '').replace(/\s+/g, '');
    return mySubjects.some((ms) => ms.includes(target) || target.includes(ms));
  };

  root.innerHTML = `
    <div class="notice-bar">${escapeHtml(subjectsData?.notice || '필수 이수 기준이 아니에요. 대학은 이수 내용 전반을 종합 평가해요.')}</div>

    <section class="card">
      <h3 class="card-title">계열 선택</h3>
      <div class="chip-row" role="tablist" aria-label="계열 선택">
        ${fields
          .map(
            (f) => `<button class="chip-btn ${activeField?.id === f.id ? 'active' : ''}" type="button" data-field-id="${escapeHtml(f.id)}">
              ${escapeHtml(f.name)}
            </button>`
          )
          .join('')}
      </div>
    </section>

    <div class="list-stack">
      ${(activeField?.majors || [])
        .map((m) => {
          const coreHit = (m.core || []).filter(isTaken).length;
          const recHit = (m.recommended || []).filter(isTaken).length;
          return `
            <article class="card">
              <div class="card-head">
                <h3 class="card-title">${escapeHtml(m.name)}</h3>
                <span class="badge">내 이수: 핵심 ${coreHit}/${(m.core || []).length} · 권장 ${recHit}/${(m.recommended || []).length}</span>
              </div>
              <div class="preview-result">
                <span class="muted" style="font-size:0.8rem;">핵심 권장과목</span>
                <div class="chip-row">
                  ${(m.core || []).map((s) => `<span class="badge ${isTaken(s) ? 'badge-verdict-safe' : ''}">${escapeHtml(s)}${isTaken(s) ? ' ✓' : ''}</span>`).join('')}
                </div>
              </div>
              <div class="preview-result">
                <span class="muted" style="font-size:0.8rem;">권장과목</span>
                <div class="chip-row">
                  ${(m.recommended || []).map((s) => `<span class="badge ${isTaken(s) ? 'badge-verdict-fit' : ''}">${escapeHtml(s)}${isTaken(s) ? ' ✓' : ''}</span>`).join('')}
                </div>
              </div>
              <div class="muted" style="font-size:0.86rem;">참고 대학: ${escapeHtml((m.refUnivs || []).join(' · '))}</div>
              <button class="btn" type="button" data-go-cutoffs="1">대학별 입결에서 찾아보기</button>
              <div class="card-foot">${escapeHtml(subjectsData?.source || '권장과목 자료집(참고용)')}</div>
            </article>`;
        })
        .join('')}
    </div>
  `;

  root.querySelectorAll('[data-field-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedFieldId = btn.dataset.fieldId;
      renderMajorsView(root, ctx);
    });
  });

  root.querySelectorAll('[data-go-cutoffs]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (typeof onGoCutoffs === 'function') onGoCutoffs();
    });
  });
}
