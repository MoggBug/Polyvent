SELECT 'CREATE DATABASE polyvent_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'polyvent_test')
\gexec
