import { PGlite } from '../vendor/pglite/index.js';

const DATE_TYPES = [1082, 1083, 1114, 1184];
const NUMBER_TYPES = [20, 21, 23, 700, 701, 1700];

const keepText = Object.fromEntries(DATE_TYPES.map(type => [type, value => value]));

export async function openDatabase({ readFile, seed }) {
    const [engine, data, init] = await Promise.all(['pglite.wasm', 'pglite.data', 'initdb.wasm'].map(readFile));
    const [pgliteWasmModule, initdbWasmModule] = await Promise.all([WebAssembly.compile(engine), WebAssembly.compile(init)]);
    const db = await PGlite.create({ pgliteWasmModule, initdbWasmModule, fsBundle: new Blob([data]) });
    await db.exec(seed);
    await db.exec('ANALYZE; SET default_transaction_read_only = on;');
    return db;
}

export async function runQuery(db, sql) {
    const result = await db.query(sql, [], { rowMode: 'array', parsers: keepText });
    return {
        columns: result.fields.map(field => ({ name: field.name, numeric: NUMBER_TYPES.includes(field.dataTypeID) })),
        rows: result.rows.map(row => row.map(value => {
            if (value === null || typeof value === 'number') return value;
            return typeof value === 'object' ? JSON.stringify(value) : String(value);
        }))
    };
}
