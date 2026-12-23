(function () {
    'use strict';

    var root = document.documentElement;
    root.classList.add('js');

    var header = document.querySelector('.site-header');
    var progress = document.querySelector('.scroll-progress');
    var toggle = document.querySelector('.nav-toggle');
    var links = document.getElementById('nav-links');
    var year = document.getElementById('year');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    /* ---------- Header background + scroll progress ---------- */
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

    /* ---------- Mobile menu ---------- */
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

    /* ---------- Reveal on scroll, staggered within each parent ---------- */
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

    /* ---------- Highlight current section in nav ---------- */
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

    /* ---------- Card spotlight follows the cursor ---------- */
    document.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var card = e.target.closest && e.target.closest('.card');
        if (!card) return;
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });

    /* ---------- Interactive particle-network background ----------
       Drifting nodes connect to each other and to your cursor, are nudged
       away as it passes, and burst outward when you click or tap. */
    var canvas = document.querySelector('.bg-canvas');
    if (!canvas || !canvas.getContext) return;

    var ctx = canvas.getContext('2d');
    var W = 0;
    var H = 0;
    var nodes = [];
    var mouse = { x: -9999, y: -9999, on: false };
    var running = false;

    var LINK = 135;      // max distance between linked nodes
    var REACH = 190;     // cursor-to-node link distance
    var PUSH = 110;      // cursor repel radius
    var COLORS = ['125,211,252', '167,139,250'];

    function makeNode() {
        var a = Math.random() * Math.PI * 2;
        var s = 0.12 + Math.random() * 0.22;
        return {
            x: Math.random() * W,
            y: Math.random() * H,
            bx: Math.cos(a) * s,
            by: Math.sin(a) * s,
            vx: 0,
            vy: 0,
            r: 1 + Math.random() * 1.4,
            c: COLORS[Math.random() < 0.7 ? 0 : 1]
        };
    }

    function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        var target = Math.round(Math.min(120, Math.max(26, (W * H) / 13000)));
        while (nodes.length < target) nodes.push(makeNode());
        if (nodes.length > target) nodes.length = target;
        nodes.forEach(function (n) {
            if (n.x > W) n.x = Math.random() * W;
            if (n.y > H) n.y = Math.random() * H;
        });
        if (reduceMotion) draw();
    }

    function step() {
        for (var i = 0; i < nodes.length; i++) {
            var n = nodes[i];

            if (mouse.on) {
                var dx = n.x - mouse.x;
                var dy = n.y - mouse.y;
                var d2 = dx * dx + dy * dy;
                if (d2 < PUSH * PUSH && d2 > 1) {
                    var d = Math.sqrt(d2);
                    var f = (1 - d / PUSH) * 0.9;
                    n.vx += (dx / d) * f;
                    n.vy += (dy / d) * f;
                }
            }

            // ease back to the node's own drift
            n.vx += (n.bx - n.vx) * 0.03;
            n.vy += (n.by - n.vy) * 0.03;
            n.x += n.vx;
            n.y += n.vy;

            if (n.x < -20) n.x = W + 20;
            else if (n.x > W + 20) n.x = -20;
            if (n.y < -20) n.y = H + 20;
            else if (n.y > H + 20) n.y = -20;
        }
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);
        var i, j, a, b, dx, dy, d, alpha;

        ctx.lineWidth = 1;
        for (i = 0; i < nodes.length; i++) {
            a = nodes[i];
            for (j = i + 1; j < nodes.length; j++) {
                b = nodes[j];
                dx = a.x - b.x;
                dy = a.y - b.y;
                if (dx > LINK || dx < -LINK || dy > LINK || dy < -LINK) continue;
                d = Math.sqrt(dx * dx + dy * dy);
                if (d < LINK) {
                    alpha = (1 - d / LINK) * 0.22;
                    ctx.strokeStyle = 'rgba(148,163,184,' + alpha.toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }
        }

        if (mouse.on) {
            for (i = 0; i < nodes.length; i++) {
                a = nodes[i];
                dx = a.x - mouse.x;
                dy = a.y - mouse.y;
                d = Math.sqrt(dx * dx + dy * dy);
                if (d < REACH) {
                    alpha = (1 - d / REACH) * 0.55;
                    ctx.strokeStyle = 'rgba(' + a.c + ',' + alpha.toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.moveTo(mouse.x, mouse.y);
                    ctx.lineTo(a.x, a.y);
                    ctx.stroke();
                }
            }
        }

        for (i = 0; i < nodes.length; i++) {
            a = nodes[i];
            ctx.fillStyle = 'rgba(' + a.c + ',0.8)';
            ctx.beginPath();
            ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function frame() {
        if (!running) return;
        step();
        draw();
        window.requestAnimationFrame(frame);
    }

    function start() {
        if (running || reduceMotion) return;
        running = true;
        window.requestAnimationFrame(frame);
    }

    function burst(x, y) {
        for (var i = 0; i < nodes.length; i++) {
            var n = nodes[i];
            var dx = n.x - x;
            var dy = n.y - y;
            var d = Math.sqrt(dx * dx + dy * dy) || 1;
            if (d < 260) {
                var f = (1 - d / 260) * 5;
                n.vx += (dx / d) * f;
                n.vy += (dy / d) * f;
            }
        }
    }

    window.addEventListener('resize', resize);
    resize();

    if (reduceMotion) return; // static frame only, no interaction

    window.addEventListener('pointermove', function (e) {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.on = true;
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        burst(e.clientX, e.clientY);
    }, { passive: true });
    window.addEventListener('pointerup', function (e) {
        if (e.pointerType === 'touch') mouse.on = false;
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () { mouse.on = false; });
    window.addEventListener('blur', function () { mouse.on = false; });

    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            running = false;
        } else {
            start();
        }
    });

    start();
})();
