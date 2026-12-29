// Testimonials: four cards driven by the scrollbar (GSAP).
// On a large screen the section pins, the cards deal out from a stack into a 2 x 2 wall,
// then each one takes the spotlight while its words light up. Smaller screens get a simple fly-in.
// Without GSAP or with reduced motion the plain grid stays.
(function () {
    "use strict";

    function init() {
        var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
        var section = document.querySelector('#testimonial');
        if (!gsap || !ScrollTrigger || !section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
        var grid = section.querySelector('.row');
        var cards = Array.prototype.slice.call(section.querySelectorAll('.testimonial-card'));
        if (!grid || !cards.length) { return; }
        gsap.registerPlugin(ScrollTrigger);

        section.classList.add('tq');
        cards.forEach(function (card) { card.parentNode.classList.remove('reveal'); });

        var words = cards.map(function (card) {
            var quote = card.querySelector('blockquote');
            var parts = quote.textContent.trim().split(/\s+/);
            quote.textContent = '';
            return parts.map(function (word) {
                var span = document.createElement('span');
                span.className = 'tq-word';
                span.textContent = word;
                quote.appendChild(span);
                quote.appendChild(document.createTextNode(' '));
                return span;
            });
        });

        var media = gsap.matchMedia();

        media.add('(min-width: 992px) and (min-height: 640px)', function () {
            section.classList.add('tq-pinned');
            // how far a card has to move to sit in the middle of the wall
            var toCentre = function (axis) {
                return function (i) {
                    var col = cards[i].parentNode;
                    return axis === 'x'
                        ? grid.offsetWidth / 2 - (col.offsetLeft - grid.offsetLeft + col.offsetWidth / 2)
                        : grid.offsetHeight / 2 - (col.offsetTop - grid.offsetTop + col.offsetHeight / 2);
                };
            };
            var timeline = gsap.timeline({
                defaults: { ease: 'power2.inOut' },
                scrollTrigger: { trigger: section, start: 'top top', end: '+=450%', pin: true, scrub: 1.6, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 1 }
            });

            timeline.fromTo(cards,
                { x: toCentre('x'), y: toCentre('y'), rotation: function (i) { return [-9, -3, 4, 10][i % 4]; }, rotationY: -55, scale: 0.86, zIndex: function (i) { return cards.length - i; }, transformPerspective: 1200 },
                { x: 0, y: 0, rotation: 0, rotationY: 0, scale: 1, duration: 1.4, stagger: 0.16 });

            cards.forEach(function (card, i) {
                var others = cards.filter(function (other) { return other !== card; });
                var label = 'turn' + i;
                timeline.add(label)
                    .set(card, { zIndex: 10 }, label)
                    .to(card, { scale: 1.05, opacity: 1, '--glow': 1, duration: 0.4 }, label)
                    .to(others, { scale: 0.95, opacity: 0.35, '--glow': 0, duration: 0.4 }, label)
                    .fromTo(words[i], { opacity: 0.18 }, { opacity: 1, duration: 0.2, stagger: 0.03, ease: 'none' }, label + '+=0.15')
                    .to({}, { duration: 0.3 })
                    .set(card, { zIndex: 1 });
            });
            timeline.to(cards, { scale: 1, opacity: 1, '--glow': 0.6, duration: 0.6 }).to({}, { duration: 0.3 });

            return function () { section.classList.remove('tq-pinned'); };
        });

        media.add('(max-width: 991.98px), (max-height: 639.98px)', function () {
            cards.forEach(function (card, i) {
                gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 92%', end: 'clamp(top 25%)', scrub: 1.2 } })
                    .fromTo(card, { x: i % 2 ? 70 : -70, rotation: i % 2 ? 6 : -6, opacity: 0.15 }, { x: 0, rotation: 0, opacity: 1, duration: 1 })
                    .fromTo(words[i], { opacity: 0.2 }, { opacity: 1, duration: 0.2, stagger: 0.02 }, 0.3);
            });
        });

        ScrollTrigger.sort();
        ScrollTrigger.refresh();
    }

    // GSAP is loaded after this file, so wait until every deferred script has run
    if (document.readyState === 'complete') { init(); } else { document.addEventListener('DOMContentLoaded', init); }
})();
