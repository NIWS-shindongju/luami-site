/* 루아미 견적 폼 2단계(index.html#contact) — 1단계 행사 유형 큰 버튼 1클릭 → 2단계 날짜·지역·연락처.
   JS 가 없으면 두 단계가 한 화면에 모두 보이고 그대로 전송된다(필드 이름·전송 주소는 HTML 그대로).
   키보드: 화살표로 고르는 동안에는 넘어가지 않고, Enter·Space 또는 '다음 단계로' 버튼으로 넘어간다. */
(function () {
  'use strict';
  var f = document.getElementById('quoteForm');
  if (!f) return;
  var s1 = f.querySelector('.qf-s1'), s2 = f.querySelector('.qf-s2');
  var pn = f.querySelector('.qf-pn b'), pt = f.querySelector('.qf-pt');
  var back = f.querySelector('.qf-back'), next = f.querySelector('.qf-next');
  var radios = f.querySelectorAll('input[name="event_type"]');
  var picked = function () { return f.querySelector('input[name="event_type"]:checked'); };
  function go(n, focus) {
    if (n === 2 && !picked()) n = 1;
    f.setAttribute('data-step', String(n));
    s1.hidden = n !== 1;
    s2.hidden = n !== 2;
    pn.textContent = String(n);
    pt.textContent = n === 1 ? '행사 종류' : '날짜·장소·연락처';
    if (next) next.disabled = !picked();
    if (focus) {
      var t = n === 1 ? (picked() || radios[0]) : s2.querySelector('input[name="event_date"]');
      if (t) t.focus({ preventScroll: true });
    }
  }
  f.classList.add('qf-on');
  var viaArrow = false;
  f.addEventListener('keydown', function (e) {
    viaArrow = /^Arrow/.test(e.key);
    if (e.key === 'Enter' && e.target.name === 'event_type') { e.preventDefault(); e.target.checked = true; go(2, true); }
  }, true);
  for (var i = 0; i < radios.length; i++) {
    radios[i].addEventListener('click', function () {
      if (viaArrow) { viaArrow = false; if (next) next.disabled = false; return; }
      go(2, true);
    });
  }
  if (next) next.addEventListener('click', function () { go(2, true); });
  back.addEventListener('click', function () { go(1, true); });
  /* 휴대폰 칸 — 형식이 틀리면 한국어로 안내(CV-04 · pattern 은 HTML 에 있어 JS 가 없어도 브라우저가 막는다) */
  var phone = f.querySelector('input[name="phone"]');
  if (phone) {
    phone.addEventListener('invalid', function () {
      phone.setCustomValidity(phone.validity.valueMissing ? '연락받으실 휴대폰 번호를 적어 주세요.' : '휴대폰 번호를 010-1234-5678 처럼 적어 주세요.');
    });
    phone.addEventListener('input', function () { phone.setCustomValidity(''); });
  }
  /* 두 번 전송 막기(CV-07) — 전송이 시작되면 버튼을 잠그고 '보내는 중…'. 뒤로 가기(bfcache)로 돌아오면 되돌린다 */
  var sub = f.querySelector('button[type="submit"]');
  var subT = sub && sub.querySelector('.cbtn-t');
  var subLabel = subT ? subT.textContent : '';
  var slowT = null, slowBox = null;
  function unlock() {
    clearTimeout(slowT);
    if (slowBox) slowBox.hidden = true;
    if (sub) { sub.disabled = false; sub.removeAttribute('aria-busy'); if (subT) subT.textContent = subLabel; }
  }
  f.addEventListener('submit', function (e) {
    if (!picked()) { e.preventDefault(); go(1, true); return; }
    if (e.defaultPrevented || !sub) return;
    if (sub.disabled) { e.preventDefault(); return; }
    /* 잠그는 건 이번 전송이 시작된 다음 틱 — 같은 틱에 disabled 를 걸면 일부 브라우저가 전송 자체를 취소한다 */
    setTimeout(function () { sub.disabled = true; sub.setAttribute('aria-busy', 'true'); if (subT) subT.textContent = '보내는 중…'; }, 0);
    clearTimeout(slowT);
    slowT = setTimeout(showSlow, SLOW_MS);
    if (!SHEET_URL || !window.fetch || !window.URLSearchParams || !window.FormData) return;   // 예전 길: FormSubmit 으로 바로 전송
    e.preventDefault();
    sendSheet();
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) unlock(); });

  /* 문의 접수 주소(2026-12-14) — 회사 구글 계정의 Apps Script 웹 앱(tools/inquiry-apps-script/Code.js):
     구글 시트에 한 줄 저장 + 회사 메일 알림. 접수 확인({ok:true})이 오면 FormSubmit 에도 사본을 보내고(기다리지 않음)
     감사 페이지로 간다. 시트가 실패·지연(10초)이면 예전처럼 FormSubmit 으로 보낸다 — 그래도 늦으면 8초 안내가 이미 떠 있다.
     비어 있으면 예전 길(FormSubmit 만)을 그대로 쓴다. */
  var SHEET_URL = '';
  var SHEET_MS = 10000;
  function sendSheet() {
    var body = new URLSearchParams(new FormData(f));
    var finished = false;
    var ctrl = window.AbortController ? new AbortController() : null;
    var guard = setTimeout(function () { if (ctrl) ctrl.abort(); viaFormSubmit(); }, SHEET_MS);
    function viaFormSubmit() {
      if (finished) return;
      finished = true;
      clearTimeout(guard);
      HTMLFormElement.prototype.submit.call(f);   // submit 이벤트 없이 원래 주소(FormSubmit)로 — 8초 안내 타이머는 그대로
    }
    fetch(SHEET_URL, { method: 'POST', body: body, signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (finished) return;
        if (!j || j.ok !== true) { viaFormSubmit(); return; }
        finished = true;
        clearTimeout(guard);
        clearTimeout(slowT);
        try { fetch(f.action, { method: 'POST', body: new URLSearchParams(new FormData(f)), mode: 'no-cors', keepalive: true }); } catch (err) { /* 사본은 실패해도 된다 */ }
        location.href = THANKS_URL;
      })
      .catch(function () { viaFormSubmit(); });
  }
  var nextIn = f.querySelector('input[name="_next"]');
  var THANKS_URL = nextIn && nextIn.value ? nextIn.value : 'thanks.html';

  /* 전송이 늦을 때 다른 길(2026-12-14) — 전송 서비스(FormSubmit)가 응답하지 않아 휴대폰에서 '보내는 중…'에 멈춘 채
     문의가 사라졌다(동주님 휴대폰 실측). 8초 안에 다음 화면으로 넘어가지 않으면 그 자리에 카톡·메일·전화를 띄운다.
     메일은 적은 내용을 본문에 채우고, 카톡은 누를 때 내용을 복사해 붙여 넣게 한다. 전송이 늦게라도 끝나면 그대로 감사 페이지로 간다. */
  var SLOW_MS = 8000;
  var INBOX = 'luami@luamiphoto.com';
  var KAKAO = 'https://pf.kakao.com/_YRxoPX/chat';
  var TEL = '01036297743', TEL_SHOW = '010-3629-7743';
  var FIELDS = [['event_type', '행사 종류'], ['event_date', '날짜'], ['region', '설치 지역'], ['name', '성함 / 회사'],
    ['phone', '연락처'], ['product', '제품'], ['units', '대수'], ['message', '더 알려 주실 내용']];
  function summary() {
    var out = [];
    for (var k = 0; k < FIELDS.length; k++) {
      var fe = f.elements[FIELDS[k][0]];
      var v = fe && fe.value != null ? String(fe.value).trim() : '';
      if (v) out.push(FIELDS[k][1] + ': ' + v);
    }
    return out.join('\n');
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  var mailA = null, copied = null;
  function buildSlow() {
    slowBox = el('div', 'qf-slow');
    slowBox.setAttribute('role', 'alert');
    var p = el('p');
    p.appendChild(el('b', '', '전송이 늦어지고 있어요'));
    p.appendChild(document.createTextNode('적어 주신 내용은 그대로 있어요. 아래 중 편한 방법으로 바로 보내 주세요.'));
    slowBox.appendChild(p);
    var act = el('div', 'qf-slow-act');
    mailA = el('a', 'qf-slow-mail', '메일로 보내기 (내용 자동 입력)');
    var kakaoA = el('a', 'kakao', '카톡으로 보내기 (내용 복사)');
    kakaoA.href = KAKAO; kakaoA.target = '_blank'; kakaoA.rel = 'noopener';
    var telA = el('a', '', '전화 ' + TEL_SHOW);
    telA.href = 'tel:' + TEL;
    act.appendChild(mailA); act.appendChild(kakaoA); act.appendChild(telA);
    slowBox.appendChild(act);
    copied = el('p', 'qf-copied', '적어 주신 내용을 복사했어요. 카톡 창에 붙여 넣어 주세요.');
    copied.hidden = true;
    slowBox.appendChild(copied);
    kakaoA.addEventListener('click', function () {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(summary()).then(function () { copied.hidden = false; }, function () { /* 복사 실패 — 카톡만 연다 */ });
        }
      } catch (err) { /* 복사 불가 브라우저 — 카톡만 연다 */ }
    });
    var nav = f.querySelector('.qf-nav');
    if (nav && nav.parentNode) nav.parentNode.insertBefore(slowBox, nav.nextSibling); else f.appendChild(slowBox);
  }
  function showSlow() {
    if (!slowBox) buildSlow();
    mailA.href = 'mailto:' + INBOX + '?subject=' + encodeURIComponent('[루아미] 홈페이지 렌탈 문의 (메일)') +
      '&body=' + encodeURIComponent(summary() + '\n\n(홈페이지 문의 보내기가 늦어져 메일로 보냅니다)');
    copied.hidden = true;
    slowBox.hidden = false;
  }
  /* 입력 중에는 모바일 하단 바를 내려 입력칸·키보드 위를 가리지 않는다(A11Y-02) */
  var root = document.documentElement, hideT = null;
  f.addEventListener('focusin', function (e) {
    if (!/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    clearTimeout(hideT); root.classList.add('mcta-hide');
  });
  f.addEventListener('focusout', function () {
    clearTimeout(hideT);
    hideT = setTimeout(function () { if (!f.contains(document.activeElement) || !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) root.classList.remove('mcta-hide'); }, 150);
  });
  go(picked() ? 2 : 1, false);

  /* 제품 맥락 유지(D01) — 제품 상세에서 견적을 누르고 왔으면 그 제품을 미리 고른다.
     ① ?product=<제품 이름>(build_products.py 가 상세·허브·가격표 견적 링크에 싣는다) — 선택지에 없는 값은 무시
     ② 없으면 같은 사이트 referrer /products/<slug>.html → 선택지의 data-slug (머리·하단 바 '무료 견적'은 제품을 싣지 않는다)
     고른 제품은 폼 맨 위에 '선택한 제품: …' 으로 보이고 '제품·대수' 칸을 펼친다. source_page = 들어온 페이지(같은 사이트일 때). */
  var sel = f.querySelector('select[name="product"]');
  var srcPage = f.querySelector('input[name="source_page"]');
  var ref = null;
  try { var r = new URL(document.referrer); if (r.origin === location.origin) ref = r; } catch (e) { ref = null; }
  /* '/' 와 '/index.html' 은 같은 페이지(콜드메일·검색은 루트로 들어온다) — 같으면 정적값 index.html 을 둔다.
     깨진 %인코딩 referrer 는 디코딩하지 않고 그대로 쓴다(예외로 아래 제품 미리선택까지 멈추지 않게). */
  function pagePath(p) { var s = p.replace(/^\//, ''); try { s = decodeURIComponent(s); } catch (e) { /* 원문 유지 */ } return s || 'index.html'; }
  if (srcPage && ref && pagePath(ref.pathname) !== pagePath(location.pathname)) srcPage.value = pagePath(ref.pathname);
  if (!sel) return;
  var DEFAULT = '아직 모르겠어요';
  var opt = null, want = null, i;
  try { want = new URLSearchParams(location.search).get('product'); } catch (e) { want = null; }
  if (want) for (i = 0; i < sel.options.length; i++) if (sel.options[i].value === want) { opt = sel.options[i]; break; }
  if (!opt && ref) {
    var m = ref.pathname.match(/\/products\/([a-z0-9-]+?)(?:\.html)?$/);
    if (m) opt = sel.querySelector('option[data-slug="' + m[1] + '"]');
  }
  var line = document.createElement('p');
  line.className = 'qf-picked';
  line.setAttribute('aria-live', 'polite');
  var prog = f.querySelector('.qf-prog');
  if (prog && prog.nextSibling) f.insertBefore(line, prog.nextSibling); else f.appendChild(line);
  function show() {
    var v = sel.value;
    line.hidden = !v || v === DEFAULT;
    line.textContent = '';
    if (line.hidden) return;
    line.appendChild(document.createTextNode('선택한 제품: '));
    var b = document.createElement('b'); b.textContent = v; line.appendChild(b);
  }
  if (opt) {
    sel.value = opt.value;
    var more = f.querySelector('details.qf-more');
    if (more) more.open = true;
  }
  show();
  sel.addEventListener('change', show);
  /* 홈 안에서 고르는 견적(2026-10-20) — <a href="#contact" data-pick-product="포토키오스크"> 를 누르면 새로고침 없이
     그 제품을 미리 고른다(?product= 링크는 페이지를 다시 불러온다, CV-06). 선택지에 없는 값은 무시. */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-pick-product]') : null;
    if (!a) return;
    var v = a.getAttribute('data-pick-product');
    for (var j = 0; j < sel.options.length; j++) if (sel.options[j].value === v) {
      sel.value = v;
      var more = f.querySelector('details.qf-more');
      if (more) more.open = true;
      show();
      break;
    }
  });
})();
