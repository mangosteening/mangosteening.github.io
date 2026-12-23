(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var rails = [];

  function matrixOf(el) {
    var value = window.getComputedStyle(el).transform;
    if (!value || value === 'none') return { a: 1, b: 0 };
    var matrix = new DOMMatrixReadOnly(value);
    return { a: matrix.a, b: matrix.b };
  }

  function setupRail(rail) {
    var viewport = rail.querySelector('[data-rail-viewport]');
    var track = rail.querySelector('[data-rail-track]');
    if (!viewport || !track) return;

    var cards = Array.prototype.slice.call(track.querySelectorAll('.post-card'));
    if (!cards.length) return;

    var prev = rail.querySelector('[data-rail-prev]');
    var next = rail.querySelector('[data-rail-next]');
    var drag = null;
    var suppressClick = false;
    var offset = 0;
    var minOffset = 0;
    var maxOffset = 0;

    function stepSize() {
      var styles = window.getComputedStyle(track);
      var gap = parseFloat(styles.columnGap || styles.gap) || 0;
      return cards[0].offsetWidth + gap;
    }

    function syncButtons() {
      if (prev) prev.disabled = offset <= minOffset + 0.5;
      if (next) next.disabled = offset >= maxOffset - 0.5;
    }

    function setOffset(value, animate) {
      if (!isFinite(value)) value = 0;
      value = Math.max(minOffset, Math.min(maxOffset, value));
      offset = value;

      var shouldAnimate = !!animate && !reduceMotion.matches;
      track.style.transition = shouldAnimate ? 'transform 0.62s cubic-bezier(0.22, 0.75, 0.2, 1)' : 'none';
      track.style.transform = Math.abs(offset) < 0.01 ? '' : 'translateX(' + (-offset).toFixed(2) + 'px)';
      syncButtons();
    }

    function recalc() {
      var previous = offset;
      var step = stepSize();
      var span = (cards.length - 1) * step;

      // 每一步都整张对齐到主要展示位。
      // 上轨从第 1 张开始可向后走两张；下轨初始的第 2 张在展示位，
      // 所以保留向回走一步的空间，让第 1 张也能到展示位。
      if (cards.length > 1 && rail.classList.contains('rail--bottom')) {
        minOffset = -step;
        maxOffset = span - step;
      } else {
        minOffset = 0;
        maxOffset = span;
      }

      setOffset(Math.max(minOffset, Math.min(maxOffset, previous)), false);
    }

    function move(direction) {
      setOffset(offset + direction * stepSize(), true);
    }

    if (prev) prev.addEventListener('click', function () { move(-1); });
    if (next) next.addEventListener('click', function () { move(1); });

    viewport.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        move(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        move(-1);
      }
    });

    // 把屏幕上的拖动投影到轨道的局部横轴：拖动方向与斜线平行。
    viewport.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      var matrix = matrixOf(rail);
      drag = {
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        startX: event.clientX,
        startY: event.clientY,
        startOffset: offset,
        ax: matrix.a,
        ay: matrix.b,
        moved: false
      };
    });

    viewport.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.pointerId) return;

      var dx = event.clientX - drag.startX;
      var dy = event.clientY - drag.startY;

      if (!drag.moved) {
        if (Math.sqrt(dx * dx + dy * dy) <= 6) return;
        // 触屏上竖向滑动留给页面滚动，横向滑动才由轨道接管。
        if (drag.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) return;

        drag.moved = true;
        viewport.classList.add('is-dragging');
        try { viewport.setPointerCapture(drag.pointerId); } catch (error) {}
      }

      var along = dx * drag.ax + dy * drag.ay;
      setOffset(drag.startOffset - along, false);

      if (event.cancelable) event.preventDefault();
    });

    function endDrag(event) {
      if (!drag || (event && event.pointerId !== drag.pointerId)) return;

      if (drag.moved) {
        suppressClick = true;
        viewport.classList.remove('is-dragging');
        try { viewport.releasePointerCapture(drag.pointerId); } catch (error) {}

        // 松手后吸附到最近的一张卡片位置。
        var step = stepSize();
        var target = Math.round(offset / step) * step;
        setOffset(target, true);
        window.setTimeout(function () { suppressClick = false; }, 80);
      }
      drag = null;
    }

    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('click', function (event) {
      if (suppressClick) {
        event.preventDefault();
        event.stopPropagation();
        suppressClick = false;
      }
    }, true);
    viewport.addEventListener('dragstart', function (event) { event.preventDefault(); });

    // 触控板双指横滑、Shift + 滚轮，或普通鼠标的横向滚轮。
    var wheelTimer = 0;
    viewport.addEventListener('wheel', function (event) {
      var delta = Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? event.deltaX
        : (event.shiftKey ? event.deltaY : 0);
      if (!delta) return;

      event.preventDefault();
      if (event.deltaMode === 1) delta *= 16;
      setOffset(offset + delta, false);

      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(function () {
        var step = stepSize();
        setOffset(Math.round(offset / step) * step, true);
      }, 140);
    }, { passive: false });

    rails.push(recalc);
    recalc();
    requestAnimationFrame(recalc);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(recalc);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-rail]'), setupRail);

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      rails.forEach(function (recalc) { recalc(); });
    }, 160);
  });

  function padTime(value) {
    return value < 10 ? '0' + value : String(value);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-uptime-since]'), function (clock) {
    var output = clock.querySelector('[data-uptime-value]');
    var start = Date.parse(clock.getAttribute('data-uptime-since'));
    if (!output || !isFinite(start)) return;

    function updateUptime() {
      var total = Math.max(0, Math.floor((Date.now() - start) / 1000));
      var days = Math.floor(total / 86400);
      var hours = Math.floor((total % 86400) / 3600);
      var minutes = Math.floor((total % 3600) / 60);
      var seconds = total % 60;
      output.textContent = days + ' 天 ' + padTime(hours) + ':' + padTime(minutes) + ':' + padTime(seconds);
    }

    updateUptime();
    window.setInterval(updateUptime, 1000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) updateUptime();
    });
  });

  var themeToggles = document.querySelectorAll('[data-theme-toggle]');
  var systemTheme = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function readStoredTheme() {
    try {
      var value = window.localStorage.getItem('oblique-theme');
      return value === 'dark' || value === 'light' ? value : null;
    } catch (error) {
      return null;
    }
  }

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function giscusThemeUrl(theme) {
    var loader = document.querySelector('script[data-giscus-loader]');
    return loader ? loader.getAttribute('data-theme-' + theme) : null;
  }

  function updateGiscusTheme(theme) {
    var frame = document.querySelector('.comments iframe.giscus-frame');
    var themeUrl = giscusThemeUrl(theme);
    if (!frame || !frame.contentWindow || !themeUrl) return;
    frame.contentWindow.postMessage({ giscus: { setConfig: { theme: themeUrl } } }, 'https://giscus.app');
  }

  window.addEventListener('message', function (event) {
    if (event.origin !== 'https://giscus.app' || !event.data || !event.data.giscus) return;
    if (typeof event.data.giscus.resizeHeight !== 'number') return;
    updateGiscusTheme(currentTheme());
  });

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#101712' : '#ece8dd');

    Array.prototype.forEach.call(themeToggles, function (button) {
      var isDark = theme === 'dark';
      button.setAttribute('aria-label', isDark ? '切换到日间模式' : '切换到夜间模式');
      button.setAttribute('title', isDark ? '切换到日间模式' : '切换到夜间模式');
      button.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    });

    updateGiscusTheme(theme);
  }

  function changeThemeFromButton(button, next) {
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof document.startViewTransition !== 'function' || reduceMotion) {
      applyTheme(next);
      return;
    }

    var rect = button.getBoundingClientRect();
    var viewportWidth = window.innerWidth;
    var viewportHeight = window.innerHeight;
    var originX = rect.left + rect.width / 2;
    var originY = rect.top + rect.height / 2;
    var radius = Math.hypot(
      Math.max(originX, viewportWidth - originX),
      Math.max(originY, viewportHeight - originY)
    );
    // clip-path: circle() 的百分比半径基准是参考框的归一化对角线。
    var radiusReference = Math.hypot(viewportWidth, viewportHeight) / Math.SQRT2;
    // 用百分比而不是 px：部分手机浏览器在 View Transition 伪元素里
    // 会错误地按设备像素解释像素长度，高 DPR 下会让圆心偏移。
    var rootStyle = document.documentElement.style;
    rootStyle.setProperty('--theme-reveal-x', (originX / viewportWidth * 100).toFixed(3) + '%');
    rootStyle.setProperty('--theme-reveal-y', (originY / viewportHeight * 100).toFixed(3) + '%');
    rootStyle.setProperty('--theme-reveal-radius', ((radius / radiusReference * 100) + 0.15).toFixed(2) + '%');

    var applied = false;
    function applyOnce() {
      if (applied) return;
      applied = true;
      applyTheme(next);
    }

    try {
      var transition = document.startViewTransition(applyOnce);
      if (transition && transition.updateCallbackDone) {
        transition.updateCallbackDone.catch(function () { if (!applied) applyOnce(); });
      }
      if (transition && transition.ready) transition.ready.catch(function () {});
      if (transition && transition.finished) transition.finished.catch(function () {});
    } catch (error) {
      applyOnce();
    }
  }

  Array.prototype.forEach.call(themeToggles, function (button) {
    button.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      try { window.localStorage.setItem('oblique-theme', next); } catch (error) {}
      changeThemeFromButton(button, next);
    });
  });

  function followSystemTheme(event) {
    if (!readStoredTheme()) applyTheme(event.matches ? 'dark' : 'light');
  }

  if (systemTheme) {
    if (systemTheme.addEventListener) systemTheme.addEventListener('change', followSystemTheme);
    else if (systemTheme.addListener) systemTheme.addListener(followSystemTheme);
  }

  applyTheme(currentTheme());

  // Giscus 在 iframe 里：它加载完成后，再让它采用当前页面选的日/夜主题。
  var giscusHost = document.querySelector('.comments .giscus');
  if (giscusHost) {
    var syncGiscusFrame = function () {
      var frame = giscusHost.querySelector('iframe.giscus-frame');
      if (!frame || frame.getAttribute('data-theme-bound') === 'true') return;
      frame.setAttribute('data-theme-bound', 'true');
      frame.addEventListener('load', function () { updateGiscusTheme(currentTheme()); });
      updateGiscusTheme(currentTheme());
    };
    syncGiscusFrame();
    if (window.MutationObserver) new MutationObserver(syncGiscusFrame).observe(giscusHost, { childList: true, subtree: true });

    // Giscus 的 iframe 也可能在我们挂上 load 监听之前就加载完；
    // 页面 load 后再补几次主题同步，等它的消息监听准备好。
    var syncGiscusAfterLoad = function () {
      [0, 350, 1200, 2600].forEach(function (delay) {
        window.setTimeout(function () { updateGiscusTheme(currentTheme()); }, delay);
      });
    };
    if (document.readyState === 'complete') syncGiscusAfterLoad();
    else window.addEventListener('load', syncGiscusAfterLoad);
  }

  // 点击文章入口（首页卡片、归档、标签/分类列表、底部相邻文章）后先展开全屏幕布，再导航。
  var pageTransitioning = false;
  var pageTransitionTimer = 0;

  Array.prototype.forEach.call(
    document.querySelectorAll('.post-card__link, .archive-row, .post-nav__link, .post-row'),
    function (link) {
      link.addEventListener('click', function (event) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (link.target && link.target !== '_self') return;
        if (link.hasAttribute('download') || link.origin !== window.location.origin) return;
        if (link.pathname === window.location.pathname && link.search === window.location.search) return;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        if (pageTransitioning) {
          event.preventDefault();
          return;
        }

        event.preventDefault();
        pageTransitioning = true;
        document.documentElement.classList.add('page-transition-leaving');
        try { window.sessionStorage.setItem('oblique-page-transition', String(Date.now())); } catch (error) {}

        pageTransitionTimer = window.setTimeout(function () {
          window.location.href = link.href;
        }, 360);

        window.setTimeout(function () {
          if (!pageTransitioning) return;
          pageTransitioning = false;
          document.documentElement.classList.remove('page-transition-leaving');
          try { window.sessionStorage.removeItem('oblique-page-transition'); } catch (error) {}
        }, 6000);
      });
    }
  );

  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    pageTransitioning = false;
    window.clearTimeout(pageTransitionTimer);
    document.documentElement.classList.remove('page-transition-leaving', 'page-transition-enter', 'page-transition-reveal');
    document.documentElement.removeAttribute('data-page-transition-start');
  });

  if (document.documentElement.classList.contains('page-transition-enter')) {
    var pageVeil = document.querySelector('.page-veil');
    var pageTransitionStart = Number(document.documentElement.getAttribute('data-page-transition-start')) || Date.now();
    var pageRevealDelay = Math.max(0, 640 - (Date.now() - pageTransitionStart));
    var finishPageReveal = function () {
      if (!document.documentElement.classList.contains('page-transition-enter')) return;
      document.documentElement.classList.remove('page-transition-enter', 'page-transition-reveal');
      document.documentElement.removeAttribute('data-page-transition-start');
    };

    window.setTimeout(function () {
      window.requestAnimationFrame(function () {
        if (!document.documentElement.classList.contains('page-transition-enter')) return;
        document.documentElement.classList.add('page-transition-reveal');
      });
    }, pageRevealDelay);

    if (pageVeil) {
      pageVeil.addEventListener('animationend', function (event) {
        if (event.animationName === 'page-veil-out') finishPageReveal();
      });
    }
    window.setTimeout(finishPageReveal, pageRevealDelay + 1100);
  }

  // 远山画廊：点击照片打开大图，可左右切换或按 Esc 关闭。
  var shutterViewer = document.querySelector('[data-shutter-viewer]');
  if (shutterViewer) {
    var shutterTiles = Array.prototype.slice.call(document.querySelectorAll('[data-shutter-open]'));
    shutterTiles.sort(function (a, b) {
      return Number(a.getAttribute('data-shutter-index')) - Number(b.getAttribute('data-shutter-index'));
    });
    var shutterStage = shutterViewer.querySelector('.shutter-viewer__stage');
    var shutterCaption = shutterViewer.querySelector('.shutter-viewer__caption');
    var shutterImage = shutterViewer.querySelector('[data-shutter-image]');
    var shutterCounter = shutterViewer.querySelector('[data-shutter-counter]');
    var shutterTitle = shutterViewer.querySelector('.shutter-viewer__title');
    var shutterDate = shutterViewer.querySelector('[data-shutter-date]');
    var shutterCredit = shutterViewer.querySelector('[data-shutter-credit]');
    var shutterNote = shutterViewer.querySelector('.shutter-viewer__note');
    var shutterClose = shutterViewer.querySelector('[data-shutter-close]');
    var shutterPrev = shutterViewer.querySelector('[data-shutter-prev]');
    var shutterNext = shutterViewer.querySelector('[data-shutter-next]');
    var shutterIndex = 0;
    var shutterSwitching = false;
    var shutterTransition = 0;
    var shutterCancelSwitch = null;
    var shutterPreloads = Object.create(null);
    var shutterMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

    function shutterPrefersReducedMotion() {
      return !!(shutterMotionQuery && shutterMotionQuery.matches);
    }

    function fillShutterDetails(tile, index) {
      shutterTitle.textContent = tile.getAttribute('data-shutter-title') || '';
      var date = tile.getAttribute('data-shutter-date') || '';
      shutterDate.textContent = date;
      shutterDate.hidden = !date;
      var credit = tile.getAttribute('data-shutter-credit') || '';
      shutterCredit.textContent = credit;
      shutterCredit.hidden = !credit;
      shutterNote.textContent = tile.getAttribute('data-shutter-note') || '';
      shutterCounter.textContent = padTime(index + 1) + ' / ' + padTime(shutterTiles.length);
    }

    function preloadShutterNeighbours() {
      if (shutterTiles.length < 2) return;
      [shutterTiles.length - 1, 1].forEach(function (offset) {
        var tile = shutterTiles[(shutterIndex + offset + shutterTiles.length) % shutterTiles.length];
        var url = tile.getAttribute('data-shutter-src');
        if (!url || shutterPreloads[url]) return;
        var image = new Image();
        image.decoding = 'async';
        image.src = url;
        shutterPreloads[url] = image;
      });
    }

    function animateShutterCaption() {
      if (shutterPrefersReducedMotion()) return;
      if (shutterCaption && typeof shutterCaption.animate === 'function') {
        shutterCaption.animate(
          [{ opacity: 0.25, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 260, easing: 'cubic-bezier(0.22, 0.8, 0.25, 1)' }
        );
      }
      if (shutterCounter && typeof shutterCounter.animate === 'function') {
        shutterCounter.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
      }
    }

    function showShutter(index) {
      if (!shutterTiles.length) return;
      shutterIndex = (index + shutterTiles.length) % shutterTiles.length;
      var tile = shutterTiles[shutterIndex];
      shutterImage.src = tile.getAttribute('data-shutter-src');
      shutterImage.alt = tile.getAttribute('data-shutter-alt') || '';
      fillShutterDetails(tile, shutterIndex);
      preloadShutterNeighbours();
    }

    function switchShutter(index, direction) {
      if (!shutterTiles.length || shutterSwitching) return;
      var nextIndex = (index + shutterTiles.length) % shutterTiles.length;
      if (nextIndex === shutterIndex) return;

      var tile = shutterTiles[nextIndex];
      var nextSrc = tile.getAttribute('data-shutter-src');
      if (!nextSrc) return;

      if (shutterPrefersReducedMotion()) {
        showShutter(nextIndex);
        return;
      }

      var previousIndex = shutterIndex;
      var previousImage = shutterImage;
      var previousImageStyle = previousImage.getAttribute('style');
      var transition = ++shutterTransition;
      var incoming = document.createElement('img');
      var incomingAnimation = null;
      var outgoingAnimation = null;
      var sizeAnimation = null;
      var stageAnimation = null;
      var loadingTimer = 0;
      var started = false;
      var cleaned = false;
      var fromHeight = shutterViewer.getBoundingClientRect().height;
      var swapDuration = 240;

      shutterSwitching = true;
      shutterViewer.classList.add('is-switching');
      shutterViewer.style.height = fromHeight + 'px';
      shutterIndex = nextIndex;

      incoming.className = 'shutter-viewer__image shutter-viewer__image--incoming';
      incoming.setAttribute('data-shutter-image', '');
      incoming.alt = tile.getAttribute('data-shutter-alt') || '';
      incoming.decoding = 'async';

      function cleanupSwitch() {
        if (incomingAnimation) incomingAnimation.cancel();
        if (outgoingAnimation) outgoingAnimation.cancel();
        if (sizeAnimation) sizeAnimation.cancel();
        if (stageAnimation) stageAnimation.cancel();
        if (incoming.parentNode === shutterStage) incoming.remove();
        if (previousImage.parentNode === shutterStage) {
          if (previousImageStyle === null) previousImage.removeAttribute('style');
          else previousImage.setAttribute('style', previousImageStyle);
        }
        shutterStage.style.height = '';
        shutterViewer.style.height = '';
        shutterSwitching = false;
        shutterViewer.classList.remove('is-switching');
        shutterCancelSwitch = null;
      }
      shutterCancelSwitch = cleanupSwitch;

      function fail() {
        if (cleaned || transition !== shutterTransition) return;
        cleaned = true;
        window.clearTimeout(loadingTimer);
        cleanupSwitch();
        shutterIndex = previousIndex;
        var previousTile = shutterTiles[previousIndex];
        fillShutterDetails(previousTile, previousIndex);
        var previousNote = previousTile.getAttribute('data-shutter-note') || '';
        shutterNote.textContent = (previousNote ? previousNote + ' · ' : '') + '这张图片加载失败，已留在上一张。';
      }

      function beginSwap() {
        if (cleaned || started || transition !== shutterTransition) return;
        started = true;
        window.clearTimeout(loadingTimer);

        var oldRect = previousImage.getBoundingClientRect();
        var stageRect = shutterStage.getBoundingClientRect();

        shutterStage.appendChild(incoming);
        fillShutterDetails(tile, nextIndex);
        animateShutterCaption();

        // 测量新照片单独显示时的高度；同一段同步代码内完成，避免中间状态闪现。
        // 旧照片随后离开网格流并固定原位置淡出，不再撑大图片区域。
        previousImage.style.display = 'none';
        shutterViewer.style.height = '';
        var targetHeight = shutterViewer.getBoundingClientRect().height;
        var targetStageHeight = shutterStage.getBoundingClientRect().height;
        if (previousImageStyle === null) previousImage.removeAttribute('style');
        else previousImage.setAttribute('style', previousImageStyle);
        previousImage.style.position = 'absolute';
        previousImage.style.left = (oldRect.left - stageRect.left) + 'px';
        previousImage.style.top = (oldRect.top - stageRect.top) + 'px';
        previousImage.style.width = oldRect.width + 'px';
        previousImage.style.height = oldRect.height + 'px';
        previousImage.style.maxWidth = 'none';
        previousImage.style.maxHeight = 'none';
        previousImage.style.margin = '0';
        previousImage.style.gridArea = 'auto';
        shutterStage.style.height = stageRect.height + 'px';
        shutterViewer.style.height = fromHeight + 'px';
        shutterViewer.getBoundingClientRect();

        var shift = direction < 0 ? -18 : 18;
        var easing = 'cubic-bezier(0.22, 0.8, 0.25, 1)';

        if (typeof incoming.animate === 'function') {
          if (typeof shutterStage.animate === 'function') {
            stageAnimation = shutterStage.animate(
              [{ height: stageRect.height + 'px' }, { height: targetStageHeight + 'px' }],
              { duration: swapDuration, easing: 'linear', fill: 'both' }
            );
          }
          if (typeof shutterViewer.animate === 'function') {
            sizeAnimation = shutterViewer.animate(
              [{ height: fromHeight + 'px' }, { height: targetHeight + 'px' }],
              { duration: swapDuration, easing: 'linear', fill: 'both' }
            );
          }
          incomingAnimation = incoming.animate(
            [
              { opacity: 0, transform: 'translateX(' + shift + 'px) scale(1.01)' },
              { opacity: 1, transform: 'translateX(0) scale(1)' }
            ],
            { duration: swapDuration, easing: easing, fill: 'both' }
          );
          if (typeof previousImage.animate === 'function') {
            outgoingAnimation = previousImage.animate(
              [
                { opacity: 1, transform: 'translateX(0) scale(1)' },
                { opacity: 0, transform: 'translateX(' + (-shift) + 'px) scale(0.985)' }
              ],
              { duration: 220, easing: easing, fill: 'both' }
            );
          }
          Promise.resolve(incomingAnimation.finished).catch(function () {}).then(finish);
          window.setTimeout(finish, 750);
        } else {
          finish();
        }
      }

      function finish() {
        if (cleaned || transition !== shutterTransition) return;
        cleaned = true;
        shutterStage.style.height = '';
        shutterViewer.style.height = '';
        if (incomingAnimation) incomingAnimation.cancel();
        if (outgoingAnimation) outgoingAnimation.cancel();
        if (sizeAnimation) sizeAnimation.cancel();
        if (stageAnimation) stageAnimation.cancel();
        if (previousImage.parentNode === shutterStage) previousImage.remove();
        incoming.classList.remove('shutter-viewer__image--incoming');
        shutterImage = incoming;
        shutterSwitching = false;
        shutterViewer.classList.remove('is-switching');
        shutterCancelSwitch = null;
        preloadShutterNeighbours();
      }

      incoming.addEventListener('load', beginSwap, { once: true });
      incoming.addEventListener('error', fail, { once: true });
      incoming.src = nextSrc;
      loadingTimer = window.setTimeout(fail, 12000);
    }

    function stepShutter(step) {
      switchShutter(shutterIndex + step, step);
    }

    Array.prototype.forEach.call(shutterTiles, function (tile, index) {
      tile.addEventListener('click', function () {
        showShutter(index);
        if (typeof shutterViewer.showModal === 'function') shutterViewer.showModal();
        else shutterViewer.setAttribute('open', '');
        document.documentElement.classList.add('shutter-viewer-open');
      });
    });

    shutterPrev.addEventListener('click', function () { stepShutter(-1); });
    shutterNext.addEventListener('click', function () { stepShutter(1); });
    shutterClose.addEventListener('click', function () { shutterViewer.close(); });

    shutterViewer.addEventListener('click', function (event) {
      if (event.target === shutterViewer) shutterViewer.close();
    });

    shutterViewer.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepShutter(-1);
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepShutter(1);
      }
    });

    shutterViewer.addEventListener('close', function () {
      document.documentElement.classList.remove('shutter-viewer-open');
      shutterTransition += 1;
      if (shutterCancelSwitch) shutterCancelSwitch();
    });

    if (shutterTiles.length < 2) {
      shutterPrev.hidden = true;
      shutterNext.hidden = true;
    }
  }
}());
