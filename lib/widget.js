(function () {
  'use strict';
  if (window.__DSH_TPS_GIF_PET__) return;
  window.__DSH_TPS_GIF_PET__ = true;

  var BASE = '/dsh-tps-gif-pet';
  var SHEET = BASE + '/spritesheet.png';
  var FRAMES = 12, FW = 512, FH = 480;
  var BASE_SIZE = 116;
  var BASE_FRAME_MS = 65; // 1x 时每帧约 65ms，一圈 ~0.78s
  var STORAGE_KEY = 'dsh-tps-gif-pet.config.v2';
  var STATES = ['idle', 'white', 'active', 'hot'];
  var STATE_LABEL = { idle: '待机', white: '白色', active: '蓝色', hot: '橙色' };

  var DEFAULTS = {
    mode: 'auto',      // auto | idle | white | active | hot
    idleMax: 0.8,      // 摇尾倍率 ≤ 此值 → 待机
    blueMin: 2.5,      // 摇尾倍率 ≥ 此值 → 蓝光形态
    hotMin: 5.0,       // 摇尾倍率 ≥ 此值 → 橙色高能
    size: 116,         // 小鱼宽度（px）
    speechScale: 1.0,  // 上方白底互动气泡大小倍率
    side: 'auto',      // auto | left | right
    offsetY: 0,        // 相对输入框中心的垂直偏移
    autoFlip: true,    // 跨中线水平镜像
    glow: 0.85,        // 环境光强度 0..1
    ghost: 0.65        // 残影强度 0..1
  };

  function loadCfg() {
    var c = {};
    for (var k in DEFAULTS) c[k] = DEFAULTS[k];
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && typeof s === 'object') {
          if (s.mode === 'auto' || s.mode === 'idle' || s.mode === 'white' || s.mode === 'active' || s.mode === 'hot') c.mode = s.mode;
          if (s.side === 'auto' || s.side === 'left' || s.side === 'right') c.side = s.side;
          if (typeof s.idleMax === 'number' && isFinite(s.idleMax)) c.idleMax = Math.max(0.4, Math.min(2, s.idleMax));
          if (typeof s.blueMin === 'number' && isFinite(s.blueMin)) c.blueMin = Math.max(0.8, Math.min(5.5, s.blueMin));
          if (typeof s.hotMin === 'number' && isFinite(s.hotMin)) c.hotMin = Math.max(1.5, Math.min(6, s.hotMin));
          if (c.blueMin <= c.idleMax + 0.2) c.blueMin = Math.min(5.5, c.idleMax + 0.5);
          if (c.hotMin <= c.blueMin + 0.2) c.hotMin = Math.min(6, c.blueMin + 0.5);
          if (c.blueMin >= c.hotMin - 0.2) c.blueMin = Math.max(0.8, c.hotMin - 0.5);
          if (c.idleMax >= c.blueMin - 0.2) c.idleMax = Math.max(0.4, c.blueMin - 0.5);
          if (typeof s.size === 'number' && isFinite(s.size)) c.size = Math.max(56, Math.min(280, s.size));
          if (typeof s.speechScale === 'number' && isFinite(s.speechScale)) c.speechScale = Math.max(0.6, Math.min(2.2, s.speechScale));
          if (typeof s.offsetY === 'number' && isFinite(s.offsetY)) c.offsetY = Math.max(-600, Math.min(600, s.offsetY));
          if (typeof s.autoFlip === 'boolean') c.autoFlip = s.autoFlip;
          if (typeof s.glow === 'number' && isFinite(s.glow)) c.glow = Math.max(0, Math.min(1, s.glow));
          if (typeof s.ghost === 'number' && isFinite(s.ghost)) c.ghost = Math.max(0, Math.min(1, s.ghost));
        }
      }
    } catch (err) {}
    return c;
  }

  function boot() {
    try {
      var cfg = loadCfg();
      var PW = cfg.size, PH = Math.round(PW * FH / FW);
      function saveCfg() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (err) {} }

      var style = document.createElement('style');
      style.textContent =
        '#dsh-tps-gif-pet{position:fixed;z-index:2147483000;' +
        'pointer-events:auto;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;' +
        'opacity:0;transition:opacity .35s ease;filter:drop-shadow(0 6px 16px rgba(40,90,200,.28))}' +
        '#dsh-tps-gif-pet:active{cursor:grabbing}' +
        '#dsh-tps-gif-pet.on{opacity:1}' +
        '#dsh-tps-gif-pet.st-white{filter:drop-shadow(0 0 7px rgba(255,255,255,.4)) drop-shadow(0 6px 16px rgba(40,90,200,.28))}' +
        '#dsh-tps-gif-pet.st-active{filter:drop-shadow(0 0 8px rgba(110,170,255,.6)) drop-shadow(0 0 22px rgba(60,130,255,.28))}' +
        '#dsh-tps-gif-pet.st-hot{filter:drop-shadow(0 0 9px rgba(255,150,60,.65)) drop-shadow(0 0 24px rgba(255,110,20,.32))}' +
        '#dsh-tps-aura{position:fixed;z-index:2147482998;left:0;top:0;width:180px;height:160px;' +
        'margin-left:-90px;margin-top:-80px;pointer-events:none;opacity:0;transition:opacity .45s ease;' +
        'border-radius:50%;filter:blur(10px);mix-blend-mode:screen}' +
        '#dsh-tps-aura.st-active{background:radial-gradient(closest-side,rgba(90,160,255,.5),rgba(70,130,255,0) 72%);animation:auraPulse 1s ease-in-out infinite}' +
        '#dsh-tps-aura.st-hot{background:radial-gradient(closest-side,rgba(255,150,50,.55),rgba(255,110,20,0) 72%);animation:auraPulse .6s ease-in-out infinite}' +
        '@keyframes auraPulse{0%,100%{transform:scale(.92)}50%{transform:scale(1.08)}}' +
        '#dsh-tps-bubble{position:fixed;z-index:2147483000;left:0;top:0;transform:translateX(-50%);' +
        'box-sizing:border-box;padding:3px 9px 4px;border-radius:11px;' +
        'border:1px solid var(--bd,rgba(125,180,255,.55));background:var(--bg,rgba(24,38,74,.88));color:var(--fg,#dcebff);' +
        'box-shadow:var(--sh,0 4px 14px rgba(20,50,120,.35));' +
        'font:600 11px/1.25 "Segoe UI",system-ui,-apple-system,"Microsoft YaHei",sans-serif;' +
        'font-variant-numeric:tabular-nums;white-space:nowrap;text-align:center;' +
        'pointer-events:auto;cursor:pointer;opacity:0;user-select:none;' +
        'transition:opacity .35s ease,background .3s ease,color .3s ease,border-color .3s ease,box-shadow .3s ease}' +
        '#dsh-tps-bubble.on{opacity:1}' +
        '#dsh-tps-bubble::after{content:"";position:absolute;left:50%;top:-5px;width:8px;height:8px;margin-left:-4px;' +
        'background:inherit;border-left:1px solid var(--bd,rgba(125,180,255,.55));border-top:1px solid var(--bd,rgba(125,180,255,.55));' +
        'transform:rotate(45deg);border-radius:2px 0 0 0}' +
        '#dsh-tps-bubble.above::after{top:auto;bottom:-5px;transform:rotate(225deg)}' +
        '@keyframes petBubblePop{0%{transform:translateX(-50%) scale(1)}35%{transform:translateX(-50%) scale(1.12)}65%{transform:translateX(-50%) scale(.95)}100%{transform:translateX(-50%) scale(1)}}' +
        '#dsh-tps-bubble.pop{animation:petBubblePop .42s ease}' +
        '#dsh-tps-speech{position:fixed;z-index:2147483001;left:0;top:0;max-width:220px;box-sizing:border-box;' +
        'padding:9px 14px;border-radius:16px;background:#fff;color:#1c2434;border:1px solid rgba(30,50,90,.12);' +
        'box-shadow:0 8px 24px rgba(0,0,0,.28),0 2px 6px rgba(0,0,0,.12);' +
        'font:600 13px/1.45 "Segoe UI",system-ui,-apple-system,"Microsoft YaHei",sans-serif;text-align:center;' +
        'white-space:normal;word-break:break-word;pointer-events:none;user-select:none;' +
        'opacity:0;transform:translate(-50%,6px) scale(.9);transform-origin:50% 100%;' +
        'transition:opacity .18s ease,transform .18s ease}' +
        '#dsh-tps-speech.show{opacity:1;transform:translate(-50%,0) scale(1)}' +
        '#dsh-tps-speech::after{content:"";position:absolute;left:calc(50% + var(--tail,0px));bottom:-7px;' +
        'margin-left:-7px;width:14px;height:14px;background:#fff;border-right:1px solid rgba(30,50,90,.12);' +
        'border-bottom:1px solid rgba(30,50,90,.12);transform:rotate(45deg);border-radius:0 0 3px 0}' +
        '#dsh-tps-bubble.st-idle{--bd:rgba(165,170,180,.5);--bg:rgba(62,66,76,.9);--fg:#c9cdd6;--sh:0 4px 12px rgba(0,0,0,.3)}' +
        '#dsh-tps-bubble.st-white{--bd:rgba(150,175,205,.75);--bg:rgba(255,255,255,.96);--fg:#1b2433;--sh:0 4px 14px rgba(0,0,0,.28),0 0 16px rgba(190,215,255,.35)}' +
        '#dsh-tps-bubble.st-active{--bd:rgba(125,180,255,.65);--bg:rgba(24,38,74,.9);--fg:#dcebff;' +
        '--sh:0 0 10px rgba(110,170,255,.5),0 0 26px rgba(80,140,255,.25),0 4px 14px rgba(20,50,120,.35)}' +
        '#dsh-tps-bubble.st-hot{--bd:rgba(255,160,60,.8);--bg:rgba(72,34,10,.93);--fg:#ffd9ae;' +
        '--sh:0 0 10px rgba(255,150,55,.6),0 0 28px rgba(255,120,30,.34),0 4px 14px rgba(80,30,0,.35)}' +
        '#dsh-tps-console{position:fixed;z-index:2147483002;width:256px;box-sizing:border-box;padding:12px 13px 11px;' +
        'border-radius:14px;background:rgba(15,20,34,.93);backdrop-filter:blur(14px) saturate(140%);-webkit-backdrop-filter:blur(14px);' +
        'border:1px solid rgba(140,170,230,.28);box-shadow:0 14px 38px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.06);' +
        'color:#dbe4fb;font:12px/1.4 "Segoe UI",system-ui,"Microsoft YaHei",sans-serif;display:none;user-select:none}' +
        '#dsh-tps-console.open{display:block}' +
        '#dsh-tps-console .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}' +
        '#dsh-tps-console .ttl{display:flex;align-items:center;gap:6px;font-weight:600;letter-spacing:.02em}' +
        '#dsh-tps-console .led{width:7px;height:7px;border-radius:50%;background:#8a93a6;box-shadow:none}' +
        '#dsh-tps-console[data-state="white"] .led{background:#fff;box-shadow:0 0 8px #fff}' +
        '#dsh-tps-console[data-state="active"] .led{background:#6fb4ff;box-shadow:0 0 8px #6fb4ff}' +
        '#dsh-tps-console[data-state="hot"] .led{background:#ffa24a;box-shadow:0 0 8px #ffa24a}' +
        '#dsh-tps-console .x{width:22px;height:22px;border-radius:50%;border:0;background:rgba(255,255,255,.06);color:#aeb9d8;font-size:14px;line-height:1;cursor:pointer}' +
        '#dsh-tps-console .now{display:flex;align-items:baseline;gap:8px;padding:7px 9px;margin-bottom:9px;border-radius:9px;background:rgba(255,255,255,.045)}' +
        '#dsh-tps-console .now b{font-size:13px;color:#fff}' +
        '#dsh-tps-console .now .tp{color:#9fc3ff;font-variant-numeric:tabular-nums}' +
        '#dsh-tps-console .now .ml{margin-left:auto;color:#8b97b3;font-variant-numeric:tabular-nums}' +
        '#dsh-tps-console .row{display:flex;align-items:center;gap:7px;margin:7px 0}' +
        '#dsh-tps-console .k{flex:0 0 40px;color:#93a0bd;font-size:11px}' +
        '#dsh-tps-console .v{flex:0 0 36px;text-align:right;color:#b7c4e0;font-size:11px;font-variant-numeric:tabular-nums}' +
        '#dsh-tps-console input[type=range]{flex:1;min-width:0;height:14px;accent-color:#6fa8ff}' +
        '#dsh-tps-console .seg{flex:1;display:flex;gap:3px;padding:2px;border-radius:8px;background:rgba(255,255,255,.045)}' +
        '#dsh-tps-console .seg button{flex:1;border:0;border-radius:6px;padding:4px 0;background:transparent;color:#8f9bb8;font:inherit;font-size:11px;cursor:pointer}' +
        '#dsh-tps-console .seg button.on{background:rgba(110,160,255,.25);color:#eaf2ff;box-shadow:inset 0 0 0 1px rgba(130,180,255,.4)}' +
        '#dsh-tps-console .chk{display:flex;align-items:center;gap:6px;margin:9px 0;color:#aab6d2;font-size:11px;cursor:pointer}' +
        '#dsh-tps-console .chk input{accent-color:#6fa8ff}' +
        '#dsh-tps-console .ft{display:flex;align-items:center;justify-content:space-between;margin-top:10px;padding-top:9px;border-top:1px solid rgba(255,255,255,.07)}' +
        '#dsh-tps-console .ft button{border:0;border-radius:7px;padding:4px 9px;background:rgba(255,255,255,.07);color:#c7d2ea;font:inherit;font-size:11px;cursor:pointer}' +
        '#dsh-tps-console .ft .tip{color:#6f7b96;font-size:10px}';
      document.head.appendChild(style);

      var aura = document.createElement('div');
      aura.id = 'dsh-tps-aura';
      document.body.appendChild(aura);

      var canvas = document.createElement('canvas');
      canvas.id = 'dsh-tps-gif-pet';
      canvas.width = FW;
      canvas.height = FH;
      document.body.appendChild(canvas);
      var ctx = canvas.getContext('2d');

      var bubble = document.createElement('div');
      bubble.id = 'dsh-tps-bubble';
      bubble.textContent = '待机';
      document.body.appendChild(bubble);

      var speech = document.createElement('div');
      speech.id = 'dsh-tps-speech';
      document.body.appendChild(speech);

      var panel = document.createElement('div');
      panel.id = 'dsh-tps-console';
      panel.setAttribute('data-state', 'idle');
      panel.innerHTML =
        '<div class="hd"><span class="ttl"><span class="led"></span>小鱼挂件 · 控制台</span><button class="x" data-close="1">×</button></div>' +
        '<div class="now"><b id="conState">待机</b><span class="tp" id="conTps">— tok/s</span><span class="ml" id="conMul">×0.35</span></div>' +
        '<div class="row"><span class="k">形态</span><div class="seg" id="segMode">' +
        '<button data-v="auto">自动</button><button data-v="idle">待机</button><button data-v="white">白</button><button data-v="active">蓝</button><button data-v="hot">橙</button></div></div>' +
        '<div class="row"><span class="k">待机≤</span><input id="rngIdle" type="range" min="0.4" max="2" step="0.05"><span class="v" id="vIdle">0.8x</span></div>' +
        '<div class="row"><span class="k">白→蓝</span><input id="rngBlue" type="range" min="0.8" max="5.5" step="0.1"><span class="v" id="vBlue">2.5x</span></div>' +
        '<div class="row"><span class="k">蓝→橙</span><input id="rngHot" type="range" min="1.5" max="6" step="0.1"><span class="v" id="vHot">5.0x</span></div>' +
        '<div class="row"><span class="k">放大</span><input id="rngSize" type="range" min="56" max="280" step="2"><span class="v" id="vSize">100%</span></div>' +
        '<div class="row"><span class="k">白气泡</span><input id="rngSpeech" type="range" min="60" max="220" step="5"><span class="v" id="vSpeech">100%</span></div>' +
        '<div class="row"><span class="k">吸附</span><div class="seg" id="segSide">' +
        '<button data-v="auto">自动</button><button data-v="left">左</button><button data-v="right">右</button></div></div>' +
        '<label class="chk"><input type="checkbox" id="cbFlip"> 跨中线镜像翻转</label>' +
        '<div class="row"><span class="k">环境光</span><input id="rngGlow" type="range" min="0" max="100" step="1"><span class="v" id="vGlow">85%</span></div>' +
        '<div class="row"><span class="k">残影</span><input id="rngGhost" type="range" min="0" max="100" step="1"><span class="v" id="vGhost">65%</span></div>' +
        '<div class="ft"><button id="btnReset">恢复默认</button><span class="tip">左键互动 · 右键控制室</span></div>';
      document.body.appendChild(panel);

      function $(id) { return panel.querySelector('#' + id); }
      var conState = $('conState'), conTps = $('conTps'), conMul = $('conMul');
      var segMode = $('segMode'), segSide = $('segSide');
      var rngIdle = $('rngIdle'), rngBlue = $('rngBlue'), rngHot = $('rngHot'), rngGlow = $('rngGlow'), rngGhost = $('rngGhost'), rngSize = $('rngSize'), rngSpeech = $('rngSpeech');
      var vIdle = $('vIdle'), vBlue = $('vBlue'), vHot = $('vHot'), vGlow = $('vGlow'), vGhost = $('vGhost'), vSize = $('vSize'), vSpeech = $('vSpeech');
      var cbFlip = $('cbFlip');

      var sheet = new Image();
      sheet.src = SHEET;

      var state = 'idle';
      var stateSince = 0;
      var workActive = false, lastWorkCheck = -1;
      var flip = false;
      var tps = 0;
      var speed = 0.35;
      var shownText = '';
      var pulseDur = -1;
      var drag = null;
      var pokeStart = -1, pokeQueued = false, lastPokeAt = -1000, lastQuip = -1;
      var POKE_MS = 720; // 单击转一整圈
      var QUIPS = [
        '哦鲸鲸...',
        '没吃饱喵',
        '我是吃白饭的蓝色大肥鱼！',
        '我不是吃白饭的蓝色大肥鱼...',
        '我去吃饭啦！测完叫我',
        '压力一只蓝色大肥鱼？！',
        'DeepSleep...',
        '大肥鱼的生活也并非一帆风顺...',
        '再摸一会儿嘛……',
        '小鱼干呢？',
        '才不胖，尾巴蓬的',
        '再戳就摊成鲸鱼饼了',
        '这是咱的尾巴，不许捏',
        'token 来!',
        '给你省点 token，快干活去',
        '待机中，勿扰……',
        '已老实，求放过',
        '哼，又点我',
        '白饭！小鱼干！',
        '摸鱼中，勿扰'
      ];

      // ---- 摆放 ----
      var lastPlace = 0;
      function findInput() {
        var els = document.querySelectorAll('textarea, [contenteditable="true"]');
        var best = null, bestBottom = -1;
        for (var i = 0; i < els.length; i++) {
          var e = els[i];
          if (e.closest && e.closest('#dsh-tps-console,#dsh-tps-bubble')) continue;
          var r = e.getBoundingClientRect();
          if (r.width < 60 || r.height < 12) continue;
          if (r.bottom > innerHeight || r.bottom < 0) continue;
          if (r.bottom > bestBottom) { bestBottom = r.bottom; best = e; }
        }
        return best;
      }

      function baseTransform() {
        canvas.style.transform = flip ? 'scaleX(-1)' : 'none';
      }
      function setFlip(on) {
        on = !!on;
        if (flip === on) return;
        flip = on;
        if (pokeStart < 0) baseTransform();
      }
      function canvasBox() {
        var l = parseFloat(canvas.style.left) || 0;
        var t = parseFloat(canvas.style.top) || 0;
        return { left: l, top: t, width: PW, height: PH, right: l + PW, bottom: t + PH };
      }

      function placeBubble() {
        var r = canvasBox();
        if (r.width < 1) return;
        var bw = bubble.offsetWidth || 60;
        var half = bw / 2 + 4;
        var bx = r.left + r.width / 2;
        if (bx < half) bx = half;
        if (bx > innerWidth - half) bx = innerWidth - half;
        bubble.style.left = Math.round(bx) + 'px';
        var bh = bubble.offsetHeight || 22;
        var top = r.bottom - Math.round(PW * 12 / BASE_SIZE); // 精灵底部透明边随大小缩放
        var above = false;
        if (top + bh > innerHeight - 4) {
          top = Math.max(4, r.top - bh - 4);
          above = true;
        }
        bubble.style.top = Math.round(top) + 'px';
        bubble.classList.toggle('above', above);
      }

      function placeAura() {
        var r = canvasBox();
        aura.style.left = Math.round(r.left + r.width / 2) + 'px';
        aura.style.top = Math.round(r.top + r.height * 0.55) + 'px';
      }

      function applySize() {
        PW = cfg.size;
        PH = Math.max(1, Math.round(PW * FH / FW));
        canvas.style.width = PW + 'px';
        canvas.style.height = PH + 'px';
        var s = PW / BASE_SIZE;
        var aw = Math.round(180 * s), ah = Math.round(160 * s);
        aura.style.width = aw + 'px';
        aura.style.height = ah + 'px';
        aura.style.marginLeft = -Math.round(aw / 2) + 'px';
        aura.style.marginTop = -Math.round(ah / 2) + 'px';
        bubble.style.fontSize = Math.max(10, Math.min(18, 11 * s)) + 'px';
        if (speech) {
          var sps = cfg.speechScale || 1;
          speech.style.fontSize = Math.max(10, Math.min(32, 13 * sps)) + 'px';
          speech.style.maxWidth = Math.max(140, Math.min(420, Math.round(220 * Math.max(0.8, sps)))) + 'px';
          speech.style.padding = Math.max(5, Math.round(9 * sps)) + 'px ' + Math.max(8, Math.round(14 * sps)) + 'px';
        }
        if (rngSize) rngSize.value = PW;
        if (vSize) vSize.textContent = Math.round(PW / BASE_SIZE * 100) + '%';
      }

      function positionConsole() {
        var cw = panel.offsetWidth || 256;
        var ch = panel.offsetHeight || 260;
        var r = canvasBox();
        var x = r.left + r.width / 2 - cw / 2;
        if (x < 8) x = 8;
        if (x + cw > innerWidth - 8) x = innerWidth - cw - 8;
        var y = r.top - ch - 12;
        if (y < 8) y = Math.min(innerHeight - ch - 8, r.bottom + 12);
        if (y + ch > innerHeight - 8) y = innerHeight - ch - 8;
        if (y < 8) y = 8;
        panel.style.left = Math.round(x) + 'px';
        panel.style.top = Math.round(y) + 'px';
      }

      function placeSpeech() {
        var r = canvasBox();
        var sw = speech.offsetWidth || 140;
        var sh = speech.offsetHeight || 40;
        var cx = r.left + r.width / 2;
        var half = sw / 2 + 4;
        if (cx < half) cx = half;
        if (cx > innerWidth - half) cx = innerWidth - half;
        var top = r.top - sh - 12;
        if (top < 6) top = 6;
        speech.style.left = Math.round(cx) + 'px';
        speech.style.top = Math.round(top) + 'px';
        var off = cx - (r.left + r.width / 2);
        speech.style.setProperty('--tail', off.toFixed(1) + 'px');
      }

      function layoutFloating() {
        placeBubble();
        placeSpeech();
        placeAura();
        if (panel.classList.contains('open')) positionConsole();
      }

      function place(force) {
        if (drag) return;
        var now = performance.now();
        if (!force && now - lastPlace < 400) return;
        lastPlace = now;
        var W = innerWidth, HH = innerHeight;
        var el = findInput();
        var left, top;
        if (el) {
          var r = el.getBoundingClientRect();
          var side = cfg.side;
          if (side === 'auto') {
            side = (W - r.right > PW + 16) ? 'right' : (r.left > PW + 16 ? 'left' : 'right');
          }
          left = side === 'right' ? r.right + 10 : r.left - PW - 10;
          top = r.top + r.height / 2 - PH / 2 + (cfg.offsetY || 0);
        } else {
          left = cfg.side === 'left' ? 18 : W - PW - 18;
          top = (HH - PH) / 2;
        }
        if (left < 4) left = 4;
        if (left + PW > W - 4) left = W - PW - 4;
        if (top < 4) top = 4;
        var reserve = Math.max(0, (bubble.offsetHeight || 20) - 8);
        if (top + PH + reserve > HH - 4) top = HH - PH - reserve - 4;
        if (top < 4) top = 4;
        canvas.style.left = Math.round(left) + 'px';
        canvas.style.top = Math.round(top) + 'px';
        setFlip(!!cfg.autoFlip && (left + PW / 2) < W / 2);
        layoutFloating();
      }

      // ---- 实时 TPS 估算（实时变动，直接驱动形态与尾巴） ----
      var tokens = 0;
      var ignoreUntil = performance.now() + 1800; // 页面刚渲染的历史消息不算流式输出
      function isUiNoise(n) {
        var e = n && n.nodeType === 1 ? n : (n && n.parentElement);
        if (!e || !e.closest) return false;
        return !!e.closest('#dsh-tps-gif-pet,#dsh-tps-bubble,#dsh-tps-speech,#dsh-tps-console,#dsh-tps-aura,textarea,[contenteditable="true"]');
      }
      // 中文约 1 token/字，英文/符号约 4 字符/token
      function tokenish(s) {
        var n = 0;
        for (var i = 0; i < s.length; i++) {
          var c = s.charCodeAt(i);
          if (c < 128) { if (c > 32) n += 0.25; }
          else if (c >= 0x2E80) n += 1;
          else n += 0.5;
        }
        return n;
      }
      var mo = new MutationObserver(function (muts) {
        if (performance.now() < ignoreUntil) return;
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (isUiNoise(m.target)) continue;
          if (m.type === 'characterData') {
            var d = m.target.data || '';
            var o = (m.oldValue || '').length;
            if (d.length > o) tokens += Math.min(3000, tokenish(d.slice(o)));
          } else if (m.type === 'childList') {
            var added = m.addedNodes;
            for (var j = 0; j < added.length; j++) {
              var n = added[j];
              if (!n || isUiNoise(n)) continue;
              if (n.nodeType === 3) tokens += Math.min(3000, tokenish(n.nodeValue || ''));
              else if (n.nodeType === 1) tokens += Math.min(3000, tokenish(n.textContent || ''));
            }
          }
        }
        if (tokens > 3000) tokens = 3000;
      });
      mo.observe(document.body, {
        subtree: true, childList: true, characterData: true, characterDataOldValue: true,
      });

      // ---- 形态 ----
      function refreshAuraOpacity() {
        var a = 0;
        if (state === 'active') a = cfg.glow * 0.8;
        else if (state === 'hot') a = cfg.glow * 0.95;
        aura.style.opacity = String(a);
      }

      function detectWorking() {
        // DSH 的「深度求索中/正在调用工具」运行标记：持有态不算，按住到真正结束才判空闲
        if (document.querySelector('[data-chat-running]:not([data-holding])')) return true;
        if (document.querySelector('[data-streaming]')) return true;
        return false;
      }
      function liveTpsText() {
        return Math.round(tps) + ' tok/s';
      }
      function refreshBubbleText() {
        var text = state === 'idle' ? '待机' : liveTpsText();
        if (text !== shownText) {
          shownText = text;
          bubble.textContent = text;
          if (bubble.classList.contains('on')) placeBubble();
        }
        conTps.textContent = liveTpsText();
      }

      var speechTimer = 0;
      function showSpeech() {
        var idx = Math.floor(Math.random() * QUIPS.length);
        if (QUIPS.length > 1 && idx === lastQuip) idx = (idx + 1) % QUIPS.length;
        lastQuip = idx;
        speech.textContent = QUIPS[idx];
        speech.classList.remove('show');
        void speech.offsetWidth;
        placeSpeech();
        speech.classList.add('show');
        if (speechTimer) clearTimeout(speechTimer);
        speechTimer = setTimeout(function () {
          speech.classList.remove('show');
          speechTimer = 0;
        }, 2600);
      }

      function startPoke(t) {
        pokeStart = t;
        lastPokeAt = t;
        showSpeech();
      }

      function pokePet() {
        var now = performance.now();
        if (pokeStart >= 0) {
          // 正在转：最多排一次下一圈，连点不会把回调堆爆
          if (!pokeQueued && now - lastPokeAt > 120) pokeQueued = true;
          return;
        }
        if (now - lastPokeAt < 140) return;
        startPoke(now);
      }

      function applyState(next) {
        state = next;
        stateSince = performance.now();
        for (var i = 0; i < STATES.length; i++) {
          var cls = 'st-' + STATES[i];
          var on = STATES[i] === next;
          canvas.classList.toggle(cls, on);
          bubble.classList.toggle(cls, on);
          aura.classList.toggle(cls, on);
        }
        refreshAuraOpacity();
        refreshBubbleText();
        panel.setAttribute('data-state', next);
        conState.textContent = STATE_LABEL[next];
        conMul.textContent = '×' + speed.toFixed(2);
        pulseDur = -1;
      }

      function targetLevel(sp) {
        var e = 0.05;
        var cur = Math.max(0, STATES.indexOf(state));
        if (cur === 0) {
          if (sp <= cfg.idleMax + e) return 0;
          if (sp < cfg.blueMin + e) return 1;
          if (sp < cfg.hotMin + e) return 2;
          return 3;
        }
        if (cur === 1) {
          if (sp <= cfg.idleMax - e) return 0;
          if (sp < cfg.blueMin + e) return 1;
          if (sp < cfg.hotMin + e) return 2;
          return 3;
        }
        if (cur === 2) {
          if (sp <= cfg.idleMax - e) return 0;
          if (sp < cfg.blueMin - e) return 1;
          if (sp < cfg.hotMin + e) return 2;
          return 3;
        }
        if (sp <= cfg.idleMax - e) return 0;
        if (sp < cfg.blueMin - e) return 1;
        if (sp < cfg.hotMin - e) return 2;
        return 3;
      }

      function desiredState(now) {
        if (cfg.mode !== 'auto') return cfg.mode;
        now = now || performance.now();
        if (!workActive) return 'idle'; // 真正没在干活才待机
        var cur = Math.max(0, STATES.indexOf(state));
        var tgt = targetLevel(speed);
        if (tgt < 1) tgt = 1; // 工作着但 0 tok/s：挂着第一档白色，不回待机
        if (tgt <= cur) return STATES[tgt];
        if (cur === 0) return STATES[1]; // 一开始干活先白一下
        // 往上升一档、每一档留够展示时间
        if (now - stateSince < (cur === 1 ? 420 : cur === 2 ? 340 : 0)) return state;
        return STATES[cur + 1];
      }

      function targetSpeed() {
        if (cfg.mode === 'idle') return 0.35;
        if (cfg.mode === 'white') return Math.max(0.45, Math.min(cfg.blueMin - 0.15, (cfg.idleMax + cfg.blueMin) / 2));
        if (cfg.mode === 'active') return Math.max(0.9, Math.min(cfg.hotMin - 0.15, (cfg.blueMin + cfg.hotMin) / 2));
        if (cfg.mode === 'hot') return Math.min(6.6, Math.max(cfg.hotMin + 0.8, 4.2));
        if (tps < 5) return 0.35; // 空闲慢悠悠
        var k = Math.min(1, tps / 140);
        return 0.6 + 6.0 * Math.pow(k, 0.8); // 吐字越快摇得越欢，最快约 6.6x
      }

      // ---- 控制台 ----
      function setSeg(el, v) {
        var bs = el.querySelectorAll('button');
        for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-v') === v);
      }

      function syncConsole() {
        setSeg(segMode, cfg.mode);
        setSeg(segSide, cfg.side);
        rngSize.value = cfg.size; vSize.textContent = Math.round(cfg.size / BASE_SIZE * 100) + '%';
        rngSpeech.value = Math.round(cfg.speechScale * 100); vSpeech.textContent = Math.round(cfg.speechScale * 100) + '%';
        rngIdle.value = cfg.idleMax; vIdle.textContent = cfg.idleMax.toFixed(2) + 'x';
        rngBlue.value = cfg.blueMin; vBlue.textContent = cfg.blueMin.toFixed(2) + 'x';
        rngHot.value = cfg.hotMin; vHot.textContent = cfg.hotMin.toFixed(2) + 'x';
        cbFlip.checked = !!cfg.autoFlip;
        rngGlow.value = Math.round(cfg.glow * 100); vGlow.textContent = Math.round(cfg.glow * 100) + '%';
        rngGhost.value = Math.round(cfg.ghost * 100); vGhost.textContent = Math.round(cfg.ghost * 100) + '%';
        conTps.textContent = liveTpsText();
        conMul.textContent = '×' + speed.toFixed(2);
      }

      function toggleConsole(force) {
        var open = typeof force === 'boolean' ? force : !panel.classList.contains('open');
        panel.classList.toggle('open', open);
        if (open) { syncConsole(); positionConsole(); }
      }

      segMode.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button[data-v]');
        if (!b) return;
        cfg.mode = b.getAttribute('data-v');
        saveCfg(); applyState(desiredState()); syncConsole();
      });
      segSide.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button[data-v]');
        if (!b) return;
        cfg.side = b.getAttribute('data-v');
        if (cfg.side === 'auto') cfg.offsetY = 0;
        saveCfg(); syncConsole(); place(true);
      });
      rngIdle.addEventListener('input', function () {
        cfg.idleMax = parseFloat(rngIdle.value);
        if (cfg.blueMin <= cfg.idleMax + 0.2) cfg.blueMin = Math.min(5.5, cfg.idleMax + 0.5);
        if (cfg.hotMin <= cfg.blueMin + 0.2) cfg.hotMin = Math.min(6, cfg.blueMin + 0.5);
        saveCfg(); syncConsole(); applyState(desiredState());
      });
      rngBlue.addEventListener('input', function () {
        cfg.blueMin = parseFloat(rngBlue.value);
        if (cfg.idleMax >= cfg.blueMin - 0.2) cfg.idleMax = Math.max(0.4, cfg.blueMin - 0.5);
        if (cfg.hotMin <= cfg.blueMin + 0.2) cfg.hotMin = Math.min(6, cfg.blueMin + 0.5);
        saveCfg(); syncConsole(); applyState(desiredState());
      });
      rngHot.addEventListener('input', function () {
        cfg.hotMin = parseFloat(rngHot.value);
        if (cfg.blueMin >= cfg.hotMin - 0.2) cfg.blueMin = Math.max(0.8, cfg.hotMin - 0.5);
        if (cfg.idleMax >= cfg.blueMin - 0.2) cfg.idleMax = Math.max(0.4, cfg.blueMin - 0.5);
        saveCfg(); syncConsole(); applyState(desiredState());
      });
      cbFlip.addEventListener('change', function () { cfg.autoFlip = cbFlip.checked; saveCfg(); place(true); });
      rngGlow.addEventListener('input', function () {
        cfg.glow = parseFloat(rngGlow.value) / 100;
        vGlow.textContent = Math.round(cfg.glow * 100) + '%';
        saveCfg(); refreshAuraOpacity();
      });
      rngGhost.addEventListener('input', function () {
        cfg.ghost = parseFloat(rngGhost.value) / 100;
        vGhost.textContent = Math.round(cfg.ghost * 100) + '%';
        saveCfg();
      });
      rngSize.addEventListener('input', function () {
        cfg.size = parseInt(rngSize.value, 10) || BASE_SIZE;
        applySize();
        saveCfg();
        syncConsole();
        place(true);
      });
      rngSpeech.addEventListener('input', function () {
        cfg.speechScale = parseFloat(rngSpeech.value) / 100;
        applySize();
        saveCfg();
        syncConsole();
        placeSpeech();
      });
      panel.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('[data-close]')) toggleConsole(false);
      });
      $('btnReset').addEventListener('click', function () {
        cfg = {};
        for (var k in DEFAULTS) cfg[k] = DEFAULTS[k];
        applySize();
        saveCfg(); syncConsole(); applyState(desiredState()); place(true);
      });
      bubble.addEventListener('click', function (e) { e.stopPropagation(); pokePet(); });
      bubble.addEventListener('contextmenu', function (e) { e.preventDefault(); e.stopPropagation(); toggleConsole(); });

      // ---- 拖动 + 左右吸附 + 跨中线翻转 ----
      canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        var r = canvas.getBoundingClientRect();
        drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, left: r.left, top: r.top, moved: false };
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      });
      canvas.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (!drag.moved && Math.sqrt(dx * dx + dy * dy) < 4) return;
        drag.moved = true;
        var left = drag.left + dx, top = drag.top + dy;
        if (left < 4) left = 4;
        if (left + PW > innerWidth - 4) left = innerWidth - PW - 4;
        if (top < 4) top = 4;
        if (top + PH > innerHeight - 4) top = innerHeight - PH - 4;
        canvas.style.left = Math.round(left) + 'px';
        canvas.style.top = Math.round(top) + 'px';
        setFlip(!!cfg.autoFlip && (left + PW / 2) < innerWidth / 2);
        layoutFloating();
      });
      function endDrag(e) {
        if (!drag) return;
        if (e && e.pointerId !== undefined && e.pointerId !== drag.id) return;
        var wasMoved = drag.moved;
        try { canvas.releasePointerCapture(drag.id); } catch (err) {}
        drag = null;
        if (!wasMoved) { pokePet(); return; }
        var r = canvas.getBoundingClientRect();
        cfg.side = (r.left + r.width / 2) < innerWidth / 2 ? 'left' : 'right';
        var el = findInput();
        if (el) {
          var ir = el.getBoundingClientRect();
          cfg.offsetY = Math.round((r.top + r.height / 2) - (ir.top + ir.height / 2));
        } else cfg.offsetY = 0;
        saveCfg(); syncConsole(); place(true);
      }
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); toggleConsole(); });
      canvas.addEventListener('wheel', function (e) {
        if (!e.ctrlKey) return;
        e.preventDefault();
        var next = cfg.size + (e.deltaY < 0 ? 8 : -8);
        cfg.size = Math.max(56, Math.min(280, next));
        applySize();
        saveCfg();
        syncConsole();
        place(true);
      }, { passive: false });

      // ---- 渲染 ----
      var frame = 0, acc = 0, last = performance.now();
      var prev1 = 0, prev2 = 0, prev3 = 0;
      var embers = [], emberAcc = 0;
      var shown = false;
      function spawnEmber() {
        var kx = canvas.width / 116, ky = canvas.height / 109;
        embers.push({
          x: (82 + Math.random() * 18) * kx,
          y: (80 + Math.random() * 14) * ky,
          vx: (Math.random() - 0.5) * 14 * kx,
          vy: -(10 + Math.random() * 16) * ky,
          life: 0.45 + Math.random() * 0.35,
          age: 0
        });
      }
      function tick(now) {
        var dt = now - last;
        last = now;
        if (dt > 250) dt = 250;
        if (pokeStart >= 0) {
          var pt = (now - pokeStart) / POKE_MS;
          if (pt >= 1) {
            pokeStart = -1;
            baseTransform();
            if (pokeQueued) {
              pokeQueued = false;
              setTimeout(function () {
                if (pokeStart < 0) startPoke(performance.now());
              }, 90); // 圈与圈之间留点空，连点也不糊
            }
          } else {
            var u = Math.max(0, Math.min(1, pt));
            var e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
            var deg = 360 * e;
            var sc = 1 + 0.08 * Math.sin(Math.PI * u);
            canvas.style.transform = (flip ? 'scaleX(-1) ' : '') +
              'scale(' + sc.toFixed(3) + ') rotate(' + deg.toFixed(2) + 'deg)';
          }
        }
        if (now - lastWorkCheck > 100) {
          lastWorkCheck = now;
          workActive = detectWorking();
        }
        speed = speed * 0.85 + targetSpeed() * 0.15;
        var next = desiredState(now);
        if (next !== state) applyState(next);
        if (state !== 'idle') {
          var dur = Math.max(0.25, 1.2 / Math.max(0.6, speed));
          if (Math.abs(dur - pulseDur) > 0.04) { pulseDur = dur; aura.style.animationDuration = dur.toFixed(2) + 's'; }
        }
        acc += dt;
        var frameMs = BASE_FRAME_MS / Math.max(0.15, speed);
        while (acc >= frameMs) {
          acc -= frameMs;
          prev3 = prev2; prev2 = prev1; prev1 = frame;
          frame = (frame + 1) % FRAMES;
        }
        if (sheet.complete && sheet.naturalWidth > 0) {
          var w = canvas.width, h = canvas.height;
          ctx.clearRect(0, 0, w, h);
          if (state === 'hot' && cfg.ghost > 0) {
            var g = cfg.ghost;
            ctx.globalAlpha = 0.30 * g; ctx.drawImage(sheet, prev1 * FW, 0, FW, FH, 0, 0, w, h);
            ctx.globalAlpha = 0.18 * g; ctx.drawImage(sheet, prev2 * FW, 0, FW, FH, 0, 0, w, h);
            ctx.globalAlpha = 0.09 * g; ctx.drawImage(sheet, prev3 * FW, 0, FW, FH, 0, 0, w, h);
            ctx.globalAlpha = 1;
          }
          ctx.drawImage(sheet, frame * FW, 0, FW, FH, 0, 0, w, h);
          if (state === 'hot') {
            emberAcc += dt;
            while (emberAcc > 70) { emberAcc -= 70; spawnEmber(); }
          } else emberAcc = 0;
          for (var i = embers.length - 1; i >= 0; i--) {
            var p = embers[i];
            p.age += dt / 1000;
            if (p.age >= p.life) { embers.splice(i, 1); continue; }
            p.x += p.vx * dt / 1000;
            p.y += p.vy * dt / 1000;
            var a = 1 - p.age / p.life;
            ctx.globalAlpha = a * 0.85;
            ctx.fillStyle = '#ffb45e';
            ctx.beginPath();
            ctx.arc(p.x, p.y, (1.1 + a * 1.2) * (w / 116), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          if (!shown) {
            shown = true;
            canvas.classList.add('on');
            bubble.classList.add('on');
          }
        }
        requestAnimationFrame(tick);
      }

      // 初始化
      applySize();
      applyState(cfg.mode === 'auto' ? 'idle' : cfg.mode);
      syncConsole();
      place(true);
      addEventListener('resize', function () { place(true); });
      var prevStreamText = '';
      function sumStreamText() {
        var els = document.querySelectorAll('[data-streaming]');
        if (!els.length) return null;
        var s = '';
        for (var i = 0; i < els.length; i++) s += els[i].textContent || '';
        return s;
      }
      setInterval(function () {
        // 优先数 DSH 的流式正文容器：[data-streaming]，只算真正多出来的字
        var text = sumStreamText();
        var added = 0;
        if (text !== null) {
          if (prevStreamText && text.indexOf(prevStreamText) === 0) {
            added = tokenish(text.slice(prevStreamText.length));
          } else if (!prevStreamText || text.length < prevStreamText.length || text.indexOf(prevStreamText) !== 0) {
            var n = Math.min(text.length, prevStreamText.length), p = 0;
            while (p < n && text.charCodeAt(p) === prevStreamText.charCodeAt(p)) p++;
            added = tokenish(text.slice(p));
          }
          prevStreamText = text;
          tokens = 0;
        } else {
          prevStreamText = '';
          added = tokens; // 兜底：页面结构变了就退回数 DOM 新增文字
          tokens = 0;
        }
        var est = added / 0.2; // 200ms 采一次，实时变动
        tps = tps * 0.4 + est * 0.6;
        if (tps < 0.5) tps = 0;
        refreshBubbleText();
        if (panel.classList.contains('open')) conMul.textContent = '×' + speed.toFixed(2);
      }, 200);
      setInterval(function () { place(false); }, 500);
      requestAnimationFrame(tick);
    } catch (err) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
