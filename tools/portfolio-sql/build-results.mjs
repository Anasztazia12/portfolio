import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openDatabase, runQuery } from '../../assets/js/sales-report-db.js';
import { queries } from '../../assets/sql/portfolio-queries.js';

const root = new URL('../../assets/', import.meta.url);
const db = await openDatabase({
    readFile: async name => gunzipSync(await readFile(new URL(`vendor/pglite/${name}.gz`, root))),
    seed: await readFile(new URL('sql/portfolio.sql', root), 'utf8')
});

const results = {};
for (const query of queries) {
    results[query.id] = await runQuery(db, query.sql);
    console.log(`\n${query.label}`);
    console.table(results[query.id].rows);
}

await writeFile(new URL('sql/portfolio-results.json', root), JSON.stringify(results));
await db.close();
