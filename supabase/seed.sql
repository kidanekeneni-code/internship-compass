-- Internship Compass — Verified Seed Data
-- Run AFTER supabase/schema.sql in the Supabase SQL Editor.
-- Safe to re-run (uses ON CONFLICT DO NOTHING).
-- Rules:
--   - Only verified facts from the current app data are seeded.
--   - No invented internships, deadlines, funding amounts, pay, or unverified URLs.
--   - Of the 33 Ethiopian organisations to follow, only 5 include confirmed official URLs;
--     the remaining 28 store NULL so the UI displays "Check official site".

-- 1. Seed 33 Ethiopian Organisations to Follow
insert into public.organisations (name, sector, location, official_url)
values
  -- Original 8
  ('Safaricom Ethiopia', 'Telecom', 'Addis Ababa, Ethiopia', null),
  ('Ethio Telecom', 'Telecom', 'Addis Ababa, Ethiopia', null),
  ('iCog Labs', 'Technology', 'Addis Ababa, Ethiopia', null),
  ('Gebeya', 'Technology', 'Addis Ababa, Ethiopia', null),
  ('Kifiya', 'Fintech', 'Addis Ababa, Ethiopia', null),
  ('Commercial Bank of Ethiopia', 'Banking', 'Addis Ababa, Ethiopia', null),
  ('Ethiopian Airlines', 'Aviation', 'Addis Ababa, Ethiopia', null),
  ('GIZ Ethiopia', 'Development', 'Addis Ababa, Ethiopia', null),
  -- Banking (8 added -> 9 total)
  ('Awash Bank', 'Banking', 'Addis Ababa, Ethiopia', null),
  ('Dashen Bank', 'Banking', 'Addis Ababa, Ethiopia', null),
  ('Bank of Abyssinia', 'Banking', 'Addis Ababa, Ethiopia', null),
  ('Hibret Bank', 'Banking', 'Addis Ababa, Ethiopia', null),
  ('Cooperative Bank of Oromia', 'Banking', 'Addis Ababa, Ethiopia', null),
  ('Oromia Bank', 'Banking', 'Addis Ababa, Ethiopia', null),
  ('Zemen Bank', 'Banking', 'Addis Ababa, Ethiopia', null),
  ('Wegagen Bank', 'Banking', 'Addis Ababa, Ethiopia', null),
  -- Fintech (3 added -> 4 total)
  ('Chapa', 'Fintech', 'Addis Ababa, Ethiopia', 'https://Chapa.co/'),
  ('ArifPay', 'Fintech', 'Addis Ababa, Ethiopia', 'https://arifpay.net/'),
  ('EthSwitch', 'Fintech', 'Addis Ababa, Ethiopia', null),
  -- Technology (5 added -> 7 total)
  ('EagleLion System Technology', 'Technology', 'Addis Ababa, Ethiopia', null),
  ('iceaddis', 'Technology', 'Addis Ababa, Ethiopia', 'https://www.iceaddis.com/about/'),
  ('Orbit Innovation Hub', 'Technology', 'Addis Ababa, Ethiopia', null),
  ('A2SV — Africa to Silicon Valley', 'Technology', 'Addis Ababa, Ethiopia', null),
  ('AXUM SEC Technology PLC', 'Technology', 'Ethiopia (Remote-first)', 'https://www.axumsec.com/hunters/careers/creative-technical-recruitment'),
  -- International / NGO (6 added -> 6 total)
  ('UNICEF Ethiopia', 'International/NGO', 'Addis Ababa, Ethiopia', null),
  ('UNDP Ethiopia', 'International/NGO', 'Addis Ababa, Ethiopia', null),
  ('UNECA', 'International/NGO', 'Addis Ababa, Ethiopia', null),
  ('African Union Commission', 'International/NGO', 'Addis Ababa, Ethiopia', null),
  ('Amref Health Africa in Ethiopia', 'International/NGO', 'Addis Ababa, Ethiopia', null),
  ('ILRI — International Livestock Research Institute', 'International/NGO', 'Addis Ababa, Ethiopia', 'https://www.ilri.org/'),
  -- Manufacturing (3 added -> 3 total)
  ('HEINEKEN Ethiopia', 'Manufacturing', 'Addis Ababa Kilinto and Harar', null),
  ('Coca-Cola Beverages Africa — East Africa Bottling S.C.', 'Manufacturing', 'Addis Ababa, Ethiopia', null),
  ('BGI Ethiopia', 'Manufacturing', 'Ethiopia', null)
on conflict (name) do nothing;

-- 2. Seed the Verified Listings (6 scholarships + 3 open remote internships = 9 opportunities)
insert into public.opportunities (
  title,
  organisation_id,
  type,
  status,
  deadline,
  funding,
  eligibility,
  official_url,
  source_url,
  published_at,
  discovered_at,
  last_verified_at
)
values
  (
    'DAAD PhD Soil and Water Engineering, JKUAT Kenya',
    null,
    'scholarship',
    'open',
    '2026-12-21T23:59:00+01:00',
    'Fully funded (DAAD In-Country/In-Region; In-Region adds travel and health insurance)',
    'Sub-Saharan African nationals including Ethiopia; Master''s in relevant engineering field for PhD admission at JKUAT Kenya',
    'https://www.daad.de',
    'https://www.daad.de',
    null,
    '2026-12-10T00:00:00Z',
    '2026-12-14T00:00:00Z'
  ),
  (
    'Sciences Po Mastercard Foundation Scholars Program, Ethiopia Pathway, Master''s 2027',
    null,
    'scholarship',
    'open',
    '2026-12-14T23:59:00Z',
    'Fully covers financial needs for eligible 2-year Master''s',
    'African citizens under 35; Ethiopian pathway for graduates of Addis Ababa University, University of Gondar, Mekelle University, or St Mary''s University',
    'https://www.sciencespo.fr/students/en/fees-funding/financial-aid/mastercard-foundation',
    'https://www.sciencespo.fr/students/en/fees-funding/financial-aid/mastercard-foundation',
    null,
    '2026-12-10T00:00:00Z',
    '2026-12-14T00:00:00Z'
  ),
  (
    'Chevening Scholarship 2027/28, one-year UK Master''s',
    null,
    'scholarship',
    'closed',
    '2026-10-06T11:00:00Z',
    'Fully funded (tuition, stipend, airfare)',
    'Ethiopian citizens (check chevening.org for full country list); minimum 2 years (2,800 hours) of work experience',
    'https://www.chevening.org',
    'https://www.chevening.org',
    null,
    '2026-12-10T00:00:00Z',
    '2026-12-14T00:00:00Z'
  ),
  (
    'DAAD MSc Environmental Health, Jimma University, Sept 2027 intake',
    null,
    'scholarship',
    'closed',
    '2026-11-12T23:59:00Z',
    'Check official site for exact DAAD In-Country/In-Region coverage',
    'Ethiopians and other Sub-Saharan Africans; Sept 2027 intake at Jimma University, Ethiopia',
    'https://www.daad.de/go/en/stipa10000486',
    'https://www.daad.de/go/en/stipa10000486',
    null,
    '2026-12-10T00:00:00Z',
    '2026-12-14T00:00:00Z'
  ),
  (
    'Mastercard Foundation Scholars Program, Addis Ababa University',
    null,
    'scholarship',
    'verification_pending',
    null,
    'Full cost of attendance',
    'Academically talented students facing financial barriers; Undergraduate and Master''s study at Addis Ababa University (check official site for exact nationality criteria)',
    'https://www.aau.edu.et',
    'https://mastercardfdn.org/all/scholars/',
    null,
    '2026-12-10T00:00:00Z',
    null
  ),
  (
    'Mastercard Foundation Scholars Program, general partner universities',
    null,
    'scholarship',
    'verification_pending',
    null,
    'Check official site (partner-specific scholarship coverage)',
    'Check partner university (typically African students with strong academic and leadership promise)',
    'https://mastercardfdn.org/all/scholars/',
    'https://mastercardfdn.org/all/scholars/',
    null,
    '2026-12-10T00:00:00Z',
    null
  ),
  (
    'Graphic Designer & Multimedia Creator',
    (select id from public.organisations where name = 'AXUM SEC Technology PLC' limit 1),
    'internship',
    'open',
    null,
    'Not stated — page says competitive / disclosed on request',
    'Remote-first intern opening at AXUM SEC Technology PLC (Accepting Applications, Remote, Intern). Check official recruitment page for specific eligibility and application instructions.',
    'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    null,
    '2026-12-14T00:00:00Z',
    '2026-12-14T00:00:00Z'
  ),
  (
    'Technical Content Writer / Cybersecurity Researcher',
    (select id from public.organisations where name = 'AXUM SEC Technology PLC' limit 1),
    'internship',
    'open',
    null,
    'Not stated — page says competitive / disclosed on request',
    'Remote-first intern opening at AXUM SEC Technology PLC (Accepting Applications, Remote, Intern). Check official recruitment page for specific eligibility and application instructions.',
    'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    null,
    '2026-12-14T00:00:00Z',
    '2026-12-14T00:00:00Z'
  ),
  (
    'Social Media Manager',
    (select id from public.organisations where name = 'AXUM SEC Technology PLC' limit 1),
    'internship',
    'open',
    null,
    'Not stated — page says competitive / disclosed on request',
    'Remote-first intern opening at AXUM SEC Technology PLC (Accepting Applications, Remote, Intern). Check official recruitment page for specific eligibility and application instructions.',
    'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    null,
    '2026-12-14T00:00:00Z',
    '2026-12-14T00:00:00Z'
  )
on conflict (title) do nothing;
