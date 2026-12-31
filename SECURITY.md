# Security Policy

## Supported versions

CrowdCredit is archived. No version is supported, and no security updates will be released.

## Reporting a vulnerability

Vulnerability reports are no longer accepted. If you maintain a fork, handle reports there.

## Before you run or fork this code

- **Update dependencies.** `npm audit` reported 0 vulnerabilities on 2026-12-31. Run it again, because new advisories will have been published since.
- **Enforce access control in Supabase.** The browser talks to the database directly with the public anon key, so checks in the client can be bypassed. Enable Row Level Security on every table and storage bucket, and allow users to change only their own records. The policies are not part of this repository.
- **Do not expose account data.** Earlier versions queried an `auth_users_database` table or view from the browser. The code no longer uses it. If your Supabase project has it, remove it or block public access.
- **Do not use this in production for real money** without a full security review.
- **Know the remaining account-enumeration limit.** The UI gives the same answer for every email, but Supabase's own passwordless login response can still differ for unknown emails when sign-up is disabled for that call, as it is here. Proxy the request through a server if that matters to you.
