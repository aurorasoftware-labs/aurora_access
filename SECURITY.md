# Security

Report security issues privately through the repository owner's GitHub profile; do not publish credentials or private uploads in issues.

The API has fixed provider destinations, bounded uploads, exact-origin CORS, per-IP Cloudflare rate limits, timeouts and ephemeral content handling. Rate limiting is approximate and does not replace provider spending caps. Guest requests are public; CORS is not authentication. There are no administrative endpoints. Firestore denies all access while persistence remains unimplemented.

Uploaded content and AI output are untrusted. Outputs render as text, not HTML. System instructions separate processing policy from uploaded content, but prompt-injection immunity is not guaranteed. No AI output triggers actions or privileged operations.

Public-page fetching allows only three trusted hosts and rejects credentials, ports, unsafe protocols and redirects. New hosts require source review. Full arbitrary-URL extraction is deliberately unsupported.

Before release: configure budgets/rate limits, enable Firebase providers and authorised domains, verify origin/CSP, run live failure cases and keyboard/screen-reader review. No production security certification is claimed.
