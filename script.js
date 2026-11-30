// Mahalo Wubz v3 — hero slideshow (autoplay + pause) and mobile nav toggle.
// Structural homage to puffy.jp's own rotating slideshow with pause control.

(function () {
  var slides = document.querySelectorAll('.slide');
  var dots = document.querySelectorAll('.slide-dots .dot');
  var pauseBtn = document.getElementById('slidePause');
  var pauseIcon = document.getElementById('pauseIcon');
  var playIcon = document.getElementById('playIcon');
  var current = 0;
  var timer = null;
  var playing = true;
  var INTERVAL = 5500;

  function show(i) {
    slides.forEach(function (s, idx) { s.classList.toggle('is-active', idx === i); });
    dots.forEach(function (d, idx) { d.classList.toggle('is-active', idx === i); });
    current = i;
  }

  function next() {
    show((current + 1) % slides.length);
  }

  function startTimer() {
    stopTimer();
    timer = setInterval(next, INTERVAL);
  }

  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  dots.forEach(function (dot) {
    dot.addEventListener('click', function () {
      show(parseInt(dot.getAttribute('data-slide'), 10));
      if (playing) startTimer();
    });
  });

  if (pauseBtn) {
    pauseBtn.addEventListener('click', function () {
      playing = !playing;
      if (playing) {
        startTimer();
        pauseIcon.style.display = '';
        playIcon.style.display = 'none';
        pauseBtn.setAttribute('aria-label', 'Pause slideshow');
      } else {
        stopTimer();
        pauseIcon.style.display = 'none';
        playIcon.style.display = '';
        pauseBtn.setAttribute('aria-label', 'Play slideshow');
      }
    });
  }

  if (slides.length > 1) startTimer();

  // Respect reduced-motion: don't autoplay.
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    stopTimer();
    playing = false;
    if (pauseIcon && playIcon) { pauseIcon.style.display = 'none'; playIcon.style.display = ''; }
  }

  // Mobile nav toggle
  var toggle = document.getElementById('navToggle');
  var header = document.querySelector('.site-header');
  if (toggle && header) {
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.querySelector('.toggle-label').textContent = open ? 'Close' : 'Menu';
    });
    header.querySelectorAll('.site-nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        header.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.querySelector('.toggle-label').textContent = 'Menu';
      });
    });
  }
})();
