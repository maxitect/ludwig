INSERT INTO public.event_kinds (key, takes_puzzle, takes_utm, takes_visitor, takes_path, takes_referrer, sort)
VALUES ('install_offered', false, false, false, false, false, 9),
       ('install_prompted', false, false, false, false, false, 10),
       ('installed', false, false, false, false, false, 11),
       ('app_opened', false, false, false, false, false, 12)
ON CONFLICT (key) DO NOTHING;
