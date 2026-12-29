// Entrance, tilt, spotlight and magnetic-button effects.
(function () {
    "use strict";

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { return; }

    // Letter-by-letter hero headline (the full name stays readable to screen readers)
    var title = document.querySelector('#home .hero-title, .cs-hero .hero-title');
    if (title) {
        var text = title.textContent.trim();
        var index = 0;
        title.setAttribute('aria-label', text);
        title.textContent = '';
        text.split(' ').forEach(function (word, w) {
            if (w) { title.appendChild(document.createTextNode(' ')); }
            var wrap = document.createElement('span');
            wrap.className = 'word';
            wrap.setAttribute('aria-hidden', 'true');
            word.split('').forEach(function (char) {
                var letter = document.createElement('span');
                letter.className = 'letter';
                letter.style.setProperty('--i', index++);
                letter.textContent = char;
                wrap.appendChild(letter);
            });
            title.appendChild(wrap);
        });
    }

    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) { return; }

    // Soft light that follows the pointer, plus a 3D tilt on cards
    var spot = '.impact-card, .about-feature, .sk-card, .tl-card, .testimonial-card, .contact-card, .cs-card, .portfolio-item';
    var tilt = '.cs-card';
    var current = null;

    var clear = function () {
        if (current) { current.style.transform = ''; current = null; }
    };

    document.addEventListener('pointermove', function (e) {
        var card = e.target.closest(spot);
        if (card !== current) { clear(); }
        if (!card) { return; }
        var r = card.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        card.style.setProperty('--mx', x + 'px');
        card.style.setProperty('--my', y + 'px');
        current = card;
        if (card.matches(tilt) && (!card.classList.contains('reveal') || card.classList.contains('in'))) {
            var rx = (0.5 - y / r.height) * 6;
            var ry = (x / r.width - 0.5) * 6;
            card.style.transform = 'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-4px)';
        }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', clear);

    // Buttons lean toward the pointer
    document.querySelectorAll('.hero-btn, .nav-cta').forEach(function (button) {
        button.addEventListener('pointermove', function (e) {
            var r = button.getBoundingClientRect();
            var x = e.clientX - r.left - r.width / 2;
            var y = e.clientY - r.top - r.height / 2;
            button.style.transform = 'translate(' + x * 0.18 + 'px,' + y * 0.3 + 'px)';
        });
        button.addEventListener('pointerleave', function () { button.style.transform = ''; });
    });
})();
