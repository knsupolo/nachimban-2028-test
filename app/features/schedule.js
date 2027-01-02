/**
 * 2028 내 입시 나침반 — D-day · 공식 입시 일정 · 내 일정 · 겹침 경고 · .ics 내보내기
 */
import { getStudentData, setStudentData } from '../storage.js?v=0.6.0-menu1';

const EVENT_TYPES = ['원서 마감', '서류 제출', '면접', '실기', '논술', '발표', '등록'];

export function findDateOverlaps(events) {
  const counts = {};
  (events || []).forEach((ev) => {
    if (!ev.date) return;
    counts[ev.date] = (counts[ev.date] || 0) + 1;
  });
  return new Set(Object.entries(counts).filter(([, c]) => c >= 2).map(([d]) => d));
}

export function getNextMyEvent(events, todayStr) {
  const nowStr = todayStr || new Date().toISOString().slice(0, 10);
  const upcoming = (events || [])
    .filter((ev) => ev.date && ev.date >= nowStr)
    .sort((a, b) => `${a.date} ${a.time || '23:59'}`.localeCompare(`${b.date} ${b.time || '23:59'}`));
  return upcoming[0] || null;
}

// RFC 5545 TEXT escaping and UTF-8 line folding; preserve floating local times.
function escapeIcsText(value) {
  return String(value ?? '').replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function foldIcsLine(line) {
  const encoder = new TextEncoder();
  let folded = '', bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) {
      folded += '\r\n ';
      bytes = 1;
    }
    folded += character;
    bytes += size;
  }
  return folded;
}

export function buildIcsContent(ev) {
  const dateCompact = String(ev.date || '').replace(/-/g, '');
  const uid = `${ev.id || Date.now()}@nachimban-2028.local`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const summary = `${ev.univ || ''} ${ev.type || '일정'}`.trim();
  const desc = String(ev.memo || '2028 내 입시 나침반에서 내보낸 일정');
  let dtStart = `DTSTART;VALUE=DATE:${dateCompact}`;
  let duration = 'DURATION:P1D';
  if (ev.time && /^([01]\d|2[0-3]):[0-5]\d$/.test(ev.time)) {
    const [hh, mm] = ev.time.split(':');
    dtStart = `DTSTART:${dateCompact}T${hh}${mm}00`;
    duration = 'DURATION:PT1H';
  }
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//2028-nachimban//KR',
    'BEGIN:VEVENT',
    `UID:${escapeIcsText(uid)}`,
    `DTSTAMP:${stamp}`,
    dtStart,
    duration,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(desc)}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].map(foldIcsLine).join('\r\n') + '\r\n';
}

function downloadIcs(ev) {
  const content = buildIcsContent(ev);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nachimban-${ev.date || 'event'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function renderScheduleView(root, ctx) {
  const { escapeHtml, scheduleData, calcDday, showToast } = ctx;
  const myEvents = getStudentData('schedule');
  const overlaps = findDateOverlaps(myEvents);
  const official = scheduleData?.items || [];

  root.innerHTML = `
    <div class="notice-bar">공식 일정 기준: ${escapeHtml(scheduleData?.source || '대교협 기본사항')}. 지원 대학별 마감은 모집요강에서 직접 확인하세요.</div>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">내 일정 추가 (면접 · 실기 · 발표)</h3>
        <span class="badge">${myEvents.length}건</span>
      </div>
      <form id="my-schedule-form" class="sub-form">
        <div class="form-2col">
          <div class="field"><label for="s-univ">대학명</label><input id="s-univ" type="text" placeholder="예: 희망대" required /></div>
          <div class="field">
            <label for="s-type">종류</label>
            <select id="s-type">${EVENT_TYPES.map((t) => `<option value="${t}">${t}</option>`).join('')}</select>
          </div>
        </div>
        <div class="form-2col">
          <div class="field"><label for="s-date">날짜</label><input id="s-date" type="date" value="2027-11-06" required /></div>
          <div class="field"><label for="s-time">시각 (선택)</label><input id="s-time" type="time" /></div>
        </div>
        <div class="field"><label for="s-memo">메모 (선택)</label><input id="s-memo" type="text" placeholder="예: 학생증 지참, 20분 전 도착" /></div>
        <button class="btn btn-primary" type="submit">내 일정 저장</button>
      </form>
    </section>

    <section class="card">
      <h3 class="card-title">내가 등록한 일정</h3>
      <div class="list-stack">
        ${
          myEvents.length
            ? [...myEvents]
                .sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`))
                .map((ev) => {
                  const isOverlap = overlaps.has(ev.date);
                  return `
                    <div class="row-item" style="flex-direction:column;align-items:stretch;">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <div>
                          <strong>${escapeHtml(ev.univ)} ${escapeHtml(ev.type)}</strong>
                          <span class="badge">${escapeHtml(calcDday(ev.date))}</span>
                          ${isOverlap ? '<span class="badge badge-verdict-reach">같은 날 일정 있음</span>' : ''}
                        </div>
                      </div>
                      <div class="muted" style="font-size:0.86rem;">
                        ${escapeHtml(ev.date)}${ev.time ? ` ${escapeHtml(ev.time)}` : ''}${ev.memo ? ` · ${escapeHtml(ev.memo)}` : ''}
                      </div>
                      <div class="btn-row">
                        <button class="btn" type="button" data-ics-id="${escapeHtml(ev.id)}">.ics 캘린더 저장</button>
                        <button class="btn" type="button" data-del-ev="${escapeHtml(ev.id)}">삭제</button>
                      </div>
                    </div>`;
                })
                .join('')
            : '<p class="muted">아직 등록한 내 일정이 없어요. 위에서 추가하면 홈에도 바로 떠요.</p>'
        }
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">2028 공식 대입 일정 타임라인</h3>
        <span class="badge">${official.length}건</span>
      </div>
      <div class="list-stack">
        ${official
          .map(
            (item) => `
          <div class="row-item" style="flex-direction:column;align-items:stretch;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong>${escapeHtml(item.title)}</strong>
              <span class="badge">${escapeHtml(item.status)}</span>
            </div>
            <div class="muted" style="font-size:0.88rem;">
              ${escapeHtml(item.startDate)}${item.endDate && item.endDate !== item.startDate ? ` ~ ${escapeHtml(item.endDate)}` : ''}
              ${item.deadlineTime ? ` · 마감 ${escapeHtml(item.deadlineTime)}` : ''}
            </div>
            <div class="muted" style="font-size:0.82rem;">${escapeHtml(item.note)}</div>
            <div class="card-foot">${escapeHtml(item.source)}</div>
          </div>`
          )
          .join('')}
      </div>
    </section>
  `;

  root.querySelector('#my-schedule-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const ev = {
      id: `ev-${Date.now()}`,
      univ: root.querySelector('#s-univ').value.trim(),
      type: root.querySelector('#s-type').value,
      date: root.querySelector('#s-date').value,
      time: root.querySelector('#s-time').value || '',
      memo: root.querySelector('#s-memo').value.trim()
    };
    setStudentData('schedule', [...myEvents, ev]);
    showToast('내 일정을 저장했어요.');
    renderScheduleView(root, ctx);
  });

  root.querySelectorAll('[data-ics-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = myEvents.find((x) => x.id === btn.dataset.icsId);
      if (!target) return;
      downloadIcs(target);
      showToast('.ics 캘린더 파일을 내려받았어요.');
    });
  });

  root.querySelectorAll('[data-del-ev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setStudentData('schedule', myEvents.filter((x) => x.id !== btn.dataset.delEv));
      showToast('일정을 삭제했어요.');
      renderScheduleView(root, ctx);
    });
  });
}
