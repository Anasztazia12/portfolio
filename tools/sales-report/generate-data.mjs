import { writeFileSync } from 'node:fs';

let state = 20260901;
function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const between = (min, max) => min + Math.floor(random() * (max - min + 1));

function weighted(entries) {
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let point = random() * total;
    for (const [value, weight] of entries) {
        point -= weight;
        if (point <= 0) return value;
    }
    return entries[entries.length - 1][0];
}

const quote = text => `'${text.replaceAll("'", "''")}'`;
const pad = number => String(number).padStart(2, '0');
const day = date => `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

const dishes = [
    ['Soup of the day', 'Starters', 6.5, 9],
    ['Garlic mushrooms', 'Starters', 7.25, 7],
    ['Whitebait', 'Starters', 7.95, 5],
    ['Crispy squid', 'Starters', 8.5, 6],
    ['Fish and chips', 'Mains', 15.95, 26],
    ['Steak and ale pie', 'Mains', 16.5, 17],
    ['Beef burger', 'Mains', 14.95, 20],
    ['Sunday roast', 'Mains', 18.95, 0],
    ['Mushroom risotto', 'Mains', 13.95, 8],
    ['Ham, egg and chips', 'Mains', 12.95, 9],
    ['Sticky toffee pudding', 'Desserts', 7.5, 14],
    ['Apple crumble', 'Desserts', 7.25, 9],
    ['Chocolate brownie', 'Desserts', 6.95, 11],
    ['Ice cream', 'Desserts', 4.95, 6],
    ['Soft drink', 'Drinks', 2.95, 17],
    ['Local ale', 'Drinks', 4.8, 20],
    ['House wine', 'Drinks', 5.9, 13],
    ['Coffee', 'Drinks', 3.2, 8]
].map(([name, category, price, weight], index) => ({ id: index + 1, name, category, price, weight }));

const firstNames = ['Amelia', 'Ben', 'Chloe', 'Daniel', 'Ella', 'Finn', 'Grace', 'Harry', 'Isla', 'Jack', 'Katie', 'Liam', 'Megan', 'Noah', 'Olivia', 'Peter', 'Rosie', 'Sam', 'Tessa', 'Will'];
const lastNames = ['Archer', 'Baker', 'Cole', 'Dawson', 'Ellis', 'Fisher', 'Green', 'Hart', 'Knight', 'Lowe', 'Marsh', 'Nash', 'Page', 'Reed', 'Shaw', 'Turner', 'Webb'];

const customers = [];
const used = new Set();
while (customers.length < 120) {
    const first = firstNames[between(0, firstNames.length - 1)];
    const last = lastNames[between(0, lastNames.length - 1)];
    const name = `${first} ${last}`;
    if (used.has(name)) continue;
    used.add(name);
    const roll = random();
    customers.push({
        name,
        email: `${first}.${last}@example.com`.toLowerCase(),
        weight: roll < 0.12 ? 0 : roll < 0.45 ? 1 : roll < 0.8 ? 5 : 16
    });
}

const regulars = customers.filter(customer => customer.weight >= 5);
for (let i = 0; i < 8; i += 1) {
    const original = regulars[i * 4 + 1];
    const email = [original.email.toUpperCase(), ` ${original.email}`, original.email.replace(/^./, c => c.toUpperCase()), `${original.email} `][i % 4];
    customers.splice(between(60, customers.length), 0, { name: original.name, email, weight: i % 3 === 0 ? 0 : 1 });
}
customers.forEach((customer, index) => { customer.id = index + 1; });

const ordersPerDay = { 0: 11, 2: 4, 3: 5, 4: 6, 5: 12, 6: 14 };
const hours = {
    lunch: [[12, 9], [13, 10], [14, 5], [15, 2], [16, 2], [17, 6], [18, 9], [19, 8], [20, 4], [21, 1]],
    evening: [[12, 4], [13, 5], [14, 3], [15, 1], [16, 3], [17, 9], [18, 17], [19, 20], [20, 11], [21, 4]],
    sunday: [[12, 18], [13, 22], [14, 16], [15, 8], [16, 4], [17, 4], [18, 4], [19, 2]]
};

const orders = [];
const items = [];
const start = Date.UTC(2026, 8, 1);
for (let offset = 0; offset < 91; offset += 1) {
    const date = new Date(start + offset * 86400000);
    const weekday = date.getUTCDay();
    if (!(weekday in ordersPerDay)) continue;
    const count = Math.max(1, ordersPerDay[weekday] + between(-3, 3));
    const times = [];
    for (let i = 0; i < count; i += 1) {
        const table = weekday === 0 ? hours.sunday : weekday >= 5 ? hours.evening : hours.lunch;
        times.push(`${pad(weighted(table))}:${pad(between(0, 11) * 5)}:00`);
    }
    times.sort();
    for (const time of times) {
        const id = orders.length + 1;
        orders.push({ id, customer: weighted(customers.map(c => [c.id, c.weight])), at: `${day(date)} ${time}` });
        const people = weighted([[1, 30], [2, 42], [3, 14], [4, 14]]);
        const basket = new Map();
        const add = category => {
            const options = dishes.filter(d => d.category === category).map(d => [d, d.name === 'Sunday roast' && weekday === 0 ? 70 : d.weight]);
            const dish = weighted(options);
            basket.set(dish, (basket.get(dish) || 0) + 1);
        };
        for (let person = 0; person < people; person += 1) {
            add('Mains');
            if (random() < 0.2) add('Starters');
            if (random() < 0.32) add('Desserts');
            if (random() < 0.55) add('Drinks');
        }
        for (const [dish, quantity] of basket) items.push([id, dish.id, quantity, dish.price]);
    }
}

const insert = (table, columns, rows) => `INSERT INTO ${table} (${columns}) VALUES\n${rows.map(row => `(${row.join(', ')})`).join(',\n')};\n`;

const sql = `CREATE TABLE customers (
    id    integer PRIMARY KEY,
    name  text NOT NULL,
    email text NOT NULL
);

CREATE TABLE dishes (
    id       integer PRIMARY KEY,
    name     text NOT NULL UNIQUE,
    category text NOT NULL,
    price    numeric(6, 2) NOT NULL CHECK (price > 0)
);

CREATE TABLE orders (
    id          integer PRIMARY KEY,
    customer_id integer NOT NULL REFERENCES customers (id),
    ordered_at  timestamp NOT NULL
);

CREATE TABLE order_items (
    order_id integer NOT NULL REFERENCES orders (id),
    dish_id  integer NOT NULL REFERENCES dishes (id),
    quantity integer NOT NULL CHECK (quantity > 0),
    price    numeric(6, 2) NOT NULL,
    PRIMARY KEY (order_id, dish_id)
);

${insert('customers', 'id, name, email', customers.map(c => [c.id, quote(c.name), quote(c.email)]))}
${insert('dishes', 'id, name, category, price', dishes.map(d => [d.id, quote(d.name), quote(d.category), d.price.toFixed(2)]))}
${insert('orders', 'id, customer_id, ordered_at', orders.map(o => [o.id, o.customer, quote(o.at)]))}
${insert('order_items', 'order_id, dish_id, quantity, price', items.map(([o, d, q, p]) => [o, d, q, p.toFixed(2)]))}`;

writeFileSync(new URL('../../assets/sql/pub.sql', import.meta.url), sql);
console.log({ customers: customers.length, dishes: dishes.length, orders: orders.length, items: items.length });
