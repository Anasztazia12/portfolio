import { openDatabase, runQuery } from './sales-report-db.js';

const assets = new URL('../', import.meta.url);

async function readFile(name) {
    const response = await fetch(new URL(`vendor/pglite/${name}.gz`, assets));
    if (!response.ok) throw new Error(`${name} could not be downloaded`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const zipped = bytes[0] === 0x1f && bytes[1] === 0x8b;
    if (!zipped) return bytes;
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
}

const SEEDS = ['pub', 'portfolio'];
const requested = new URL(self.location.href).searchParams.get('seed');
const seedName = SEEDS.includes(requested) ? requested : 'pub';

async function readSeed() {
    const response = await fetch(new URL(`sql/${seedName}.sql`, assets));
    if (!response.ok) throw new Error('The sample data could not be downloaded');
    return response.text();
}

const database = readSeed().then(seed => openDatabase({ readFile, seed }));

database.then(
    () => self.postMessage({ type: 'ready' }),
    error => self.postMessage({ type: 'failed', message: error.message })
);

self.addEventListener('message', async event => {
    try {
        const db = await database;
        self.postMessage({ type: 'result', result: await runQuery(db, event.data) });
    } catch (error) {
        self.postMessage({ type: 'error', message: error.message });
    }
});
