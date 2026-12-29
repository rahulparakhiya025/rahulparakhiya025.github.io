// Testimonials as a pinned scroll scene: cards swing in on a 3D arc and their words light up as you scroll.
// Without JavaScript, with reduced motion or on very short screens the plain grid stays.
(function () {
    "use strict";

    var section = document.querySelector('#testimonial');
    if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.innerHeight < 560) { return; }
    var list = section.querySelector('.row');
    var head = section.querySelector('.section-head');
    var cards = Array.prototype.slice.call(section.querySelectorAll('.testimonial-card'));
    if (!list || !head || cards.length < 2) { return; }

    var total = cards.length;
    var make = function (tag, className, parent) {
        var el = document.createElement(tag);
        if (className) { el.className = className; }
        if (parent) { parent.appendChild(el); }
        return el;
    };
    var clamp = function (v) { return Math.min(Math.max(v, 0), 1); };

    var track = make('div', 'tv');
    var pin = make('div', 'tv-pin', track);
    var ghost = make('div', 'tv-ghost', pin);
    ghost.setAttribute('aria-hidden', 'true');
    ghost.textContent = 'Kind words \u00b7 Kind words \u00b7 Kind words';
    var container = make('div', 'container', pin);
    container.appendChild(head);
    var stage = make('div', 'tv-stage', container);
    var nav = make('div', 'tv-nav', container);

    var words = cards.map(function (card) {
        stage.appendChild(card);
        var quote = card.querySelector('blockquote');
        var parts = quote.textContent.trim().split(/\s+/);
        quote.textContent = '';
        return parts.map(function (word) {
            var span = make('span', 'tv-word', quote);
            span.textContent = word;
            quote.appendChild(document.createTextNode(' '));
            return span;
        });
    });

    var dots = cards.map(function (card, i) {
        var button = make('button', '', nav);
        button.type = 'button';
        button.setAttribute('aria-label', 'Show testimonial from ' + card.querySelector('strong').textContent);
        var face = make('img', '', button);
        face.src = card.querySelector('img').getAttribute('src');
        face.alt = '';
        button.addEventListener('click', function () {
            var top = track.getBoundingClientRect().top + window.pageYOffset;
            window.scrollTo({ top: top + (track.offsetHeight - window.innerHeight) * (i + 0.5) / total, behavior: 'smooth' });
        });
        return button;
    });

    list.parentNode.parentNode.replaceChild(track, list.parentNode);
    section.classList.add('tv-on');
    track.style.height = (100 + total * 65) + 'vh';

    var shown = 0;
    function render() {
        var rect = track.getBoundingClientRect();
        var view = window.innerHeight;
        if (rect.bottom < -100 || rect.top > view + 100) { return; }

        var progress = clamp(-rect.top / Math.max(track.offsetHeight - view, 1));
        var raw = Math.min(progress * total, total - 0.001);
        var index = Math.floor(raw), local = raw - index;
        // each card rests while its words light up, then hands over to the next
        var move = index < total - 1 ? clamp((local - 0.7) / 0.3) : 0;
        var target = index + move * move * (3 - 2 * move);
        shown += (target - shown) * 0.14;
        var enter = clamp((view - rect.top) / (view * 0.95));
        var active = Math.round(shown);

        cards.forEach(function (card, i) {
            var d = i - shown, far = Math.abs(d), lift = 1 - enter;
            card.style.transform = 'translate3d(' + (d * 68) + '%, ' + (lift * (160 + i * 60)) + 'px, ' + (-far * 300) + 'px) ' +
                'rotateY(' + (d * -38) + 'deg) rotateX(' + (lift * 35) + 'deg) rotateZ(' + (d * 2.5) + 'deg)';
            card.style.opacity = far > 2 ? 0 : 1 - Math.max(far - 1, 0);
            card.style.filter = far < 0.02 ? 'none' : 'brightness(' + (1 - Math.min(far, 1) * 0.55) + ') blur(' + Math.min(far * 1.8, 4) + 'px)';
            card.style.zIndex = 100 - Math.round(far * 10);
            card.classList.toggle('front', i === active);

            var lit = i < index ? 1 : i > index ? 0 : clamp(local / 0.55);
            var count = Math.round(lit * words[i].length);
            words[i].forEach(function (word, n) { word.classList.toggle('lit', n < count); });
        });
        dots.forEach(function (button, i) { button.setAttribute('aria-current', i === active); });
        nav.style.setProperty('--fill', progress);
        ghost.style.transform = 'translate3d(' + (8 - progress * 45) + '%, -50%, 0)';
    }

    (function loop() {
        render();
        window.requestAnimationFrame(loop);
    })();
})();
