// Highlights the bottom tab for the section on screen (phones only show the bar).
(function () {
    "use strict";
    var links = Array.prototype.slice.call(document.querySelectorAll('.app-tabs a[href^="#"]'));
    if (!links.length) { return; }
    var update = function () {
        var current = links[0];
        links.forEach(function (link) {
            var target = document.querySelector(link.getAttribute('href'));
            if (target && target.getBoundingClientRect().top <= window.innerHeight * 0.4) { current = link; }
        });
        links.forEach(function (link) { link.classList.toggle('active', link === current); });
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
})();
