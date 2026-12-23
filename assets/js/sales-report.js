import { questions } from '../sql/questions.js';

const START_LIMIT = 90000;
const QUERY_LIMIT = 10000;
const MAX_ROWS = 200;
const MONEY = ['revenue', 'average', 'price', 'total', 'spent'];
const KEYWORDS = /('(?:[^']|'')*')|\b(SELECT|FROM|JOIN|LEFT|RIGHT|INNER|FULL|OUTER|ON|GROUP|ORDER|BY|HAVING|WHERE|LIMIT|WITH|AS|CASE|WHEN|THEN|ELSE|END|AND|OR|NOT|IN|IS|NULL|OVER|PARTITION|DESC|ASC|UNION|ALL|DISTINCT|INTERVAL)\b|\b(SUM|COUNT|AVG|MIN|MAX|ROUND|RANK|ROW_NUMBER|DENSE_RANK|LAG|LEAD|LOWER|UPPER|TRIM|STRING_AGG|EXTRACT|COALESCE|to_char|date_trunc)(?=\s*\()/gi;

const root = document.getElementById('sales-report');
const el = name => root.querySelector(`[data-${name}]`);
const tabs = el('tabs');
const panel = el('panel');
const title = el('title');
const uses = el('uses');
const takeaway = el('takeaway');
const chart = el('chart');
const tableBox = el('table');
const tableToggle = el('table-toggle');
const editor = el('editor');
const highlight = el('highlight');
const runButton = el('run');
const resetButton = el('reset');
const status = el('status');
const tooltip = el('tooltip');

const drafts = new Map();
const results = new Map();
let saved = {};
let active = questions[0];
let worker = null;
let ready = false;
let busy = false;

function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
}

function format(value, column) {
    if (value === null) return 'NULL';
    if (!column.numeric) return value;
    const number = Number(value);
    if (!Number.isFinite(number)) return String(value);
    if (MONEY.includes(column.name)) {
        const digits = column.name === 'revenue' ? 0 : 2;
        return number.toLocaleString('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: digits, maximumFractionDigits: digits });
    }
    return number.toLocaleString('en-GB', { maximumFractionDigits: 2 });
}

function heading(name) {
    const text = name.replaceAll('_', ' ');
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function buildTable({ columns, rows }) {
    const table = node('table', 'sr-table');
    const headRow = table.createTHead().insertRow();
    columns.forEach(column => {
        const cell = node('th', column.numeric ? 'is-number' : '', heading(column.name));
        cell.scope = 'col';
        headRow.append(cell);
    });
    const body = table.createTBody();
    rows.slice(0, MAX_ROWS).forEach(row => {
        const line = body.insertRow();
        row.forEach((value, index) => line.append(node('td', columns[index].numeric ? 'is-number' : '', format(value, columns[index]))));
    });
    return table;
}

function describe(columns, row) {
    return columns.map((column, index) => `${heading(column.name)}: ${format(row[index], column)}`).join('\n');
}

function barList(items, max = Math.max(...items.map(item => item.value))) {
    const list = node('ul', 'sr-bars');
    items.forEach(item => {
        const line = node('li', 'sr-bar');
        line.dataset.tip = item.tip;
        const track = node('span', 'sr-track');
        const fill = node('span', 'sr-fill');
        fill.style.width = `${max > 0 ? item.value / max * 100 : 0}%`;
        track.append(fill);
        line.append(node('span', 'sr-name', item.name), track, node('span', 'sr-value', item.text));
        list.append(line);
    });
    return list;
}

function usable(rows, index) {
    return rows.length > 0 && rows.length <= 24 && rows.every(row => row[index] !== null && Number(row[index]) >= 0);
}

const charts = {
    bars({ columns, rows }) {
        const measure = columns.findLastIndex(column => column.numeric);
        if (columns.length < 2 || columns[0].numeric || measure < 1 || !usable(rows, measure)) return null;
        const box = node('div');
        box.append(node('p', 'sr-measure', heading(columns[measure].name)));
        box.append(barList(rows.map(row => ({
            name: format(row[0], columns[0]),
            value: Number(row[measure]),
            text: format(row[measure], columns[measure]),
            tip: describe(columns, row)
        }))));
        return box;
    },

    groups({ columns, rows }) {
        const at = name => columns.findIndex(column => column.name === name);
        const [category, dish, sold] = [at('category'), at('dish'), at('sold')];
        if (category < 0 || dish < 0 || sold < 0 || !usable(rows, sold)) return null;
        const box = node('div', 'sr-groups');
        const max = Math.max(...rows.map(row => Number(row[sold])));
        new Set(rows.map(row => row[category])).forEach(name => {
            const group = node('section', 'sr-group');
            const list = barList(rows.filter(row => row[category] === name).map(row => ({
                name: row[dish],
                value: Number(row[sold]),
                text: format(row[sold], columns[sold]),
                tip: describe(columns, row)
            })), max);
            group.append(node('h4', '', name), list);
            box.append(group);
        });
        const wrap = node('div');
        wrap.append(node('p', 'sr-measure', 'Portions sold'), box);
        return wrap;
    },

    heatmap({ columns, rows }) {
        const at = name => columns.findIndex(column => column.name === name);
        const [day, hour, orders] = [at('day'), at('hour'), at('orders')];
        if (day < 0 || hour < 0 || orders < 0 || !rows.length) return null;
        const days = [...new Set(rows.map(row => row[day]))];
        const found = rows.map(row => Number(row[hour]));
        const first = Math.min(...found);
        const last = Math.max(...found);
        if (days.length > 7 || !Number.isInteger(first) || last - first > 23) return null;
        const max = Math.max(...rows.map(row => Number(row[orders])));
        const counts = new Map(rows.map(row => [`${row[day]} ${row[hour]}`, Number(row[orders])]));
        const clock = value => `${value % 12 || 12}${value % 24 < 12 ? 'am' : 'pm'}`;
        const grid = node('div', 'sr-heat');
        grid.setAttribute('role', 'img');
        grid.setAttribute('aria-label', 'Heatmap of orders by day and hour. The same numbers are in the table below.');
        grid.style.setProperty('--hours', last - first + 1);
        grid.append(node('span'));
        for (let h = first; h <= last; h += 1) grid.append(node('span', 'sr-hour', clock(h)));
        days.forEach(name => {
            const label = node('span', 'sr-day');
            label.append(node('span', 'sr-day-long', name), node('span', 'sr-day-short', String(name).slice(0, 3)));
            grid.append(label);
            for (let h = first; h <= last; h += 1) {
                const count = counts.get(`${name} ${h}`) || 0;
                const cell = node('span', 'sr-cell', count || '');
                const strength = max > 0 ? count / max : 0;
                cell.style.setProperty('--strength', `${Math.round(strength * 100)}%`);
                if (strength > 0.68) cell.classList.add('is-strong');
                cell.dataset.tip = `${name}, ${clock(h)} to ${clock(h + 1)}\nOrders: ${count}`;
                grid.append(cell);
            }
        });
        const box = node('div');
        box.append(node('p', 'sr-measure', 'Orders per hour, darker means busier'), grid);
        return box;
    },

    none() {
        return null;
    }
};

function show(result, original) {
    chart.replaceChildren();
    tableBox.replaceChildren();
    takeaway.hidden = !original;
    const picture = charts[active.chart](result);
    if (picture) chart.append(picture);
    chart.hidden = !picture;
    if (result.columns.length) tableBox.append(buildTable(result));
    if (result.rows.length > MAX_ROWS) tableBox.append(node('p', 'sr-more', `Showing the first ${MAX_ROWS} of ${result.rows.length} rows.`));
    tableToggle.hidden = !picture;
    setTable(!picture);
}

function setTable(open) {
    tableBox.hidden = !open;
    tableToggle.setAttribute('aria-expanded', String(open));
    tableToggle.textContent = open ? 'Hide the table' : 'Show the numbers as a table';
}

function setStatus(text, kind = '') {
    status.textContent = text;
    status.dataset.kind = kind;
}

function paint() {
    const text = editor.value;
    highlight.replaceChildren();
    let position = 0;
    for (const match of text.matchAll(KEYWORDS)) {
        highlight.append(text.slice(position, match.index));
        highlight.append(node('span', match[1] ? 'sr-text' : match[2] ? 'sr-key' : 'sr-fn', match[0]));
        position = match.index + match[0].length;
    }
    highlight.append(`${text.slice(position)}\n`);
    resetButton.disabled = busy || (text === active.sql && !results.has(active.id));
}

function select(question) {
    active = question;
    tabs.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.id === question.id)));
    title.textContent = question.title;
    uses.textContent = question.uses;
    takeaway.textContent = question.takeaway;
    editor.value = drafts.get(question.id) ?? question.sql;
    const own = results.get(question.id);
    show(own ? own.result : saved[question.id], !own || own.sql === question.sql);
    setStatus('');
    hideTip();
    paint();
}

function setBusy(value) {
    busy = value;
    runButton.disabled = value;
    tabs.querySelectorAll('button').forEach(button => { button.disabled = value; });
    editor.readOnly = value;
    panel.setAttribute('aria-busy', String(value));
    paint();
}

function stopWorker() {
    if (worker) worker.terminate();
    worker = null;
    ready = false;
}

function ask(sql) {
    return new Promise((resolve, reject) => {
        if (!worker) worker = new Worker(new URL('./sales-report-worker.js', import.meta.url), { type: 'module' });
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
                ? 'The query was stopped because it ran for more than 10 seconds. Check it for a missing join condition.'
                : 'The database took too long to load. Check your connection and try again.'), ready ? QUERY_LIMIT : START_LIMIT);
        }

        current.onmessage = ({ data }) => {
            if (data.type === 'ready') {
                ready = true;
                setStatus('Running the query…');
                startClock();
            }
            if (data.type === 'failed') fail(`The database could not start in this browser. The saved results still work. (${data.message})`);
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
        setStatus('Write a query first, or reset it to get the original back.', 'error');
        return;
    }
    setBusy(true);
    setStatus(ready ? 'Running the query…' : 'Starting PostgreSQL in your browser. The first run downloads about 6 MB…');
    try {
        const started = ready ? performance.now() : 0;
        const result = await ask(sql);
        const time = started ? ` in ${Math.max(1, Math.round(performance.now() - started))} ms` : '';
        results.set(active.id, { sql, result });
        show(result, sql === active.sql);
        const count = result.rows.length;
        setStatus(`PostgreSQL returned ${count} ${count === 1 ? 'row' : 'rows'}${time}.`, 'done');
    } catch (error) {
        setStatus(/read-only transaction/.test(error.message) ? 'This database is read-only, so only SELECT queries work here.' : error.message, 'error');
    } finally {
        setBusy(false);
    }
}

function hideTip() {
    tooltip.hidden = true;
}

function showTip(event) {
    const target = event.target.closest('[data-tip]');
    if (!target) {
        hideTip();
        return;
    }
    tooltip.textContent = target.dataset.tip;
    tooltip.hidden = false;
    const box = tooltip.getBoundingClientRect();
    const left = Math.min(event.clientX + 14, window.innerWidth - box.width - 8);
    const above = event.clientY - box.height - 14;
    tooltip.style.left = `${Math.max(8, left)}px`;
    tooltip.style.top = `${above > 8 ? above : event.clientY + 18}px`;
}

questions.forEach(question => {
    const button = node('button', 'sr-tab', question.label);
    button.type = 'button';
    button.dataset.id = question.id;
    button.addEventListener('click', () => select(question));
    tabs.append(button);
});

chart.addEventListener('pointermove', showTip);
chart.addEventListener('pointerdown', showTip);
chart.addEventListener('pointerleave', hideTip);
window.addEventListener('scroll', hideTip, { passive: true });

tableToggle.addEventListener('click', () => setTable(tableBox.hidden));
runButton.addEventListener('click', run);
resetButton.addEventListener('click', () => {
    drafts.delete(active.id);
    results.delete(active.id);
    select(active);
    setStatus('Back to the original query.');
    editor.focus({ preventScroll: true });
});
editor.addEventListener('input', () => {
    drafts.set(active.id, editor.value);
    paint();
});
editor.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        run();
    }
});

try {
    const response = await fetch(new URL('../sql/results.json', import.meta.url));
    if (!response.ok) throw new Error();
    saved = await response.json();
    select(active);
    root.dataset.ready = '';
} catch {
    el('loading').textContent = 'The report could not be loaded. Please refresh the page.';
}
