# Internship Compass — Design Guide (ChatGPT, 2026-12-10)

Direction: "Warm, modern, student-centered, trustworthy, editorial" — a modern university career centre mixed with a well-designed opportunity magazine. NOT a generic AI dashboard.

## Feeling
Students should feel: "This is made for students like me", "I can understand what is happening", "There are real opportunities I can pursue", "I don't have to search ten websites", "This helps me plan my future."
Professional without intimidating; friendly without childish; modern without futuristic effects.
AVOID: generic AI dashboard layouts, excessive purple/blue gradients, glassmorphism everywhere, glowing borders, floating shapes, excessive animation, large empty heroes, tiny text, overloaded dashboards, identical cards, fake statistics, fake activity, AI badges everywhere.

## Brand
Name: Internship Compass. Tagline: "Find your direction. Discover your next opportunity."
Supporting line: "Explore internships, scholarships, and career opportunities that move you forward."
Logo: simple compass needle + subtle path / open doorway; simple geometric shape, clear central needle, small accent; works horizontal, icon-only, favicon, mobile, dark+light.

## Colours (exact)
- Deep Forest #214C3A — main brand, primary buttons, active nav, selected filters, important links
- Forest Hover #193C2E
- Warm Cream #F7F5EF — main page background
- Pure White #FFFFFF — cards, search panels, forms, detail panels
- Ink #252B27 — main text
- Muted Text #737B74 — secondary text, timestamps, metadata
- Soft Sage #E6EEE7 — soft brand backgrounds
- Terracotta #D47A58 — warm accent, SPARINGLY (deadline accents, small marks, editorial highlights — NOT every button)
- Pale Terracotta #F6E9E2 — accent backgrounds
- Border #E6E5DD
- Success #287A52, Warning #B7791F, Danger #C44D4D, Information #47749A, Soft Blue #EAF1F6, Soft Yellow #F7F0DD
- Never communicate a status by colour alone — include text or an icon. Warm cream background, not pure white everywhere.

## Typography
- Manrope — headings, nav, buttons, main interface, dashboard labels.
- Inter — long descriptions, tables, forms, metadata, dense info, small labels.
- Scale desktop/mobile/weight: hero 56/38/700; page heading 40/30/700; section 28/24/700; card heading 19/18/650; body 16/15/400; supporting 14/13/400; metadata 12/12/500; button 14–15/14/600.
- Line-height: headings 1.15–1.25; body 1.5–1.65; metadata 1.4.

## Layout
Max content 1200px; wide sections 1280px; reading width 760px. Padding mobile 18px, tablet 28px, desktop 40px.
Spacing: 4, 8, 12, 16, 24, 32, 48, 64, 80px.
Radius: inputs 10px, buttons 10px, opportunity cards 14px, large panels 18px, modals 18px, pills fully rounded.
Shadows: subtle only; white card + 1px warm-grey border + very soft shadow, slightly stronger on hover.

## Navigation
Desktop: clean bar ~72px, white or warm-cream, subtle bottom border, sticky ok. Left logo + "Internship Compass". Centre: Explore, Internships, Scholarships, Careers, Learning Hub. Right: search, Sign in, Get Started. Logged-in: Explore, My Opportunities, Career Explorer, Learning Hub; right notification icon, avatar, menu.
Mobile: compact header (logo, search icon, menu); logged-in bottom nav: Home, Explore, Saved, Applications, Profile.

## Home page (in order)
1. Hero (warm cream): left small label, big headline "Your next opportunity starts here.", short description, main search bar, buttons "Explore Opportunities" + "Create Your Profile". Right: real, human image — Ethiopian university student studying at a desk with laptop, notebook, application documents; authentic, not exaggerated stock; NO AI imagery with distorted text/fake logos. Search placeholder: "Search internships, scholarships, companies, or skills…"
2. Categories: "Explore opportunities that move you forward." Cards: Internships, Scholarships, Jobs, Research, Training, Competitions — icon, name, one short line, link.
3. Latest Discoveries: "Fresh opportunities, discovered recently." 4–6 cards: org logo/initials, title, org, location, category, discovery date, verification status, deadline. "View all opportunities". Show real timestamps only when genuinely true.
4. Recommended for You: signed-in "Picked for your interests."; visitor: "Create your profile to discover opportunities that match your goals." — friendly prompt, NOT a registration wall.
5. How It Works (3 steps): 1 Tell us about yourself; 2 Discover opportunities that fit; 3 Prepare and apply.
6. Career Exploration: "Not sure where to start?" Cards: Software Engineering, Cybersecurity, Data Science, Cloud Computing, Business and Finance, Engineering.
7. Trust and transparency: linked to original sources, verification status visible, deadlines monitored, report incorrect info. NO fake statistics.
8. Final CTA: "Your next step could change everything." Button "Explore Opportunities".
9. Footer: About, Contact, Explore, Internships, Scholarships, Careers, Privacy, Terms, Help, social links.

## Search page
Desktop: left filters sidebar ~280px, right search + results. Mobile: search top, filter button, results below; filters in slide-up panel / full-screen drawer.
Heading: "Find your next opportunity." Placeholder: "Try cybersecurity internship, software engineering, or fully funded scholarship…"
Categories: All, Internships, Scholarships, Jobs, Research, Training, Competitions, Academic programs.
Filters: Location (Ethiopia, Africa, Europe, Asia, North America, South America, Oceania, Remote, Worldwide); Type; Arrangement (Remote/Hybrid/On-site); Funding (Fully/Partially funded, Paid, Unpaid, Not specified); Experience (Beginner/Intermediate/Advanced); Level (Undergrad/Master's/PhD/Postgrad/Graduate); Field (CS, Software Eng, Cybersecurity, AI/Data, IT, Networking, Cloud, Engineering, Business, Health, Agriculture, Education, Other); Deadline (Open, Closing in 7 days, Closing in 30 days, No confirmed deadline, All); Verification (Verified, Verification pending). Clear-all easily. Active filters as removable chips, e.g. [Internship ×] [Remote ×] [Cybersecurity ×] + "Clear all".

## Results / opportunity card
Header: "Internships matching your search". Show result count only when accurate. Sort: Best match, Latest published, Recently discovered, Deadline soonest, Most relevant — explain sorting ("Recently discovered" ≠ "Latest published").
Card: top row org logo/initials + org name + verification indicator; title; 1–2 line description; metadata: location, arrangement, paid/funding, duration, experience; bottom row: published/discovered date, deadline, save icon, View Details. States: Verified, Verification pending, Closing soon, Closed, Saved, Recommended — small badges.
Empty: "Nothing matches these filters yet." + "Try changing your location, category, or deadline filters." + "Clear filters" + saved-search alerts when logged in. Loading: skeleton cards. Pagination OR "Load more", one consistently.

## Detail page
Desktop: main ~760px, right sidebar ~320px (application action, deadline, status). Top: org logo/name, title, category, location, arrangement, verification, published + discovered dates, save. Action panel: deadline, eligibility summary, funding/compensation, button "Apply on Official Website" (opens original destination; NEVER imply Compass submits it).
Sections: 1 Overview, 2 About the organisation, 3 Eligibility, 4 Responsibilities/programme, 5 Required skills, 6 Benefits/funding (exact coverage), 7 Required documents, 8 Application steps (numbered), 9 Deadline and timeline (timezone if relevant), 10 Official source (org, original URL, application URL, last verification date), 11 Related opportunities.
Eligibility for logged-in: Eligible / Not eligible / Needs confirmation / Unknown, with short explanation; never guess.
Mobile: stack vertically; compact sticky bottom action bar when useful, never covering content or browser controls.

## Dashboard
Personal, not enterprise analytics. "Welcome back." / "Here are opportunities and updates worth checking." Cards: Recommended for You, New Discoveries, Upcoming Deadlines, Application Progress, Saved Opportunities, Profile Completion. No useless charts. Nav: Overview, My Profile, My Preferences, Saved Opportunities, Applications, Notifications, Career Goals, Settings.

## Onboarding (progressive, short)
1 Welcome "Let's find opportunities that fit your goals." 2 Academic background (university, department, level, year, field). 3 Interests (career, specialisations, skills). 4 Internship preferences (location, arrangement, pay, duration, org type, level). 5 Scholarship preferences (level, countries, universities, funding, fields, relocation). 6 Skills (skippable). Final: "Your profile is ready." + initial feed. NEVER require all preferences before browsing.

## Mobile-first
Fast loading, large tap targets, readable text, search at top, easy filters, compact cards, sticky apply action where useful, minimal decoration, no horizontal overflow. Filters: bottom sheet / full-screen drawer with active-filter count, Apply / Clear / Close. Performance: compress images, lazy-load below fold, no huge video backgrounds, optimised fonts, minimal JS, cache public content, pagination, light animations; test on low-end Android + slow connections.

## Ethiopian student experience
Ethiopian universities, companies, local internships/training/announcements, international scholarships open to Ethiopian applicants; familiar examples. Support Ethiopian university/department names, Ethiopian nationality option, clear explanations of foreign requirements, timezone-aware deadlines, international date/currency display; do not assume one grading scale; explain GPA conversion when needed. English first; architecture ready for Amharic + Afaan Oromoo; never silently machine-translate official eligibility as authoritative.

## Images / icons / motion
Images: authentic university life, students with laptops, study groups, workshops, interviews, labs, campuses; natural, warm. Avoid staged corporate stock, fake interfaces, distorted text, excessive AI people, decorative 3D objects. Icons: consistent outline family (e.g. Lucide), consistent stroke; icons clarify, never replace important text.
Motion: button hover/press, gentle card lift, smooth nav, small save animation, subtle filter transitions, skeletons, short onboarding transitions. Timing: small 120–180ms; panels 180–240ms; page 200–300ms; respect reduced-motion. Avoid floating objects, parallax, scroll-jacking, slow entrances, animations delaying content.

## Components (build reusable first)
Nav: header, desktop nav, mobile nav, bottom nav, footer. Search: input, category selector, filter sidebar/drawer, active chips, sort. Opportunity: card, org identity, verification badge, deadline label, funding label, save button, match explanation, status. Forms: text, select, multi-select, checkbox, radio, date picker, validation, progress. Feedback: toast, empty state, error state, skeleton, dialog, tooltip. Dashboard: welcome, recommendations, deadline card, application status, profile completion.

## Accessibility
Semantic HTML, keyboard access, visible focus, alt text, labelled fields, clear errors, never colour-alone, zoom support, contrast, reduced-motion. Clear button labels: "Explore opportunities", "Save opportunity", "Apply on official website", "Clear filters", "Update preferences" — never "Go" / "Click here".

## Implementation order
1 design tokens, 2 logo/brand, 3 nav+footer, 4 buttons/inputs/badges/cards, 5 homepage, 6 search, 7 results, 8 detail, 9 login/register, 10 onboarding, 11 dashboard, 12 profile/preferences, 13 admin, 14 mobile refinements, 15 animations/polish. Build the design system FIRST, not page by page.

## Images via Nano Banana 3
Generate: transparent compass logo (needle + path), hero image (Ethiopian university student at desk, warm, natural), small category illustrations. Verify no distorted text / fake logos. Real photos preferred where possible; generated images must look human and warm, not AI-generic.
