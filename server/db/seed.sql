-- Synthetic sample data only; password hash is supplied by seed.mjs.
INSERT INTO posts (id,user_id,place_id,place_name,text)
VALUES ('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','medeu','Медеу','Учебный пример: красивое место для прогулки.')
ON CONFLICT (id) DO NOTHING;
