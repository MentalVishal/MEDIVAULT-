<<<<<<< HEAD

# MediVault – Smart Family Health Record & Medicine Reminder System

MERN stack (MongoDB, Express, React, Node) project for IGNOU BCA (BCSP-064).

## Features

- Register / login with bcrypt-hashed passwords and JWT sessions, role based access (User, Admin)
- Family members (one account, many profiles)
- Medical record upload (PDF / image, 5 MB) with private, owner-only file access
- Medicines with dose, times and course length; reminders are generated automatically
- node-cron scheduler (every minute): in-app notification + email at each dose, marks ignored doses as missed
- Appointments with a reminder 24 hours before
- Emergency contacts with tap-to-call
- Dashboard: today's dose timeline, 7-day adherence, upcoming visits, recent records
- Admin panel: stats, sign-up chart, user activate / deactivate / delete, upload monitoring (metadata only)
- Public pages: home, features, security, contact

## Run locally

Requirements: Node 18+, MongoDB running on localhost (or an Atlas URI).

```bash
# 1. API
cd server
npm install
npm run seed      # creates demo data and the admin account
npm run dev       # http://localhost:5000

# 2. Web app (new terminal)
cd client
npm install
npm run dev       # http://localhost:5173
```

Edit `server/.env` (copy of `.env.example`). Change `JWT_SECRET` before deploying.

Demo logins after seeding:

| Role  | Email               | Password  |
| ----- | ------------------- | --------- |
| Admin | admin@medivault.com | Admin@123 |
| User  | demo@medivault.com  | Demo@123  |

## Email reminders

Leave `SMTP_HOST` empty and emails are printed in the server console. For real mail, fill the SMTP
values (for Gmail use an app password).

## Notes

- Reminder times use the server's timezone. Run the server in the same timezone as the family (set `TZ=Asia/Kolkata`).
- A course can be up to 90 days. Only future doses become reminders.
- Uploaded files live in `server/uploads` and are only served through the authenticated `/api/records/:id/file` route.

## Structure

```
server/  models/ routes/ services/(scheduler, mailer, reminders) middleware/ seed.js server.js
client/  src/pages  src/components  src/context  styles.css
```

=======

# MEDIVAULT-

MEDIVAULT – SMART FAMILY HEALTH RECORD &amp; MEDICINE REMINDER SYSTEM

> > > > > > > e62b433cae83a2c4bcdbde8e75541eda4784e718
