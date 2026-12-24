export const queries = [
    {
        id: 'django',
        label: 'Django projects',
        sql: `SELECT p.name, string_agg(s.skill, ', ' ORDER BY s.skill) AS stack
FROM projects p
JOIN project_skills s ON s.project_id = p.id
WHERE p.id IN (SELECT project_id FROM project_skills WHERE skill = 'Django')
GROUP BY p.name
ORDER BY p.name;`
    },
    {
        id: 'skills',
        label: 'Most used skills',
        sql: `SELECT skill, count(*) AS projects
FROM project_skills
GROUP BY skill
ORDER BY projects DESC, skill
LIMIT 7;`
    },
    {
        id: 'tests',
        label: 'Automated tests',
        sql: `SELECT name, automated_tests
FROM projects
WHERE automated_tests IS NOT NULL
ORDER BY automated_tests DESC;`
    },
    {
        id: 'databases',
        label: 'Databases',
        sql: `SELECT s.skill AS database, string_agg(p.name, ', ' ORDER BY p.name) AS projects
FROM project_skills s
JOIN projects p ON p.id = s.project_id
WHERE s.skill IN ('PostgreSQL', 'SQLite', 'Firebase')
GROUP BY s.skill
ORDER BY count(*) DESC;`
    }
];
