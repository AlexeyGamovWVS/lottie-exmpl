/* Lottie Playground — поведение страницы.
 * Работает по file://: без модулей, без сети, без сборки.
 * Единственная внешняя зависимость — локальный assets/lottie.min.js. */

(function () {
  'use strict';

  var STATIC_FRAME = 96; // опорный кадр для prefers-reduced-motion
  var SPEEDS = [0.5, 1, 1.5, 2];

  function start() {
    var stage = document.getElementById('lottie-stage');
    var fallback = document.getElementById('fallback');
    var fallbackText = document.getElementById('fallback-text');
    var fallbackHint = document.getElementById('fallback-hint');
    var progressBar = document.getElementById('progress-bar');
    var frameLabel = document.getElementById('frame-label');
    var playBtn = document.getElementById('btn-play');
    var playLabel = document.getElementById('btn-play-label');
    var playIcon = document.getElementById('btn-play-icon');
    var reverseBtn = document.getElementById('btn-reverse');
    var jsonBtn = document.getElementById('btn-json');
    var speedButtons = Array.prototype.slice.call(
      document.querySelectorAll('[data-speed]')
    );
    var dialog = document.getElementById('json-dialog');
    var jsonCode = document.getElementById('json-code');
    var copyBtn = document.getElementById('btn-copy');
    var closeBtn = document.getElementById('btn-close');
    var note = document.getElementById('stage-note');

    var anim = null;
    var speed = 1;
    var direction = 1;
    var rafId = 0;
    var reduced = false;

    try {
      reduced =
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      reduced = false;
    }

    function fail(title, hint) {
      if (fallback) fallback.hidden = false;
      if (fallbackText) fallbackText.textContent = title;
      if (fallbackHint) fallbackHint.innerHTML = hint;
      if (playBtn) playBtn.disabled = true;
      if (reverseBtn) reverseBtn.disabled = true;
      if (jsonBtn) jsonBtn.disabled = true;
      speedButtons.forEach(function (b) {
        b.disabled = true;
      });
    }

    /* --- библиотека и данные --- */

    if (!window.lottie || typeof window.lottie.loadAnimation !== 'function') {
      fail(
        'Библиотека lottie-web не загрузилась.',
        'Положите файл <code>lottie.min.js</code> в папку <code>assets/</code> рядом с ' +
          '<code>index.html</code> и обновите страницу. Файл берётся из пакета lottie-web (MIT).'
      );
      return;
    }

    if (!window.LOTTIE_ANIMATION || !window.LOTTIE_ANIMATION.layers) {
      fail(
        'Данные анимации не найдены.',
        'Проверьте, что <code>assets/animation.js</code> подключён на странице и ' +
          'присваивает объект в <code>window.LOTTIE_ANIMATION</code>.'
      );
      return;
    }

    try {
      anim = window.lottie.loadAnimation({
        container: stage,
        renderer: 'svg',
        loop: true,
        autoplay: !reduced,
        animationData: window.LOTTIE_ANIMATION,
        rendererSettings: {
          progressiveLoad: true,
          preserveAspectRatio: 'xMidYMid meet'
        }
      });
    } catch (error) {
      fail(
        'Анимация не запустилась.',
        'Откройте консоль браузера: чаще всего причина — в структуре JSON. ' +
          'Текст ошибки: <code>' + String(error && error.message ? error.message : error) + '</code>.'
      );
      return;
    }

    anim.setSpeed(speed);
    anim.setDirection(direction);

    // Отладочный доступ к экземпляру: в консоли
    // __lottiePlayground.anim.goToAndStop(90, true) — остановиться на кадре 90.
    window.__lottiePlayground = { anim: anim };

    if (reduced) {
      anim.addEventListener('DOMLoaded', function () {
        anim.goToAndStop(STATIC_FRAME, true);
      });
      if (note) {
        note.textContent =
          'Бессмысленное движение отключено настройкой системы — показан опорный кадр. Кнопка «Играть» рядом.';
      }
    }

    /* --- состояние кнопок --- */

    function isPlaying() {
      return anim && !anim.isPaused;
    }

    function renderPlay() {
      var playing = isPlaying();
      if (playLabel) playLabel.textContent = playing ? 'Пауза' : 'Играть';
      if (playBtn) {
        playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
        playBtn.setAttribute('aria-label', playing ? 'Пауза' : 'Запустить анимацию');
      }
      if (playIcon) {
        playIcon.innerHTML = playing
          ? '<rect x="3" y="2" width="3.6" height="12" rx="1.2"></rect><rect x="9.4" y="2" width="3.6" height="12" rx="1.2"></rect>'
          : '<path d="M4 2.6c0-.8.9-1.3 1.6-.9l8 5.4c.6.4.6 1.4 0 1.8l-8 5.4c-.7.4-1.6-.1-1.6-.9z"></path>';
      }
    }

    function renderReverse() {
      if (reverseBtn) {
        reverseBtn.setAttribute(
          'aria-pressed',
          direction === -1 ? 'true' : 'false'
        );
      }
    }

    function renderSpeed() {
      speedButtons.forEach(function (btn) {
        var value = parseFloat(btn.getAttribute('data-speed'));
        btn.setAttribute(
          'aria-pressed',
          Math.abs(value - speed) < 0.001 ? 'true' : 'false'
        );
      });
    }

    /* --- действия --- */

    function togglePlay() {
      if (!anim) return;
      if (isPlaying()) {
        anim.pause();
      } else {
        anim.play();
      }
      renderPlay();
    }

    function toggleReverse() {
      if (!anim) return;
      direction = direction === 1 ? -1 : 1;
      anim.setDirection(direction);
      renderReverse();
    }

    function setSpeed(value) {
      if (!anim) return;
      speed = value;
      anim.setSpeed(value);
      renderSpeed();
    }

    playBtn.addEventListener('click', togglePlay);
    reverseBtn.addEventListener('click', toggleReverse);
    speedButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSpeed(parseFloat(btn.getAttribute('data-speed')));
      });
    });

    /* --- прогресс цикла --- */

    function tick() {
      if (anim) {
        var total = anim.totalFrames || 1;
        var frame = anim.currentFrame || 0;
        var ratio = Math.min(1, Math.max(0, frame / total));
        if (progressBar) progressBar.style.width = (ratio * 100).toFixed(2) + '%';
        if (frameLabel) {
          frameLabel.textContent =
            Math.round(frame) + ' / ' + Math.round(total) + ' кадр';
        }
      }
      rafId = window.requestAnimationFrame(tick);
    }

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('pagehide', function () {
      window.cancelAnimationFrame(rafId);
    });

    /* --- модальное окно с JSON --- */

    if (jsonBtn && dialog && jsonCode) {
      jsonBtn.addEventListener('click', function () {
        if (!jsonCode.textContent) {
          jsonCode.textContent = JSON.stringify(window.LOTTIE_ANIMATION, null, 2);
        }
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', 'open');
        }
      });
    }

    if (closeBtn && dialog) {
      closeBtn.addEventListener('click', function () {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      });
    }

    if (dialog) {
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog && typeof dialog.close === 'function') {
          dialog.close();
        }
      });
    }

    if (copyBtn && jsonCode) {
      copyBtn.addEventListener('click', function () {
        var text = jsonCode.textContent || '';
        var original = copyBtn.textContent;
        function done() {
          copyBtn.textContent = 'Скопировано';
          copyBtn.classList.add('copied');
          window.setTimeout(function () {
            copyBtn.textContent = original;
            copyBtn.classList.remove('copied');
          }, 1800);
        }
        function fallbackCopy() {
          var area = document.createElement('textarea');
          area.value = text;
          area.setAttribute('readonly', 'readonly');
          area.style.position = 'fixed';
          area.style.top = '-1000px';
          document.body.appendChild(area);
          area.select();
          var ok = false;
          try {
            ok = document.execCommand('copy');
          } catch (e) {
            ok = false;
          }
          document.body.removeChild(area);
          if (ok) done();
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, fallbackCopy);
        } else {
          fallbackCopy();
        }
      });
    }

    /* --- клавиатура --- */

    document.addEventListener('keydown', function (event) {
      var target = event.target;
      var typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      var onControl = target && target.closest && target.closest('button, a');
      var modalOpen = dialog && dialog.hasAttribute('open');

      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (typing || modalOpen) return;

      if (event.code === 'Space' || event.key === ' ') {
        if (onControl) return; // кнопка сама обработает нажатие
        event.preventDefault();
        togglePlay();
      } else if (event.key === 'r' || event.key === 'R' || event.key === 'к' || event.key === 'К') {
        if (onControl) target.blur();
        event.preventDefault();
        toggleReverse();
      }
    });

    renderPlay();
    renderReverse();
    renderSpeed();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
