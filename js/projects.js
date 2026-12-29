// Featured projects: a 3D stage backed by the selected project's picture, one large card and a project index.
// The cards in .portfolio-carousel (index.html) stay the single source of project data.
(function () {
    "use strict";

    var source = document.querySelector('#project .portfolio-carousel');
    if (!source) { return; }

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DURATION = 6000, SLATS = 6;
    var make = function (tag, className, parent, text) {
        var el = document.createElement(tag);
        if (className) { el.className = className; }
        if (text !== undefined) { el.textContent = text; }
        if (parent) { parent.appendChild(el); }
        return el;
    };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };

    var projects = Array.prototype.map.call(source.querySelectorAll('.portfolio-item'), function (item) {
        var title = item.querySelector('.portfolio-content h4').textContent.trim();
        var link = item.querySelector('.portfolio-btn a[data-action-label]');
        var chip = item.querySelector('.portfolio-chip');
        return {
            title: title,
            name: title.split(' – ')[0],
            text: item.querySelector('.portfolio-content p').textContent.trim(),
            image: item.querySelector('.portfolio-image').getAttribute('src'),
            category: chip ? chip.textContent.trim() : '',
            url: link ? link.getAttribute('href') : ''
        };
    });
    var total = projects.length;

    var stage = make('div', 'ps');
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-label', 'Featured projects');

    // backdrop: the selected project's own picture, large and soft
    var backdrop = make('div', 'ps-backdrop', stage);
    backdrop.setAttribute('aria-hidden', 'true');
    var scenery = make('div', 'ps-scenery', backdrop);
    var paint = function (image) {
        var picture = make('span', '', scenery);
        picture.style.backgroundImage = 'url("' + image + '")';
        // keep only the outgoing picture underneath while the new one fades in
        while (scenery.children.length > 2) { scenery.removeChild(scenery.firstChild); }
    };

    // featured card, with its reflection
    var holder = make('div', 'ps-holder', stage);
    var card = make('a', 'ps-card', holder);
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
    var art = make('span', 'ps-art', card);
    var label = make('span', 'ps-label', card);
    var labelCategory = make('small', '', label);
    var labelName = make('strong', '', label);
    var mirror = make('div', 'ps-mirror', holder);
    mirror.setAttribute('aria-hidden', 'true');

    var list = make('ul', 'ps-index', stage);
    var entries = projects.map(function (p, i) {
        var button = make('button', '', make('li', '', list), p.name);
        button.type = 'button';
        button.addEventListener('click', function () { show(i); });
        return button;
    });

    var copy = make('div', 'ps-copy', stage);
    var count = make('span', 'ps-count', copy);
    var heading = make('h3', '', copy);
    var category = make('span', 'ps-category', copy);
    var text = make('p', '', copy);
    var actions = make('div', 'ps-actions', copy);
    var arrow = function (name, icon, step) {
        var button = make('button', 'ps-arrow', actions);
        button.type = 'button';
        button.setAttribute('aria-label', name);
        make('i', 'fas fa-' + icon, button).setAttribute('aria-hidden', 'true');
        button.addEventListener('click', function () { show(current + step, step); });
    };
    arrow('Previous project', 'arrow-left', -1);
    arrow('Next project', 'arrow-right', 1);
    var visit = make('a', 'ps-visit', actions, 'Visit website \u2197');
    visit.target = '_blank';
    visit.rel = 'noopener noreferrer';
    var note = make('em', 'ps-note', actions, 'No public link');

    var bar = make('span', '', make('div', 'ps-progress', stage));

    var current = 0, elapsed = 0, hovering = false, focused = false, visible = false;

    function slats(parent, image) {
        var layer = make('span', 'ps-slats', parent);
        for (var s = 0; s < SLATS; s++) {
            var slat = make('span', '', layer);
            slat.style.backgroundImage = 'url("' + image + '")';
            slat.style.setProperty('--s', s);
        }
        // drop the older pictures once the new one has folded in
        while (parent.children.length > 2) { parent.removeChild(parent.firstChild); }
    }

    function show(i, direction) {
        var next = (i + total) % total;
        stage.style.setProperty('--dir', direction || (next >= current ? 1 : -1));
        current = next;
        elapsed = 0;
        var p = projects[current];

        paint(p.image);
        slats(art, p.image);
        slats(mirror, p.image);
        labelCategory.textContent = p.category;
        labelName.textContent = p.name;
        count.textContent = pad(current + 1) + ' / ' + pad(total);
        heading.textContent = p.title;
        category.textContent = p.category;
        text.textContent = p.text;
        [card, visit].forEach(function (a) {
            if (p.url) { a.href = p.url; } else { a.removeAttribute('href'); }
        });
        card.setAttribute('aria-label', p.url ? 'Visit ' + p.title : p.title);
        visit.hidden = !p.url;
        note.hidden = !!p.url;
        entries.forEach(function (button, n) { button.setAttribute('aria-current', n === current); });
        copy.classList.remove('in');
        void copy.offsetWidth;   // restart the text animation
        copy.classList.add('in');
    }

    // mouse: tilt the card and drift the backdrop
    stage.addEventListener('pointermove', function (e) {
        if (reduce || e.pointerType === 'touch') { return; }
        var r = stage.getBoundingClientRect();
        stage.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        stage.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    stage.addEventListener('pointerenter', function () { hovering = true; });
    stage.addEventListener('pointerleave', function () {
        hovering = false;
        stage.style.setProperty('--mx', 0);
        stage.style.setProperty('--my', 0);
    });
    stage.addEventListener('focusin', function () { focused = true; });
    stage.addEventListener('focusout', function () { focused = false; });
    stage.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { show(current + 1, 1); }
        if (e.key === 'ArrowLeft') { show(current - 1, -1); }
    });
    var startX = null;
    holder.addEventListener('pointerdown', function (e) { startX = e.clientX; });
    holder.addEventListener('pointerup', function (e) {
        if (startX !== null && Math.abs(e.clientX - startX) > 40) { show(current + (e.clientX < startX ? 1 : -1)); }
        startX = null;
    });

    source.parentNode.parentNode.appendChild(stage);
    show(0, 1);

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (seen) { visible = seen[0].isIntersecting; }, { threshold: 0.3 }).observe(stage);
    } else {
        visible = true;
    }
    if (!reduce) {
        var previous = null;
        var tick = function (now) {
            if (previous !== null && visible && !hovering && !focused && !document.hidden) {
                elapsed += Math.min(now - previous, 100);
                if (elapsed >= DURATION) { show(current + 1, 1); }
            }
            previous = now;
            bar.style.transform = 'scaleX(' + Math.min(elapsed / DURATION, 1) + ')';
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }
})();
