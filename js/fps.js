(function () {
  var el = document.querySelector('.fps');
  if (!el) {
    el = document.createElement('div');
    el.className = 'fps';
    el.textContent = '-- FPS';
    document.body.appendChild(el);
  }

  var raf = window.requestAnimationFrame ||
    window.webkitRequestAnimationFrame ||
    window.mozRequestAnimationFrame ||
    function (cb) { return window.setTimeout(cb, 1000 / 60); };

  var frames = 0;
  var last = performance.now();

  function step(now) {
    frames += 1;
    var offset = now - last;
    if (offset >= 1000) {
      el.textContent = Math.round((frames * 1000) / offset) + ' FPS';
      frames = 0;
      last = now;
    }
    raf(step);
  }
  raf(step);
})();
