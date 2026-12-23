import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openDatabase, runQuery } from '../../assets/js/sales-report-db.js';
import { questions } from '../../assets/sql/questions.js';

const root = new URL('../../assets/', import.meta.url);
const db = await openDatabase({
    readFile: async name => gunzipSync(await readFile(new URL(`vendor/pglite/${name}.gz`, root))),
    seed: await readFile(new URL('sql/pub.sql', root), 'utf8')
});

const results = {};
for (const question of questions) {
    results[question.id] = await runQuery(db, question.sql);
    console.log(`\n${question.title}`);
    console.table(results[question.id].rows);
}

await writeFile(new URL('sql/results.json', root), JSON.stringify(results));
await db.close();
