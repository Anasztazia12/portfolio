import { queries } from '../sql/portfolio-queries.js';

const box = document.getElementById('sql-demo');

if (box) {
    const tabs = box.querySelector('.sql-tabs');
    const editor = box.querySelector('#sql-editor');
    const runButton = box.querySelector('.sql-run');
    const status = box.querySelector('.sql-status');
    const output = box.querySelector('.sql-out');
    const START_LIMIT = 60000;
    const QUERY_LIMIT = 10000;
    let saved = {};
    let active = queries[0];
    let worker = null;
    let ready = false;
    let busy = false;

    function count(result) {
        return `${result.rows.length} ${result.rows.length === 1 ? 'row' : 'rows'}`;
    }

    function setStatus(text, kind) {
        status.textContent = text;
        status.dataset.kind = kind || '';
    }

    function show(result) {
        const table = document.createElement('table');
        const head = table.createTHead().insertRow();
        result.columns.forEach(column => {
            const th = document.createElement('th');
            th.scope = 'col';
            th.textContent = column.name;
            if (column.numeric) th.className = 'num';
            head.appendChild(th);
        });
        const body = table.createTBody();
        result.rows.forEach(row => {
            const tr = body.insertRow();
            row.forEach((value, index) => {
                const td = tr.insertCell();
                td.textContent = value === null ? 'NULL' : value;
                if (result.columns[index].numeric) td.className = 'num';
            });
        });
        output.replaceChildren(table);
        if (!result.rows.length) {
            const empty = document.createElement('p');
            empty.className = 'sql-empty';
            empty.textContent = 'No rows match this query.';
            output.appendChild(empty);
        }
    }

    function select(query) {
        if (busy) return;
        active = query;
        editor.value = query.sql;
        tabs.querySelectorAll('button').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.id === query.id));
        });
        if (saved[query.id]) {
            show(saved[query.id]);
            setStatus(`${count(saved[query.id])} · saved result. Press Run to execute it live.`);
        }
    }

    function stopWorker() {
        if (worker) worker.terminate();
        worker = null;
        ready = false;
    }

    function ask(sql) {
        return new Promise((resolve, reject) => {
            if (!worker) worker = new Worker(new URL('./sales-report-worker.js?seed=portfolio', import.meta.url), { type: 'module' });
            const current = worker;
            let timer;

            function finish(action, value) {
                clearTimeout(timer);
                current.onmessage = null;
                current.onerror = null;
                action(value);
            }

            function fail(message) {
                stopWorker();
                finish(reject, new Error(message));
            }

            function startClock() {
                clearTimeout(timer);
                timer = setTimeout(() => fail(ready
                    ? 'The query was stopped after 10 seconds.'
                    : 'The database took too long to load. Check your connection and try again.'), ready ? QUERY_LIMIT : START_LIMIT);
            }

            current.onmessage = ({ data }) => {
                if (data.type === 'ready') {
                    ready = true;
                    setStatus('Running the query…');
                    startClock();
                }
                if (data.type === 'failed') fail('The database could not start in this browser. The saved results still work.');
                if (data.type === 'result') finish(resolve, data.result);
                if (data.type === 'error') finish(reject, new Error(data.message));
            };
            current.onerror = event => {
                event.preventDefault();
                fail('The database could not start in this browser. The saved results still work.');
            };
            startClock();
            current.postMessage(sql);
        });
    }

    async function run() {
        const sql = editor.value.trim();
        if (busy) return;
        if (!sql) {
            setStatus('Write a query first, or pick one of the questions above.', 'error');
            return;
        }
        busy = true;
        runButton.disabled = true;
        box.setAttribute('aria-busy', 'true');
        setStatus(ready ? 'Running the query…' : 'Starting PostgreSQL in your browser. The first run downloads about 6 MB…');
        try {
            const started = ready ? performance.now() : 0;
            const result = await ask(sql);
            const time = started ? ` in ${Math.max(1, Math.round(performance.now() - started))} ms` : '';
            show(result);
            setStatus(`${count(result)} · ran live in PostgreSQL${time}.`, 'ok');
        } catch (error) {
            setStatus(error.message, 'error');
        } finally {
            busy = false;
            runButton.disabled = false;
            box.removeAttribute('aria-busy');
        }
    }

    queries.forEach(query => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.id = query.id;
        button.textContent = query.label;
        button.addEventListener('click', () => select(query));
        tabs.appendChild(button);
    });

    runButton.addEventListener('click', run);
    editor.addEventListener('keydown', event => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            run();
        }
    });

    fetch(new URL('../sql/portfolio-results.json', import.meta.url))
        .then(response => response.ok ? response.json() : {})
        .catch(() => ({}))
        .then(data => {
            saved = data;
            select(active);
        });

    editor.value = active.sql;
    box.hidden = false;
}
