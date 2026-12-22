export default {
  "sealed.badge": "Encrypted",
  "admin.users.edit.permissions.allow-encrypted": "Allow encrypted shares",
  "admin.users.edit.permissions.allow-encrypted.description":
    "Optional for signed-in senders using local storage. Requires ClamAV.",
  "sealed.enable": "Encrypt files",
  "sealed.warning":
    "The browser sends both copies. The server scans the clear copy with ClamAV, then deletes it. Names and sizes remain visible. Copy the full link yourself. A lost key cannot be recovered.",
  "sealed.failed":
    "The upload did not finish. The share was not published. Check your connection and try again.",
  "sealed.infected":
    "The virus scanner found malware. The share was not published and the files were deleted.",
  "sealed.unscanned":
    "The virus scanner could not check a file, it may be larger than the scanner accepts. The share was not published. Ask the administrator to check ClamAV and its size limits.",
  "admin.scannerMissing":
    "The virus scanner (ClamAV) does not answer. Encrypted shares cannot be sent until it is back.",
  "sealed.scan": "Scanning the clear copy…",
  "sealed.ready": "Your encrypted link",
  "sealed.keep":
    "Save the entire link before closing this page. Anyone with it has the key. It cannot be retrieved from your account.",
  "sealed.close": "Clear link and start over",
  "sealed.copied": "Copied",
  "sealed.title": "Encrypted share",
  "sealed.check":
    "Your browser decrypts the download and checks it against the copy scanned by ClamAV.",
  "sealed.save": "Decrypt and save",
  "sealed.missing": "Open the full link including #key= from the sender.",
  "sealed.invalid":
    "Could not verify the file. Check your key and connection. The download was discarded.",
  "sealed.browser":
    "For files above 128 MiB use a desktop browser supporting streaming saves, such as Chrome or Edge.",
  "share.gallery": "Photo gallery",
  "upload.sharedError": "Could not open shared files. Select them again.",

  "reverse.private": "Private description",
  "reverse.easy": "Upload immediately when files are selected",
  "reverse.sent": "Files sent",
  "share.generate": "Generate password",

  // Navbar
  "navbar.upload": "Upload",
  "navbar.signin": "Sign in",
  "navbar.home": "Home",
  "navbar.signup": "Sign up",

  "navbar.links.shares": "My shares",
  "navbar.links.reverse": "Reverse shares",
  "navbar.links.received": "Received shares",

  "navbar.avatar.account": "My account",
  "navbar.avatar.admin": "Administration",
  "navbar.avatar.signout": "Sign out",
  // END navbar

  // Footer
  "footer.poweredBy": "Powered by",
  // END footer

  // /
  "home.title": "A <h>self-hosted</h> file sharing platform.",

  "home.description":
    "Do you really want to put your personal files in the hands of third parties like WeTransfer?",
  "home.bullet.a.name": "Self-Hosted",
  "home.bullet.a.description": "Host Pingvin Share on your own machine.",
  "home.bullet.b.name": "Privacy",
  "home.bullet.b.description":
    "Your files are yours and will never be accessed by third parties.",
  "home.bullet.c.name": "No annoying file size limit",
  "home.bullet.c.description":
    "Upload files as large as you want. Your available storage is the only limit.",

  "home.button.start": "Get started",
  "home.button.source": "Source code",
  // END /

  // /auth/signin
  "signin.title": "Welcome back",
  "signin.description": "You don't have an account yet?",
  "signin.button.signup": "Sign up",
  "signin.input.email-or-username": "Email or username",
  "signin.input.email-or-username.placeholder": "Your email or username",
  "signin.input.password": "Password",
  "signin.input.password.placeholder": "Your password",
  "signin.button.submit": "Sign in",
  "signIn.notify.totp-required.title": "Two-factor authentication required",
  "signIn.notify.totp-required.description":
    "Please enter your two-factor authentication code",
  "signIn.oauth.or": "OR",
  "signIn.oauth.signInWith": "Sign in with",
  "signIn.oauth.github": "GitHub",
  "signIn.oauth.google": "Google",
  "signIn.oauth.microsoft": "Microsoft",
  "signIn.oauth.discord": "Discord",
  "signIn.oauth.oidc": "OpenID",

  // END /auth/signin

  // /auth/signup
  "signup.title": "Create an account",
  "signup.description": "Already have an account?",
  "signup.button.signin": "Sign in",
  "signup.input.displayName": "Display name",
  "signup.input.displayName.placeholder": "Your display name",
  "signup.input.username": "Username",
  "signup.input.username.placeholder": "Your username",
  "signup.input.email": "Email",
  "signup.input.email.placeholder": "Your email",
  "signup.button.submit": "Let's get started",

  // /auth/verify
  "verify.title": "Verify Account",
  "verify.success": "Your account has been verified. You can now sign in.",
  "verify.error": "The verification link is invalid or has expired.",
  "verify.button.signin": "Go to Sign In",
  "verify.info.title": "Account Verification",
  "verify.info.description":
    "We sent a verification link to your email address. Open it to activate your account.",
  "verify.info.note":
    "If you don't receive the email within a few minutes, please check your spam folder.",
  "verify.info.resend.button": "Resend verification email",
  "verify.info.resend.success": "Verification email resent successfully.",
  "verify.info.resend.error": "Failed to resend verification email.",

  // END /auth/signup

  // /auth/totp
  "totp.title": "TOTP Authentication",
  "totp.button.signIn": "Sign in",

  // END /auth/totp

  // /auth/reset-password
  "resetPassword.title": "Forgot your password?",
  "resetPassword.description": "Enter your email to reset your password.",
  "resetPassword.notify.success":
    "If the email address exists, a password reset link has been sent.",
  "resetPassword.button.back": "Back to sign in page",
  "resetPassword.text.resetPassword": "Reset password",
  "resetPassword.text.enterNewPassword": "Enter your new password",
  "resetPassword.input.password": "New password",
  "resetPassword.notify.passwordReset":
    "Your password has been successfully reset.",

  // /account
  "account.title": "My account",

  "account.card.info.title": "Account info",
  "account.card.info.displayName": "Display name",
  "account.card.info.username": "Username",
  "account.card.info.email": "Email",
  "account.notify.info.success": "Account updated successfully",
  "account.notify.info.confirm-email":
    "Account updated. Open the link we sent to the new address to confirm it",

  "account.card.password.title": "Password",
  "account.card.password.old": "Old password",
  "account.card.password.new": "New password",
  "account.card.password.noPasswordSet":
    "You do not have a password set. Create one to sign in with your email and password.",
  "account.notify.password.success": "Password changed successfully",

  "account.card.oauth.title": "Social login",
  "account.card.oauth.github": "GitHub",
  "account.card.oauth.google": "Google",
  "account.card.oauth.microsoft": "Microsoft",
  "account.card.oauth.discord": "Discord",
  "account.card.oauth.oidc": "OpenID",
  "account.card.oauth.link": "Link",
  "account.card.oauth.unlink": "Unlink",
  "account.card.oauth.unlinked": "Unlinked",
  "account.modal.unlink.title": "Unlink account",
  "account.modal.unlink.description":
    "Unlinking your social accounts may prevent access if you do not remember your login credentials.",
  "account.notify.oauth.unlinked.success": "Unlinked successfully",

  "account.card.security.title": "Security",
  "account.card.security.totp.enable.description":
    "Enter your current password to enable TOTP.",
  "account.card.security.totp.disable.description":
    "Enter your current password to disable TOTP",
  "account.card.security.totp.button.start": "Start",
  "account.modal.totp.title": "Enable TOTP",
  "account.modal.totp.step1": "Step 1: Add your authenticator",
  "account.modal.totp.step2": "Step 2: Validate your code",
  "account.modal.totp.enterManually": "Enter manually",
  "account.modal.totp.code": "Code",
  "common.button.clickToCopy": "Click to copy",
  "common.button.showQRCode": "Show QR code",
  "account.modal.totp.verify": "Verify",
  "account.notify.totp.disable": "TOTP disabled successfully",
  "account.notify.totp.enable": "TOTP enabled successfully",

  "account.card.language.title": "Language",
  "account.card.language.description":
    "The project is translated by the community. Some languages might be incomplete.",
  "account.card.color.title": "Color scheme",

  // ThemeSwitcher.tsx
  "account.theme.dark": "Dark",
  "account.theme.light": "Light",
  "account.theme.system": "System",
  "account.theme.style": "Style",
  "account.theme.style.default": "Instance default",
  "account.theme.style.standard": "Standard",
  "account.theme.style.glass": "Glass",
  "account.theme.style.precision": "Precision",
  "account.theme.glass.upload-panel.on": "On",
  "account.theme.glass.upload-panel.off": "Off",

  "account.button.delete": "Delete Account",
  "account.modal.delete.title": "Delete Account",
  "account.modal.delete.description":
    "Do you really want to delete your account including all your active shares?",
  // END /account

  // /account/shares
  "account.shares.title": "My shares",
  "account.shares.title.empty": "It's empty here 👀",
  "account.shares.description.empty": "You don't have any shares.",
  "account.shares.button.create": "Create one",

  "account.shares.info.title": "Share information",
  "account.shares.button.edit": "Add/Remove Files",
  "account.shares.table.id": "ID",
  "account.shares.table.name": "Name",
  "account.shares.table.description": "Description",
  "account.shares.table.visitors": "Visitors",
  "account.shares.table.expiresAt": "Expires on",
  "account.shares.table.createdAt": "Created on",
  "account.shares.table.size": "Size",
  "account.shares.table.password-protected": "Password protected",
  "account.shares.table.recipients": "Recipients",
  "account.shares.table.restricted-to-recipients":
    "Restricted to recipients only",
  "account.shares.table.shared-with-recipients": "Shared with recipients",
  "account.shares.table.visitor-count": "{count} of {max}",
  "account.shares.table.expiry-never": "Never",

  "account.shares.modal.share-informations": "Share information",
  "account.shares.modal.share-link": "Share link",
  "account.shares.modal.edit.password.keep":
    "Leave blank to keep the current password",
  "account.shares.modal.edit.password.remove": "Remove password protection",
  "account.shares.modal.accessLog.title": "Access log",
  "account.shares.modal.accessLog.created": "Created",
  "account.shares.modal.accessLog.viewed": "Viewed",
  "account.shares.modal.accessLog.totalEvents": "{count} events total",
  "account.shares.modal.accessLog.lookup.ipinfo":
    "Look this IP up on ipinfo.io",
  "account.shares.modal.accessLog.lookup.virustotal":
    "Check this IP on VirusTotal",

  "account.shares.modal.delete.title": "Delete share: {share}",
  "account.shares.modal.delete.description":
    "Do you really want to delete this share?",

  // END /account/shares

  // /account/received
  "account.received-shares.title": "Received shares",
  "account.received-shares.title.empty": "No shares received yet",
  "account.received-shares.description.empty":
    "Shares sent to your email address will appear here.",
  "account.received-shares.table.from": "From",
  "account.received-shares.button.open": "Open",
  // END /account/received

  // /account/reverseShares
  "account.reverseShares.title": "Reverse shares",
  "account.reverseShares.description":
    "A reverse share generates a unique URL that external users can use to create a share.",

  "account.reverseShares.title.empty": "It's empty here 👀",
  "account.reverseShares.description.empty":
    "You don't have any reverse shares.",
  "account.reverseShares.description.not-allowed":
    "Your account does not have permission to create reverse shares.",

  // showCreateReverseShareModal.tsx
  "account.reverseShares.modal.title": "Create reverse share",
  "account.reverseShares.modal.expiration.label": "Expiration",
  "account.reverseShares.modal.expiration.minute-singular": "Minute",
  "account.reverseShares.modal.expiration.minute-plural": "Minutes",
  "account.reverseShares.modal.expiration.hour-singular": "Hour",
  "account.reverseShares.modal.expiration.hour-plural": "Hours",
  "account.reverseShares.modal.expiration.day-singular": "Day",
  "account.reverseShares.modal.expiration.day-plural": "Days",
  "account.reverseShares.modal.expiration.week-singular": "Week",
  "account.reverseShares.modal.expiration.week-plural": "Weeks",
  "account.reverseShares.modal.expiration.month-singular": "Month",
  "account.reverseShares.modal.expiration.month-plural": "Months",
  "account.reverseShares.modal.expiration.year-singular": "Year",
  "account.reverseShares.modal.expiration.year-plural": "Years",

  "account.reverseShares.modal.max-size.label": "Max share size",

  "account.reverseShares.modal.send-email": "Send email notifications",
  "account.reverseShares.modal.send-email.description":
    "Sends you an email notification when a share is created with this reverse share link.",

  "account.reverseShares.modal.simplified": "Simple mode",
  "account.reverseShares.modal.simplified.description":
    "Simplify uploads for the person sharing files with you. They can only customize the share name and description.",

  "account.reverseShares.modal.public-access": "Public access",
  "account.reverseShares.modal.public-access.description":
    "Make shares created with this reverse share public. If disabled, only you and the share creator can view them.",

  "account.reverseShares.modal.max-use.label": "Max uses",
  "account.reverseShares.modal.max-use.description":
    "The maximum number of times this URL can be used.",
  "account.reverseShare.never-expires": "This reverse share will never expire.",
  "account.reverseShare.expires-on":
    "This reverse share will expire on {expiration}.",

  "account.reverseShares.table.no-shares": "No shares created yet",
  "account.reverseShares.table.count.singular": "share",
  "account.reverseShares.table.count.plural": "shares",
  "account.reverseShares.table.shares": "Shares",
  "account.reverseShares.table.remaining": "Remaining uses",
  "account.reverseShares.table.max-size": "Max share size",
  "account.reverseShares.table.expires": "Expires at",

  "account.reverseShares.modal.reverse-share-link": "Reverse share link",

  "account.reverseShares.modal.delete.title": "Delete reverse share",
  "account.reverseShares.modal.delete.description":
    "Do you really want to delete this reverse share and all associated shares?",

  // END /account/reverseShares

  // /admin
  "admin.title": "Administration",
  "admin.button.users": "User management",
  "admin.button.shares": "Share management",
  "admin.button.config": "Configuration",
  "admin.button.auditLogs": "Audit log",
  "admin.button.s31": "Access protection",
  "admin.button.stats": "Statistics",
  "admin.version": "Version",
  // END /admin

  // /admin/users
  "admin.users.title": "User management",
  "admin.users.table.displayName": "Display name",
  "admin.users.table.username": "Username",
  "admin.users.table.email": "Email",
  "admin.users.table.admin": "Admin",
  "admin.users.table.storageQuota": "Storage quota",
  "admin.users.table.maxShareSize": "Max share size",

  "admin.users.edit.tabs.general": "General",
  "admin.users.edit.tabs.permissions": "Permissions",
  "admin.users.edit.update.title": "Edit user: {username}",
  "admin.users.edit.update.admin-privileges": "Admin privileges",
  "admin.users.edit.update.email-verified": "Email verified",
  "admin.users.edit.permissions.allow-share": "Allow creating shares",
  "admin.users.edit.permissions.allow-share.description":
    "Whether this user is allowed to upload and create new shares",
  "admin.users.edit.permissions.allow-reverse-share":
    "Allow creating reverse shares",
  "admin.users.edit.permissions.allow-reverse-share.description":
    "Whether this user is allowed to generate reverse share links",
  "admin.users.edit.permissions.custom-max-shares": "Max active shares limit",
  "admin.users.edit.permissions.custom-max-shares.description":
    "Limit the maximum number of concurrent active shares this user can have",
  "admin.users.edit.permissions.custom-max-reverse-shares":
    "Max active reverse shares limit",
  "admin.users.edit.permissions.custom-max-reverse-shares.description":
    "Limit the maximum number of concurrent active reverse shares this user can have",
  "admin.users.edit.update.custom-share-size-limit": "Custom share size limit",
  "admin.users.edit.update.custom-share-size-limit.description":
    "Override the global upload limit for this user",
  "admin.users.edit.update.custom-storage-quota-limit": "Custom storage quota",
  "admin.users.edit.update.custom-storage-quota-limit.description":
    "Limit the user's total storage usage across active shares",
  "admin.users.edit.update.change-password.title": "Change password",
  "admin.users.edit.update.change-password.field": "New password",
  "admin.users.edit.update.change-password.button": "Save new password",
  "admin.users.edit.update.notify.password.success":
    "Password changed successfully",

  "admin.users.edit.delete.title": "Delete user: {username}?",
  "admin.users.edit.delete.description":
    "Do you really want to delete this user and all their shares?",

  // showCreateUserModal.tsx
  "admin.users.modal.create.title": "Create user",
  "admin.users.modal.create.displayName": "Display name",
  "admin.users.modal.create.username": "Username",
  "admin.users.modal.create.email": "Email",
  "admin.users.modal.create.password": "Password",
  "admin.users.modal.create.manual-password": "Set password manually",
  "admin.users.modal.create.manual-password.description":
    "If disabled, the user will receive an email with a link to set their password.",
  "admin.users.modal.create.custom-share-size-limit": "Custom share size limit",
  "admin.users.modal.create.custom-share-size-limit.description":
    "Override the global upload limit for this user",
  "admin.users.modal.create.custom-storage-quota-limit": "Custom storage quota",
  "admin.users.modal.create.custom-storage-quota-limit.description":
    "Limit the user's total storage usage across active shares",
  "admin.users.modal.create.admin": "Admin privileges",
  "admin.users.modal.create.admin.description":
    "If checked, the user will be able to access the admin panel.",

  // END /admin/users

  // /admin/users/[id]
  "admin.userOverview.not-found": "This account could not be loaded",
  "admin.userOverview.created": "Account created {date}",
  "admin.userOverview.badge.totp": "2FA on",
  "admin.userOverview.badge.no-totp": "No 2FA",
  "admin.userOverview.badge.inactive": "Not activated",
  "admin.userOverview.badge.no-password": "No password",
  "admin.userOverview.stat.storage": "Storage",
  "admin.userOverview.stat.storage.of": "of {quota} quota",
  "admin.userOverview.stat.storage.no-quota": "No quota",
  "admin.userOverview.stat.shares": "Active shares",
  "admin.userOverview.stat.shares.hint":
    "{expired, plural, other {# expired}}, {reverse, plural, one {# reverse share} other {# reverse shares}}",
  "admin.userOverview.stat.last-login": "Last login",
  "admin.userOverview.stat.last-login.hint":
    "{failed, plural, one {# failed login} other {# failed logins}} in 30 days",
  "admin.userOverview.stat.devices": "Devices",
  "admin.userOverview.stat.devices.hint":
    "{ips, plural, one {# IP address} other {# IP addresses}}, {sessions, plural, one {# active session} other {# active sessions}}",
  "admin.userOverview.permissions":
    "Shares {share} · Reverse shares {reverse} · Max shares {maxShares} · Max reverse shares {maxReverseShares} · Max share size {shareSize}",
  "admin.userOverview.tab.shares": "Shares",
  "admin.userOverview.tab.logins": "Logins",
  "admin.userOverview.tab.uploads": "Uploads",
  "admin.userOverview.tab.downloads": "Downloads",
  "admin.userOverview.tab.files-of": "Downloads of their files",
  "admin.userOverview.tab.identities": "Devices and IPs",
  "admin.userOverview.tab.sessions": "Sessions",
  "admin.userOverview.files-of.description":
    "Who opened, previewed or downloaded the shares of this account. Their own visits are left out.",
  "admin.userOverview.shares.none": "No shares",
  "admin.userOverview.shares.share": "Share",
  "admin.userOverview.shares.created": "Created",
  "admin.userOverview.shares.expires": "Expires",
  "admin.userOverview.shares.files": "Files",
  "admin.userOverview.shares.size": "Size",
  "admin.userOverview.shares.views": "Views",
  "admin.userOverview.shares.state": "State",
  "admin.userOverview.shares.expired": "Expired",
  "admin.userOverview.shares.blocked": "Blocked",
  "admin.userOverview.shares.password": "Password",
  "admin.userOverview.reverse-shares": "Reverse shares",
  "admin.userOverview.reverse-shares.created": "Created",
  "admin.userOverview.reverse-shares.expires": "Shares expire",
  "admin.userOverview.reverse-shares.uses-left": "Uses left",
  "admin.userOverview.reverse-shares.max-size": "Max size",
  "admin.userOverview.reverse-shares.received": "Received",
  "admin.userOverview.identities.deviceId": "Devices",
  "admin.userOverview.identities.visitorId": "Fingerprints",
  "admin.userOverview.identities.ipAddress": "IP addresses",
  "admin.userOverview.identities.value": "Value",
  "admin.userOverview.identities.events": "Events",
  "admin.userOverview.identities.first-seen": "First seen",
  "admin.userOverview.identities.last-seen": "Last seen",
  "admin.userOverview.sessions.none": "No active sessions",
  "admin.userOverview.sessions.created": "Signed in",
  "admin.userOverview.sessions.expires": "Expires",
  "admin.userOverview.sessions.method": "Method",
  "admin.userOverview.sessions.password": "Password",
  "admin.userOverview.sessions.revoke": "Sign out everywhere",
  "admin.userOverview.sessions.revoke.title":
    "Sign this account out everywhere?",
  "admin.userOverview.sessions.revoke.description":
    "Every session of this account ends right away, on every device. The account itself stays, and it can sign in again.",
  "admin.userOverview.sessions.revoke.done":
    "{count, plural, one {# session ended} other {# sessions ended}}",
  // END /admin/users/[id]

  // /admin/stats
  "admin.stats.title": "Statistics",
  "admin.stats.period": "{days} days",
  "admin.stats.history":
    "The history comes from the audit log, which {retention}. Its oldest entry is from {oldest}. Days are in UTC.",
  "admin.stats.history.retention": "keeps entries for {days} days",
  "admin.stats.history.forever": "keeps entries forever",
  "admin.stats.history.disabled":
    "The audit log is turned off, so there is no history. Only what is stored right now is shown.",
  "admin.stats.now": "Right now",
  "admin.stats.in-period": "Last {days} days",
  "admin.stats.users": "Users",
  "admin.stats.users.hint":
    "{admins, plural, one {# admin} other {# admins}}, {new} new",
  "admin.stats.shares": "Active shares",
  "admin.stats.shares.hint": "{new} new in this period",
  "admin.stats.files": "Files",
  "admin.stats.storage": "Storage used",
  "admin.stats.uploads": "Uploads",
  "admin.stats.downloads": "Downloads",
  "admin.stats.views": "Share views",
  "admin.stats.logins": "Logins",
  "admin.stats.logins.hint": "{failed} failed",
  "admin.stats.chart.activity": "Activity per day",
  "admin.stats.chart.volume": "Uploaded per day",
  "admin.stats.chart.logins": "Logins and sign ups per day",
  "admin.stats.chart.storage": "Storage by user",
  "admin.stats.series.uploads": "Uploads",
  "admin.stats.series.downloads": "Downloads",
  "admin.stats.series.views": "Views",
  "admin.stats.series.shares": "New shares",
  "admin.stats.series.uploadBytes": "Uploaded",
  "admin.stats.series.logins": "Logins",
  "admin.stats.series.failedLogins": "Failed logins",
  "admin.stats.series.users": "New users",
  "admin.stats.series.storage": "Storage",
  "admin.stats.top": "Top users",
  "admin.stats.top.storage": "Storage",
  "admin.stats.top.storage.hint": "What their active shares hold right now.",
  "admin.stats.top.shares": "Shares",
  "admin.stats.top.shares.hint": "Active shares right now.",
  "admin.stats.top.files": "Files",
  "admin.stats.top.files.hint": "Files in their active shares right now.",
  "admin.stats.top.uploads": "Uploaded",
  "admin.stats.top.uploads.hint": "What they uploaded in this period.",
  "admin.stats.top.downloads": "Downloads",
  "admin.stats.top.downloads.hint":
    "How often their files were downloaded in this period. Shares that are already deleted do not count.",
  "admin.stats.top.files-count":
    "{count, plural, one {# file} other {# files}}",
  "admin.stats.shards": "Shards",
  "admin.stats.shards.shard": "Shard",
  "admin.stats.shards.bytes": "Uploaded",
  "admin.stats.shards.last-seen": "Last activity",
  "admin.stats.empty": "Nothing yet",

  // /admin/auditLogs
  "admin.auditLogs.title": "Audit log",
  "admin.auditLogs.disabled":
    "Audit logging is turned off in Security settings. Nothing new is recorded, older entries stay until the retention removes them.",
  "admin.auditLogs.tab.timeline": "Timeline",
  "admin.auditLogs.tab.identity": "Trail",
  "admin.auditLogs.tab.shards": "Shards",
  "admin.auditLogs.filter.action": "All actions",
  "admin.auditLogs.filter.identity": "ID or IP address",
  "admin.auditLogs.live": "Live",
  "admin.auditLogs.loadMore": "Load more",
  "admin.auditLogs.empty": "No entries",
  "admin.auditLogs.table.time": "Time",
  "admin.auditLogs.table.action": "Action",
  "admin.auditLogs.table.user": "User",
  "admin.auditLogs.table.visitor": "Fingerprint",
  "admin.auditLogs.table.device": "Device",
  "admin.auditLogs.table.ip": "IP",
  "admin.auditLogs.table.resource": "Resource",
  "admin.auditLogs.table.share": "Share",
  "admin.auditLogs.table.shard": "Shard",
  "admin.auditLogs.table.details": "Details",
  "admin.auditLogs.table.time.description":
    "When the server wrote the entry. Hover the time to see the browser user agent.",
  "admin.auditLogs.table.action.description":
    "What happened: a login, an upload, a download, a preview or a share view.",
  "admin.auditLogs.table.user.description":
    "The signed in account. Empty for guests. The email stays even after the account is deleted.",
  "admin.auditLogs.table.visitor.description":
    "A hash of how the browser looks: screen, languages, time zone, GPU and how it draws text. It survives cleared cookies, but it changes after a browser update and two devices of the same model share it.",
  "admin.auditLogs.table.device.description":
    "A random ID this browser got on its first visit, kept in a cookie. It tells apart two devices of the same model, but it is gone when the cookies are cleared.",
  "admin.auditLogs.table.ip.description":
    "The address the request came from, as seen behind the proxy.",
  "admin.auditLogs.table.resource.description":
    "The file or share the action was about.",
  "admin.auditLogs.table.details.description":
    "Extra data of the action, such as size and storage, plus the share and the shard that handled it.",
  "admin.auditLogs.shards.storage": "Storage",
  "admin.auditLogs.shards.count": "Events",
  "admin.auditLogs.shards.bytes": "Data",
  "admin.auditLogs.shards.lastSeen": "Last event",
  // END /admin/auditLogs

  // /admin/shares
  "admin.shares.title": "Share management",
  "admin.shares.diskUsage": "Disk Usage",
  "admin.shares.table.id": "Share ID",
  "admin.shares.table.username": "Creator",
  "admin.shares.table.visitors": "Visitors",
  "admin.shares.table.expires": "Expires on",
  "admin.shares.table.deletes": "Deletes on",
  "admin.shares.table.removed": "Removed",
  "admin.shares.table.scan": "Scan",
  "admin.shares.scan.pending": "Waiting for antivirus scan",
  "admin.shares.scan.clean": "Scanned - no threats found",
  "admin.shares.scan.failed": "Antivirus scan failed or ClamAV is unreachable",
  "admin.shares.scan.infected": "Scanned - malicious file(s) found",
  "admin.shares.block.block": "Block share",
  "admin.shares.block.unblock": "Unblock share",
  "admin.shares.block.action": "Block",
  "admin.shares.block.badge": "Blocked",
  "admin.shares.block.title": "Block share: {id}",
  "admin.shares.block.description":
    "The files stay on the server so you can still look into them, but only admins will be able to open the share. Everyone else, the owner included, gets a not found.",
  "admin.shares.block.reason": "Reason",
  "admin.shares.block.reason.placeholder": "Only visible to admins",
  "admin.shares.block.no-reason": "No reason given",
  "admin.shares.block.blocked": "Share blocked",
  "admin.shares.block.unblocked": "Share unblocked",
  "admin.shares.scan.rescan": "Scan again",
  "admin.shares.scan.rescan.started":
    "Scan queued, the status updates once it finishes",

  "admin.shares.edit.delete.title": "Delete share: {id}",
  "admin.shares.edit.delete.description":
    "Do you really want to delete this share?",

  "admin.shares.search": "Search",
  "admin.shares.filter.quickRange": "Created in the last...",
  "admin.shares.filter.range.15m": "Last 15 minutes",
  "admin.shares.filter.range.1h": "Last hour",
  "admin.shares.filter.range.6h": "Last 6 hours",
  "admin.shares.filter.range.12h": "Last 12 hours",
  "admin.shares.filter.range.1d": "Last day",
  "admin.shares.filter.range.2d": "Last 2 days",
  "admin.shares.filter.range.3d": "Last 3 days",
  "admin.shares.filter.range.7d": "Last 7 days",
  "admin.shares.filter.range.older7d": "Older than 7 days",
  "admin.shares.filter.createdFrom": "Created from",
  "admin.shares.filter.createdTo": "Created to",
  "admin.shares.refresh": "Refresh",
  "admin.shares.refresh.now": "Refresh now",
  "admin.shares.button.delete-selected": "Delete selected ({count})",
  "admin.shares.modal.delete-selected.title": "Delete {count} shares",
  "admin.shares.modal.delete-selected.description":
    "Do you really want to delete these shares?",
  "admin.shares.notify.bulk-delete-failed":
    "Could not delete {failed} of {total} shares, the list has been refreshed",

  // END /admin/shares

  // /upload
  "upload.title": "Upload",

  "upload.notify.confirm-leave":
    "Are you sure you want to leave this page? Your upload will be canceled.",
  "upload.notify.generic-error":
    "An error occurred while finishing your share.",
  "upload.notify.count-failed": "{count} files failed to upload. Trying again.",
  "upload.notify.duplicate-skipped": "Skipped duplicate file: {name}",
  "upload.reverse-share.error.invalid.title": "Invalid reverse share link",
  "upload.reverse-share.error.invalid.description":
    "This link has no remaining uses or is invalid.",
  "upload.error.not-allowed.title": "Share creation not permitted",
  "upload.error.not-allowed.description":
    "Your account does not have permission to upload or create shares.",

  // Dropzone.tsx
  "upload.dropzone.title": "Upload files",
  "upload.dropzone.description.mobile":
    "Tap here to select individual files, photos, or videos. To upload a folder, use the button below. Maximum total upload size: {maxSize}.",
  "upload.dropzone.description.mobile.no-folder":
    "Tap here to select individual files, photos, or videos. Maximum total upload size: {maxSize}.",
  "upload.dropzone.description.desktop":
    "Click here or drag and drop individual files, photos, or videos. Use the button below to upload a folder, or press {shortcut} to upload from your clipboard. Maximum total upload size: {maxSize}.",
  "upload.dropzone.description.desktop.no-folder":
    "Click here or drag and drop individual files, photos, or videos, or press {shortcut} to upload from your clipboard. Maximum total upload size: {maxSize}.",
  "upload.dropzone.notify.file-too-big":
    "Your files exceed the maximum share size of {maxSize}.",
  "upload.dropzone.glass.files.title": "Files",
  "upload.dropzone.glass.files.description":
    "Click to choose files, photos or videos, or drop them here.",
  "upload.dropzone.glass.files.description.mobile":
    "Tap to choose files, photos or videos.",
  "upload.dropzone.glass.folder.title": "Folder",
  "upload.dropzone.glass.folder.description":
    "Click to choose a whole folder, or drop one here.",
  "upload.dropzone.glass.folder.description.mobile":
    "Tap to choose a whole folder.",
  "share.precision.from": "Shared by {name}",
  "upload.precision.add-files": "Add files",
  "upload.precision.add-folder": "Add a folder",
  "upload.precision.files-hint":
    "Or drop files anywhere on the page. Up to {maxSize} per share.",
  "upload.precision.folder-hint": "Keeps the folder structure in the share.",
  "upload.precision.drop": "Drop to add your files",
  "upload.precision.summary":
    "{count, plural, one {# file} other {# files}}, {size} of {max}",
  "upload.precision.uploading": "Sending your files",
  "upload.precision.progress": "{done} of {total}",
  "upload.precision.done": "You're done!",
  "upload.dropzone.glass.hint":
    "Press {shortcut} to upload from your clipboard. Maximum total upload size: {maxSize}.",
  "upload.dropzone.glass.hint.mobile": "Maximum total upload size: {maxSize}.",
  "upload.button.folder": "Upload folder",
  "upload.button.folder.append": "Append folder",
  "upload.button.add": "Add to upload",

  // FileList.tsx
  "upload.filelist.name": "Name",
  "upload.filelist.size": "Size",
  "upload.filelist.estimating": "Estimating...",
  "upload.filelist.remaining": "{time} remaining",

  // showCreateUploadModal.tsx
  "upload.modal.title": "Create Share",
  "upload.modal.link.error.invalid":
    "Can only contain letters, numbers, underscores, and hyphens",
  "upload.modal.link.error.taken": "This link is already in use",
  "upload.modal.link.error.s3-session-not-found": "S3 upload session not found",
  "upload.modal.link.error.s3-etag-missing":
    "Missing ETag header in S3 response. Ensure CORS exposes the ETag header.",
  "upload.modal.not-signed-in": "You're not signed in",
  "upload.modal.not-signed-in-description":
    "You will not be able to delete your share or view its visitor count.",

  "upload.modal.expires.never": "never",
  "upload.modal.expires.never-long": "Permanent share",
  "upload.modal.expires.error.too-long":
    "Expiration date exceeds the maximum of {max}.",

  "upload.modal.link.label": "Link",
  "upload.modal.expires.label": "Expiration",
  "upload.modal.expires.minute-singular": "Minute",
  "upload.modal.expires.minute-plural": "Minutes",
  "upload.modal.expires.hour-singular": "Hour",
  "upload.modal.expires.hour-plural": "Hours",
  "upload.modal.expires.day-singular": "Day",
  "upload.modal.expires.day-plural": "Days",
  "upload.modal.expires.week-singular": "Week",
  "upload.modal.expires.week-plural": "Weeks",
  "upload.modal.expires.month-singular": "Month",
  "upload.modal.expires.month-plural": "Months",
  "upload.modal.expires.year-singular": "Year",
  "upload.modal.expires.year-plural": "Years",

  "upload.modal.accordion.name-and-description.title": "Name and description",
  "upload.modal.accordion.name-and-description.name.placeholder": "Name",
  "upload.modal.accordion.name-and-description.description.placeholder":
    "Note for the recipients of this share",

  "upload.modal.accordion.email.title": "Email recipients",
  "upload.modal.accordion.email.placeholder": "Enter email recipients",
  "upload.modal.accordion.email.invalid-email": "Invalid email address",
  "upload.modal.accordion.email.restrict-to-recipients":
    "Restrict access to these recipients only (they must sign in to access it)",

  "upload.modal.accordion.security.title": "Security options",
  "upload.modal.accordion.security.password.label": "Password protection",
  "upload.modal.accordion.security.password.placeholder": "No password",
  "upload.modal.accordion.security.max-views.label": "Maximum views",
  "upload.modal.accordion.security.max-views.placeholder": "No limit",

  // showCompletedUploadModal.tsx
  "upload.modal.completed.never-expires": "This share will never expire.",
  "upload.modal.completed.expires-on":
    "This share will expire on {expiration}.",
  "upload.modal.completed.share-ready": "Share ready",
  "upload.modal.completed.notified-reverse-share-creator":
    "We notified the reverse share creator. You can also share this link with them manually.",

  // END /upload

  // /share/[id]
  "share.title": "Share {shareId}",
  "share.description": "Take a look at what I’ve shared with you!",
  "share.fileCount":
    "{count, plural, =1 {# file} other {# files}} · {size} (zip file may be smaller due to compression)",
  "share.copy-text-contents": "Copy file contents to clipboard",
  "share.file.lookup.virustotal":
    "Check this file on VirusTotal by its sha256. The file is not uploaded anywhere, only its hash is looked up, so an unknown file shows as not found.",
  "share.anonymous-warning.banner.title": "Anonymous share",
  "share.anonymous-warning.banner.description":
    "Nobody was logged in when this share was created, so there is no verified sender. Files here can be spam, a scam, or malware such as a virus. Download them only if you know who sent you this link and why.",
  "share.error.visitor-limit-exceeded.title": "Visitor limit exceeded",
  "share.error.visitor-limit-exceeded.description":
    "The visitor limit for this share has been exceeded.",
  "share.error.removed.title": "Share removed",
  "share.error.not-found.title": "Share not found",
  "share.error.not-found.description":
    "The share you're looking for doesn't exist.",
  "share.error.access-denied.title": "Private share",
  "share.error.access-denied.description":
    "Your account does not have permission to access this share.",
  "share.error.restricted.title": "Restricted share",
  "share.error.restricted.description":
    "This share is restricted to specific recipients. Please log in to access it.",
  "share.error.restricted.button": "Log in",

  "share.modal.password.title": "Password required",
  "share.modal.password.description":
    "Please enter the password to access this share.",
  "share.modal.password": "Password",
  "share.modal.error.invalid-password": "Invalid password",

  "share.modal.anonymous-warning.title": "This share is anonymous",
  "share.modal.anonymous-warning.description":
    "Anyone could have uploaded this file, and nothing here verifies who they are. It may be spam, a scam or phishing attempt, or malware such as a virus or ransomware. Open it only if you know who sent you this link and were expecting this file. Never run it as a program or script, never enable macros in it, and never trust payment details, invoices, or login pages it contains.",
  "share.modal.anonymous-warning.button.countdown": "Download in {seconds}s",
  "share.modal.anonymous-warning.button.ready": "Download",

  "share.button.download-all": "Download all",
  "share.notify.download-all-preparing":
    "The share is being prepared. Please try again in a few minutes.",

  "share.notify.copied-contents": "File contents copied to clipboard",
  "share.notify.copy-too-big-error": "File is too big to copy to clipboard",
  "share.notify.copy-not-supported-error":
    "Copying to clipboard requires a HTTPS connection",

  "share.modal.file-link": "File link",
  "share.table.name": "Name",
  "share.table.size": "Size",

  "share.modal.file-preview.original_file": "View original file",
  "share.modal.file-preview.error.not-supported.title": "Preview not supported",
  "share.modal.file-preview.error.not-supported.description":
    "Previews are not supported for this file type. Download the file to view it.",

  // END /share/[id]

  // /share/[id]/edit
  "share.edit.title": "Edit {shareId}",
  "share.edit.append-upload": "Append file",
  "share.edit.notify.generic-error":
    "An error occurred while finishing your share.",
  "share.edit.notify.save-success": "Share updated successfully",
  // END /share/[id]/edit

  // /imprint
  "imprint.title": "Imprint",
  // END /imprint

  // /privacy
  "privacy.title": "Privacy Policy",
  // END /privacy

  // /admin/config
  "admin.config.warning.smtp-off":
    "A mail feature is on but SMTP is off. Recipients get no mail, and with email verification new accounts cannot be activated.",
  "admin.config.warning.default-over-max":
    "The default expiration is longer than the maximum expiration, so new shares start with a value they cannot keep.",
  "admin.config.secret-saved": "Saved, type to replace it",
  "admin.config.config-file-warning.title": "Configuration file present",
  "admin.config.config-file-warning.description":
    "As you have configured Pingvin Share Vault with a configuration file, these settings cannot be changed through the UI.",
  "admin.config.title": "Configuration",
  "admin.config.category.general": "General",
  "admin.config.category.appearance": "Appearance",
  "admin.config.category.security": "Security & Access",
  "admin.config.category.share": "Share",
  "admin.config.category.cache": "Cache",
  "admin.config.category.email": "Email",
  "admin.config.category.smtp": "SMTP",
  "admin.config.category.oauth": "Social Login",
  "admin.config.general.app-name": "App name",
  "admin.config.general.app-name.description":
    "Name of the application, also available as {appName} in every mail template",
  "admin.config.general.show-auth-buttons": "Show auth buttons",
  "admin.config.general.show-auth-buttons.description":
    "Whether to show sign-in and sign-up buttons on share and upload pages.",
  "admin.config.general.default-language": "Default Language",
  "admin.config.general.default-language.description":
    "This applies to all users. Each user can still choose a language in their profile.",
  "admin.config.general.detect-language-from-browser":
    "Detect language from browser",
  "admin.config.general.detect-language-from-browser.description":
    "For visitors who haven't picked a language yet, use the language reported by their browser (their OS/system language) instead of the default language above.",
  "admin.config.appearance.theme-primary-color": "Theme primary color",
  "admin.config.appearance.theme-primary-color.description":
    "Primary color used for buttons, links, and accents. Choose custom to use a color picker override.",
  "admin.config.appearance.theme-primary-color-override":
    "Custom primary color",
  "admin.config.appearance.theme-primary-color-override.description":
    "Hex color override used when theme primary color is set to custom.",
  "admin.config.appearance.theme-font-preset": "Theme font preset",
  "admin.config.appearance.theme-font-preset.description":
    "Font preset loaded at build time. Choose system default or one of the bundled Google Fonts.",
  "admin.config.appearance.theme-color-scheme": "Default color scheme (guests)",
  "admin.config.appearance.theme-color-scheme.description":
    "Default light/dark mode for non-logged-in users. Logged-in users use their own account preference.",
  "admin.config.appearance.theme-radius": "Theme border radius",
  "admin.config.appearance.theme-radius.description":
    "Default border radius used by Mantine components.",
  "admin.config.appearance.custom-css": "Custom CSS",
  "admin.config.appearance.custom-css.description":
    "Global CSS applied to the frontend. Use carefully, as invalid CSS may affect the UI.",
  "admin.config.appearance.upload-progress-style": "Upload progress style",
  "admin.config.appearance.upload-progress-style.description":
    "Choose how upload progress is displayed in the file list.",
  "admin.config.appearance.upload-progress-style.circle": "Circle indicator",
  "admin.config.appearance.upload-progress-style.circle-percentage":
    "Circle with percentage",
  "admin.config.appearance.upload-progress-style.percentage-time":
    "Percentage and time remaining",
  "admin.config.appearance.ui-style": "Style",
  "admin.config.appearance.ui-style.description":
    "Standard keeps the classic look. Glass puts the navigation, buttons and menus on translucent glass, modeled on Apple's Liquid Glass guidelines. Precision is a calm, dense look for people who work with a lot of data, with crisp borders, compact tables and a red accent. Each user can still pick their own style on the account page.",
  "admin.config.appearance.ui-style.standard": "Standard",
  "admin.config.appearance.ui-style.glass": "Glass",
  "admin.config.appearance.ui-style.precision": "Precision",
  "precision.nav.overview": "Overview",
  "precision.nav.menu": "Open navigation",
  "precision.nav.collapse": "Collapse sidebar",
  "precision.nav.expand": "Expand sidebar",
  "precision.nav.color-scheme": "Switch light and dark mode",
  "precision.nav.breadcrumbs": "Breadcrumbs",
  "admin.config.appearance.tab.general": "General",
  "admin.config.appearance.tab.style": "Style",
  "admin.config.appearance.tab.brand": "Branding",
  "admin.config.appearance.tab.advanced": "Advanced",
  "admin.config.appearance.tab.default": "default",
  "admin.config.appearance.tab.standard.empty":
    "Standard has no settings of its own, it follows the general tab.",
  "admin.config.appearance.tab.precision.empty":
    "Precision has no settings of its own yet, it follows the general tab.",
  "admin.config.appearance.glass-variant": "Glass variant",
  "admin.config.appearance.glass-variant.description":
    "Regular blurs more and keeps text easy to read. Clear is more transparent and works best over a colorful background. Menus and dialogs always use regular.",
  "admin.config.appearance.glass-variant.regular": "Regular",
  "admin.config.appearance.glass-variant.clear": "Clear",
  "admin.config.appearance.glass-blur": "Glass blur",
  "admin.config.appearance.glass-blur.description":
    "How strongly the glass blurs what is behind it, from 0 to 40 pixels.",
  "admin.config.appearance.glass-background": "Glass background",
  "admin.config.appearance.glass-background.description":
    "What the glass sits on, like a desktop wallpaper. Gradient uses the primary color, aurora adds a few more colors, color is one color of your choice, image and video show a wallpaper from an address you set.",
  "admin.config.appearance.glass-background.gradient": "Gradient",
  "admin.config.appearance.glass-background.aurora": "Aurora",
  "admin.config.appearance.glass-background.color": "Color",
  "admin.config.appearance.glass-background.image": "Image",
  "admin.config.appearance.glass-background.video": "Video",
  "admin.config.appearance.glass-background.none": "None",
  "admin.config.appearance.glass-background-color": "Background color",
  "admin.config.appearance.glass-background-color.description":
    "The color behind the glass. Leave it empty to use the primary color.",
  "admin.config.appearance.glass-background-url": "Wallpaper address",
  "admin.config.appearance.glass-background-url.description":
    "Pick a wallpaper from the gallery, upload your own or give an http(s) address. The gallery shows images when the background is set to image and videos when it is set to video. A video plays muted in a loop and stays on its first frame for people who ask for less motion.",
  "admin.wallpapers.built-in.alpine-lake":
    "Alpine lake, day to night (built in)",
  "admin.wallpapers.built-in.alpine-flight":
    "Alpine flight, day to night (built in)",
  "admin.wallpapers.built-in.lake-voyage":
    "Lake voyage, day to night (built in)",
  "admin.wallpapers.built-in.nordic-balloons":
    "Nordic balloons, day to night (built in)",
  "admin.wallpapers.built-in.landwasser-passage":
    "Landwasser viaduct, day to night (built in)",
  "admin.wallpapers.built-in.orbital-quiet": "Orbital quiet (built in)",
  "admin.wallpapers.built-in.dunes": "Dunes (built in)",
  "admin.wallpapers.built-in.lagoon": "Lagoon (built in)",
  "admin.wallpapers.built-in.meadow": "Meadow (built in)",
  "admin.wallpapers.built-in.midnight": "Midnight (built in)",
  "admin.wallpapers.quality.vector": "Vector, sharp on any screen",
  "admin.wallpapers.quality.uhd": "4K ready",
  "admin.wallpapers.quality.qhd": "Good for large screens",
  "admin.wallpapers.quality.fhd": "Full HD, soft on 4K",
  "admin.wallpapers.quality.small": "Too small for large screens",
  "admin.wallpapers.quality.portrait": "Portrait, heavily cropped",
  "admin.wallpapers.quality.unknown": "Size unknown",
  "admin.wallpapers.upload.image": "Upload an image",
  "admin.wallpapers.upload.video": "Upload a video",
  "admin.wallpapers.address": "Or use an address",
  "admin.wallpapers.empty": "No videos yet. Upload one below.",
  "admin.wallpapers.too-large": "The file is too large, {max} at most.",
  "admin.wallpapers.delete.title": "Delete wallpaper",
  "admin.wallpapers.delete.description":
    "{name} is removed for good. If it is the current wallpaper, the background goes back to the gradient.",
  "admin.wallpapers.requirements.title":
    "What makes a good wallpaper for large screens",
  "admin.wallpapers.requirements.image.1":
    "Resolution: 3840 × 2160 (4K) or more covers every common screen, including high density laptops. 2560 × 1440 is fine for most screens. 1920 × 1080 starts to look soft on large or high density screens.",
  "admin.wallpapers.requirements.image.2":
    "Shape: 16:9 landscape. The picture fills the window and its edges are cut on wider or taller screens, such as ultrawide monitors and phones, so keep the subject near the middle.",
  "admin.wallpapers.requirements.image.3":
    "Format: JPG or WebP at about 80% quality, ideally under 5 MB so pages load fast. PNG only for flat graphics. 20 MB at most.",
  "admin.wallpapers.requirements.image.4":
    "Calm pictures work best: glass blurs what is behind it, and a busy or very bright picture makes text on the page harder to read.",
  "admin.wallpapers.requirements.video.1":
    "Resolution: 1920 × 1080 is enough for most screens. Use 3840 × 2160 for large screens only if the file stays small.",
  "admin.wallpapers.requirements.video.2":
    "Format: MP4 (H.264) plays everywhere, WebM (VP9 or AV1) is smaller. It always plays muted, so the sound track can be left out. 60 MB at most.",
  "admin.wallpapers.requirements.video.3":
    "Length: a short loop of 10 to 30 seconds whose end flows into its start, ideally under 15 MB, since every visitor downloads it.",
  "admin.wallpapers.requirements.video.4":
    "Motion: slow and calm. Fast or flashing video distracts and can be hard for some people. People who ask for less motion only see the first frame.",
  "admin.wallpapers.requirements.video.5":
    "Shape: as for images, 16:9 landscape with the subject near the middle.",
  "admin.config.appearance.glass-upload-panel": "Upload like WeTransfer",
  "admin.config.appearance.glass-upload-panel.description":
    "The upload page becomes one glass panel: add files or a folder, the file list and the share options in one place, drop files anywhere on the page, a large progress ring and the link in the same panel. The download page gets one panel with a big Download all button. Precision always works this way.",
  "admin.config.appearance.glass-tint": "Tint the main actions",
  "admin.config.appearance.glass-tint.description":
    "Gives filled buttons, such as Share, the primary color. When off, every button is neutral glass.",
  "admin.config.general.app-url": "App URL",
  "admin.config.general.app-url.description":
    "URL where Pingvin Share Vault is available.",
  "admin.config.security.audit-log-enabled": "Audit logging",
  "admin.config.security.audit-log-enabled.description":
    "Record logins, uploads, downloads and share views in the audit log, and who opened each share in its access log. When off, nothing new is written.",
  "admin.config.security.audit-log-retention-days": "Audit log retention",
  "admin.config.security.audit-log-retention-days.description":
    "Days the audit log is kept, entries older than that are deleted every night. 0 keeps it forever.",
  "admin.config.security.secure-cookies": "Secure cookies",
  "admin.config.security.secure-cookies.description":
    "Whether to set the secure flag on cookies. If enabled, the site will not function when accessed over HTTP.",
  "admin.config.general.show-home-page": "Show home page",
  "admin.config.general.show-home-page.description":
    "Whether to show the home page",
  "admin.config.security.session-duration": "Session Duration",
  "admin.config.security.session-duration.description":
    "Time before a user must sign in again (default: 3 months).",
  "admin.config.appearance.logo": "Logo",
  "admin.config.appearance.logo.description":
    "Change your logo by uploading a new image. It must be a PNG with a 1:1 aspect ratio.",
  "admin.config.appearance.logo-dark": "Dark mode logo",
  "admin.config.appearance.logo-dark.description":
    "Upload a separate logo for dark mode. It must be a PNG with a 1:1 aspect ratio.",
  "admin.config.appearance.logo.placeholder": "Pick image",
  "admin.config.security.custom-password-policy": "Custom password policy",
  "admin.config.security.custom-password-policy.description":
    "Whether to enable a custom password policy. If disabled, the default minimum length is 8 characters.",
  "admin.config.security.min-length": "Minimum length",
  "admin.config.security.min-length.description":
    "Minimum number of characters required for a password.",
  "admin.config.security.require-uppercase": "Require uppercase",
  "admin.config.security.require-uppercase.description":
    "Whether to require at least one uppercase letter in the password.",
  "admin.config.security.require-lowercase": "Require lowercase",
  "admin.config.security.require-lowercase.description":
    "Whether to require at least one lowercase letter in the password.",
  "admin.config.security.require-number": "Require number",
  "admin.config.security.require-number.description":
    "Whether to require at least one number in the password.",
  "admin.config.security.require-special-character":
    "Require special character",
  "admin.config.security.require-special-character.description":
    "Whether to require at least one special character in the password.",
  "admin.config.cache.ttl": "TTL",
  "admin.config.cache.ttl.description":
    "Time, in seconds, to keep data in the cache.",
  "admin.config.cache.max-items": "Maximum items",
  "admin.config.cache.max-items.description":
    "Maximum number of items inside the cache.",
  "admin.config.cache.redis-enabled": "Redis enabled",
  "admin.config.cache.redis-enabled.description":
    "Pingvin Share Vault caches data in memory by default. Enable Redis to share the cache across multiple instances.",
  "admin.config.cache.redis-url": "Redis URL",
  "admin.config.cache.redis-url.description":
    "URL of the Redis instance used for caching.",
  "admin.config.cache.button.test-redis": "Test Redis connection",
  "admin.config.cache.test-redis.success": "Connected to Redis successfully",
  "admin.config.cache.test-redis.success-disabled":
    "Connected to Redis successfully (Redis caching is currently disabled).",
  "admin.config.cache.test-redis.modal.error.title":
    "Failed to connect to Redis",
  "admin.config.cache.test-redis.modal.error.description":
    "While connecting to Redis, the following error occurred:",
  "admin.config.cache.test-redis.modal.save.title": "Save configuration",
  "admin.config.cache.test-redis.modal.save.description":
    "To continue you need to save the configuration first. Do you want to save the configuration and test the Redis connection?",
  "admin.config.cache.test-redis.modal.save.confirm": "Save and test",
  "admin.config.email.send-html-emails": "Enable HTML email compatibility",
  "admin.config.email.send-html-emails.description":
    "If enabled, emails will be sent in HTML format. Ensure email templates are updated to use HTML.",
  "admin.config.share.enable-share-email-recipients":
    "Enable email recipient sharing",
  "admin.config.share.enable-share-email-recipients.description":
    "Whether to allow email sharing with recipients. This can only be enabled if SMTP is activated.",
  "admin.config.email.share-recipients-subject": "Share recipients subject",
  "admin.config.email.share-recipients-subject.description":
    "Subject of the email which gets sent to the share recipients. Available variables:\n {creator} - The display name or username of the creator\n {shareUrl} - The URL of the share",
  "admin.config.email.share-recipients-message": "Share recipients message",
  "admin.config.email.share-recipients-message.description":
    "Message which gets sent to the share recipients. Available variables:\n {creator} - The display name or username of the creator of the share\n {creatorEmail} - The email of the creator of the share\n {shareUrl} - The URL of the share\n {desc} - The description of the share\n {expires} - The expiration date of the share\n {name} - The name of the recipient (if registered)\n These variables will be replaced with the actual value.",
  "admin.config.email.reverse-share-subject": "Reverse share subject",
  "admin.config.email.reverse-share-subject.description":
    "Subject of the email sent when someone creates a share using your reverse share link.",
  "admin.config.email.reverse-share-message": "Reverse share message",
  "admin.config.email.reverse-share-message.description":
    "Message which gets sent when someone created a share with your reverse share link. Available variables:\n {name} - The display name or username of the reverse share creator\n {shareUrl} - The URL of the share",
  "admin.config.email.reset-password-subject": "Reset password subject",
  "admin.config.email.reset-password-subject.description":
    "Subject of the email sent for password reset requests.",
  "admin.config.email.reset-password-message": "Reset password message",
  "admin.config.email.reset-password-message.description":
    "Message which gets sent when a user requests a password reset. Available variables:\n {name} - The display name or username of the user\n {url} - The reset password URL",
  "admin.config.email.invite-subject": "Invite subject",
  "admin.config.email.invite-subject.description":
    "Subject of the email sent when an admin invites a user.",
  "admin.config.email.invite-message": "Invite message",
  "admin.config.email.invite-message.description":
    "Message which gets sent when an admin invites a user. Available variables:\n {name} - The display name or username of the invited user\n {url} - The invite URL\n {email} - The email address\n {password} - The user's temporary password",
  "admin.config.email.share-recipients-reply-to-creator":
    "Set Reply-To to creator's email",
  "admin.config.email.share-recipients-reply-to-creator.description":
    "Whether to set the Reply-To header to the email address of the user who created the share.",
  "admin.config.share.enable-share-download-notifications":
    "Enable download notifications",
  "admin.config.share.enable-share-download-notifications.description":
    "Whether to send an email to the share creator when an email recipient downloads a file. This requires SMTP and email recipient sharing.",
  "admin.config.email.share-download-notification-subject":
    "Download notification subject",
  "admin.config.email.share-download-notification-subject.description":
    "Subject of the email which gets sent to the share creator when a recipient downloads a file. Available variables:\n {fileName} - The downloaded file name\n {recipient} - The name or email of the recipient\n {creator} - The creator's name\n {shareUrl} - The URL of the share",
  "admin.config.email.share-download-notification-message":
    "Download notification message",
  "admin.config.email.share-download-notification-message.description":
    "Message which gets sent to the share creator when a recipient downloads a file. Available variables:\n {recipient} - The name and email of the recipient\n {recipientEmail} - The email of the recipient\n {fileName} - The downloaded file name\n {creator} - The creator's name\n {shareUrl} - The URL of the share",
  "admin.config.security.enable-email-verification":
    "Enable email verification",
  "admin.config.security.enable-email-verification.description":
    "Whether to require users to verify their email address before signing in. This can only be enabled if SMTP is activated.",
  "admin.config.email.verification-subject": "Verification subject",
  "admin.config.email.verification-subject.description":
    "Subject of the email sent when a user signs up.",
  "admin.config.email.verification-message": "Verification message",
  "admin.config.email.verification-message.description":
    "Message which gets sent to the user when they sign up. Available variables:\n {name} - The display name or username of the user\n {url} - The verification URL",
  "admin.config.security.allow-registration": "Allow registration",
  "admin.config.security.allow-registration.description":
    "Whether registration is allowed",
  "admin.config.security.allow-unauthenticated-shares":
    "Allow unauthenticated shares",
  "admin.config.security.allow-unauthenticated-shares.description":
    "Whether unauthenticated users can create shares",
  "admin.config.share.default-expiration": "Default expiration",
  "admin.config.share.default-expiration.description":
    "The default expiration time selected when creating a new share.",
  "admin.config.share.max-expiration": "Max expiration",
  "admin.config.share.max-expiration.description":
    "Maximum share expiration. Set to 0 to allow unlimited expiration.",
  "admin.config.share.share-id-length": "Default share ID length",
  "admin.config.share.share-id-length.description":
    "Default length for the generated ID of a share. This value is also used to generate links for reverse shares. A value below 8 is not considered secure.",
  "admin.config.share.max-size": "Max size",
  "admin.config.share.max-size.description": "Maximum share size",
  "admin.config.share.download-all": "Download all",
  "admin.config.share.download-all.description":
    "How the download all button of a share works. A zip built after upload is ready at once but takes as much space again as the files. A zip built on the fly takes no space but costs CPU on every download and shows no progress. Separate files are downloaded one after another, and the browser asks once whether the site may do that.",
  "admin.config.share.download-all.disabled": "Off",
  "admin.config.share.download-all.zip-prebuilt": "Zip built after upload",
  "admin.config.share.download-all.zip-on-the-fly":
    "Zip built while downloading",
  "admin.config.share.download-all.files": "Separate files, one after another",
  "admin.config.share.zip-compression-level": "Zip compression level",
  "admin.config.share.zip-compression-level.description":
    "Adjust the level to balance file size and compression speed. Valid values range from 0 to 9, with 0 being no compression and 9 being maximum compression. A zip built while it downloads never goes above 4.",
  "admin.config.share.chunk-size": "Chunk size",
  "admin.config.share.chunk-size.description":
    "Adjust the chunk size for your uploads to balance efficiency and reliability according to your internet connection. Smaller chunks can enhance success rates for unstable connections, while larger chunks make uploads faster for stable connections.",
  "admin.config.share.auto-open-share-modal": "Automatically open share modal",
  "admin.config.share.auto-open-share-modal.description":
    "Automatically open the share creation modal when files are selected.",
  "admin.config.security.allow-admin-access-all-shares":
    "Allow admin access to all shares",
  "admin.config.share.reverse-share-simple-only":
    "Force reverse share simple mode",
  "admin.config.share.reverse-share-simple-only.description":
    "Force reverse shares to be created in simple mode. If disabled, the creator of the reverse share can choose between simple and advanced mode.",
  "admin.config.security.allow-admin-access-all-shares.description":
    "Allow administrators to access all shares, even if they are password protected, expired or deleted.",
  "admin.config.share.enable-user-recipients":
    "Enable sharing with registered users",
  "admin.config.share.enable-user-recipients.description":
    "When enabled, shares sent to a registered user's email address will automatically appear in their account. Users can also restrict share access to named recipients only.",
  "admin.config.share.file-retention-period": "File retention period",
  "admin.config.share.file-retention-period.description":
    "How long files are kept after a share expires or is deleted. Only useful if 'Allow admin access to all shares' is also enabled. Set to -1 to keep files forever.",
  "admin.config.share.warn-anonymous-shares": "Warn about anonymous shares",
  "admin.config.share.warn-anonymous-shares.description":
    "Show a warning to visitors when a share was created without a logged-in account, and require a short delay before downloading its files.",
  "admin.config.share.warn-anonymous-shares-for-logged-in-users":
    "Also warn logged-in users",
  "admin.config.share.warn-anonymous-shares-for-logged-in-users.description":
    "Show the anonymous share warning to logged-in users too, not just anonymous visitors. Requires the setting above to be enabled.",
  "admin.config.share.anonymous-warning-message": "Custom warning message",
  "admin.config.share.anonymous-warning-message.description":
    "Override the built-in anonymous-share warning text for a specific language. Used on both the share page banner and the download confirmation. Leave empty to keep the built-in translation.",
  "admin.config.smtp.enabled": "Enable",
  "admin.config.smtp.enabled.description":
    "Whether SMTP is enabled. Only set this to true if you entered the host, port, email, user and password of your SMTP server.",
  "admin.config.smtp.host": "Host",
  "admin.config.smtp.host.description": "Host of the SMTP server",
  "admin.config.smtp.port": "Port",
  "admin.config.smtp.port.description": "Port of the SMTP server",
  "admin.config.smtp.email": "Email",
  "admin.config.smtp.email.description": "Email address used to send messages.",
  "admin.config.smtp.username": "Username",
  "admin.config.smtp.username.description": "Username of the SMTP server",
  "admin.config.smtp.password": "Password",
  "admin.config.smtp.password.description": "Password of the SMTP server",
  "admin.config.smtp.button.test": "Send test email",
  "admin.config.smtp.test-email.success": "Email sent successfully",
  "admin.config.smtp.test-email.error.title": "Failed to send email",
  "admin.config.smtp.test-email.error.description":
    "While sending the test email, the following error occurred:",
  "admin.config.smtp.test-email.save.title": "Save configuration",
  "admin.config.smtp.test-email.save.description":
    "To continue you need to save the configuration first. Do you want to save the configuration and send the test email?",
  "admin.config.smtp.test-email.save.confirm": "Save and send",
  "admin.config.smtp.allow-unauthorized-certificates":
    "Trust unauthorized SMTP server certificates",
  "admin.config.smtp.allow-unauthorized-certificates.description":
    "Enable only if you need to trust self-signed certificates.",
  "admin.config.oauth.allow-registration": "Allow registration",
  "admin.config.oauth.allow-registration.description":
    "Allow users to register via social login",
  "admin.config.oauth.ignore-totp": "Ignore TOTP",
  "admin.config.oauth.ignore-totp.description":
    "Whether to bypass TOTP when a user signs in with social login.",
  "admin.config.oauth.disable-password": "Disable password login",
  "admin.config.oauth.disable-password.description":
    "Whether to disable password login.\nMake sure an OAuth provider is configured correctly before enabling this option to avoid being locked out.",
  "admin.config.oauth.allowed-hosts": "Allowed OAuth Hosts",
  "admin.config.oauth.allowed-hosts.description":
    "Comma-separated list of additional hostnames allowed for OAuth sign-in (e.g. share.internal.example.com).",
  "admin.config.oauth.github-enabled": "GitHub",
  "admin.config.oauth.github-enabled.description":
    "Whether GitHub login is enabled",
  "admin.config.oauth.github-client-id": "GitHub Client ID",
  "admin.config.oauth.github-client-id.description":
    "Client ID of the GitHub OAuth app",
  "admin.config.oauth.github-client-secret": "GitHub Client secret",
  "admin.config.oauth.github-client-secret.description":
    "Client secret of the GitHub OAuth app",
  "admin.config.oauth.google-enabled": "Google",
  "admin.config.oauth.google-enabled.description":
    "Whether Google login is enabled",
  "admin.config.oauth.google-client-id": "Google Client ID",
  "admin.config.oauth.google-client-id.description":
    "Client ID of the Google OAuth app",
  "admin.config.oauth.google-client-secret": "Google Client secret",
  "admin.config.oauth.google-client-secret.description":
    "Client secret of the Google OAuth app",
  "admin.config.oauth.microsoft-enabled": "Microsoft",
  "admin.config.oauth.microsoft-enabled.description":
    "Whether Microsoft login is enabled",
  "admin.config.oauth.microsoft-tenant": "Microsoft Tenant",
  "admin.config.oauth.microsoft-tenant.description":
    "Tenant ID of the Microsoft OAuth app\ncommon: Users with both a personal Microsoft account and a work or school account from Microsoft Entra ID can sign in to the application. organizations: Only users with work or school accounts from Microsoft Entra ID can sign in to the application.\nconsumers: Only users with a personal Microsoft account can sign in to the application.\ndomain name of the Microsoft Entra tenant or the tenant ID in GUID format: Only users from a specific Microsoft Entra tenant (directory members with a work or school account or directory guests with a personal Microsoft account) can sign in to the application.",
  "admin.config.oauth.microsoft-client-id": "Microsoft Client ID",
  "admin.config.oauth.microsoft-client-id.description":
    "Client ID of the Microsoft OAuth app",
  "admin.config.oauth.microsoft-client-secret": "Microsoft Client secret",
  "admin.config.oauth.microsoft-client-secret.description":
    "Client secret of the Microsoft OAuth app",
  "admin.config.oauth.discord-enabled": "Discord",
  "admin.config.oauth.discord-enabled.description":
    "Whether Discord login is enabled",
  "admin.config.oauth.discord-limited-users": "Discord limited users",
  "admin.config.oauth.discord-limited-users.description":
    "Limit signing in to specific users by their Discord ID. Leave it blank to disable.",
  "admin.config.oauth.discord-limited-guild": "Discord limited server ID",
  "admin.config.oauth.discord-limited-guild.description":
    "Limit signing in to users in a specific server. Leave it blank to disable.",
  "admin.config.oauth.discord-client-id": "Discord Client ID",
  "admin.config.oauth.discord-client-id.description":
    "Client ID of the Discord OAuth app",
  "admin.config.oauth.discord-client-secret": "Discord Client secret",
  "admin.config.oauth.discord-client-secret.description":
    "Client secret of the Discord OAuth app",
  "admin.config.oauth.oidc-enabled": "OpenID Connect",
  "admin.config.oauth.oidc-enabled.description":
    "Whether OpenID Connect login is enabled",
  "admin.config.oauth.oidc-discovery-uri": "OpenID Connect Discovery URI",
  "admin.config.oauth.oidc-discovery-uri.description":
    "Discovery URI of the OpenID Connect OAuth app",
  "admin.config.oauth.oidc-sign-out": "Sign out from OpenID Connect",
  "admin.config.oauth.oidc-sign-out.description":
    "Whether the “Sign out” button will sign out from the OpenID Connect provider",
  "admin.config.oauth.oidc-scope": "OpenID Connect scope",
  "admin.config.oauth.oidc-scope.description":
    "Scopes which should be requested from the OpenID Connect provider.",
  "admin.config.oauth.oidc-username-claim": "OpenID Connect username claim",
  "admin.config.oauth.oidc-username-claim.description":
    "Username claim in OpenID Connect ID token. Leave it blank if you don't know what this config is.",
  "admin.config.oauth.oidc-role-path": "Path to roles in OpenID Connect token",
  "admin.config.oauth.oidc-role-path.description":
    "Must be a valid JMES path referencing an array of roles. " +
    "Managing access rights using OpenID Connect roles is only recommended if no other identity provider is configured and password login is disabled. " +
    "Leave it blank if you don't know what this config is.",
  "admin.config.oauth.oidc-role-general-access":
    "OpenID Connect role for general access",
  "admin.config.oauth.oidc-role-general-access.description":
    "Role required for general access. Must be present in a user’s roles for them to log in. " +
    "Leave it blank if you don't know what this config is.",
  "admin.config.oauth.oidc-role-admin-access":
    "OpenID Connect role for admin access",
  "admin.config.oauth.oidc-role-admin-access.description":
    "Role required for administrative access. Must be present in a user’s roles for them to access the admin panel. " +
    "Leave it blank if you don't know what this config is.",
  "admin.config.oauth.oidc-client-id": "OpenID Connect Client ID",
  "admin.config.oauth.oidc-client-id.description":
    "Client ID of the OpenID Connect OAuth app",
  "admin.config.oauth.oidc-client-secret": "OpenID Connect Client secret",
  "admin.config.oauth.oidc-client-secret.description":
    "Client secret of the OpenID Connect OAuth app",
  "admin.config.category.ldap": "LDAP",
  "admin.config.ldap.enabled": "Enable LDAP",
  "admin.config.ldap.enabled.description":
    "Use LDAP authentication for user login",
  "admin.config.ldap.url": "Server URL",
  "admin.config.ldap.url.description": "URL of the LDAP server",
  "admin.config.ldap.bind-dn": "Bind DN",
  "admin.config.ldap.bind-dn.description":
    "Default user used to perform the user search",
  "admin.config.ldap.bind-password": "Bind password",
  "admin.config.ldap.bind-password.description":
    "Password used to perform the user search",
  "admin.config.ldap.search-base": "User base",
  "admin.config.ldap.search-base.description":
    "Base location where user searches are performed.",
  "admin.config.ldap.search-query": "User query",
  "admin.config.ldap.search-query.description":
    "Query used to search the User base. Use %username% as the username placeholder.",
  "admin.config.ldap.admin-groups": "Admin group",
  "admin.config.ldap.admin-groups.description":
    "Group required for administrative access.",
  "admin.config.ldap.field-name-member-of": "User groups attribute name",
  "admin.config.ldap.field-name-member-of.description":
    "LDAP attribute containing the groups a user belongs to. This is used when checking for the admin group.",
  "admin.config.ldap.field-name-email": "User email attribute name",
  "admin.config.ldap.field-name-email.description":
    "LDAP attribute containing the user’s email address.",
  "admin.config.ldap.field-name-display-name":
    "User display name attribute name",
  "admin.config.ldap.field-name-display-name.description":
    "LDAP attribute containing the user’s display name.",
  "admin.config.notify.success": "Configuration updated successfully.",
  "admin.config.notify.logo-success":
    "Logo updated successfully. It may take a few minutes to update on the website.",
  "admin.config.notify.no-changes": "No changes to save.",
  "admin.config.category.s3": "S3",
  "admin.config.s3.enabled": "Enabled",
  "admin.config.s3.enabled.description":
    "Store shared files in S3 instead of the local file system. If ClamAV is active, files will be temporarily downloaded from S3 to be checked.",
  "admin.config.s3.endpoint": "Endpoint",
  "admin.config.s3.endpoint.description": "The URL of the S3 bucket.",
  "admin.config.s3.region": "Region",
  "admin.config.s3.region.description": "The region of the S3 bucket.",
  "admin.config.s3.bucket-name": "Bucket name",
  "admin.config.s3.bucket-name.description": "The name of the S3 bucket.",
  "admin.config.s3.bucket-path": "Path",
  "admin.config.s3.bucket-path.description":
    "Default path used to store files in the S3 bucket.",
  "admin.config.s3.key": "Key",
  "admin.config.s3.key.description":
    "The key which allows you to access the S3 bucket.",
  "admin.config.s3.secret": "Secret",
  "admin.config.s3.secret.description":
    "The secret which allows you to access the S3 bucket.",
  "admin.config.s3.use-checksum": "Use checksum",
  "admin.config.s3.use-checksum.description":
    "Turn off for backends that do not support checksum (e.g. B2).",
  "admin.config.s3.docs-link":
    "CORS must be reconfigured on your bucket, see the {wikiLink} for details.",
  "admin.config.category.legal": "Legal",
  "admin.config.legal.enabled": "Enable legal notices",
  "admin.config.legal.enabled.description":
    "Whether to show links to the imprint and privacy policy in the footer.",
  "admin.config.legal.imprint-text": "Imprint text",
  "admin.config.legal.imprint-text.description":
    "The text which should be shown in the imprint. Supports Markdown. Leave blank to link to an external imprint page.",
  "admin.config.legal.imprint-url": "Imprint URL",
  "admin.config.legal.imprint-url.description":
    "Link to an existing imprint page instead of using the text field.",
  "admin.config.legal.privacy-policy-text": "Privacy policy text",
  "admin.config.legal.privacy-policy-text.description":
    "The text which should be shown in the privacy policy. Supports Markdown. Leave blank to link to an external privacy policy page.",
  "admin.config.legal.privacy-policy-url": "Privacy policy URL",
  "admin.config.legal.privacy-policy-url.description":
    "Link to an existing privacy policy instead of using the text field.",

  // 404
  "404.description": "Oops, this page doesn’t exist.",
  "404.button.home": "Bring me back home",
  "404.tetris.title": "Nothing here but blocks",
  "404.tetris.start": "Play",
  "404.tetris.again": "Play again",
  "404.tetris.over": "Game over",
  "404.tetris.next": "Next",
  "404.tetris.score": "Score",
  "404.tetris.level": "Level",
  "404.tetris.lines": "Lines",
  "404.tetris.controls": "Arrows to move and rotate, space to drop",

  // error
  "error.title": "Error",
  "error.description": "Oops!",
  "error.button.back": "Go back",
  "error.msg.default": "Something went wrong.",
  "error.msg.access_denied":
    "You canceled the authentication process. Please try again.",
  "error.msg.expired_token":
    "The authentication process took too long, please try again.",
  "error.msg.invalid_token": "Internal Error",
  "error.msg.no_user": "User linked to this {0} account doesn't exist.",
  "error.msg.no_email": "Can't get email address from this {0} account.",
  "error.msg.already_linked":
    "This {0} account is already linked to another account.",
  "error.msg.not_linked":
    "This {0} account hasn't been linked to any account yet.",
  "error.msg.email_already_exists":
    "An account with this email address already exists. Please sign in with your password and manually link your {0} account from the My Account page.",
  "error.msg.email_not_verified":
    "Your email address on this {0} account is not verified. Please verify your email with your identity provider before signing in.",
  "error.msg.unverified_account":
    "This {0} account is not verified. Please try again after verification.",
  "error.msg.user_not_allowed": "You are not allowed to sign in.",
  "error.msg.cannot_get_user_info":
    "Cannot get your user info from this {0} account.",
  "error.msg.oidc_configuration_error":
    "Could not retrieve OpenID Connect configuration from your identity provider.",
  "error.param.provider_github": "GitHub",
  "error.param.provider_google": "Google",
  "error.param.provider_microsoft": "Microsoft",
  "error.param.provider_discord": "Discord",
  "error.param.provider_oidc": "OpenID Connect",

  // Common translations
  "common.button.info": "Info",
  "common.button.undo": "Undo",
  "common.button.download": "Download",
  "common.button.copy": "Copy",
  "common.button.copy-link": "Copy link",
  "common.button.preview": "Preview",
  "common.button.edit": "Edit",
  "common.button.profile": "Profile",
  "common.button.shares": "Shares",
  "common.button.save": "Save",
  "common.button.create": "Create",
  "common.button.submit": "Submit",
  "common.button.delete": "Delete",
  "common.button.cancel": "Cancel",
  "common.button.confirm": "Confirm",
  "common.button.disable": "Disable",
  "common.button.share": "Share",
  "common.button.generate": "Generate",
  "common.button.done": "Done",
  "common.text.link": "Link",
  "common.text.navigate-to-link": "Visit link",
  "common.text.or": "or",
  "common.text.redirecting": "Redirecting...",
  "common.button.go-back": "Go back",
  "common.button.go-home": "Go home",
  "common.notify.copied": "Your link was copied to the clipboard",
  "common.notify.copied-link": "Your link was copied to the clipboard",
  "common.success": "Success",

  "common.error": "Error",
  "common.error.unknown": "An unknown error occurred",
  "common.error.invalid-email": "Invalid email address",
  "common.error.too-short": "Must be at least {length} characters",
  "common.error.too-long": "Must be at most {length} characters",
  "common.error.number-too-small": "Must be at least {min}",
  "common.error.number-too-large": "Must be at most {max}",
  "common.error.exact-length": "Must be exactly {length} characters",
  "common.error.invalid-number": "Must be a number",
  "common.error.field-required": "This field is required",
  "common.error.name.invalid-chars":
    "Must only contain letters, spaces, commas, periods, apostrophes, or hyphens",

  "common.error.password.lowercase":
    "Password must contain at least one lowercase letter",
  "common.error.password.uppercase":
    "Password must contain at least one uppercase letter",
  "common.error.password.number": "Password must contain at least one number",
  "common.error.password.special":
    "Password must contain at least one special character",

  "admin.notice.modal.headerTag": "ADMINISTRATIVE ACTION REQUIRED",
  "admin.notice.modal.defaultCheckboxLabel":
    "I confirm that I have read this notice and understand the breaking changes.",
  "admin.notice.modal.button.acknowledge": "Acknowledge & Dismiss",
  "admin.notice.modal.button.acknowledging": "Acknowledging...",
  "admin.notice.modal.docsLink": "View Documentation",
  "admin.notice.modal.globalNoticeFooter":
    "Note: Once acknowledged, this notice will be permanently dismissed for all administrators across all devices.",
};
