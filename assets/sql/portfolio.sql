CREATE TABLE projects (
    id integer PRIMARY KEY,
    name text NOT NULL,
    category text NOT NULL,
    automated_tests integer,
    case_study text NOT NULL
);

CREATE TABLE project_skills (
    project_id integer NOT NULL REFERENCES projects (id),
    skill text NOT NULL,
    PRIMARY KEY (project_id, skill)
);

INSERT INTO projects (id, name, category, automated_tests, case_study) VALUES
(1, 'Pergola Calculator', '3D configurator', NULL, 'pergola-calculator'),
(2, 'The Old Ferryman', 'Online ordering', 50, 'old-ferryman'),
(3, 'Northline Gas & Heating', 'AI automation', NULL, 'northline-automation'),
(4, 'Sales Report with SQL', 'Data analysis', NULL, 'sales-report'),
(5, 'Client Portal', 'Client workflow', 12, 'client-portal'),
(6, 'WorkCafe', 'Location-based web app', 8, 'workcafe'),
(7, 'Budgeting App', 'Personal finance', 24, 'budgeting-app'),
(8, 'Anne Hair Studio', 'Booking website', NULL, 'anne-hair-studio'),
(9, 'Maths Challenge', 'Learning game', NULL, 'maths-challenge');

INSERT INTO project_skills (project_id, skill) VALUES
(1, 'JavaScript'), (1, 'Babylon.js'), (1, 'Firebase'), (1, 'Node.js'),
(2, 'Python'), (2, 'Django'), (2, 'PostgreSQL'), (2, 'Stripe'), (2, 'Bootstrap'),
(3, 'HTML'), (3, 'CSS'), (3, 'Firebase'), (3, 'Make'), (3, 'OpenAI'), (3, 'Google Sheets'),
(4, 'SQL'), (4, 'PostgreSQL'), (4, 'JavaScript'), (4, 'Web worker'),
(5, 'Python'), (5, 'Django'), (5, 'SQLite'), (5, 'Docker'), (5, 'GitHub Actions'), (5, 'Render'),
(6, 'Python'), (6, 'Django'), (6, 'PostgreSQL'), (6, 'Leaflet'), (6, 'Heroku'),
(7, 'JavaScript'), (7, 'Firebase'), (7, 'Chart.js'), (7, 'Jest'),
(8, 'HTML'), (8, 'CSS'), (8, 'JavaScript'), (8, 'Firebase'),
(9, 'HTML'), (9, 'CSS'), (9, 'JavaScript'), (9, 'Service worker');
