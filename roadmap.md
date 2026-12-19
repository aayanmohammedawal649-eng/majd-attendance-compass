# Roadmap

## Current request
- [x] Create a silent 14-second photo-video loop using school-branded images from majdschool.net; subtle aura, pause/play, reduced motion, desktop/mobile, and failed-video fallback verified.
- [x] Remove decorative icons and emojis throughout the website; text controls, key staff pages, and mobile dialog verified. School logo and required Google branding retained.
- [x] Remove trophy decorations from the front page while keeping the award information; desktop and mobile verified.
- [x] Quick student search: find accessible students by name and open their class attendance or behaviour page; desktop, mobile, keyboard, empty results, and retry verified.
- [ ] Fix super-admin parent-message deletion and verify confirmation, cancellation, and persistence.
- [x] Remove the 3-step welcome tour from the sign-in page
- [ ] Deploy to Vercel — Node 22 configured; waiting on Vercel account connection, environment values and auth redirects
- [x] Enforce the super-admin-approved email list for email and Google sign-in, including revoked access
- [ ] Professional certificate design: matching preview and A4 print layout for weekly and monthly awards
- [x] Student of the month: calendar-month class and school rankings, monthly certificates, previous-month navigation

- [x] Behaviour marks: teachers enter 0–20 points per student for each of 6 daily class sessions
- [x] Weekly (Mon–Fri) class leaderboard with student of the week per class
- [x] Whole-school leaderboard too
- [x] Super admin + approved staff email list; staff only (no parents)
- [x] Deduct marks for misbehaviour (with reason) — lowers the weekly total
- [x] Parent email per student (staff-entered, parents still have no login)
- [ ] Email the parent when marks are deducted — waiting on majdschool.net email setup

## Requested 13 Nov
- [ ] Lesson names + times for the 6 daily sessions (same every day, per class)
- [ ] Attendance taken per lesson
- [ ] Attach students to parents (one parent can have several children)
- [ ] WhatsApp connect + message parents from the app

## From uploaded specs (Super Admin security + Parent communication + full platform)
- [ ] Parent contacts per student: several guardians, name, relationship, WhatsApp, email, alt phone, preferred method, consent
- [ ] Ghana phone numbers: accept 024…/+233…, store as +233 format; allow foreign numbers
- [ ] Behaviour incident reports (category, description, date/time, teacher comment) → teacher reviews message → send
- [ ] Absence alerts: prepare when marked absent, staff confirm before sending, no duplicates
- [ ] Parent Communication page: contacts, sent/pending/failed counts, history, retry failed
- [ ] Email sending to parents — waiting on majdschool.net email setup
- [ ] WhatsApp sending (Meta WhatsApp Business) — waiting on the school's Meta account details
- [ ] User Access Management page: invite teachers by email, suspend/restore, pending invites, search, login history, audit log
- [x] Onboarding slides before sign-in — removed at the school's request
- [ ] Settings and Profile pages
- [ ] Reports: PDF and CSV downloads, individual student + behaviour reports
- [ ] Ghana defaults: DD/MM/YYYY dates, Africa/Accra time

## From "Complete website build" spec (14 Nov)
- [x] Rename to Majd Attendance Compass
- [ ] Finish: Parents page in sidebar, lesson names/times editor
- [ ] Branding editor: school name + logo, changed by super admin without code
- [x] Homepage teacher photo slideshow (auto + arrows + dots)
- [ ] Super admin slideshow editor: upload/replace photo, title, description, reorder, delete, draft/publish/unpublish, preview
- [x] Onboarding: 3 animated slides — removed; sign-in now opens straight to the form
- [ ] Announcements: create/edit/publish/delete, target class or all, history
- [ ] Teacher management: suspend/restore, assign classes
- [ ] Student profiles: student ID, attendance + behaviour history
- [ ] Attendance notes, history filters
- [ ] Behaviour reports review status for super admin
- [ ] Dashboard: totals, today present/absent/late, weekly chart, recent activity
- [ ] Python/FastAPI backend — not possible on this platform (explained); the app's own server + database rules do this job
