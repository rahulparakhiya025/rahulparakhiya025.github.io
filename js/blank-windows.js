// Terminal and code windows that sit in the empty parts of the page.
// GSAP ties each one to the scrollbar: it swings into place and its lines type out as you scroll.
(function () {
    "use strict";

    var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
    var animate = gsap && ScrollTrigger && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // sample snippets. Markup: [k]keyword, [s]string, [n]number, [c]comment, [ok]success; "[/]" closes
    var SNIPPETS = [
        { title: 'bash — deploy', lines: [
            '[k]$[/] git push origin main', '[c]remote: resolving deltas: 100%[/]', '[k]$[/] npm run build',
            '[ok]✓[/] compiled successfully', '[k]$[/] pm2 reload api', '[ok]✓[/] 0s downtime reload'] },
        { title: 'query.sql', lines: [
            '[k]SELECT[/] t.name, [k]COUNT[/](m.id) [k]AS[/] played', '[k]FROM[/] teams t',
            '[k]JOIN[/] matches m [k]ON[/] m.team_id = t.id', '[k]WHERE[/] m.season = [s]\'current\'[/]',
            '[k]GROUP BY[/] t.name', '[k]ORDER BY[/] played [k]DESC[/];'] },
        { title: 'GET /api/matches/:id', lines: [
            '[ok]200 OK[/]  [c]cache: HIT[/]', '{', '  [s]"status"[/]: [s]"live"[/],', '  [s]"quarter"[/]: [n]3[/],',
            '  [s]"score"[/]: { [s]"home"[/]: [n]68[/], [s]"away"[/]: [n]64[/] }', '}'] },
        { title: 'routes/api.php', lines: [
            '[c]// protected endpoints[/]', 'Route::[k]middleware[/]([s]\'auth:sanctum\'[/])', '  ->[k]group[/](function () {',
            '    Route::[k]apiResource[/]([s]\'teams\'[/],', '        TeamController::class);', '  });'] },
        { title: 'docker compose', lines: [
            '[k]$[/] docker compose up -d', '[ok]✓[/] network  created', '[ok]✓[/] mysql    healthy',
            '[ok]✓[/] redis    healthy', '[ok]✓[/] api      started', '[c]listening on :3000[/]'] },
        { title: 'auth.service.ts', lines: [
            '[k]async[/] verify(token: [k]string[/]) {', '  [k]const[/] user = [k]await[/] jwt.verify(token);',
            '  [k]if[/] (!user.mfaPassed) {', '    [k]throw new[/] Unauthorized([s]\'MFA\'[/]);', '  }', '  [k]return[/] user;'] },
        { title: 'worker.js', lines: [
            '[c]// push notifications in the background[/]', 'queue.process([s]\'push\'[/], [k]async[/] (job) => {',
            '  [k]const[/] { devices } = job.data;', '  [k]await[/] firebase.send(devices);', '  [k]return[/] devices.length;', '});'] },
        { title: 'redis-cli', lines: [
            '[k]>[/] SET match:42 [s]"{...}"[/] EX 60', '[ok]OK[/]', '[k]>[/] TTL match:42',
            '([k]integer[/]) [n]57[/]', '[k]>[/] GET match:42', '[s]"{\\"status\\":\\"live\\"}"[/]'] }
    ];

    // anything a window must not cover
    var CONTENT = 'h1, h2, h3, h4, h5, p, li, img, input, textarea, .btn, .section-eyebrow, .years, .impact-card, ' +
        '.about-highlight, .about-feature, .about-years, .nav-pills, .skill-frame, .tl-card, .ex-card, .ps, .brand-marquee, ' +
        '.contact-card, .contact-cv, .cs-card, .cs-cta, .cs-toolbar, footer';
    var SIZES = [[420, 224], [350, 204], [290, 190]];

    var layer = document.createElement('div');
    layer.className = 'bw-layer';
    layer.setAttribute('aria-hidden', 'true');
    var timelines = [], lastKey = '';

    // layout position, ignoring the transforms used by entrance animations
    function box(el) {
        var x = 0, y = 0;
        for (var node = el; node; node = node.offsetParent) { x += node.offsetLeft; y += node.offsetTop; }
        var b = { l: x, t: y, r: x + el.offsetWidth, b: y + el.offsetHeight };
        // headings and paragraphs are often much wider than their words
        if (/^(H[1-5]|P)$/.test(el.tagName) || el.classList.contains('section-eyebrow')) {
            var range = document.createRange();
            range.selectNodeContents(el);
            var words = range.getBoundingClientRect(), own = el.getBoundingClientRect();
            if (words.width) { b.l += words.left - own.left; b.r = b.l + words.width; }
        }
        return b;
    }

    function findSpots(width) {
        var taken = [];
        document.querySelectorAll(CONTENT).forEach(function (el) {
            if (el.offsetWidth && el.offsetHeight && !el.closest('.site-nav, .modal, .skill-column, .bw-layer, .pin-spacer')) { taken.push(box(el)); }
        });
        // the hero and the pinned testimonial scene have their own animation
        document.querySelectorAll('#home, .tq, .pin-spacer').forEach(function (el) {
            var b = box(el);
            taken.push({ l: 0, t: b.t, r: width, b: b.b });
        });

        var spots = [], end = document.body.offsetHeight, gap = 30;
        var edge = Math.max(24, (width - 1140) / 2);   // line up with the page content
        SIZES.forEach(function (size) {
            var w = size[0], h = size[1];
            var columns = [edge, width - edge - w, (width - w) / 2, width - edge - w - 130, edge + 130];
            for (var y = 200; y + h < end - 40; y += 24) {
                for (var i = 0; i < columns.length; i++) {
                    var x = Math.round(columns[i]);
                    var free = x >= 16 && x + w <= width - 16 && !taken.some(function (b) {
                        return x + w + gap > b.l && x - gap < b.r && y + h + gap > b.t && y - gap < b.b;
                    });
                    var apart = !spots.some(function (s) { return Math.abs(s.y - y) < 420; });
                    if (free && apart && spots.length < SNIPPETS.length) { spots.push({ x: x, y: y, w: w, h: h }); break; }
                }
            }
        });
        return spots.sort(function (a, b) { return a.y - b.y; });
    }

    function markup(line) {
        return line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/\[(k|s|n|c|ok)\]/g, '<b class="bw-$1">').replace(/\[\/\]/g, '</b>');
    }

    function build() {
        var width = document.documentElement.clientWidth;
        var key = width + 'x' + document.body.offsetHeight;
        if (key === lastKey) { return; }
        lastKey = key;

        timelines.forEach(function (t) { if (t.scrollTrigger) { t.scrollTrigger.kill(); } t.kill(); });
        timelines = [];
        layer.textContent = '';
        if (width < 992) { return; }   // no room beside the content on small screens

        findSpots(width).forEach(function (spot, i) {
            var data = SNIPPETS[i];
            var win = document.createElement('div');
            win.className = 'bw';
            win.style.cssText = 'left:' + spot.x + 'px;top:' + spot.y + 'px;width:' + spot.w + 'px;height:' + spot.h + 'px';
            win.innerHTML = '<div class="bw-bar"><i></i><i></i><i></i><span>' + markup(data.title) + '</span></div>' +
                '<pre>' + data.lines.map(function (l) { return '<span class="bw-line">' + markup(l) + '</span>'; }).join('') + '</pre>';
            layer.appendChild(win);
            if (!animate) { return; }

            var side = spot.x + spot.w / 2 < width / 2 ? -1 : 1;
            var lines = win.querySelectorAll('.bw-line');
            var timeline = gsap.timeline({ scrollTrigger: { trigger: win, start: 'top 98%', end: 'clamp(top 30%)', scrub: 0.6 } });
            timeline.fromTo(win,
                { opacity: 0, x: side * 90, y: 60, rotationY: -side * 38, rotationX: 14, scale: 0.9, transformPerspective: 1100 },
                { opacity: 1, x: 0, y: 0, rotationY: -side * 7, rotationX: 0, scale: 1, duration: 1.2, ease: 'power2.out' });
            lines.forEach(function (line) {
                timeline.fromTo(line, { clipPath: 'inset(0 100% 0 0)' },
                    { clipPath: 'inset(0 0% 0 0)', duration: 0.45, ease: 'steps(' + Math.max(line.textContent.length, 1) + ')' });
            });
            timelines.push(timeline);
        });
        if (animate) { ScrollTrigger.refresh(); }
    }

    function start() {
        document.body.appendChild(layer);
        if (animate) { gsap.registerPlugin(ScrollTrigger); }
        var pending = 0;
        var later = function () { clearTimeout(pending); pending = setTimeout(build, 300); };
        window.addEventListener('resize', later);
        if ('ResizeObserver' in window) { new ResizeObserver(later).observe(document.body); }
        build();
    }

    if (document.readyState === 'complete') { start(); } else { window.addEventListener('load', start); }
})();
