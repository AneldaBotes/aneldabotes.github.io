/* =========================================================
   login-gate.js — Win98-style "Welcome to Windows" password gate
   Cybernaut Annie / Digital Ghost

   HOW TO USE
   Put this line inside <head> on every page you want locked
   (as high as possible, right after <meta charset>):
       <script src="login-gate.js"></script>

   NOTE: this is a decorative lock, not real security —
   anyone who reads the page source can get past it.
   ========================================================= */
(function () {
  /* ---- settings ---- */
  // any of these unlock the site (capitals and extra spaces are ignored)
  var PASSWORDS = ['caramel', 'neina', 'heindrich', 'kimberley', 'divine machinery'];
  var STORAGE_KEY = 'annie-unlocked';// remembered until the browser tab closes

  function isUnlocked() {
    try { return sessionStorage.getItem(STORAGE_KEY) === 'yes'; } catch (e) { return false; }
  }
  function rememberUnlock() {
    try { sessionStorage.setItem(STORAGE_KEY, 'yes'); } catch (e) {}
  }

  if (isUnlocked()) return;

  /* ---- hide the page straight away so nothing flashes ---- */
  var css = `
  body { visibility: hidden !important; overflow: hidden !important; }
  #lg-screen, #lg-screen * { visibility: visible; box-sizing: border-box; }
  #lg-screen {
    position: fixed; inset: 0; z-index: 2147483000;
    display: flex; align-items: center; justify-content: center;
    background-color: #000099;
    background-image:
      radial-gradient(#ffffff 1px, transparent 1.5px),
      radial-gradient(#ff6fd8 1px, transparent 1.5px),
      radial-gradient(#ff1ab3 1px, transparent 1.5px);
    background-size: 120px 120px, 190px 190px, 260px 260px;
    background-position: 0 0, 40px 70px, 130px 20px;
    font-family: Tahoma, "MS Sans Serif", Arial, sans-serif;
    font-size: 13px; color: #000;
    transition: opacity .6s ease;
  }
  #lg-screen.lg-fade { opacity: 0; pointer-events: none; }

  .lg-win {
    width: min(430px, 92vw);
    background: #c0c0c0;
    border: 2px solid; border-color: #ffffff #000000 #000000 #ffffff;
    box-shadow: inset -1px -1px #808080, inset 1px 1px #dfdfdf, 6px 6px 0 rgba(0,0,0,.45);
    padding: 3px;
  }
  .lg-title {
    display: flex; align-items: center; justify-content: space-between;
    background: linear-gradient(90deg, #000080, #ff1ab3);
    color: #fff; font-weight: bold; padding: 3px 4px 3px 6px; user-select: none;
  }
  .lg-title-btns { display: flex; gap: 2px; }
  .lg-tbtn {
    width: 18px; height: 16px; background: #c0c0c0; color: #000;
    border: 1px solid; border-color: #fff #000 #000 #fff;
    font: bold 11px/12px Tahoma, sans-serif; text-align: center; padding: 0;
    cursor: pointer;
  }
  .lg-body { display: flex; gap: 14px; padding: 16px 12px 10px; }
  .lg-icon { flex: 0 0 48px; image-rendering: pixelated; }
  .lg-main { flex: 1; min-width: 0; }   /* min-width 0 = never wider than the window */
  .lg-main { display: flex; flex-direction: column; justify-content: center; }
  #lg-screen .lg-main p {
    margin: 0 0 14px; line-height: 1.35; color: #000 !important;
    font: 13px Tahoma, "MS Sans Serif", Arial, sans-serif !important;
    text-shadow: none !important; text-align: left;
  }
  #lg-screen .lg-row label { color: #000; font: 13px Tahoma, Arial, sans-serif; }
  .lg-row:last-child { margin-bottom: 0; }
  .lg-row { display: flex; align-items: center; margin-bottom: 8px; }
  .lg-row label { width: 84px; }
  .lg-row input {
    flex: 1; min-width: 0; height: 22px; padding: 2px 4px;
    font: 13px Tahoma, sans-serif; background: #fff;
    border: 2px solid; border-color: #808080 #fff #fff #808080;
    box-shadow: inset 1px 1px #000; outline: none;
  }
  .lg-row input:focus { background: #fff8fd; }
  .lg-btns { display: flex; justify-content: flex-end; gap: 8px; padding: 4px 12px 12px; }
  .lg-btn {
    min-width: 76px; height: 24px; background: #c0c0c0; color: #000;
    font: 13px Tahoma, sans-serif; cursor: pointer;
    border: 2px solid; border-color: #fff #000 #000 #fff;
    box-shadow: inset -1px -1px #808080, inset 1px 1px #dfdfdf;
  }
  .lg-btn:active { border-color: #000 #fff #fff #000; box-shadow: inset 1px 1px #808080; }
  .lg-btn:focus-visible { outline: 1px dotted #000; outline-offset: -5px; }

  .lg-shake { animation: lg-shake .4s; }
  @keyframes lg-shake {
    0%,100% { transform: translateX(0); }
    20%,60% { transform: translateX(-8px); }
    40%,80% { transform: translateX(8px); }
  }

  /* error popup */
  .lg-error { position: absolute; width: min(330px, 88vw); }
  .lg-error .lg-title { background: linear-gradient(90deg, #800000, #ff1ab3); }
  .lg-error .lg-body { align-items: center; }

  /* loading bar */
  .lg-progress {
    height: 20px; margin-top: 4px; padding: 2px;
    border: 2px solid; border-color: #808080 #fff #fff #808080; background: #fff;
    display: flex; gap: 2px; overflow: hidden;
  }
  /* 26 blocks + 25 gaps always fit the bar, whatever its width */
  .lg-progress span { flex: 0 0 calc((100% - 50px) / 26); max-width: 10px; background: #ff1ab3; }
  .lg-wide { min-width: 110px; }

  /* phones: 16px text stops iPhones zooming in when the box is tapped */
  @media (max-width: 700px) {
    .lg-row label { width: 70px; }
    .lg-row input { font-size: 16px; height: 30px; }
  }

  /* imposter virus screen */
  #lg-virus {
    position: fixed; inset: 0; z-index: 2147483001;
    background: #000; display: flex; align-items: center; justify-content: center;
    font-family: VT323, "Courier New", monospace; color: #ff2a2a; text-align: center;
    background-image: repeating-linear-gradient(0deg, rgba(255,0,0,.07) 0 2px, transparent 2px 4px);
  }
  .lg-v-box { width: min(520px, 90vw); }
  .lg-v-skull { font-size: 64px; line-height: 1; animation: lg-blink .5s steps(1) infinite; }
  .lg-v-head {
    font-family: "Press Start 2P", VT323, monospace; font-size: clamp(16px, 4vw, 26px);
    margin: 14px 0 10px; text-shadow: 3px 0 #ffffff, -3px 0 #ff1ab3;
    animation: lg-jitter .15s infinite;
  }
  .lg-v-sub { font-size: 26px; color: #fff; margin-bottom: 18px; line-height: 1.2; }
  .lg-v-bar { height: 24px; border: 2px solid #ff2a2a; padding: 3px; }
  .lg-v-fill {
    height: 100%; width: 0;
    background: repeating-linear-gradient(90deg, #ff2a2a 0 12px, transparent 12px 15px);
  }
  .lg-v-pct { font-size: 28px; margin: 6px 0; }
  .lg-v-log {
    height: 120px; overflow: hidden; text-align: left; font-size: 20px;
    color: #33ff66; border-top: 1px dashed #ff2a2a; padding-top: 6px;
  }
  .lg-v-again { margin-top: 10px; }
  .lg-v-glitch { animation: lg-glitch .12s infinite; }
  @keyframes lg-blink { 50% { opacity: 0; } }
  @keyframes lg-jitter { 50% { transform: translate(1px, -1px); } }
  @keyframes lg-glitch {
    0% { filter: invert(0); transform: translate(0); }
    33% { filter: invert(1); transform: translate(-6px, 3px); }
    66% { filter: hue-rotate(90deg); transform: translate(5px, -4px); }
  }
  `;
  var styleTag = document.createElement('style');
  styleTag.id = 'lg-style';
  styleTag.textContent = css;
  document.head.appendChild(styleTag);

  /* ---- pixel key icon ---- */
  var keyIcon =
    '<svg class="lg-icon" width="48" height="48" viewBox="0 0 16 16" shape-rendering="crispEdges">' +
    '<rect x="1" y="4" width="6" height="6" fill="#000"/>' +
    '<rect x="2" y="5" width="4" height="4" fill="#ffd700"/>' +
    '<rect x="3" y="6" width="2" height="2" fill="#000099"/>' +
    '<rect x="7" y="6" width="8" height="2" fill="#000"/>' +
    '<rect x="7" y="6" width="7" height="1" fill="#ffd700"/>' +
    '<rect x="11" y="8" width="1" height="3" fill="#000"/>' +
    '<rect x="13" y="8" width="1" height="2" fill="#000"/>' +
    '<rect x="2" y="5" width="1" height="1" fill="#fff"/>' +
    '</svg>';

  var errorIcon =
    '<svg class="lg-icon" width="40" height="40" viewBox="0 0 16 16" shape-rendering="crispEdges">' +
    '<circle cx="8" cy="8" r="7" fill="#ff0000" stroke="#000" stroke-width="1"/>' +
    '<rect x="5" y="5" width="2" height="2" fill="#fff"/><rect x="9" y="5" width="2" height="2" fill="#fff"/>' +
    '<rect x="7" y="7" width="2" height="2" fill="#fff"/>' +
    '<rect x="5" y="9" width="2" height="2" fill="#fff"/><rect x="9" y="9" width="2" height="2" fill="#fff"/>' +
    '</svg>';

  function build() {
    var screen = document.createElement('div');
    screen.id = 'lg-screen';
    screen.innerHTML =
      '<form class="lg-win" id="lg-win" autocomplete="off">' +
        '<div class="lg-title"><span>Welcome to Digital Ghost</span>' +
          '<span class="lg-title-btns"><button type="button" class="lg-tbtn" data-lg="help">?</button>' +
          '<button type="button" class="lg-tbtn" data-lg="cancel">×</button></span></div>' +
        '<div class="lg-body">' + keyIcon +
          '<div class="lg-main">' +
            '<div class="lg-row"><label for="lg-pass"><u>P</u>assword:</label>' +
              '<input id="lg-pass" type="password"></div>' +
          '</div>' +
        '</div>' +
        '<div class="lg-btns">' +
          '<button type="submit" class="lg-btn lg-wide">okay, got it</button>' +
          '<button type="button" class="lg-btn" data-lg="cancel">Cancel</button>' +
        '</div>' +
      '</form>';
    document.body.appendChild(screen);

    var win = screen.querySelector('#lg-win');
    var pass = screen.querySelector('#lg-pass');
    pass.focus();

    win.addEventListener('submit', function (e) {
      e.preventDefault();
      var typed = pass.value.trim().toLowerCase().replace(/\s+/g, ' ');
      if (PASSWORDS.indexOf(typed) !== -1) {
        unlock(screen, win);
      } else {
        win.classList.remove('lg-shake'); void win.offsetWidth; win.classList.add('lg-shake');
        setTimeout(function () {
          virus(screen, function () { pass.value = ''; pass.focus(); });
        }, 400);
      }
    });

    screen.addEventListener('click', function (e) {
      var t = e.target.closest('[data-lg]');
      if (!t) return;
      if (t.dataset.lg === 'cancel') {
        popup(screen, 'Access Denied',
          'Digital Ghost cannot start without a password.<br>The ghost is shy. :(', function () { pass.focus(); });
      } else if (t.dataset.lg === 'help') {
        popup(screen, 'Help',
          'Forgot the password?<br>Ask Annie nicely.', function () { pass.focus(); });
      }
    });
  }

  function popup(screen, title, msg, onClose) {
    var old = screen.querySelector('.lg-error');
    if (old) old.remove();
    var box = document.createElement('div');
    box.className = 'lg-win lg-error';
    box.innerHTML =
      '<div class="lg-title"><span>' + title + '</span>' +
        '<span class="lg-title-btns"><button type="button" class="lg-tbtn">×</button></span></div>' +
      '<div class="lg-body">' + errorIcon + '<div class="lg-main"><p style="margin:0">' + msg + '</p></div></div>' +
      '<div class="lg-btns"><button type="button" class="lg-btn">OK</button></div>';
    screen.appendChild(box);
    var ok = box.querySelector('.lg-btns .lg-btn');
    ok.focus();
    function close() { box.remove(); if (onClose) onClose(); }
    box.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', close); });
  }

  /* ---- fake virus screen for wrong passwords ---- */
  function virus(screen, onDone) {
    var v = document.createElement('div');
    v.id = 'lg-virus';
    v.innerHTML =
      '<div class="lg-v-box">' +
        '<div class="lg-v-skull">☠</div>' +
        '<div class="lg-v-head">IMPOSTER DETECTED</div>' +
        '<div class="lg-v-sub">deploying virus on device</div>' +
        '<div class="lg-v-bar"><div class="lg-v-fill"></div></div>' +
        '<div class="lg-v-pct">0%</div>' +
        '<div class="lg-v-log"></div>' +
      '</div>';
    screen.appendChild(v);

    var fill = v.querySelector('.lg-v-fill');
    var pct = v.querySelector('.lg-v-pct');
    var log = v.querySelector('.lg-v-log');
    var lines = [
      'C:\\> locating device...',
      'C:\\> bypassing firewall.sys',
      'C:\\> copying browser_history.txt',
      'C:\\> injecting glitter.exe',
      'C:\\> replacing all wallpapers with cats',
      'C:\\> uploading embarrassing selfies',
      'C:\\> installing 47 toolbars',
      'C:\\> setting ringtone to crazy frog',
      'C:\\> deleting all your saved passwords',
      'C:\\> notifying your mother',
      'C:\\> virus deployed successfully'
    ];
    var p = 0, li = 0, stall = 0;
    var timer = setInterval(function () {
      // dramatic pause: freeze at 99% for a moment before finishing
      if (p === 99 && stall < 10) { stall++; return; }
      p += Math.floor(Math.random() * 3) + 1;
      if (p >= 99 && stall === 0) p = 99;
      if (p > 100) p = 100;
      fill.style.width = p + '%';
      pct.textContent = p + '%';
      if (li < lines.length && p >= (li + 1) * (100 / lines.length) - 1) {
        var d = document.createElement('div');
        d.textContent = lines[li++];
        log.appendChild(d);
        log.scrollTop = log.scrollHeight;
      }
      if (p >= 100) {
        clearInterval(timer);
        v.classList.add('lg-v-glitch');
        setTimeout(function () {
          v.querySelector('.lg-v-box').innerHTML =
            '<div class="lg-v-head">jk lol</div>' +
            '<div class="lg-v-sub">no virus. but nice try, imposter.<br>ask Annie for the password.</div>' +
            '<button type="button" class="lg-btn lg-wide lg-v-again">try again</button>';
          v.classList.remove('lg-v-glitch');
          var again = v.querySelector('.lg-v-again');
          again.focus();
          again.addEventListener('click', function () { v.remove(); if (onDone) onDone(); });
        }, 1400);
      }
    }, 170);
  }

  function unlock(screen, win) {
    rememberUnlock();
    win.querySelector('.lg-main').innerHTML =
      '<p>Loading your personal settings...</p><div class="lg-progress" id="lg-bar"></div>';
    win.querySelector('.lg-btns').style.visibility = 'hidden';
    var bar = win.querySelector('#lg-bar');
    var n = 0;
    var timer = setInterval(function () {
      bar.appendChild(document.createElement('span'));
      n++;
      if (n >= 26) {
        clearInterval(timer);
        screen.classList.add('lg-fade');
        setTimeout(function () {
          screen.remove();
          var s = document.getElementById('lg-style');
          if (s) s.remove();
        }, 600);
      }
    }, 55);
  }

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();
