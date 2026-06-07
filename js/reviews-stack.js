(function (window) {
  'use strict';

  function initReviewsStack(root) {
    var cardsWrap = root.querySelector('.reviews-stack__cards');
    var cards = Array.from(root.querySelectorAll('.review-card--stack'));
    var prevBtn = root.querySelector('[data-reviews-prev]');
    var nextBtn = root.querySelector('[data-reviews-next]');
    var dotsWrap = root.querySelector('.reviews-stack__dots');
    var counter = root.querySelector('.reviews-stack__counter');

    if (!cardsWrap || !cards.length) return;

    var current = 0;
    var total = cards.length;
    var animating = false;
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    cards.forEach(function (_, index) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'reviews-stack__dot';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', 'Отзыв ' + (index + 1));
      dot.dataset.index = String(index);
      dotsWrap.appendChild(dot);
    });

    var dots = Array.from(dotsWrap.querySelectorAll('.reviews-stack__dot'));

    function syncHeight() {
      var activeCard = cards[current];
      if (!activeCard) return;
      cardsWrap.style.height = activeCard.offsetHeight + 'px';
    }

    function updateView(direction) {
      cards.forEach(function (card, index) {
        card.classList.remove('is-active', 'is-behind', 'is-prev', 'is-entering');
        card.tabIndex = index === current ? 0 : -1;

        if (index === current) {
          card.classList.add('is-active');
          if (direction === 'next') card.classList.add('is-entering');
          return;
        }

        if (index < current) {
          card.classList.add('is-prev');
          return;
        }

        card.classList.add('is-behind');
        card.style.setProperty('--stack-offset', String(index - current));
      });

      dots.forEach(function (dot, index) {
        var isActive = index === current;
        dot.classList.toggle('is-active', isActive);
        dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });

      if (counter) counter.textContent = (current + 1) + ' / ' + total;
      if (prevBtn) prevBtn.disabled = current === 0;
      if (nextBtn) nextBtn.disabled = current === total - 1;

      window.requestAnimationFrame(syncHeight);
    }

    function goTo(index, direction) {
      if (animating || index === current || index < 0 || index >= total) return;

      var previous = current;
      animating = true;
      current = index;
      updateView(direction || (index > previous ? 'next' : 'prev'));

      window.setTimeout(function () {
        animating = false;
        syncHeight();
      }, reducedMotion ? 0 : 420);
    }

    function next() {
      if (current < total - 1) goTo(current + 1, 'next');
    }

    function prev() {
      if (current > 0) goTo(current - 1, 'prev');
    }

    cards.forEach(function (card) {
      card.addEventListener('click', function () {
        if (card.classList.contains('is-active')) next();
      });

      card.addEventListener('keydown', function (event) {
        if (!card.classList.contains('is-active')) return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          event.preventDefault();
          next();
        }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          event.preventDefault();
          prev();
        }
      });
    });

    if (prevBtn) prevBtn.addEventListener('click', prev);
    if (nextBtn) nextBtn.addEventListener('click', next);

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var index = parseInt(dot.dataset.index, 10);
        if (!isNaN(index)) goTo(index, index > current ? 'next' : 'prev');
      });
    });

    window.addEventListener('resize', syncHeight);
    updateView('next');
    window.setTimeout(syncHeight, 80);
  }

  function boot() {
    document.querySelectorAll('[data-reviews-stack]').forEach(initReviewsStack);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
