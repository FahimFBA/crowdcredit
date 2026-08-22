# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Security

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
  related transitive packages. `npm audit` now reports 0 vulnerabilities.
