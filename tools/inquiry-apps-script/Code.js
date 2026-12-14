/**
 * 루아미 홈페이지 문의 접수 — Google Apps Script 웹 앱 (2026-12-14)
 *
 * 홈페이지 견적 폼이 이 웹 앱 주소로 보낸다 → ① 구글 시트에 한 줄 저장 ② 회사 메일로 알림.
 * 외부 전송 서비스(FormSubmit)가 조용히 멈춰도(11/27~12/14 실측) 문의가 사라지지 않게,
 * 메일을 이미 맡기고 있는 회사 구글 계정 안에서 처리한다.
 *
 * 설정(회사 계정 luami@luamiphoto.com 으로, 한 번만):
 *   1) script.google.com → 새 프로젝트 → 이 파일 내용 전체 붙여넣기 → 저장
 *   2) 위쪽 함수 목록에서 setup 선택 → ▶ 실행 → 권한 허용
 *      → 드라이브에 '루아미 홈페이지 문의' 시트가 생기고, 회사 메일로 '설정 완료' 메일이 온다
 *   3) 배포 → 새 배포 → 유형: 웹 앱 → 실행: 나 → 액세스 권한: 모든 사용자 → 배포
 *   4) 웹 앱 URL(https://script.google.com/macros/s/…/exec)을 복사해 전달
 *
 * 코드를 고친 뒤에는 배포 → 배포 관리 → 연필 → 버전: 새 버전 → 배포 (URL 은 그대로).
 */

var INBOX = 'luami@luamiphoto.com';
var SHEET_TITLE = '루아미 홈페이지 문의';
var MAX_LEN = 2000;
// [폼 칸 이름, 시트 머리글] — 홈페이지 index.html #quoteForm 의 name 과 같아야 한다
var COLS = [
  ['received', '접수 시각'],
  ['event_type', '행사 종류'],
  ['event_date', '날짜'],
  ['region', '설치 지역'],
  ['name', '성함 / 회사'],
  ['phone', '연락처'],
  ['product', '제품'],
  ['units', '대수'],
  ['message', '더 알려 주실 내용'],
  ['source_page', '들어온 페이지']
];

function doPost(e) {
  var p = (e && e.parameter) || {};
  if (clean_(p._honey)) return json_({ ok: true });          // 미끼 칸이 채워짐 = 로봇. 저장·알림 없이 성공처럼 답한다
  if (!clean_(p.name) || !clean_(p.phone)) return json_({ ok: false, error: 'missing' });
  var now = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var sh;
  try {
    sh = sheet_();
    sh.appendRow(COLS.map(function (c) { return c[0] === 'received' ? now : cell_(p[c[0]]); }));
  } finally {
    lock.releaseLock();
  }
  var lines = [];
  for (var i = 1; i < COLS.length; i++) {
    var v = clean_(p[COLS[i][0]]);
    if (v) lines.push(COLS[i][1] + ': ' + v);
  }
  MailApp.sendEmail({
    to: INBOX,
    subject: '[루아미] 홈페이지 렌탈 문의 — ' + clean_(p.name),
    body: lines.join('\n') + '\n\n접수 시각: ' + now + '\n문의 기록(구글 시트): ' + sh.getParent().getUrl()
  });
  return json_({ ok: true });
}

// 살아 있는지 확인용(브라우저로 열면 {"ok":true,...})
function doGet() {
  return json_({ ok: true, service: 'luami-inquiry' });
}

// 한 번만 실행: 시트 만들기 + 권한 승인 + 회사 메일로 '설정 완료' 시험 메일
function setup() {
  var sh = sheet_();
  MailApp.sendEmail({
    to: INBOX,
    subject: '[루아미] 홈페이지 문의 접수 설정 완료',
    body: '이 메일이 보이면 문의 알림 메일이 정상입니다.\n문의 기록(구글 시트): ' + sh.getParent().getUrl()
  });
  Logger.log('시트: ' + sh.getParent().getUrl());
}

function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = null;
  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch (err) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create(SHEET_TITLE);
    props.setProperty('SHEET_ID', ss.getId());
    var first = ss.getSheets()[0];
    first.setName('문의');
    first.appendRow(COLS.map(function (c) { return c[1]; }));
    first.setFrozenRows(1);
    first.getRange(1, 1, 1, COLS.length).setFontWeight('bold');
  }
  return ss.getSheets()[0];
}

function clean_(v) {
  if (v === undefined || v === null) return '';
  return String(v).replace(/\r\n?/g, '\n').trim().slice(0, MAX_LEN);
}

// 시트가 수식으로 읽지 않게(= + - @ 로 시작하면 앞에 ' 를 붙인다 — 예: +82 10…)
function cell_(v) {
  var s = clean_(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
