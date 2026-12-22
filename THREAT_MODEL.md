# Pingvin Share Vault threat model

This model covers the self-hosted application, its Docker image and its release process as of v2026.12.0-beta.9. It describes intended controls and the evidence maintainers can check. It does not certify a particular deployment.

## Assets and trust boundaries

```text
Guest, recipient, uploader or administrator
    | HTTPS, cookies, share links and uploaded content
    v
Operator proxy / bundled Caddy
    | trusted forwarding headers only from configured proxies
    +--> Next.js UI and PWA
    +--> NestJS API and scheduled jobs
             +--> SQLite (accounts, sessions, permissions, audit events)
             +--> Local files or S3 (originals, temporary data, archives)
             +--> Optional ClamAV (file contents and scan results)
             +--> Optional identity providers and mail delivery

Browser <--> S3 when the API issues a time-limited storage URL
GitHub Actions --> container registry --> operator deployment
```

The API makes authorization decisions. Browser preferences, displayed buttons and supplied filenames carry no authority. A person holding a public link may be a stranger. A legitimate account can also exceed its intended privileges. Accidental deletion, interrupted writes and unavailable services can cause as much damage as intentional misuse.

The operator controls the host, database, backups, proxy, storage credentials and configured identity providers. Anyone with direct access to those systems may have capabilities outside application policy. The model assumes trusted operators and release maintainers. It does not promise confidentiality from them.

## Access decisions

| Actor or state | Expected behavior | Regression evidence |
| --- | --- | --- |
| Guest or ordinary account | Administrative operations require an authenticated administrator. | [Administrator guard](backend/src/auth/guard/isAdmin.guard.spec.ts) |
| Upload client | If the normal creation policy denies access, require a valid reverse link. Check ownership separately for changes to an existing upload. | [Creation](backend/src/share/guard/createShare.guard.spec.ts), [ownership](backend/src/share/reverseShareAccess.spec.ts) |
| Invited recipient | Apply recipient and email confirmation rules before granting access or consuming a view. | [Share access](backend/src/share/guard/shareSecurity.guard.spec.ts), [token issuance](backend/src/share/guard/shareTokenSecurity.guard.spec.ts) |
| Reverse link holder | Public upload settings exclude the owner's private description. | [Reverse share privacy](backend/src/reverseShare/reverseSharePrivacy.spec.ts) |
| Blocked share | Keep files for investigation. Only an administrator can read blocked files through the API. An existing share token does not change this rule. | [File access](backend/src/file/guard/fileSecurity.guard.spec.ts), [account deletion](backend/src/user/deleteKeepsBlockedShares.spec.ts) |
| Removed share | Refuse file downloads and new share tokens even if physical deletion is pending. | [File access](backend/src/file/guard/fileSecurity.guard.spec.ts), [token issuance](backend/src/share/guard/shareTokenSecurity.guard.spec.ts) |

## Failure scenarios and controls

| Risk | Required behavior | Evidence |
| --- | --- | --- |
| Repeated completion, stale upload or stale archive | Count completion once, reject late chunks and discard the old archive on reopening. | [Completion](backend/src/share/completeOnce.spec.ts), [chunks](backend/src/file/lateChunk.spec.ts), [ZIP](backend/src/share/staleZip.spec.ts) |
| Storage exceeds quota | Count concurrent partial uploads and enforce limits on the server. | [Local storage](backend/src/file/lateChunk.spec.ts), [S3](backend/src/file/s3Limits.spec.ts) |
| Interrupted S3 cleanup | Follow continuation tokens, check per-object results and surface persistent failures. Only use the recorded-name fallback for supported first-page failures. | [S3 cleanup](backend/src/file/s3Cleanup.spec.ts) |
| Scanner or storage unavailable | Keep an incomplete scan distinct from a clean one. Record infection before cleanup and retain metadata if cleanup fails. | [Scan results](backend/src/clamscan/scanResult.spec.ts) |
| Stale cleanup snapshot or failed database write | Recheck candidates before deleting files, preserve blocked uploads and roll back reverse link changes together. | [Jobs](backend/src/jobs/jobs.service.spec.ts), [SQLite rollback](backend/test/prisma/cleanup.db.spec.ts) |
| Broken browser storage | Use safe defaults and allow the UI to start when preferences cannot be read. | [Preferences](frontend/src/utils/userPreferences.util.test.ts) |
| Wrong release artifact | Check the tag, commit, image digest, architectures and upgrade path before recommending an update. | [Release checklist](SECURITY_RELEASE_CHECKLIST.md) |

## Residual risk and ownership

- **Operators** control TLS, proxy trust, identity mapping, bucket policy, scanner availability and retention. Follow the [operating guide](SECURITY.md#operating-a-vault).
- **Maintainers** own API policy, storage operations and migrations. SQLite and external storage cannot commit together. Rechecking state narrows the interval for concurrent changes. A failed operation can still require reconciliation from backups.
- **Recipients** can retain downloaded copies. Revoking a share cannot recall a copy or guarantee immediate invalidation of an already issued storage URL.
- **Release maintainers** review dependency and image reports and record decisions in [security triage](SECURITY-TRIAGE.md). A passing test run covers the exercised cases only.

Review this model when changing roles, guest access, token lifetime, identity integration, file processing, storage, cleanup or the release pipeline. For each changed rule, record who can act, what happens on failure and which regression test demonstrates it.

## External identity

A provider authenticates a person. Vault decides which account and role to use. Treat sign-in and linking to an existing session as distinct actions. Preserve the selected callback throughout authorization and code exchange. Check provider identity and email verification according to the provider contract. For OIDC, validate the ID token and match the nonce before using profile claims.

Evidence includes [callback selection](backend/src/oauth/oauth.controller.spec.ts), [GitHub and Discord](backend/src/oauth/provider/socialLogin.spec.ts), [signed OIDC profiles](backend/src/oauth/provider/genericOidc.provider.spec.ts), [LDAP binding](backend/src/auth/ldapEmptyPassword.spec.ts) and [account mapping](backend/src/oauth/oauth.service.spec.ts). Operators verify tenant-specific behavior using the [external sign-in checks](SECURITY.md#external-sign-in-checks).
