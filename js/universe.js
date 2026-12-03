/**
 * 双模式梦幻星空背景（景深星芒 + 白昼散景星尘 + 彩色流星 + 鼠标轻互动）
 * 🌙 暗色模式：深邃星海（微星闪烁 + 十字星芒✦ + 淡青/月白流星）
 * ☀️ 浅色模式：白昼星尘（柔光散景光斑 + 深紫/暖金/樱粉星芒 + 淡彩流星）
 * 颜色与样式随 <html data-theme> 实时切换，无需刷新页面
 */
(function () {
  var canvas = document.getElementById('universe');
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext('2d');
  var raf = window.requestAnimationFrame ||
    window.mozRequestAnimationFrame ||
    window.webkitRequestAnimationFrame ||
    window.msRequestAnimationFrame;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var DARK_PALETTE = {
    stars: ['180,184,240', '255,232,168', '110,231,223', '230,236,255'],
    sparkle: ['255,240,190', '130,238,230', '196,204,255'],
    comet: ['226,232,255', '120,235,226']
  };

  var LIGHT_PALETTE = {
    // 柔光散景光斑（白、樱粉、薄荷、浅紫）+ 清晰对比微星（深紫、暖金）
    bokeh: ['255,255,255', '255,190,218', '175,240,235', '210,195,255'],
    stars: ['124,92,186', '196,136,38', '214,92,148', '74,158,162'],
    sparkle: ['130,88,195', '210,138,32', '218,88,144'],
    comet: ['140,104,204', '218,108,158']
  };

  var W = 0, H = 0, dpr = 1;
  var stars = [];
  var comets = [];
  var mouse = { x: -9999, y: -9999, active: false };
  var canComet = false;
  var lastTime = performance.now();

  function isLight() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var targetCount = Math.max(70, Math.min(240, Math.floor((W * H) / 7800)));
    while (stars.length < targetCount) stars.push(createStar(true));
    if (stars.length > targetCount) stars.length = targetCount;
  }

  function createStar(initial) {
    var r = Math.random();
    // 0: 远景微星(66%), 1: 散景柔光/巨星(18%), 2: 十字星芒✦(16%)
    var kind = r < 0.66 ? 0 : (r < 0.84 ? 1 : 2);
    var speedScale = kind === 0 ? 0.55 : (kind === 1 ? 0.9 : 1.15);
    return {
      kind: kind,
      x: initial ? rand(0, W) : rand(-20, W * 0.85),
      y: initial ? rand(0, H) : rand(H * 0.15, H + 20),
      ox: 0, oy: 0, // 鼠标排斥弹簧偏移
      vx: rand(0.04, 0.14) * speedScale,
      vy: -rand(0.03, 0.13) * speedScale,
      size: kind === 0 ? rand(0.9, 1.9) : (kind === 1 ? rand(2.2, 4.8) : rand(3.2, 5.4)),
      colorIdx: Math.floor(Math.random() * 4),
      baseAlpha: kind === 0 ? rand(0.28, 0.78) : (kind === 1 ? rand(0.22, 0.55) : rand(0.45, 0.9)),
      twinklePhase: rand(0, Math.PI * 2),
      twinkleSpeed: rand(0.8, 2.4),
      fade: initial ? 1 : 0,
      fadingOut: false
    };
  }

  function resetStar(s) {
    var fresh = createStar(false);
    s.kind = fresh.kind;
    if (Math.random() < 0.5) {
      s.x = rand(0, W * 0.85);
      s.y = H + 10;
    } else {
      s.x = -10;
      s.y = rand(H * 0.15, H);
    }
    s.ox = 0;
    s.oy = 0;
    s.vx = fresh.vx;
    s.vy = fresh.vy;
    s.size = fresh.size;
    s.colorIdx = fresh.colorIdx;
    s.baseAlpha = fresh.baseAlpha;
    s.twinklePhase = fresh.twinklePhase;
    s.twinkleSpeed = fresh.twinkleSpeed;
    s.fade = 0;
    s.fadingOut = false;
  }

  function spawnComet() {
    if (!canComet || comets.length >= 2) return;
    comets.push({
      x: rand(W * 0.05, W * 0.65),
      y: rand(H * 0.18, H * 0.78),
      vx: rand(4.5, 8.0),
      vy: -rand(2.8, 5.2),
      len: rand(60, 115),
      life: 0,
      maxLife: rand(0.9, 1.5),
      colorIdx: Math.floor(Math.random() * 2)
    });
  }

  // 绘制十字星芒 ✦
  function drawSparkle(x, y, arm, rgb, alpha) {
    ctx.save();
    ctx.translate(x, y);

    // 中心柔光核
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, arm * 0.95);
    g.addColorStop(0, 'rgba(' + rgb + ',' + Math.min(1, alpha * 0.95) + ')');
    g.addColorStop(0.35, 'rgba(' + rgb + ',' + (alpha * 0.35) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, arm * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // 锐利菱形十字星芒
    ctx.fillStyle = 'rgba(' + rgb + ',' + alpha + ')';
    var thin = Math.max(0.65, arm * 0.13);
    ctx.beginPath();
    ctx.moveTo(0, -arm);
    ctx.quadraticCurveTo(thin, -thin, arm, 0);
    ctx.quadraticCurveTo(thin, thin, 0, arm);
    ctx.quadraticCurveTo(-thin, thin, -arm, 0);
    ctx.quadraticCurveTo(-thin, -thin, 0, -arm);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function updateAndDraw(now) {
    var dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    var light = isLight();
    var pal = light ? LIGHT_PALETTE : DARK_PALETTE;
    var tSec = now * 0.001;

    ctx.clearRect(0, 0, W, H);

    // 随机生成流星
    if (canComet && Math.random() < 0.012) {
      spawnComet();
    }

    // 绘制星星
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.x += s.vx * (dt * 60);
      s.y += s.vy * (dt * 60);

      if (!s.fadingOut && s.fade < 1) {
        s.fade = Math.min(1, s.fade + dt * 0.9);
      }
      if (s.x > W * 0.95 || s.y < H * 0.04) {
        s.fadingOut = true;
      }
      if (s.fadingOut) {
        s.fade -= dt * 0.65;
        if (s.fade <= 0) {
          resetStar(s);
          continue;
        }
      }

      // 鼠标柔和互动（110px 内轻微推开并点亮）
      var targetOx = 0, targetOy = 0, boost = 0;
      if (mouse.active) {
        var dx = s.x - mouse.x;
        var dy = s.y - mouse.y;
        var distSq = dx * dx + dy * dy;
        if (distSq < 12100 && distSq > 1) { // 110px
          var dist = Math.sqrt(distSq);
          var force = (1 - dist / 110);
          targetOx = (dx / dist) * force * 12;
          targetOy = (dy / dist) * force * 12;
          boost = force * 0.35;
        }
      }
      s.ox += (targetOx - s.ox) * Math.min(1, dt * 8);
      s.oy += (targetOy - s.oy) * Math.min(1, dt * 8);

      var px = s.x + s.ox;
      var py = s.y + s.oy;
      var twinkle = 0.62 + 0.38 * Math.sin(tSec * s.twinkleSpeed + s.twinklePhase);
      var alpha = Math.min(1, (s.baseAlpha * twinkle + boost) * s.fade);
      if (alpha <= 0.02) continue;

      if (s.kind === 0) {
        // 远景微星
        var rgb0 = pal.stars[s.colorIdx % pal.stars.length];
        ctx.fillStyle = 'rgba(' + rgb0 + ',' + (light ? alpha * 0.85 : alpha) + ')';
        ctx.beginPath();
        ctx.arc(px, py, s.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 1) {
        // 浅色为梦幻散景光斑，暗色为柔和光晕巨星
        var rgb1 = light
          ? pal.bokeh[s.colorIdx % pal.bokeh.length]
          : pal.stars[s.colorIdx % pal.stars.length];
        var radius = light ? s.size * 1.65 : s.size * 1.1;
        var grad = ctx.createRadialGradient(px, py, 0, px, py, radius);
        if (light) {
          grad.addColorStop(0, 'rgba(' + rgb1 + ',' + (alpha * 0.72) + ')');
          grad.addColorStop(0.6, 'rgba(' + rgb1 + ',' + (alpha * 0.32) + ')');
          grad.addColorStop(1, 'rgba(' + rgb1 + ',0)');
        } else {
          grad.addColorStop(0, 'rgba(' + rgb1 + ',' + alpha + ')');
          grad.addColorStop(0.4, 'rgba(' + rgb1 + ',' + (alpha * 0.35) + ')');
          grad.addColorStop(1, 'rgba(' + rgb1 + ',0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 十字星芒 ✦
        var rgb2 = pal.sparkle[s.colorIdx % pal.sparkle.length];
        var arm = s.size * (0.85 + 0.25 * twinkle);
        drawSparkle(px, py, arm, rgb2, light ? alpha * 0.88 : alpha);
      }
    }

    // 绘制流星
    for (var j = comets.length - 1; j >= 0; j--) {
      var c = comets[j];
      c.life += dt;
      if (c.life >= c.maxLife) {
        comets.splice(j, 1);
        continue;
      }
      c.x += c.vx * (dt * 60);
      c.y += c.vy * (dt * 60);

      var progress = c.life / c.maxLife;
      var cAlpha = progress < 0.2 ? (progress / 0.2) : (1 - (progress - 0.2) / 0.8);
      cAlpha *= light ? 0.75 : 0.92;

      var norm = Math.hypot(c.vx, c.vy) || 1;
      var tailX = c.x - (c.vx / norm) * c.len;
      var tailY = c.y - (c.vy / norm) * c.len;
      var cRgb = pal.comet[c.colorIdx % pal.comet.length];

      var lg = ctx.createLinearGradient(c.x, c.y, tailX, tailY);
      lg.addColorStop(0, 'rgba(' + cRgb + ',' + cAlpha + ')');
      lg.addColorStop(1, 'rgba(' + cRgb + ',0)');

      ctx.strokeStyle = lg;
      ctx.lineWidth = light ? 2.0 : 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      // 流星头部亮核
      ctx.fillStyle = 'rgba(' + cRgb + ',' + cAlpha + ')';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop(now) {
    if (!document.hidden) {
      updateAndDraw(now);
    } else {
      lastTime = now;
    }
    raf(loop);
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = e.pointerType !== 'touch';
  }, { passive: true });
  window.addEventListener('pointerout', function (e) {
    if (!e.relatedTarget) mouse.active = false;
  }, { passive: true });

  resize();
  setTimeout(function () { canComet = true; }, 400);

  if (reduceMotion) {
    updateAndDraw(performance.now());
  } else {
    raf(loop);
  }
})();
