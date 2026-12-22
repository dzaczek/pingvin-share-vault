# Security release checklist

Copy this checklist into the release record. Record the candidate tag, commit, image digest, reviewer and date. Link to evidence and record any skipped checks with a reason and owner. Keep sensitive settings and credentials out of the record.

## Before tagging

- [ ] Review changes against the [threat model](THREAT_MODEL.md). Update affected rules, operator guidance and regression tests.
- [ ] Confirm the target commit passed frontend and backend CI, database checks, system tests, CodeQL and Docker Security. Read the Trivy report. The workflow uses a zero exit code for findings and ignores unfixed advisories.
- [ ] Review open Dependabot, code scanning and secret scanning alerts. Check the [triage record](SECURITY-TRIAGE.md) for exceptions that need another look. Resolve release blockers or document the decision before proceeding.
- [ ] Run the commands below from a clean checkout after installing dependencies. Record suite totals and any warnings. Use isolated test data.
- [ ] Review database changes and storage paths. Document the backup, migration and restore procedure in the release notes. Confirm the release commit contains the intended changes.

```sh
(cd backend && npx tsc --noEmit && npm test -- --runInBand && npm run test:db)
(cd frontend && npx tsc --noEmit && npm test -- --runInBand && npm run build)
npm run test:release
for dir in . backend frontend scripts docs; do
  (cd "$dir" && npm audit) || exit 1
done
```

## Acceptance on an isolated instance

- [ ] Exercise guest, member, owner, recipient and administrator permissions. Verify password protection, private reverse shares, blocked shares and access after removal. Keep an existing share token for a second check.
- [ ] Upload a disposable file, reopen the share, complete it again and compare individual and ZIP downloads with the originals. Check expiration, quota and cleanup with test data.
- [ ] For S3 deployments, use a dedicated test prefix. Confirm listing, upload, download, deletion and cleanup of a multi-page listing. Check provider logs for partial errors and reconcile remaining objects with database records.
- [ ] For ClamAV deployments, check scanner connectivity and confirm clean and unavailable states. Use simulated verdicts for infection regression tests. Confirm cleanup failure preserves the unavailable state.
- [ ] Run the [identity checks](SECURITY.md#external-sign-in-checks) for each configured connector. Record live and simulated results separately.

## Published candidate and rollback

- [ ] For a beta, publish as a pre-release and verify that the stable release and Docker `latest` are unchanged. Verify the versioned image and `beta` resolve to the same digest. Confirm AMD64 and ARM64 manifests.
- [ ] On each supported architecture, seed a disposable version of the last stable instance with an account, reverse link and known file. Stop it and back up the data and settings. Recreate it with the candidate image using the same volumes. Check migration logs, health, sign-in, link use count and downloaded bytes. Recreate the candidate once more and repeat the checks.
- [ ] Restore the backup to separate volumes with the previous image. Verify the account, link and file before recommending the upgrade. Preserve the original backup.
- [ ] Verify the deployed version in the admin UI, remove test data, check release labels and link the final CI runs. If a check fails, pause promotion and record recovery steps.
