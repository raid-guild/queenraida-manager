# Queen Raida Manager Privacy Policy

Effective: August 5, 2026

This policy describes how Queen Raida Manager processes information when used
for `r/Veydrift`.

## Information processed

The app processes the content and identifiers supplied by the authorized Prism
Gateway integration, including request identifiers, Reddit post or comment
identifiers, post titles, post bodies, comment bodies, and requested moderation
actions. Devvit also provides installation context needed to confirm that a
request belongs to `r/Veydrift`.

The app does not request private messages, voting history, contact lists,
precise location, or credentials for individual Reddit accounts. The managed
Devvit app token is held by Prism Gateway and is not intentionally logged or
stored by this app.

## Use and storage

Information is used only to validate and perform the requested Reddit action,
prevent duplicate operations, maintain security, and diagnose failures. The app
stores request IDs and one-way SHA-256 operation fingerprints in Devvit Redis.
Successful deduplication records are retained while the integration operates;
temporary locks expire after ten minutes. Reddit retains created or moderated
content under Reddit's own policies.

Devvit runtime logs may contain an error category and affected Reddit object
context. Request bodies and managed tokens are not intentionally logged.

## Sharing

Information is processed by Reddit/Devvit and the authorized Prism Gateway
service as necessary to operate the integration. It is not sold, used for
advertising, or shared for unrelated purposes. Information may be disclosed
when required by law or needed to protect users, the community, or the service.

## Requests and contact

Requests concerning this policy or stored deduplication records may be sent to
the moderators of `r/Veydrift` through Reddit modmail. Content on Reddit remains
subject to Reddit's controls and privacy policy.

This policy may be updated when the app's data practices change. The effective
date above identifies the latest revision.
