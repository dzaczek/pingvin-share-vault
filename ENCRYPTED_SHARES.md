# Encrypted shares

Available from 2026.12.0-beta.12. The upgrade adds SQLite columns for the user permission, encrypted mode and original file size. Existing accounts, including administrators, start with the permission off. Existing shares keep their current format. Do not mount this database or storage in a previous release.

## Setup

1. Configure HTTPS, local file storage, a single backend process per data volume and a working ClamAV daemon. Check the scanner's stream and file size limits against the largest allowed file. Use a disposable instance for testing.
2. Reserve temporary space for **the entire clear share** in addition to the stored ciphertext. The default quarantine is `pingvin-quarantine` under the OS temporary directory. If the container has a small `/tmp` mount, set `ENCRYPTED_QUARANTINE_DIR` to a dedicated writable volume. Keep it private to the application UID, outside the web root, share storage, snapshots and backups. For example, with Podman and a prepared host directory owned by the container user, add the following to the application service.

   ```yaml
   environment:
     ENCRYPTED_QUARANTINE_DIR: /var/lib/vault-scan
   volumes:
     - ${PINGVIN_SCAN_DIR}:/var/lib/vault-scan:rw,Z
   ```

3. In **Admin → Users**, grant both share creation and **Allow encrypted shares**. A sender selects **Encrypt files** for a new regular share. Existing share passwords and expiration still apply. Copy the full link after scanning and deliver it manually. Closing the page loses the sender's copy. Revocation prevents new uploads and publication of in-progress transfers. It does not recall links already delivered.

## Quarantine limits and labels

The sender's share size limit (or the instance maximum when unset) is a combined budget for all of that sender's encrypted uploads awaiting a scan. The account's remaining storage quota also applies. Both limits use stored bytes, including 64 bytes per frame. The temporary clear copy consumes disk space but is never billed twice. For example, with a 1 GiB share limit and 600 MiB awaiting a scan, up to 424 MiB of stored data can enter quarantine if the account and disk have enough room.

Creation checks an estimate from the declared size. It does not reserve space. Each chunk is checked against current usage, including unfinished files. Multiple files can require more frames than the initial estimate. Successful scans release the quarantine budget while the encrypted files still count toward account storage. The application cannot enlarge a temporary volume or raise ClamAV limits.

A violet lock badge marked **Encrypted** identifies encrypted shares in the sender and administrator lists, account details, upload status and download view. Password protection and scan status are separate indicators.

## Privacy and integrity

The browser generates a new 256-bit AES-GCM key per share. The sender transfers roughly twice the file size. The server and TLS-terminating proxies can see the clear copy during upload. This is **not end-to-end encryption**. Avoid body logging, caching or disk spooling by intermediary proxies. Deletion unlinks temporary files and does not guarantee forensic erasure.

Only encrypted file contents, frame headers and metadata remain after a successful scan. Names, sizes, descriptions, identities and per-chunk SHA-256 digests are visible. Digests may reveal matches to known data. Treat the full link as a secret. Its `#key=` fragment is available to the browser, page scripts, history and anyone with a copy. The application cannot reconstruct it.

Without the key, the server cannot prove that the two copies match. A clean verdict applies to the submitted clear copy. The official download client checks the authenticated decrypted bytes against the digest derived from that copy and discards the download on mismatch. Custom clients must perform the same checks. This design assumes a trusted server and client code.

## Transfer and cleanup

- Set `encrypted: true` when creating a share and send paired binary chunks with `encrypted=v1` on the existing upload endpoint. Each request carries a 12-byte nonce, ciphertext including a 16-byte tag, then the clear bytes. The browser caps clear chunks at 4 MiB and reduces them to fit the configured HTTP chunk limit. Retries reuse identical bytes.
- The stored frame contains the original length (four bytes, big endian), server SHA-256, nonce, ciphertext and tag. Nonces encode a zero word, file ordinal and chunk index in big endian. Authenticated data binds the format, share and file IDs, index and final flag. Stored overhead counts toward quotas.
- After completion the sender polls `GET /api/shares/:id/encrypted-status`. The server requires clean results for every file and successful clear-copy cleanup before publication. Infection, unavailable scanning or revoked permissions prevent publication. The files are deleted at once, the verdict stays readable for the sender until the next cleanup. Cleanup failures are retried every ten minutes. Unfinished uploads are removed after one hour of inactivity or at backend restart. Interrupted scans are discarded at startup.
- Download one file at a time. Streaming saves require a browser with the File System Access API. Other browsers can save files up to 128 MiB using memory. S3, reverse uploads, email delivery, ZIP, previews, editing and rescanning are unavailable in encrypted mode.

Before deployment, run an independent review and a test with the intended ClamAV configuration, proxy chain and storage limits.
