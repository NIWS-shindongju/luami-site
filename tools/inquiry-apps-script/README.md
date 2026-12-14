# 문의 접수 — 구글 시트 + 회사 메일 (Apps Script)

2026-12-14. 홈페이지 견적 폼을 메일로 넘기던 FormSubmit 이 응답하지 않아(11/27 이후 폼 문의 0건,
12-14 휴대폰 실측 '보내는 중…' 멈춤, API 500) 문의가 사라졌다. 회사 구글 계정 안에서 접수하도록 바꾼다.

## 흐름

1. 폼 제출 → `assets/quote-form.js` 가 `SHEET_URL`(이 웹 앱)로 보낸다.
2. 웹 앱(`Code.js`)이 구글 시트 **루아미 홈페이지 문의**에 한 줄 저장하고 회사 메일로 알린다 → `{ok:true}`.
3. 확인이 오면 FormSubmit 에도 사본을 보내고(기다리지 않음) 감사 페이지로 간다.
4. 웹 앱이 실패하거나 10초 안에 답이 없으면 예전처럼 FormSubmit 으로 보낸다.
5. 8초가 넘도록 다음 화면으로 못 가면 폼 아래에 카톡·메일·전화 안내가 뜬다(PR #36).

`SHEET_URL` 이 비어 있으면 1번을 건너뛰고 예전 길(FormSubmit 만)을 쓴다.

## 설정 (회사 계정 luami@luamiphoto.com, 한 번만)

1. script.google.com → 새 프로젝트 → `Code.js` 내용 전체 붙여넣기 → 저장
2. 함수 목록에서 `setup` → ▶ 실행 → 권한 허용
   (드라이브에 시트가 생기고 회사 메일로 '설정 완료' 메일이 온다)
3. 배포 → 새 배포 → 웹 앱 · 실행: 나 · 액세스 권한: 모든 사용자 → 배포
4. 웹 앱 URL(`https://script.google.com/macros/s/…/exec`)을 `assets/quote-form.js` 의 `SHEET_URL` 에 넣고
   `index.html` 의 `quote-form.js?v=` 를 올린다.

코드를 고치면 **배포 → 배포 관리 → 연필 → 버전: 새 버전 → 배포** (URL 은 그대로).

## 확인

- 브라우저로 웹 앱 URL 을 열면 `{"ok":true,"service":"luami-inquiry"}`.
- 미끼 칸(`_honey`)이 채워진 요청은 저장·알림 없이 `{ok:true}` (로봇).
- 이름·연락처가 비면 `{ok:false,"error":"missing"}`.
- `= + - @` 로 시작하는 값은 시트가 수식으로 읽지 않게 앞에 `'` 를 붙인다.
