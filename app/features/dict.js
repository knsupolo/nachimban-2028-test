/**
 * 2028 내 입시 나침반 — 대입 사전 (초성 검색 · 분류 탭 · 즐겨찾기 · 관련 용어 이동)
 */
import { getSettings, updateSettings } from '../storage.js';

const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

export function toChoseong(str) {
  let out = '';
  for (const ch of String(str || '')) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      out += CHO[Math.floor((code - 0xac00) / 588)];
    } else {
      out += ch;
    }
  }
  return out;
}

export function filterTerms(items, query, category, favIds) {
  const q = String(query || '').replace(/\s+/g, '').toLowerCase();
  const isChoQuery = /^[ㄱ-ㅎ]+$/.test(q);

  return (items || []).filter((t) => {
    if (category === '즐겨찾기' && !favIds.includes(t.id)) return false;
    if (category && category !== '전체' && category !== '즐겨찾기' && t.category !== category) return false;
    if (!q) return true;

    const hay = [t.term, ...(t.alias || []), t.short].join(' ').replace(/\s+/g, '').toLowerCase();
    if (hay.includes(q)) return true;
    if (isChoQuery) {
      const choHay = toChoseong([t.term, ...(t.alias || [])].join(' ')).replace(/\s+/g, '');
      if (choHay.includes(q)) return true;
    }
    return false;
  });
}

let activeCategory = '전체';
let searchQuery = '';

export function renderDictView(root, ctx) {
  const { escapeHtml, termsData, showToast } = ctx;
  const items = termsData?.items || [];
  const categories = [...(termsData?.categories || ['전체', '전형', '성적', '수능', '일정', '과목']), '즐겨찾기'];
  const settings = getSettings();
  const favIds = Array.isArray(settings.dictFavs) ? settings.dictFavs : [];

  const filtered = filterTerms(items, searchQuery, activeCategory, favIds);
  const byId = new Map(items.map((x) => [x.id, x]));

  root.innerHTML = `
    <div class="notice-bar">${escapeHtml(termsData?.notice || '참고용 용어 설명이에요.')}</div>

    <section class="card">
      <div class="field">
        <label for="dict-search">용어 검색 (일부 단어 · 초성 예: ㅅㄴㅅㅈ)</label>
        <input id="dict-search" type="search" placeholder="예: 3합7, 정성평가, ㅅㄴㅅㅈ" value="${escapeHtml(searchQuery)}" />
      </div>
      <div class="chip-row" role="tablist" aria-label="용어 분류">
        ${categories
          .map(
            (cat) => `<button class="chip-btn ${activeCategory === cat ? 'active' : ''}" type="button" data-cat="${escapeHtml(cat)}">
              ${cat === '즐겨찾기' ? '★ 즐겨찾기' : escapeHtml(cat)}
            </button>`
          )
          .join('')}
      </div>
      <div class="card-foot">총 ${filtered.length}개 용어 표시 중 (전체 ${items.length}개)</div>
    </section>

    <div class="list-stack" id="dict-list">
      ${
        filtered.length
          ? filtered
              .map((t) => {
                const isFav = favIds.includes(t.id);
                const relButtons = (t.related || [])
                  .map((rid) => byId.get(rid))
                  .filter(Boolean)
                  .map(
                    (rt) =>
                      `<button class="chip-btn" type="button" data-jump-term="${escapeHtml(rt.term)}">${escapeHtml(rt.term)}</button>`
                  )
                  .join('');

                return `
                  <article class="card" id="term-${escapeHtml(t.id)}">
                    <div class="card-head">
                      <div>
                        <h3 class="card-title">${escapeHtml(t.term)}</h3>
                        <span class="muted" style="font-size:0.8rem;">${escapeHtml(t.category)}</span>
                      </div>
                      <div style="display:flex;align-items:center;gap:6px;">
                        <span class="badge">${escapeHtml(t.status || '예상')}</span>
                        <button class="icon-btn" type="button" data-fav="${escapeHtml(t.id)}" aria-pressed="${isFav}" aria-label="즐겨찾기">
                          ${isFav ? '★' : '☆'}
                        </button>
                      </div>
                    </div>
                    <p style="margin:0;font-weight:600;">${escapeHtml(t.short)}</p>
                    ${t.example ? `<div class="preview-result"><span class="muted" style="font-size:0.8rem;">쉬운 예시</span><span>${escapeHtml(t.example)}</span></div>` : ''}
                    ${t.detail ? `<p class="muted" style="font-size:0.9rem;">${escapeHtml(t.detail)}</p>` : ''}
                    ${t.caution ? `<p class="muted" style="font-size:0.84rem;">주의: ${escapeHtml(t.caution)}</p>` : ''}
                    ${relButtons ? `<div class="chip-row">${relButtons}</div>` : ''}
                    <div class="card-foot">${escapeHtml(t.year)}학년도 참고 · ${escapeHtml(t.source)} · 확인 ${escapeHtml(t.checked)}</div>
                  </article>`;
              })
              .join('')
          : '<section class="card"><p class="muted">검색 결과가 없어요. 다른 단어나 초성으로 찾아보세요.</p></section>'
      }
    </div>
  `;

  root.querySelector('#dict-search').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderDictView(root, ctx);
    const inp = root.querySelector('#dict-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });

  root.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      renderDictView(root, ctx);
    });
  });

  root.querySelectorAll('[data-fav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.fav;
      const cur = getSettings();
      const set = new Set(Array.isArray(cur.dictFavs) ? cur.dictFavs : []);
      if (set.has(id)) {
        set.delete(id);
        showToast('즐겨찾기에서 뺐어요.');
      } else {
        set.add(id);
        showToast('즐겨찾기에 추가했어요.');
      }
      updateSettings({ dictFavs: [...set] });
      renderDictView(root, ctx);
    });
  });

  root.querySelectorAll('[data-jump-term]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = '전체';
      searchQuery = btn.dataset.jumpTerm;
      renderDictView(root, ctx);
    });
  });
}
