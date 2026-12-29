// Intro: count to 100, then lift the curtain (once per visit).
(function () {
    "use strict";

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Intro: count to 100, then lift the curtain (once per visit) ---------- */
    var loader = document.getElementById('loader');
    if (loader) {
        var seen = false;
        try { seen = sessionStorage.getItem('intro') === '1'; sessionStorage.setItem('intro', '1'); } catch (e) { /* storage blocked */ }
        if (reduce || seen) {
            loader.remove();
        } else {
            var count = loader.querySelector('.loader-count');
            var bar = loader.querySelector('.loader-bar span');
            var start = null;
            var step = function (now) {
                if (start === null) { start = now; }
                var p = Math.min((now - start) / 1500, 1);
                var eased = 1 - Math.pow(1 - p, 2);
                count.textContent = Math.round(eased * 100);
                bar.style.transform = 'scaleX(' + eased + ')';
                if (p < 1) { requestAnimationFrame(step); return; }
                loader.classList.add('done');
                setTimeout(function () { loader.remove(); }, 1000);
            };
            requestAnimationFrame(step);
        }
    }
})();
