(() => {
    const filterBar = document.querySelector('.filters');
    const cards = Array.from(document.querySelectorAll('#projects .project-card'));
    const note = document.querySelector('.filter-note');

    function applyFilter(key) {
        if (!filterBar) return;
        let shown = 0;
        cards.forEach(card => {
            const match = key === 'all' || (card.dataset.tags || '').split(' ').includes(key);
            card.hidden = !match;
            if (match) shown += 1;
        });
        filterBar.querySelectorAll('button').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.filter === key));
        });
        const label = filterBar.querySelector(`[data-filter="${key}"]`).textContent;
        note.textContent = key === 'all' ? '' : `${shown} of ${cards.length} case studies match “${label}”.`;
    }

    if (filterBar) {
        filterBar.addEventListener('click', event => {
            const button = event.target.closest('button[data-filter]');
            if (button) applyFilter(button.dataset.filter);
        });
    }

    const recruiter = document.getElementById('recruiter');
    const palette = document.getElementById('palette');

    function openDialog(dialog) {
        if (!dialog || dialog.open) return;
        document.querySelectorAll('dialog[open]').forEach(other => other.close());
        dialog.showModal();
    }

    document.querySelectorAll('[data-open="recruiter"]').forEach(button => {
        button.addEventListener('click', () => openDialog(recruiter));
    });

    document.querySelectorAll('dialog').forEach(dialog => {
        dialog.addEventListener('click', event => {
            if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
        });
    });

    if (!palette) return;

    const input = palette.querySelector('#pal-input');
    const list = palette.querySelector('#pal-list');

    function go(target) {
        palette.close();
        const element = document.querySelector(target);
        if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    const items = [];

    cards.forEach(card => {
        const title = card.querySelector('h3').textContent.trim();
        const category = card.querySelector('.project-category');
        const stack = card.querySelector('.stack');
        items.push({ group: 'Case study', label: title, hint: category ? category.textContent : '', keys: stack ? stack.textContent : '', run: () => { location.href = card.getAttribute('href'); } });
    });

    [
        ['Profile and skills', '#profile'],
        ['Case studies', '#projects'],
        ['Query my portfolio with SQL', '#sql-demo'],
        ['Selected projects', '.showcase'],
        ['How I work', '#how-i-work'],
        ['Experience', '#experience'],
        ['Education and certificates', '#education'],
        ['Contact form', '#contact']
    ].forEach(([label, target]) => items.push({ group: 'Section', label, hint: '', run: () => go(target) }));

    if (filterBar) {
        filterBar.querySelectorAll('button[data-filter]:not([data-filter="all"])').forEach(button => {
            items.push({
                group: 'Skill',
                label: button.textContent,
                hint: 'show matching case studies',
                run: () => { applyFilter(button.dataset.filter); go('#projects'); }
            });
        });
    }

    items.push(
        { group: 'Action', label: 'Recruiter view', hint: 'me in 60 seconds', run: () => openDialog(recruiter) },
        { group: 'Action', label: 'Download CV (PDF)', hint: '', run: () => { palette.close(); location.href = 'assets/pdf/CV_Anasztazia_Karalyos-Kecskes.pdf'; } },
        { group: 'Action', label: 'Bookshelf', hint: 'case studies as books', run: () => { location.href = 'bookshelf.html'; } },
        { group: 'Action', label: 'GitHub profile', hint: 'opens in a new tab', run: () => { palette.close(); window.open('https://github.com/Anasztazia12', '_blank', 'noopener'); } }
    );

    let visible = [];
    let current = 0;

    function render() {
        const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
        visible = items.filter(item => {
            const text = `${item.group} ${item.label} ${item.hint} ${item.keys || ''}`.toLowerCase();
            return words.every(word => text.includes(word));
        });
        current = Math.min(current, Math.max(visible.length - 1, 0));
        list.replaceChildren(...visible.map((item, index) => {
            const li = document.createElement('li');
            li.id = `pal-${index}`;
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', String(index === current));
            const group = document.createElement('span');
            group.className = 'pal-group';
            group.textContent = item.group;
            const label = document.createElement('span');
            label.className = 'pal-label';
            label.textContent = item.label;
            li.append(group, label);
            if (item.hint) {
                const hint = document.createElement('span');
                hint.className = 'pal-hint';
                hint.textContent = item.hint;
                li.appendChild(hint);
            }
            li.addEventListener('mousemove', () => { if (current !== index) { current = index; mark(); } });
            li.addEventListener('click', () => item.run());
            return li;
        }));
        if (!visible.length) {
            const li = document.createElement('li');
            li.className = 'pal-empty';
            li.textContent = 'Nothing found. Try “Django”, “SQL” or “contact”.';
            list.appendChild(li);
        }
        mark();
    }

    function mark() {
        list.querySelectorAll('[role="option"]').forEach((li, index) => {
            li.setAttribute('aria-selected', String(index === current));
            if (index === current) li.scrollIntoView({ block: 'nearest' });
        });
        if (visible.length) input.setAttribute('aria-activedescendant', `pal-${current}`);
        else input.removeAttribute('aria-activedescendant');
    }

    function openPalette() {
        input.value = '';
        current = 0;
        render();
        openDialog(palette);
        input.focus();
    }

    input.addEventListener('input', () => { current = 0; render(); });
    input.addEventListener('keydown', event => {
        if (event.key === 'ArrowDown' && visible.length) {
            event.preventDefault();
            current = (current + 1) % visible.length;
            mark();
        }
        if (event.key === 'ArrowUp' && visible.length) {
            event.preventDefault();
            current = (current - 1 + visible.length) % visible.length;
            mark();
        }
        if (event.key === 'Enter' && visible[current]) {
            event.preventDefault();
            visible[current].run();
        }
    });

    document.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            if (palette.open) palette.close();
            else openPalette();
        }
    });

    document.querySelectorAll('[data-open="palette"]').forEach(button => {
        button.addEventListener('click', openPalette);
    });
})();
