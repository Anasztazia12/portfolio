(function () {
    var splash = document.getElementById('introSplash');
    if (!splash) return;
    var root = document.documentElement;
    if (!root.classList.contains('intro-on')) {
        splash.remove();
        return;
    }
    var done = false;
    function leave() {
        if (done) return;
        done = true;
        root.style.overflow = '';
        splash.classList.add('is-leaving');
        setTimeout(function () {
            splash.remove();
            root.classList.remove('intro-on');
        }, 1500);
    }
    if (window.matchMedia('(pointer: fine)').matches) {
        splash.addEventListener('mousemove', function (e) {
            splash.style.setProperty('--mx', (e.clientX / window.innerWidth - 0.5).toFixed(3));
            splash.style.setProperty('--my', (e.clientY / window.innerHeight - 0.5).toFixed(3));
        });
    }
    root.style.overflow = 'hidden';
    splash.addEventListener('click', leave);
    window.addEventListener('wheel', leave, { once: true, passive: true });
    window.addEventListener('touchmove', leave, { once: true, passive: true });
    window.addEventListener('keydown', leave, { once: true });
    setTimeout(leave, 6000);
})();
