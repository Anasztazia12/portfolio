(() => {
    const box = document.getElementById('gh-feed');
    if (!box) return;

    const USER = 'Anasztazia12';
    const CACHE_KEY = 'gh-feed-v2';
    const CACHE_MS = 60 * 60 * 1000;
    const SHOW = 4;
    const LANG_COLOURS = { HTML: '#e34c26', CSS: '#663399', JavaScript: '#e8b500', Python: '#3572A5', 'C#': '#178600', TypeScript: '#3178c6', Shell: '#89e051' };
    const COVERS = ['milestone-4', 'milestone3', 'cv-project', 'mentorix-coaching', 'wedding', 'pt-client-manager', 'budgeting', 'fishing-logbook', 'Maths-Challenge'];
    const THIS_SITE = 'portfolio';
    const FALLBACK = {
        'milestone-4': ['The Old Ferryman', 'Food ordering for a pub: menu with allergens, collection times and card payment in test mode.'],
        milestone3: ['WorkCafe', 'Café finder for remote workers with a map, accounts and automated tests.'],
        'pt-client-manager': ['PT Client Manager', 'Client manager for personal trainers.'],
        'mentorix-coaching': ['Mentorix Coaching', 'Website for a coaching business.'],
        wedding: ['Wedding', 'Wedding website for phone, tablet and desktop.'],
        'cv-project': ['CV project', 'My first milestone project: a responsive CV website.'],
        budgeting: ['Budgeting App', 'Budgeting with debt tracking, forecasts and unit tests.'],
        'fishing-logbook': ['Fishing Logbook', 'Offline-first catch log with photos, synced to Supabase.'],
        'Maths-Challenge': ['Maths Challenge', 'Timed maths game for children, with progress tracking.']
    };
    const GH_MARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>';
    const REPO_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.71 1.71.75.75 0 0 1-1.06 1.06A2.49 2.49 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.71A2.49 2.49 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.09a.25.25 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"/></svg>';

    const colour = (lang) => LANG_COLOURS[lang] || '#8b95a7';
    const pretty = (name) => name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const ago = (iso) => {
        const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
        const sec = (new Date(iso) - Date.now()) / 1000;
        const steps = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
        for (const [unit, size] of steps) if (Math.abs(sec) >= size) return rtf.format(Math.round(sec / size), unit);
        return 'just now';
    };

    const render = ({ repos, total }) => {
        const own = repos.filter((r) => !r.fork && !r.archived);
        const list = own.filter((r) => r.name !== THIS_SITE).slice(0, SHOW);
        if (!list.length) return;

        const counts = {};
        own.forEach((r) => { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
        const langs = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        const langTotal = langs.reduce((n, [, c]) => n + c, 0) || 1;
        const top = langs.slice(0, 5);
        const rest = langs.slice(5).reduce((n, [, c]) => n + c, 0);
        if (rest) top.push(['Other', rest]);
        const pct = (c) => Math.round((c / langTotal) * 100);
        const bar = top.map(([l, c]) => `<span style="width:${(c / langTotal) * 100}%;background:${l === 'Other' ? '#c3c9d4' : colour(l)}" title="${esc(l)} ${pct(c)}%"></span>`).join('');
        const legend = top.map(([l, c]) => `<li><span class="gh-dot" style="background:${l === 'Other' ? '#c3c9d4' : colour(l)}"></span>${esc(l)} <em>${pct(c)}%</em></li>`).join('');

        const cards = list.map((r) => {
            const [title, fallback] = FALLBACK[r.name] || [pretty(r.name), ''];
            const desc = fallback || r.description;
            const c = r.language ? colour(r.language) : '#8b95a7';
            return `<li><a class="gh-repo" style="--lang:${c}" href="${esc(r.html_url)}" target="_blank" rel="noopener">
                <span class="gh-cover">${COVERS.includes(r.name) ? `<img src="assets/images/repos/${r.name}.webp" alt="" width="800" height="500" loading="lazy">` : REPO_ICON}</span>
                <span class="gh-body">
                <span class="gh-repo-top"><span class="gh-name">${esc(title)}</span><span class="gh-arrow" aria-hidden="true">↗</span></span>
                ${desc ? `<span class="gh-desc">${esc(desc)}</span>` : ''}
                <span class="gh-meta">${r.language ? `<span class="gh-chip"><span class="gh-dot"></span>${esc(r.language)}</span>` : ''}<span class="gh-time">Updated ${esc(ago(r.pushed_at))}</span></span>
                </span>
            </a></li>`;
        }).join('');

        box.innerHTML = `<div class="gh-panel">
            <div class="gh-top">
                <div class="gh-id">
                    <span class="gh-mark">${GH_MARK}</span>
                    <div>
                        <h3 class="gh-title">Latest on GitHub</h3>
                        <a class="gh-user" href="https://github.com/${USER}" target="_blank" rel="noopener">@${USER}</a>
                    </div>
                </div>
                <ul class="gh-stats">
                    <li><strong>${total}</strong><span>public repos</span></li>
                    <li><strong>${esc(ago(own[0].pushed_at).replace(/^in /, ''))}</strong><span>last push</span></li>
                    <li><strong>${esc(langs.length ? langs[0][0] : '-')}</strong><span>top language</span></li>
                </ul>
            </div>
            ${langs.length ? `<div class="gh-langs"><div class="gh-bar" role="img" aria-label="Languages across my repositories">${bar}</div><ul class="gh-legend">${legend}</ul></div>` : ''}
            <ul class="gh-list">${cards}</ul>
            <a class="gh-all" href="https://github.com/${USER}?tab=repositories" target="_blank" rel="noopener"><span class="gh-mark-sm">${GH_MARK}</span>See all repositories</a>
        </div>`;
        box.hidden = false;
    };

    try {
        const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
        if (cached && Date.now() - cached.at < CACHE_MS) { render(cached.data); return; }
    } catch (e) {}

    const get = (url) => fetch(url, { headers: { Accept: 'application/vnd.github+json' } }).then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
    });

    Promise.all([
        get(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=100`),
        get(`https://api.github.com/users/${USER}`)
    ]).then(([repos, user]) => {
        const data = {
            repos: repos.map((r) => ({ name: r.name, description: r.description, html_url: r.html_url, language: r.language, pushed_at: r.pushed_at, fork: r.fork, archived: r.archived })),
            total: user.public_repos
        };
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data })); } catch (e) {}
        render(data);
    }).catch(() => {});
})();
