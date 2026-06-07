(function (window) {
  'use strict';

  var instances = [];

  function defaults(options) {
    return Object.assign({
      shuffleDirection: 'right',
      duration: 0.35,
      maxDelay: 0,
      ease: 'power3.out',
      threshold: 0.1,
      rootMargin: '-100px',
      shuffleTimes: 1,
      animationMode: 'evenodd',
      loop: false,
      loopDelay: 0,
      stagger: 0.03,
      scrambleCharset: '',
      colorFrom: '',
      colorTo: '',
      triggerOnce: true,
      respectReducedMotion: true,
      triggerOnHover: true,
      triggerOnLoad: false,
    }, options || {});
  }

  function waitFonts() {
    if (!('fonts' in document)) return Promise.resolve();
    if (document.fonts.status === 'loaded') return Promise.resolve();
    return document.fonts.ready;
  }

  function scrollTriggerStart(threshold, rootMargin) {
    var startPct = (1 - threshold) * 100;
    var match = /^(-?\d+(?:\.\d+)?)(px|em|rem|%)?$/.exec(rootMargin || '');
    var value = match ? parseFloat(match[1]) : 0;
    var unit = match ? match[2] || 'px' : 'px';
    var sign = value === 0 ? '' : value < 0 ? '-=' + Math.abs(value) + unit : '+=' + value + unit;
    return 'top ' + startPct + '%' + sign;
  }

  function isVisible(el) {
    return el && el.offsetParent !== null && window.getComputedStyle(el).display !== 'none';
  }

  function createShuffle(el, userOptions) {
    if (!el || !window.gsap) return null;

    var options = defaults(userOptions);
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;

    if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    var originalText = el.dataset.shuffleText || el.textContent.trim();
    el.dataset.shuffleText = originalText;

    var splitChars = [];
    var wrappers = [];
    var timeline = null;
    var playing = false;
    var hoverHandler = null;
    var scrollTrigger = null;
    var destroyed = false;

    function removeHover() {
      if (hoverHandler) {
        el.removeEventListener('mouseenter', hoverHandler);
        hoverHandler = null;
      }
    }

    function teardown() {
      if (timeline) {
        timeline.kill();
        timeline = null;
      }

      wrappers = [];
      splitChars = [];
      playing = false;
      el.textContent = originalText;
    }

    function splitTextNodes() {
      el.textContent = '';
      splitChars = [];

      originalText.split(/(\s+)/).forEach(function (part) {
        if (!part) return;

        if (/^\s+$/.test(part)) {
          var space = document.createElement('span');
          space.className = 'shuffle-space';
          space.textContent = part;
          el.appendChild(space);
          return;
        }

        var word = document.createElement('span');
        word.className = 'shuffle-word';

        Array.from(part).forEach(function (char) {
          var span = document.createElement('span');
          span.className = 'shuffle-char';
          span.textContent = char;
          word.appendChild(span);
          splitChars.push(span);
        });

        el.appendChild(word);
      });
    }

    function build() {
      teardown();
      splitTextNodes();

      var rolls = Math.max(1, Math.floor(options.shuffleTimes));
      var charset = options.scrambleCharset;
      var direction = options.shuffleDirection;

      splitChars.forEach(function (ch) {
        var parent = ch.parentElement;
        if (!parent) return;

        var rect = ch.getBoundingClientRect();
        var w = rect.width;
        var h = rect.height;
        if (!w && ch.textContent.trim() === '') {
          w = parseFloat(window.getComputedStyle(ch).fontSize) * 0.28;
        }
        if (!w) return;

        var wrap = document.createElement('span');
        wrap.className = 'shuffle-char-wrapper';
        wrap.style.display = 'inline-block';
        wrap.style.overflow = 'hidden';
        wrap.style.width = w + 'px';
        wrap.style.verticalAlign = 'bottom';
        if (direction === 'up' || direction === 'down') {
          wrap.style.height = h + 'px';
        }

        var inner = document.createElement('span');
        inner.style.display = 'inline-block';
        inner.style.whiteSpace = direction === 'up' || direction === 'down' ? 'normal' : 'nowrap';
        inner.style.willChange = 'transform';

        parent.insertBefore(wrap, ch);
        wrap.appendChild(inner);

        var firstCopy = ch.cloneNode(true);
        firstCopy.style.display = direction === 'up' || direction === 'down' ? 'block' : 'inline-block';
        firstCopy.style.width = w + 'px';
        firstCopy.style.textAlign = 'center';

        ch.setAttribute('data-orig', '1');
        ch.style.display = direction === 'up' || direction === 'down' ? 'block' : 'inline-block';
        ch.style.width = w + 'px';
        ch.style.textAlign = 'center';

        inner.appendChild(firstCopy);

        for (var k = 0; k < rolls; k++) {
          var clone = ch.cloneNode(true);
          if (charset) {
            clone.textContent = charset.charAt(Math.floor(Math.random() * charset.length)) || ch.textContent;
          }
          clone.style.display = direction === 'up' || direction === 'down' ? 'block' : 'inline-block';
          clone.style.width = w + 'px';
          clone.style.textAlign = 'center';
          inner.appendChild(clone);
        }

        inner.appendChild(ch);

        var steps = rolls + 1;
        if (direction === 'right' || direction === 'down') {
          var first = inner.firstElementChild;
          var real = inner.lastElementChild;
          if (real) inner.insertBefore(real, inner.firstChild);
          if (first) inner.appendChild(first);
        }

        var startX = 0;
        var finalX = 0;
        var startY = 0;
        var finalY = 0;

        if (direction === 'right') {
          startX = -steps * w;
          finalX = 0;
        } else if (direction === 'left') {
          startX = 0;
          finalX = -steps * w;
        } else if (direction === 'down') {
          startY = -steps * h;
          finalY = 0;
        } else if (direction === 'up') {
          startY = 0;
          finalY = -steps * h;
        }

        if (direction === 'left' || direction === 'right') {
          gsap.set(inner, { x: startX, y: 0, force3D: true });
          inner.setAttribute('data-start-x', String(startX));
          inner.setAttribute('data-final-x', String(finalX));
        } else {
          gsap.set(inner, { x: 0, y: startY, force3D: true });
          inner.setAttribute('data-start-y', String(startY));
          inner.setAttribute('data-final-y', String(finalY));
        }

        if (options.colorFrom) inner.style.color = options.colorFrom;
        wrappers.push(wrap);
      });
    }

    function inners() {
      return wrappers.map(function (wrap) {
        return wrap.firstElementChild;
      }).filter(Boolean);
    }

    function randomizeScrambles() {
      if (!options.scrambleCharset) return;
      wrappers.forEach(function (wrap) {
        var strip = wrap.firstElementChild;
        if (!strip) return;
        var kids = Array.from(strip.children);
        for (var i = 1; i < kids.length - 1; i++) {
          kids[i].textContent = options.scrambleCharset.charAt(
            Math.floor(Math.random() * options.scrambleCharset.length)
          );
        }
      });
    }

    function cleanupToStill() {
      wrappers.forEach(function (wrap) {
        var strip = wrap.firstElementChild;
        if (!strip) return;
        var real = strip.querySelector('[data-orig="1"]');
        if (!real) return;
        strip.replaceChildren(real);
        strip.style.transform = 'none';
        strip.style.willChange = 'auto';
      });
    }

    function play() {
      var strips = inners();
      if (!strips.length) return;

      playing = true;
      var isVertical = options.shuffleDirection === 'up' || options.shuffleDirection === 'down';

      timeline = gsap.timeline({
        smoothChildTiming: true,
        repeat: options.loop ? -1 : 0,
        repeatDelay: options.loop ? options.loopDelay : 0,
        onRepeat: function () {
          randomizeScrambles();
          if (isVertical) {
            gsap.set(strips, {
              y: function (index, target) {
                return parseFloat(target.getAttribute('data-start-y') || '0');
              },
            });
          } else {
            gsap.set(strips, {
              x: function (index, target) {
                return parseFloat(target.getAttribute('data-start-x') || '0');
              },
            });
          }
        },
        onComplete: function () {
          playing = false;
          if (!options.loop) {
            cleanupToStill();
            if (options.colorTo) gsap.set(strips, { color: options.colorTo });
            armHover();
          }
        },
      });

      function addTween(targets, at) {
        var vars = {
          duration: options.duration,
          ease: options.ease,
          force3D: true,
          stagger: options.animationMode === 'evenodd' ? options.stagger : 0,
        };

        if (isVertical) {
          vars.y = function (index, target) {
            return parseFloat(target.getAttribute('data-final-y') || '0');
          };
        } else {
          vars.x = function (index, target) {
            return parseFloat(target.getAttribute('data-final-x') || '0');
          };
        }

        timeline.to(targets, vars, at);

        if (options.colorFrom && options.colorTo) {
          timeline.to(targets, { color: options.colorTo, duration: options.duration, ease: options.ease }, at);
        }
      }

      if (options.animationMode === 'evenodd') {
        var odd = strips.filter(function (_, i) { return i % 2 === 1; });
        var even = strips.filter(function (_, i) { return i % 2 === 0; });
        var oddTotal = options.duration + Math.max(0, odd.length - 1) * options.stagger;
        var evenStart = odd.length ? oddTotal * 0.7 : 0;
        if (odd.length) addTween(odd, 0);
        if (even.length) addTween(even, evenStart);
      } else {
        strips.forEach(function (strip) {
          var delay = Math.random() * options.maxDelay;
          var vars = {
            duration: options.duration,
            ease: options.ease,
            force3D: true,
          };

          if (isVertical) {
            vars.y = parseFloat(strip.getAttribute('data-final-y') || '0');
          } else {
            vars.x = parseFloat(strip.getAttribute('data-final-x') || '0');
          }

          timeline.to(strip, vars, delay);
          if (options.colorFrom && options.colorTo) {
            timeline.fromTo(strip, { color: options.colorFrom }, { color: options.colorTo, duration: options.duration, ease: options.ease }, delay);
          }
        });
      }
    }

    function armHover() {
      if (!options.triggerOnHover) return;
      removeHover();
      hoverHandler = function () {
        if (playing) return;
        build();
        randomizeScrambles();
        play();
      };
      el.addEventListener('mouseenter', hoverHandler);
    }

    function reveal() {
      el.classList.add('is-ready');
    }

    function run() {
      if (destroyed) return;
      build();
      randomizeScrambles();
      play();
      reveal();
    }

    function init() {
      el.classList.add('shuffle-parent');

      if (options.respectReducedMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        reveal();
        return;
      }

      if (options.triggerOnLoad || !ScrollTrigger) {
        waitFonts().then(function () {
          window.requestAnimationFrame(run);
        });
        return;
      }

      waitFonts().then(function () {
        scrollTrigger = ScrollTrigger.create({
          trigger: el,
          start: scrollTriggerStart(options.threshold, options.rootMargin),
          once: options.triggerOnce,
          onEnter: run,
        });
      });
    }

    function destroy() {
      destroyed = true;
      removeHover();
      if (scrollTrigger) scrollTrigger.kill();
      if (timeline) timeline.kill();
      teardown();
      el.classList.remove('shuffle-parent', 'is-ready');
    }

    init();

    return { destroy: destroy, replay: run };
  }

  function initHeroShuffle() {
    if (!window.gsap) return;

    instances.forEach(function (item) {
      item.destroy();
    });
    instances = [];

    var titles = document.querySelectorAll('.hero__title.shuffle-target');
    titles.forEach(function (title) {
      if (!isVisible(title)) return;

      instances.push(createShuffle(title, {
        shuffleDirection: 'right',
        duration: 0.35,
        animationMode: 'evenodd',
        shuffleTimes: 1,
        ease: 'power3.out',
        stagger: 0.03,
        threshold: 0.1,
        triggerOnce: true,
        triggerOnHover: true,
        triggerOnLoad: true,
        respectReducedMotion: true,
        loop: false,
        loopDelay: 0,
      }));
    });
  }

  function boot() {
    if (!window.gsap) {
      document.querySelectorAll('.hero__title.shuffle-target').forEach(function (el) {
        el.classList.add('is-ready');
      });
      return;
    }

    initHeroShuffle();

    var resizeTimer;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(initHeroShuffle, 250);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.initShuffle = createShuffle;
})(window);
