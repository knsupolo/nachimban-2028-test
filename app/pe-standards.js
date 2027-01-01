/** 2027 official reference examples, not universal grades or 2028 confirmed requirements. */
const knsuUrl='https://olympic.knsu.ac.kr/ipsi/entrance/medicine-ball-throwing-often-on-time.do';
const knsuPoints=[38,37,35,33,31,29,27,25,23,21,19];
const makeRows=(points,men,women,grade=false)=>points.map((p,i)=>({point:p,men:men[i],women:women[i],grade:grade?i+1:null}));
export const PE_STANDARDS=Object.freeze([
 {
  name:'제자리멀리뛰기',university:'한국체육대',year:2027,track:'수시 일반 실기 · 스포츠청소년지도·스포츠산업·운동건강관리·노인체육복지',
  unit:'cm',max:38,source:knsuUrl,sourceLabel:'한국체육대 입학처 · 일반 실기 평가기준',
  note:'해당 4개 학과 기준. 거리 기준이며 특수체육교육과·사회체육학과에는 이 표를 일괄 적용하지 않아요.',
  rows:makeRows(knsuPoints,['284 이상','276~283','269~275','261~268','253~260','246~252','238~245','230~237','223~229','215~222','214 이하'],['231 이상','222~230','212~221','203~211','193~202','184~192','174~183','165~173','155~164','146~154','145 이하'],true)
 },
 {
  name:'메디신볼 던지기',university:'한국체육대',year:2027,track:'수시 일반 실기 · 스포츠청소년지도·스포츠산업·운동건강관리·노인체육복지·특수체육교육',
  unit:'m',max:38,source:knsuUrl,sourceLabel:'한국체육대 입학처 · 일반 실기 평가기준',
  note:'남자 3kg·여자 2kg, 2회 중 좋은 기록. 다른 무게로 측정한 기록과 직접 비교하면 안 돼요.',
  rows:makeRows(knsuPoints,['12.4 이상','12.0~12.3','11.6~11.9','11.2~11.5','10.8~11.1','10.4~10.7','10.0~10.3','9.6~9.9','9.2~9.5','8.8~9.1','8.8 미만'],['10.0 이상','9.7~9.9','9.4~9.6','9.1~9.3','8.7~9.0','8.4~8.6','8.1~8.3','7.8~8.0','7.5~7.7','7.1~7.4','7.1 미만'],true)
 },
 {
  name:'20m 왕복달리기',university:'인천대',year:2027,track:'스포츠의학부 수시 · 100m 달리기 우천 시 대체 종목',
  unit:'초',max:100,source:'https://uiex.inu.ac.kr/bbs/uiex/406/389220/download#page=1',sourceLabel:'인천대 입학처 · 종목별 배점 및 실시요령 1, 4쪽',
  note:'20m를 2회 왕복하는 시간(총 80m), 1회 측정. 20m 셔틀런(PACER) 반복 횟수와 다른 종목이에요.',
  rows:makeRows([100,93,86,79,72,65,58,50],['14.40 이하','14.41~14.50','14.51~14.60','14.61~14.70','14.71~14.80','14.81~14.90','14.91~15.00','15.01 이상'],['15.80 이하','15.81~15.90','15.91~16.00','16.01~16.10','16.11~16.20','16.21~16.30','16.31~16.40','16.41 이상'])
 },
 {
  name:'윗몸일으키기',university:'한림대',year:2027,track:'체육학과 정시 실기',
  unit:'회 / 1분',max:200,source:'https://china.hallym.ac.kr/pdfView/admission/18/144/fileDownload.do#page=51',sourceLabel:'한림대 정시 모집요강 · 51~52쪽',
  note:'1분 동안 규정에 맞게 완료한 횟수. 반동이나 자세 오류는 인정하지 않아요.',
  rows:makeRows([200,178,156,134,112,90,68,46,24,0],['76 이상','73~75','70~72','68~69','66~67','64~65','62~63','59~61','56~58','55 이하'],['68 이상','64~67','62~63','60~61','58~59','56~57','54~55','52~53','50~51','49 이하'])
 },
 {
  name:'농구 변형 레이업슛',university:'부산대',year:2027,track:'체육교육과 수시 실기·실적(실기, 농어촌, 저소득층 전형)',
  unit:'성공 회수 / 1분',max:15,source:'https://go.pusan.ac.kr/down/mojib/RF%280%29_260611154120.pdf#page=76',sourceLabel:'부산대 2027 수시 모집요강 · 인쇄 68쪽',
  note:'남녀 모두 7호 공으로 좌우 교대, 1분간 성공 횟수. 시간제 기록(초)과 환산하지 않아요.',
  rows:makeRows([15,14,13,12,11,10,9,8,7,6,5,4],['14 이상','13','12','11','10','9','8','7','6','5','4','3 이하'],['15 이상','14','13','12','11','10','9','8','7','6','5','4 이하'])
 }
]);
export function renderPracticalStandards(){
 const items=PE_STANDARDS.map(s=>{
  const hasGrade=s.rows[0].grade!==null;
  const summary=s.rows[0];
  return `<details class="pe-standard-detail"><summary><span class="pe-standard-name">${s.name}<small>${s.university} · ${s.year}학년도</small></span><span class="pe-standard-high">만점 ${s.max}점<br/><small>기준표 보기</small></span></summary><div class="pe-standard-body"><p><strong>${s.track}</strong></p><p class="muted">${s.note}</p><div class="pe-standard-table-wrap" role="region" aria-label="${s.name} 배점표" tabindex="0"><table class="pe-standard-table"><caption>${s.name} 공식 배점 사례 · 단위 ${s.unit}</caption><thead><tr>${hasGrade?'<th scope="col">등급</th>':''}<th scope="col">점수</th><th scope="col">남</th><th scope="col">여</th></tr></thead><tbody>${s.rows.map(r=>`<tr>${hasGrade?`<td>${r.grade}</td>`:''}<th scope="row">${r.point}</th><td>${r.men}</td><td>${r.women}</td></tr>`).join('')}</tbody></table></div><a class="pe-standard-source" href="${s.source}" target="_blank" rel="noopener noreferrer">공식 원문: ${s.sourceLabel} ↗</a></div></details>`;
 }).join('');
 return `<section class="card pe-standard-card" data-pe-standards><h3 class="card-title">실기 종목별 기록 · 배점 기준</h3><p class="muted"><strong>2027학년도 대학별 공식 사례 · 2028학년도 확정 기준 아님</strong><br/>서로 다른 대학의 배점·남녀 기준·측정 방법은 달라요. 지원할 대학의 최신 모집요강이 우선이며, 입시 합격이나 전국 공통 등급을 의미하지 않아요.</p><div class="pe-standard-list">${items}</div><p class="muted pe-standard-note">단위가 다른 개인 실기 기록의 기존 저장 방식은 변경하지 않았어요. 점수는 공식 배점표를 참고하는 용도예요.</p></section>`;
}
