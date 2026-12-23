// Image sliders: arrows switch between the screenshots of a project
document.querySelectorAll('.slider').forEach(function (slider) {
    const images = slider.querySelectorAll('img');
    let current = 0;

    function show(index) {
        images[current].classList.remove('show');
        current = (index + images.length) % images.length;
        images[current].classList.add('show');
        slider.style.setProperty('--slide-bg', 'url("' + images[current].src + '")');
    }

    slider.style.setProperty('--slide-bg', 'url("' + images[current].src + '")');

    slider.querySelector('.prev').addEventListener('click', function () { show(current - 1); });
    slider.querySelector('.next').addEventListener('click', function () { show(current + 1); });
});


// Sidebar menu shows which section is on screen
const menuLinks = document.querySelectorAll('.menu a[href^="#"]');
if (menuLinks.length && 'IntersectionObserver' in window) {
    const byId = {};
    menuLinks.forEach(function (link) { byId[link.getAttribute('href').slice(1)] = link; });
    const spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            menuLinks.forEach(function (link) { link.classList.remove('is-active'); });
            const link = byId[entry.target.id];
            if (link) link.classList.add('is-active');
        });
    }, { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(byId).forEach(function (id) {
        const section = document.getElementById(id);
        if (section) spy.observe(section);
    });
}

// Cards and entries ease in as they scroll into view (skipped when the visitor prefers less motion)
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealItems = document.querySelectorAll('.project-card, .steps li, .entry, .other li, .facts li, .fix');
if (!calm && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('has-reveal');
    const reveal = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-in');
            reveal.unobserve(entry.target);
        });
    }, { rootMargin: '0px 0px -30% 0px' });
    revealItems.forEach(function (item) {
        if (item.closest('details')) return; // inside a closed dropdown it would never scroll into view
        item.classList.add('reveal');
        reveal.observe(item);
    });
}

// Témaeffektek (csak ha nincs kikapcsolva az animáció)
if (document.body.classList.contains('night') && !calm) {
    // Egeret követő fény
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    document.body.appendChild(glow);

    window.addEventListener('pointermove', function (e) {
        glow.style.setProperty('--gx', e.clientX + 'px');
        glow.style.setProperty('--gy', e.clientY + 'px');
    }, { passive: true });

    // Kártyákon belül követő fényfolt és projektkártyák 3D dőlése
    document.querySelectorAll('.project-card, .content > .block, .quote, .facts li, .fix, .next-case').forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--x', (e.clientX - r.left) + 'px');
            card.style.setProperty('--y', (e.clientY - r.top) + 'px');
            if (card.classList.contains('project-card')) {
                card.style.setProperty('--ry', (((e.clientX - r.left) / r.width) - 0.5) * 8 + 'deg');
                card.style.setProperty('--rx', (0.5 - ((e.clientY - r.top) / r.height)) * 8 + 'deg');
            }
        });
    });

    // Kattintásra szétpattanó csillagok színei
    const sparkleColors = ['#1f5fae', '#7fb08e', '#ffffff'];

    // Csillagok létrehozása egy pontból, véletlen irányba
    function burst(x, y, count) {
        for (let i = 0; i < count; i++) {
            const s = document.createElement('span');
            const angle = Math.random() * Math.PI * 2;
            const dist = 24 + Math.random() * 46;
            s.className = 'sparkle';
            s.style.left = x + 'px';
            s.style.top = y + 'px';
            s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
            s.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
            s.style.setProperty('--s', (8 + Math.random() * 10) + 'px');
            s.style.setProperty('--c', sparkleColors[Math.floor(Math.random() * sparkleColors.length)]);
            document.body.appendChild(s);
            s.addEventListener('animationend', function () { s.remove(); });
        }
    }

    // Gombok fölé víve csillagok
    document.querySelectorAll('.btn, .cv-button').forEach(function (el) {
        el.addEventListener('pointerenter', function () {
            const r = el.getBoundingClientRect();
            burst(r.left + r.width / 2, r.top + r.height / 2, 7);
        });
    });

    // Linkre vagy gombra kattintáskor csillagok
    document.addEventListener('click', function (e) {
        if (e.target.closest('a, button')) burst(e.clientX, e.clientY, 10);
    });
}

// Csillagtérkép: a mai valódi holdfázis kiszámítása és kirajzolása
const moonShade = document.getElementById('moonShade');
if (moonShade) {
    const synodic = 29.530588853;
    const knownNew = Date.UTC(2000, 0, 6, 18, 14);
    const age = ((Date.now() - knownNew) / 86400000 % synodic + synodic) % synodic;
    const phase = age / synodic;
    const r = 78;
    const cx = 250;
    const top = cx - r;
    const bottom = cx + r;
    const k = Math.cos(phase * 2 * Math.PI);
    const rx = Math.abs(k) * r;
    let d;
    if (phase < 0.5) {
        d = 'M' + cx + ' ' + top + ' A' + r + ' ' + r + ' 0 0 0 ' + cx + ' ' + bottom +
            ' A' + rx + ' ' + r + ' 0 0 ' + (k > 0 ? 0 : 1) + ' ' + cx + ' ' + top + ' Z';
    } else {
        d = 'M' + cx + ' ' + top + ' A' + r + ' ' + r + ' 0 0 1 ' + cx + ' ' + bottom +
            ' A' + rx + ' ' + r + ' 0 0 ' + (k > 0 ? 1 : 0) + ' ' + cx + ' ' + top + ' Z';
    }
    moonShade.setAttribute('d', d);

    // Holdfázis neve és a szöveg a térkép alatt
    const names = ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'];
    const moonName = names[Math.floor(phase * 8 + 0.5) % 8];
    const note = document.getElementById('skyNote');
    const idle = 'tonight’s moon: ' + moonName + ' · hover a star';
    note.textContent = idle;

    // Csillag fölé víve a szöveg mutatja, melyik projektet nézed
    document.querySelectorAll('.chart .star').forEach(function (star) {
        const name = star.querySelector('.name').textContent;
        const show = function () { note.textContent = 'looking at: ' + name + ' → click to read'; };
        const hide = function () { note.textContent = idle; };
        star.addEventListener('pointerenter', show);
        star.addEventListener('focus', show);
        star.addEventListener('pointerleave', hide);
        star.addEventListener('blur', hide);
    });
}

// Csillagtérkép: egérre enyhén megdől (3D hatás)
const skyChart = document.querySelector('.sky-chart');
if (skyChart && !calm && window.matchMedia('(hover: hover)').matches) {
    const intro = document.querySelector('.intro');
    intro.addEventListener('pointermove', function (e) {
        const r = skyChart.getBoundingClientRect();
        const px = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
        const py = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
        skyChart.style.setProperty('--px', px.toFixed(3));
        skyChart.style.setProperty('--py', py.toFixed(3));
    });
    intro.addEventListener('pointerleave', function () {
        skyChart.style.setProperty('--px', 0);
        skyChart.style.setProperty('--py', 0);
    });
}
// Skill címkék: véletlenszerű „rendetlen” kiinduló helyzet, és mindegyiknek kicsit más indulás és tempó, hogy természetesen, ne gépiesen rendeződjenek
// Skill címkék: véletlenszerű „rendetlen” kiinduló helyzet, és egymás utáni késleltetés a beugráshoz
document.querySelectorAll('.skill-group').forEach(function (group) {
    group.querySelectorAll('.chips li').forEach(function (chip, i) {
        chip.style.setProperty('--sx', (Math.random() * 360 - 180).toFixed(0) + 'px');
        chip.style.setProperty('--sy', (Math.random() * 200 - 70).toFixed(0) + 'px');
        chip.style.setProperty('--sr', (Math.random() * 50 - 25).toFixed(0) + 'deg');
        chip.style.setProperty('--d', (0.1 + Math.random() * 0.5).toFixed(2) + 's');
        chip.style.setProperty('--t', (1.4 + Math.random() * 0.8).toFixed(2) + 's');
    });
});

// Skill csoportok: mindegyik akkor rendeződik, amikor már kb. félig látszik a képernyőn
const skillGroups = document.querySelectorAll('.skill-group');
if (!calm && 'IntersectionObserver' in window && skillGroups.length) {
    const skillWatch = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-in');
            skillWatch.unobserve(entry.target);
        });
    }, { threshold: 0.45 });
    skillGroups.forEach(function (group) {
        group.classList.add('reveal');
        skillWatch.observe(group);
    });
}

// Számok sáv: a számok nulláról felpörögnek, amikor a sáv látszik
const statNumbers = document.querySelectorAll('.intro-stats strong');
statNumbers.forEach(function (el) {
    const match = el.textContent.match(/^(Level |)(\d+)(\+?)$/);
    if (!match || calm) return;
    const before = match[1];
    const target = Number(match[2]);
    const after = match[3];
    el.textContent = before + '0' + after;

    function run() {
        const duration = 1800;
        const start = performance.now();
        function step(now) {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = before + Math.round(target * eased) + after;
            if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    if ('IntersectionObserver' in window) {
        const statWatch = new IntersectionObserver(function (entries) {
            if (!entries[0].isIntersecting) return;
            statWatch.disconnect();
            setTimeout(run, 400);
        }, { threshold: 0.6 });
        statWatch.observe(el);
    } else {
        run();
    }
});

const caseLink = document.querySelector('.menu a[href$="#projects"]');
if (caseLink) {
    const folder = caseLink.getAttribute('href').startsWith('../') ? '' : 'case-studies/';
    const caseStudies = [
        ['Anne Hair Studio', 'anne-hair-studio'],
        ['Budgeting App', 'budgeting-app'],
        ['Client Portal', 'client-portal'],
        ['Maths Challenge', 'maths-challenge'],
        ['Northline Gas & Heating', 'northline-automation'],
        ['Pergola Calculator', 'pergola-calculator'],
        ['Sales report with SQL', 'sales-report'],
        ['The Old Ferryman', 'old-ferryman'],
        ['WorkCafe', 'workcafe']
    ];
    const submenu = document.createElement('div');
    submenu.className = 'submenu';
    submenu.id = 'case-submenu';
    const list = document.createElement('ul');
    const addLink = function (text, href, isCurrent) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = href;
        link.textContent = text;
        if (isCurrent) link.setAttribute('aria-current', 'page');
        item.append(link);
        list.append(item);
    };
    addLink('All case studies', caseLink.getAttribute('href'), false);
    caseStudies.forEach(function (study) {
        const current = new RegExp('/case-studies/' + study[1] + '(\\.html)?$').test(location.pathname);
        addLink(study[0], folder + study[1] + '.html', current);
    });
    submenu.append(list);
    caseLink.after(submenu);
    caseLink.classList.add('has-submenu');
    caseLink.setAttribute('role', 'button');
    caseLink.setAttribute('aria-controls', submenu.id);
    caseLink.setAttribute('aria-expanded', 'false');

    const toggleCases = function () {
        const open = caseLink.getAttribute('aria-expanded') !== 'true';
        caseLink.setAttribute('aria-expanded', String(open));
        submenu.classList.toggle('is-open', open);
    };
    caseLink.addEventListener('click', function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        toggleCases();
    });
    caseLink.addEventListener('keydown', function (event) {
        if (event.key !== ' ') return;
        event.preventDefault();
        toggleCases();
    });
}

// Telefonon hamburger menü: a menü, a kapcsolat és a CV gomb egy lenyíló panelbe kerül
const sideBar = document.querySelector('.sidebar');
if (sideBar) {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'menu-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
    toggle.innerHTML = '<span></span><span></span><span></span>';
    sideBar.appendChild(toggle);

    function setMenu(open) {
        sideBar.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }

    toggle.addEventListener('click', function () {
        setMenu(!sideBar.classList.contains('is-open'));
    });

    sideBar.querySelectorAll('.menu a:not(.has-submenu)').forEach(function (link) {
        link.addEventListener('click', function () { setMenu(false); });
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') setMenu(false);
    });
}

// „Vissza a tetejére” gomb: lejjebb görgetve megjelenik, a körülötte lévő kék gyűrű mutatja, mennyit görgettél
const topButton = document.createElement('button');
topButton.type = 'button';
topButton.className = 'to-top';
topButton.setAttribute('aria-label', 'Back to top');
topButton.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="to-top-track" cx="24" cy="24" r="21"/><circle class="to-top-ring" cx="24" cy="24" r="21"/><path d="M24 31V17M17 23l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
document.body.appendChild(topButton);

const topRing = topButton.querySelector('.to-top-ring');
const ringLength = 2 * Math.PI * 21;
topRing.style.strokeDasharray = ringLength;

function updateTopButton() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;
    topRing.style.strokeDashoffset = ringLength * (1 - progress);
    topButton.classList.toggle('is-visible', window.scrollY > 600);
}

window.addEventListener('scroll', updateTopButton, { passive: true });
updateTopButton();

topButton.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
});

// „Other projects” accordion slider: egérrel a fölé vitt panel nyílik ki, érintésre/kattintásra a kiválasztott
document.querySelectorAll('.accordion').forEach(function (acc) {
    const panels = acc.querySelectorAll(':scope > li');
    function activate(panel) {
        panels.forEach(function (p) {
            const active = p === panel;
            p.classList.toggle('is-active', active);
            const video = p.querySelector(':scope > video');
            if (video) {
                video.controls = active;
                if (!active) video.pause();
            }
        });
    }
    panels.forEach(function (panel, i) {
        const title = panel.querySelector('h4');
        const label = document.createElement('span');
        label.className = 'acc-label';
        label.setAttribute('aria-hidden', 'true');
        label.innerHTML = '<b>' + String(i + 1).padStart(2, '0') + '</b>' + (title ? title.textContent : '');
        panel.appendChild(label);
        panel.tabIndex = 0;
        panel.addEventListener('mouseenter', function () { activate(panel); });
        panel.addEventListener('focus', function () { activate(panel); });
        panel.addEventListener('click', function () { activate(panel); });
    });
    activate(panels[0]);
});

// Kapcsolatfelvételi űrlap: ellenőrzés gépelés közben, küldés oldalfrissítés nélkül
const contactForm = document.getElementById('contactForm');
if (contactForm) {
    const fields = {
        name: document.getElementById('cf-name'),
        email: document.getElementById('cf-email'),
        phone: document.getElementById('cf-phone'),
        message: document.getElementById('cf-message')
    };
    const counter = document.getElementById('cf-count');
    const status = document.getElementById('cf-status');
    const submitBtn = document.getElementById('cf-submit');

    // Szabályok mezőnként: üres szöveg = rendben, egyébként a hibaüzenet
    const rules = {
        name: function (v) {
            if (!v) return 'Please enter your name.';
            if (v.length < 2) return 'Your name looks too short.';
            if (!/^[\p{L}][\p{L}\s'.-]*$/u.test(v)) return 'Please use letters only.';
            return '';
        },
        email: function (v) {
            if (!v) return 'Please enter your email address.';
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Please enter a valid email address, for example name@example.com.';
            return '';
        },
        phone: function (v) {
            if (!v) return '';
            const digits = v.replace(/\D/g, '');
            if (!/^\+?[\d\s()-]+$/.test(v) || digits.length < 7 || digits.length > 15) return 'Please enter a valid phone number, or leave it empty.';
            return '';
        },
        message: function (v) {
            if (!v) return 'Please write a message.';
            if (v.length < 10) return 'Please write a little more (at least 10 characters).';
            return '';
        }
    };

    function check(key) {
        const input = fields[key];
        const error = rules[key](input.value.trim());
        document.getElementById('cf-' + key + '-error').textContent = error;
        input.setAttribute('aria-invalid', error ? 'true' : 'false');
        input.classList.toggle('is-valid', !error && input.value.trim() !== '');
        return !error;
    }

    // A telefonszámba csak számjegy, szóköz, +, kötőjel és zárójel írható
    fields.phone.addEventListener('input', function () {
        const clean = fields.phone.value.replace(/[^\d\s+()-]/g, '');
        if (clean !== fields.phone.value) fields.phone.value = clean;
    });

    // Karakterszámláló az üzenethez
    fields.message.addEventListener('input', function () {
        counter.textContent = fields.message.value.length + ' / 2000';
    });

    // Elhagyáskor ellenőriz; ha már volt hiba, gépelés közben is
    Object.keys(fields).forEach(function (key) {
        fields[key].addEventListener('blur', function () { check(key); });
        fields[key].addEventListener('input', function () {
            if (fields[key].getAttribute('aria-invalid') === 'true') check(key);
        });
    });

    contactForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const results = Object.keys(fields).map(check);
        if (results.includes(false)) {
            const firstBad = Object.keys(fields).find(function (k) { return fields[k].getAttribute('aria-invalid') === 'true'; });
            fields[firstBad].focus();
            status.textContent = '';
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
        status.className = 'cf-status';
        status.textContent = '';

        fetch(contactForm.action, {
            method: 'POST',
            headers: { 'Accept': 'application/json' },
            body: new FormData(contactForm)
        })
            .then(function (res) { return res.json(); })
            .then(function (data) {
                if (!data.success) throw new Error(data.message || 'send failed');
                // Sikeres küldés után a köszönő oldalra visz; a keresztnevet átadja a megszólításhoz
                try { sessionStorage.setItem('contactName', fields.name.value.trim().split(/\s+/)[0]); } catch (e) { }
                window.location.href = 'thank-you.html';
                contactForm.reset();
                counter.textContent = '0 / 2000';
                Object.keys(fields).forEach(function (k) { fields[k].classList.remove('is-valid'); });
                status.className = 'cf-status is-ok';
                status.textContent = 'Thank you! Your message has been sent. I will get back to you soon.';
            })
            .catch(function () {
                status.className = 'cf-status is-error';
                status.textContent = 'Sorry, the message could not be sent. Please check your connection and try again, or email me at kecskes.anasztazia@gmail.com.';
            })
            .finally(function () {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Send message';
            });
    });
}

document.querySelectorAll('.accordion video').forEach(function (video) {
    const panel = video.closest('li');
    video.addEventListener('play', function () { panel.classList.add('is-playing'); });
    video.addEventListener('pause', function () { panel.classList.remove('is-playing'); });
    video.addEventListener('ended', function () { panel.classList.remove('is-playing'); });
});

const skillToggle = document.getElementById('skill-toggle');
if (skillToggle) {
    const skillGrid = document.querySelector('.skill-groups');
    const skillLabel = skillToggle.querySelector('span');
    skillGrid.classList.add('is-short');
    skillToggle.hidden = false;
    skillToggle.addEventListener('click', function () {
        const short = skillGrid.classList.toggle('is-short');
        skillToggle.setAttribute('aria-expanded', String(!short));
        skillLabel.textContent = short ? 'Show all skills' : 'Show fewer';
    });
}
