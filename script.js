(function () {
    'use strict';

    var root = document.documentElement;
    root.classList.add('js');

    var header = document.querySelector('.site-header');
    var progress = document.querySelector('.scroll-progress');
    var toggle = document.querySelector('.nav-toggle');
    var links = document.getElementById('nav-links');
    var year = document.getElementById('year');

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    // Header background + scroll progress bar
    var ticking = false;
    function onScroll() {
        var y = window.scrollY || window.pageYOffset;
        var max = document.documentElement.scrollHeight - window.innerHeight;
        if (header) header.classList.toggle('is-scrolled', y > 8);
        if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
        ticking = false;
    }
    window.addEventListener('scroll', function () {
        if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(onScroll);
        }
    }, { passive: true });
    onScroll();

    // Mobile menu
    function setMenu(open) {
        if (!toggle || !links) return;
        toggle.setAttribute('aria-expanded', String(open));
        links.classList.toggle('is-open', open);
    }
    if (toggle && links) {
        toggle.addEventListener('click', function () {
            setMenu(toggle.getAttribute('aria-expanded') !== 'true');
        });
        links.addEventListener('click', function (e) {
            if (e.target.closest('a')) setMenu(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') setMenu(false);
        });
    }

    // Reveal on scroll, staggered within each parent
    var items = document.querySelectorAll('.reveal');
    items.forEach(function (el) {
        var siblings = el.parentElement ? el.parentElement.querySelectorAll(':scope > .reveal') : [];
        var index = Array.prototype.indexOf.call(siblings, el);
        el.style.setProperty('--delay', Math.max(index, 0) * 90 + 'ms');
    });

    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        items.forEach(function (el) { io.observe(el); });
    } else {
        items.forEach(function (el) { el.classList.add('is-visible'); });
    }

    // Highlight current section in nav
    var navAnchors = document.querySelectorAll('.nav-links a[href^="#"]:not(.nav-cta)');
    var sections = [];
    navAnchors.forEach(function (a) {
        var s = document.querySelector(a.getAttribute('href'));
        if (s) sections.push({ a: a, s: s });
    });
    if ('IntersectionObserver' in window && sections.length) {
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                sections.forEach(function (x) {
                    x.a.classList.toggle('is-active', x.s === entry.target);
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        sections.forEach(function (x) { spy.observe(x.s); });
    }
})();
