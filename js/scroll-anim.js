// GSAP scroll animations and number counters.
// If the GSAP files do not load, or the visitor prefers reduced motion, the plain CSS reveals stay in charge.
(function () {
    "use strict";

    var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
    gsap.registerPlugin(ScrollTrigger);

    var all = function (selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); };
    var visible = function (el) { return el.getClientRects().length > 0; };   // skips closed tabs

    // GSAP takes over from the CSS reveal classes
    all('.reveal').forEach(function (el) { el.classList.remove('reveal'); });

    /* ---------- Numbers count up ---------- */
    all('[data-count], .impact-figures dt, .impact-mini strong').forEach(function (el) {
        if (el.querySelector('[data-count]')) { return; }
        var match = el.textContent.trim().match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
        if (!match) { return; }
        var target = Number(match[2]);
        var decimals = (match[2].split('.')[1] || '').length;
        var state = { n: 0 };
        var write = function () { el.textContent = match[1] + state.n.toFixed(decimals) + match[3]; };
        el.removeAttribute('data-count');   // so the older counter leaves it alone
        write();
        gsap.to(state, { n: target, duration: 2, ease: 'power2.out', onUpdate: write, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* ---------- Elements enter as their section arrives ---------- */
    function enter(selector, from, stagger) {
        var items = all(selector).filter(visible);
        if (!items.length) { return; }
        gsap.set(items, Object.assign({ opacity: 0, transition: 'none' }, from));
        ScrollTrigger.batch(items, {
            start: 'top 88%',
            once: true,
            onEnter: function (batch) {
                gsap.to(batch, {
                    opacity: 1, x: 0, y: 0, scale: 1, rotationX: 0, rotationY: 0,
                    duration: 1, ease: 'power3.out', stagger: stagger || 0.12,
                    clearProps: 'transform,opacity,transition'
                });
            }
        });
    }

    enter('.section-eyebrow', { x: -40 });
    enter('.section-title', { y: 60, rotationX: -50, transformPerspective: 800, transformOrigin: '50% 100%' });
    enter('.section-eyebrow ~ p, .cs-hero p', { y: 30 });
    enter('.years', { y: 40 });
    enter('.impact-card', { y: 90, rotationX: 28, scale: 0.94, transformPerspective: 1000 }, 0.14);
    enter('.impact-figures > div', { y: 30, scale: 0.8 }, 0.1);
    enter('.hero-photo-about, .about-photo, .about-highlight', { x: -70, scale: 0.94 });
    enter('.about-feature', { x: 70 });
    enter('#skill .row > [class*="col-"] > h3, #skill .nav-pills', { y: 30 });
    enter('.skill-frame', { y: 80, scale: 0.95 });
    enter('.tl-card', { x: 80 }, 0.18);
    enter('.ex-card', { y: 80, rotationY: -18, transformPerspective: 1000 }, 0.14);
    enter('.ps', { y: 90, scale: 0.93 });
    enter('.contact-list li', { x: -60 }, 0.1);
    enter('.contact-cv', { y: 50 });
    enter('.contact-card', { x: 70 });
    enter('.cs-card', { y: 80, scale: 0.95 }, 0.14);
    enter('.cs-cta, .cs-toolbar', { y: 40 });

    /* ---------- The growth line draws itself, in step with the number ---------- */
    if (document.querySelector('.growth-plot')) {
        var draw = gsap.timeline({ scrollTrigger: { trigger: '.growth-plot', start: 'top 90%', once: true } });
        draw.fromTo('.growth-plot svg', { clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% -5% -20% 0)', duration: 2, ease: 'power2.inOut' })
            .from('.growth-dot.to', { scale: 0, duration: 0.5, ease: 'back.out(3)' }, '-=0.2');
    }

    /* ---------- Movement tied to the scrollbar ---------- */
    if (document.querySelector('#home > .container')) {
        gsap.to('#home > .container', { y: -90, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true } });
    }
    all('.brand-marquee').forEach(function (strip) {
        gsap.from(strip, { xPercent: 8, ease: 'none', scrollTrigger: { trigger: strip, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // layouts built by other scripts, images and filters all move the trigger points
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    document.addEventListener('click', function (e) {
        if (e.target.closest('[data-bs-toggle="tab"], [data-bs-toggle="pill"], .cs-toolbar button')) {
            setTimeout(function () { ScrollTrigger.refresh(); }, 250);
        }
    });
})();
