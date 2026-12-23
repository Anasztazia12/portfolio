// Three.js betöltése CDN-ről (3D motor)
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// A doboz, amibe a 3D jelenet kerül
const stage = document.getElementById('orbit');

// A keringő projektek: név, típus, link, kép
const projects = [
    { name: 'Client Portal', type: 'Client workflow', url: 'case-studies/client-portal.html', img: 'assets/images/client-portal-responsive-devices-mockup.webp' },
    { name: 'Northline', type: 'AI automation', url: 'case-studies/northline-automation.html', img: 'assets/images/northline-tablet.webp' },
    { name: 'Pergola Calculator', type: '3D configurator', url: 'case-studies/pergola-calculator.html', img: 'assets/images/pergola-mockup2.webp' },
    { name: 'WorkCafe', type: 'Location web app', url: 'case-studies/workcafe.html', img: 'assets/images/workcafe-responsive-devices-mockup.webp' },
    { name: 'Budgeting App', type: 'Personal finance', url: 'case-studies/budgeting-app.html', img: 'assets/images/budgeting-app.webp' },
    { name: 'Anne Hair Studio', type: 'Booking website', url: 'case-studies/anne-hair-studio.html', img: 'assets/images/hair-responsive-devices-mockup.webp' },
];

// Megnézi, tud-e a böngésző 3D-t (WebGL)
function webglAvailable() {
    try {
        const c = document.createElement('canvas');
        return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) {
        return false;
    }
}

// Hold felülete kódból rajzolva: alapszín, sötét foltok, apró szemcsék, kráterek
function moonTextures() {
    const w = 1024;
    const h = 512;
    const color = document.createElement('canvas');
    color.width = w;
    color.height = h;
    const ctx = color.getContext('2d');
    ctx.fillStyle = '#d9d3c4';
    ctx.fillRect(0, 0, w, h);

    // Nagy, elmosott sötét foltok (holdtengerek)
    ctx.filter = 'blur(28px)';
    for (let i = 0; i < 14; i++) {
        ctx.fillStyle = 'rgba(120, 116, 108, 0.45)';
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, h * 0.2 + Math.random() * h * 0.6, 40 + Math.random() * 120, 30 + Math.random() * 70, Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.filter = 'none';

    // Apró szemcsék a felületen
    for (let i = 0; i < 9000; i++) {
        const v = 150 + Math.random() * 90;
        ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 8) + ',0.18)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }

    // Kráterek: sötét közép, világos perem
    for (let i = 0; i < 420; i++) {
        const r = Math.pow(Math.random(), 3) * 26 + 1.5;
        const x = Math.random() * w;
        const y = Math.random() * h;
        const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
        g.addColorStop(0, 'rgba(95, 90, 82, 0.55)');
        g.addColorStop(0.75, 'rgba(140, 134, 124, 0.25)');
        g.addColorStop(0.92, 'rgba(250, 246, 236, 0.55)');
        g.addColorStop(1, 'rgba(250, 246, 236, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    const map = new THREE.CanvasTexture(color);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    return { map, bump: new THREE.CanvasTexture(color) };
}

// Lekerekített sarkú maszk a projektkártyákhoz
function roundedMask() {
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 220;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(0, 0, c.width, c.height, 22);
    ctx.fill();
    return new THREE.CanvasTexture(c);
}

// Kékes fényudvar a hold körül
function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
    g.addColorStop(0, 'rgba(190, 220, 255, 0.55)');
    g.addColorStop(0.45, 'rgba(120, 170, 235, 0.18)');
    g.addColorStop(1, 'rgba(120, 170, 235, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
}

// A 3D jelenet felépítése és futtatása
function start() {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Rajzoló: átlátszó háttérrel, élsimítással
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    stage.prepend(renderer.domElement);

    // Jelenet és kamera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
    let camDistance = 13;
    camera.position.set(0, 0.6, camDistance);

    // Fények: halvány szórt fény + oldalról érkező „napfény” (ettől árnyékos a hold)
    scene.add(new THREE.AmbientLight(0x9fb8d8, 0.25));
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.6);
    sun.position.set(-6, 2, 4);
    scene.add(sun);

    // Csoport: a hold és a pályák együtt forognak
    const system = new THREE.Group();
    system.rotation.x = 0.28;
    scene.add(system);

    // A hold gömbje a rajzolt felülettel
    const tex = moonTextures();
    const moon = new THREE.Mesh(
        new THREE.SphereGeometry(1.55, 96, 96),
        new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bump, bumpScale: 0.9, roughness: 1, metalness: 0 })
    );
    system.add(moon);

    // Fényudvar a hold mögött
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(6.4, 6.4, 1);
    system.add(glow);

    // Csillagos háttér: 1400 pont egy nagy gömb felületén
    const starGeo = new THREE.BufferGeometry();
    const starCount = 1400;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
        const r = 30 + Math.random() * 40;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
        starPos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
        starPos[i * 3 + 2] = r * Math.cos(ph);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfeaff, size: 0.14, sizeAttenuation: true, transparent: true, opacity: 0.85 }));
    scene.add(stars);

    // Képbetöltő és a pályavonalak csoportja
    const mask = roundedMask();
    const loader = new THREE.TextureLoader();
    const orbitLines = new THREE.Group();
    system.add(orbitLines);

    // Minden projekthez: pálya, kártya (fehér keret + kép) és HTML címke
    const items = projects.map(function (p, i) {
        const radius = 2.55 + (i % 3) * 0.45;
        const tilt = new THREE.Euler((i % 2 ? 1 : -1) * (0.12 + i * 0.05), 0, (i % 3 - 1) * 0.18);

        // Vékony pályavonal
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(radius, 0.006, 6, 180),
            new THREE.MeshBasicMaterial({ color: 0x9cc3ee, transparent: true, opacity: 0.22 })
        );
        ring.rotation.set(Math.PI / 2 + tilt.x, 0, tilt.z);
        orbitLines.add(ring);

        // A projekt képe a kártyán
        const map = loader.load(p.img);
        map.colorSpace = THREE.SRGBColorSpace;
        const card = new THREE.Group();
        const frame = new THREE.Mesh(
            new THREE.PlaneGeometry(1.56, 1.08),
            new THREE.MeshBasicMaterial({ color: 0xf4f8fc, alphaMap: mask, transparent: true })
        );
        const photo = new THREE.Mesh(
            new THREE.PlaneGeometry(1.46, 0.98),
            new THREE.MeshBasicMaterial({ map: map, alphaMap: mask, transparent: true })
        );
        photo.position.z = 0.01;
        card.add(frame, photo);
        card.userData.index = i;
        system.add(card);

        // Projektnév HTML linkként, a kártya alatt
        const label = document.createElement('a');
        label.className = 'orbit-label';
        label.href = p.url;
        label.innerHTML = '<strong>' + p.name + '</strong><span>' + p.type + '</span>';
        stage.appendChild(label);

        return { card, photo, frame, label, radius, tilt, phase: (i / projects.length) * Math.PI * 2, scale: 1 };
    });

    // Melyik kártya van az egér alatt
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(9, 9);
    let hovered = -1;
    let labelHover = -1;
    // A címkék fölé vitt egér is kiválasztja a projektet
    items.forEach(function (it, i) {
        it.label.addEventListener('pointerenter', function () { labelHover = i; });
        it.label.addEventListener('pointerleave', function () { labelHover = -1; });
        it.label.addEventListener('focus', function () { labelHover = i; });
        it.label.addEventListener('blur', function () { labelHover = -1; });
    });

    // Húzással forgatás, lendülettel
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let spinY = 0;
    let spinX = 0;
    let velY = 0;
    let moved = 0;
    const look = { x: 0, y: 0 };

    // Húzás kezdete
    stage.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.orbit-label')) return;
        dragging = true;
        moved = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        stage.setPointerCapture(e.pointerId);
    });

    // Egér helye: kamera követés, hover és húzás
    stage.addEventListener('pointermove', function (e) {
        const r = stage.getBoundingClientRect();
        pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
        pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
        look.x = pointer.x;
        look.y = pointer.y;
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        moved += Math.abs(dx) + Math.abs(dy);
        velY = dx * 0.005;
        spinY += velY;
        spinX = Math.max(-0.5, Math.min(0.5, spinX + dy * 0.003));
        lastX = e.clientX;
        lastY = e.clientY;
    });

    // Elengedés: ha nem húzott, csak kattintott egy kártyára, megnyitja
    stage.addEventListener('pointerup', function (e) {
        dragging = false;
        if (moved < 6 && hovered >= 0) window.location.href = projects[hovered].url;
    });

    // Az egér elhagyta a dobozt
    stage.addEventListener('pointerleave', function () {
        pointer.set(9, 9);
        look.x = 0;
        look.y = 0;
    });

    // Méret igazítása a dobozhoz (telefonon szélesebb látószög)
    function resize() {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.fov = 36;
        camDistance = w < 420 ? 10.5 : 13.5;
        camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(stage);
    resize();

    // Időzítés és segédváltozók az animációhoz
    const clock = new THREE.Clock();
    let t = 0;
    let speed = 1;
    const v = new THREE.Vector3();
    const camTarget = new THREE.Vector3();
    stage.classList.add('has-3d');

    // Minden képkockánál lefut: mozgatás és rajzolás
    function frame() {
        const dt = Math.min(clock.getDelta(), 0.05);
        const active = labelHover >= 0 ? labelHover : hovered;
        // Hover vagy húzás közben a keringés lelassul és megáll
        speed += ((active >= 0 || dragging ? 0 : 1) - speed) * 0.08;
        t += dt * speed * (calm ? 0.15 : 0.22);

        // Elengedés után a forgás fokozatosan lassul
        if (!dragging) {
            velY *= 0.94;
            spinY += velY;
        }
        system.rotation.y = spinY;
        system.rotation.x = 0.28 + spinX;
        moon.rotation.y += dt * 0.05;
        stars.rotation.y += dt * 0.004;

        // A kamera finoman követi az egeret
        camTarget.set(look.x * 0.8, 0.6 + look.y * 0.5, camDistance);
        camera.position.lerp(camTarget, 0.05);
        camera.lookAt(0, 0, 0);

        const rect = stage.getBoundingClientRect();
        items.forEach(function (it, i) {
            // Kártya helye a saját döntött pályáján
            const a = t + it.phase;
            v.set(Math.cos(a) * it.radius, 0, Math.sin(a) * it.radius).applyEuler(it.tilt);
            it.card.position.copy(v);
            // A kártya mindig a néző felé fordul
            it.card.quaternion.copy(camera.quaternion);
            const parentQ = system.quaternion.clone().invert();
            it.card.quaternion.premultiply(parentQ);

            // Kiválasztott kártya nagyobb, a többi kisebb és halványabb
            const target = i === active ? 1.75 : active >= 0 ? 0.85 : 1;
            it.scale += (target - it.scale) * 0.12;
            it.card.scale.setScalar(it.scale);
            it.photo.material.opacity = active >= 0 && i !== active ? 0.55 : 1;
            it.frame.material.opacity = it.photo.material.opacity;

            // A címke a kártya alá kerül a képernyőn
            const world = it.card.getWorldPosition(new THREE.Vector3());
            const screen = world.clone().project(camera);
            const x = (screen.x * 0.5 + 0.5) * rect.width;
            const y = (-screen.y * 0.5 + 0.5) * rect.height;
            const behind = world.z < 0 && i !== active;
            it.label.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y + 44 * it.scale).toFixed(1) + 'px) translate(-50%, 0)';
            it.label.classList.toggle('is-back', behind);
            it.label.classList.toggle('is-active', i === active);
            it.card.renderOrder = Math.round(world.z * 10) + 100;
        });

        // Hover keresése és a kurzor alakja
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(items.map(function (it) { return it.card; }), true);
        hovered = hits.length ? hits[0].object.parent.userData.index : -1;
        stage.style.cursor = dragging ? 'grabbing' : hovered >= 0 ? 'pointer' : 'grab';

        renderer.render(scene, camera);
        requestAnimationFrame(frame);
    }
    frame();
}

// Csak akkor indul, ha van 3D támogatás; különben marad a lapos térkép
if (stage && webglAvailable()) {
    try {
        start();
    } catch (e) {
        stage.classList.remove('has-3d');
    }
}
