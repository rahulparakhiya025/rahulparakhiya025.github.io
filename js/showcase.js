// Section animations: year counter, flowing lines and skill columns.
(function () {
    "use strict";

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var make = function (tag, className, parent) {
        var el = document.createElement(tag);
        if (className) { el.className = className; }
        if (parent) { parent.appendChild(el); }
        return el;
    };
    var whenSeen = function (el, callback) {
        if (!('IntersectionObserver' in window)) { callback(); return; }
        var io = new IntersectionObserver(function (entries) {
            if (entries[0].isIntersecting) { io.disconnect(); callback(); }
        }, { threshold: 0.4 });
        io.observe(el);
    };

    /* ---------- Proof of impact: years roll into place ---------- */
    var head = document.querySelector('#impact .section-head');
    if (head) {
        var first = 2022;
        var latest = new Date().getFullYear();
        var box = make('div', 'years', head);
        box.setAttribute('role', 'img');
        box.setAttribute('aria-label', 'Building backends from ' + first + ' to ' + latest);
        var digits = [];
        var row = make('div', 'years-row', box);
        [first, latest].forEach(function (year) {
            var group = make('span', 'year', row);
            String(year).split('').forEach(function (digit) {
                var strip = make('span', 'digit-strip', make('span', 'digit', group));
                for (var n = 0; n <= 9; n++) { make('span', '', strip).textContent = n; }
                digits.push([strip, Number(digit)]);
            });
        });
        make('span', 'years-line', box);
        var caption = make('span', 'years-caption', box);
        make('span', '', caption).textContent = 'First backend role';
        make('span', '', caption).textContent = 'Still shipping';
        whenSeen(box, function () {
            box.classList.add('run');
            digits.forEach(function (d, i) {
                d[0].style.transitionDelay = (i * 90) + 'ms';
                d[0].style.transform = 'translateY(' + (-d[1]) + 'em)';
            });
        });
    }

    /* ---------- A line that draws itself between sections ---------- */
    var lines = [];
    ['#about', '#service', '#testimonial', '#contact'].forEach(function (selector, n) {
        var section = document.querySelector(selector);
        if (!section) { return; }
        var flow = make('div', 'flow-line' + (n % 2 ? ' flip' : ''));
        flow.setAttribute('aria-hidden', 'true');
        flow.innerHTML = '<svg viewBox="0 0 1200 160" preserveAspectRatio="none">' +
            '<path d="M0 20 C 260 20, 300 140, 600 80 S 960 20, 1200 140"/></svg>';
        section.parentNode.insertBefore(flow, section);
        lines.push(flow);
    });
    var draw = function () {
        lines.forEach(function (line) {
            var r = line.getBoundingClientRect();
            var p = reduce ? 1 : Math.min(Math.max((window.innerHeight - r.top) / (window.innerHeight * 0.6), 0), 1);
            line.style.setProperty('--p', p);
        });
    };
    window.addEventListener('scroll', draw, { passive: true });
    window.addEventListener('resize', draw);
    draw();

    /* ---------- Skills: two columns drifting in opposite directions ---------- */
    var grid = document.querySelector('#skill .row.g-3');
    if (grid && !reduce) {
        var cards = Array.prototype.slice.call(grid.querySelectorAll('.sk-card'));
        var frame = make('div', 'skill-frame');
        [0, 1].forEach(function (side) {
            var track = make('div', 'skill-track', make('div', 'skill-column', frame));
            var mine = cards.filter(function (card, i) { return i % 2 === side; });
            mine.forEach(function (card) { track.appendChild(card); });
            // a second copy makes the loop seamless
            mine.forEach(function (card) {
                var copy = track.appendChild(card.cloneNode(true));
                copy.setAttribute('aria-hidden', 'true');
            });
        });
        grid.parentNode.replaceChild(frame, grid);
    }

})();
