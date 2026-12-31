# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Archived] - 2026-12-31

### Changed

- The project is archived and no longer maintained. The README, docs, and new
  `SECURITY.md` say so.
- CI and Docker builds use Node.js 24 instead of the end-of-life Node.js 20.

### Security

- Removed the client-side account lookups from the passwordless login and
  password-reset flows. The earlier fix made the messages identical, but the
  lookups were still visible in network traffic. Passwordless login also no
  longer creates accounts.
- Stopped logging failed signup actions, which included the plaintext password,
  and loan details to the browser console.
- Resolved all new `npm audit` findings, including critical ones in `vite` and
  high-severity ones in `react-router`. `npm audit` reports 0 vulnerabilities
  as of the archive date.
- The Docker Compose development server is now published on localhost only,
  static assets are served with `X-Content-Type-Options`, and the GitHub Actions
  workflows use a read-only token.
- Fixed a user-enumeration vulnerability in the passwordless login and
  password-reset flows (`sendEmailLinkSignin`, `sendResetPassWordEmail` in
  `src/store/API/userAuthAPI.ts`): the API previously returned different
  messages depending on whether an email address existed in the database,
  letting an attacker enumerate registered accounts. Both endpoints now
  always return the same generic response regardless of account existence.
- Resolved all `npm audit` findings (22 advisories, including high-severity
  ReDoS, prototype pollution, and open-redirect issues) by upgrading
  dependencies: `react-router-dom` 6 → 7, `vite` 5 → 8,
  `@vitejs/plugin-react-swc` 3 → 4, `@supabase/supabase-js`,
  `typescript-eslint`/`@typescript-eslint/eslint-plugin`, `eslint`, and
  related transitive packages.
