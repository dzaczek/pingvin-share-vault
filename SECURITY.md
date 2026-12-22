# Security Policy

## Supported Versions

Only the latest release gets security fixes. Releases are listed on the [releases page](https://github.com/dzaczek/pingvin-share-vault/releases), and the admin page shows an Update tile when a newer one exists.

## Reporting a Vulnerability

Thank you for taking the time to report a vulnerability. Please do not open a public issue, it could get exploited before a fix is out. Report it privately instead:

[Report a vulnerability](https://github.com/dzaczek/pingvin-share-vault/security/advisories/new)

If the problem is also in the original project, [smp46/pingvin-share-x](https://github.com/smp46/pingvin-share-x), please report it there as well, following its own security policy.

## Operating a Vault

Use the [threat model](THREAT_MODEL.md) to review access rules and the [release checklist](SECURITY_RELEASE_CHECKLIST.md) when upgrading. These are operator recommendations. Deployment-specific controls need verification on your own infrastructure.

### Accounts and public links

- Restrict administrator access to people who need it. Review administrator assignments and identity-provider group mappings after changes. Use two-factor authentication where available.
- Decide whether anonymous uploads, public reverse shares and administrator access to all shares are appropriate. Record those decisions. Review recipient restrictions and email verification together.
- Treat share links, session cookies, password reset links and signed storage URLs as sensitive. Redact them from tickets, screenshots and proxy logs. Configure audit retention and IP anonymization for your environment.

### Network and storage

- Terminate HTTPS at the intended ingress. Keep internal application ports private. Enable `TRUST_PROXY` only behind a trusted proxy and restrict `TRUST_PROXY_FROM` to its addresses. Verify the client address in an audit event.
- Keep the data directory, database, configuration, backups and S3 credentials outside public web roots. Restrict storage access to the instance's bucket or prefix. Test read, write, listing and deletion with disposable objects.
- Set upload limits and quotas. Monitor free space, incomplete uploads, archive growth and failed cleanup. Include object versions and backups in the retention policy. A deleted database row alone does not establish physical erasure.

### Scan results and recovery

| Status | Operator response |
| --- | --- |
| `PENDING` | Check scanner connectivity if processing stalls. |
| `CLEAN` | The scan completed without a detection. Continue to treat uploaded content as untrusted. |
| `FAILED` | The content was not confirmed clean. Restore the scanner and request a rescan of eligible files. |
| `INFECTED` | Keep the share unavailable. Check cleanup logs and confirm removal in storage before closing the incident. |

Scanning is optional and asynchronous. If policy requires a clean verdict before distribution, verify that requirement separately before allowing public use.

For a storage or cleanup incident, pause affected writes and cleanup, preserve relevant audit events, and reconcile database records against the correct storage prefix. Restore a consistent backup in isolation and verify access rules before reopening service. For suspected credential exposure, revoke affected sessions and rotate affected credentials. Use the private reporting channel above for product security issues.

## External sign-in checks

Run `npm test -- --runInBand src/oauth ldapEmptyPassword` from `backend`. These tests use simulated provider responses, locally signed test ID tokens and a mock LDAP client. They run in the normal backend CI suite.

On a staging instance with test accounts, inspect `GET /api/oauth/available`. It lists enabled OAuth connectors, independently of LDAP. An empty list means no OAuth provider is enabled. A provider appearing here or returning discovery metadata does not establish that sign-in works.

| Connector | Callback path | Live check |
| --- | --- | --- |
| Microsoft Entra ID (Microsoft 365) | `/api/oauth/callback/microsoft` | Use the configured tenant. Confirm the directory identity maps to the expected Vault account. |
| Google | `/api/oauth/callback/google` | Confirm consent, the returned identity and the expected email. |
| GitHub | `/api/oauth/callback/github` | Check an account with a private verified primary email and consent for `user:email`. |
| Discord | `/api/oauth/callback/discord` | Check a verified account and any configured server or user restrictions. |
| Custom OIDC | `/api/oauth/callback/oidc` | Verify discovery, the username claim and role mapping with member and administrator fixtures. |
| LDAP | Directory bind | Check a test account, directory group mapping and rejection of an empty password. |

For each OAuth integration, register the complete HTTPS callback with the provider. Test the primary host and any alternate login host configured in `oauth.allowedHosts` that the provider supports. The flow must return to the same host and use the same callback for code exchange. Check provider-specific registration rules before enabling additional hosts.

Start signed out in a fresh browser profile. Confirm the expected role and any required second factor. Sign out, then sign in again and check that the same account opens. Test cancelled consent separately. Use an isolated account when testing linking from a signed-in session. Keep a working local administrator login during configuration changes.
