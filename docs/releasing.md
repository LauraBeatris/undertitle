## Releasing the Mac app

A release is a Developer ID–signed, notarized `Undertitle-<version>.dmg` on the repository's GitHub releases, and the Homebrew cask in `LauraBeatris/homebrew-tap` pointing at it. Once that exists, people install with:

```bash
brew install --cask laurabeatris/tap/undertitle
```

and get updates with `brew upgrade --cask`. The site shows the same line (`SITE.brew` in `site/lib/site.ts`). Naming the cask in full also trusts it, which Homebrew 6 requires of third-party taps.

### Cutting a release

1. Set `MARKETING_VERSION` in `app/project.yml` (and bump `CURRENT_PROJECT_VERSION`), and merge that to `main`.
2. Tag the merge commit with the same version and push the tag:

   ```bash
   git tag v1.0 && git push origin v1.0
   ```

`.github/workflows/release.yml` then:

- refuses a tag that doesn't match `MARKETING_VERSION`,
- runs `app/tools/release.sh` on the `xcode-27` runner: archive, sign with Developer ID and a secure timestamp, notarize and staple the app, wrap it in a disk image with an Applications link, then sign, notarize and staple the disk image,
- publishes the GitHub release with the disk image and its SHA-256, with notes generated from the merged pull requests,
- renders `packaging/homebrew/undertitle.rb` with the new version and checksum, and pushes it to the tap as `Casks/undertitle.rb`.

The cask is edited in this repository, never in the tap: the next release overwrites it.

### One-time setup

**Developer ID certificate.** In the Apple Developer account, under Certificates, create a *Developer ID Application* certificate (only the Account Holder can). Install it, then export it from Keychain Access with its private key as a `.p12` with a password.

**Notary key.** In App Store Connect, under Users and Access → Integrations → Team Keys, create a key with the Developer role. Download the `.p8` (it can be downloaded once) and note its key ID and the issuer ID.

**The tap.** The public repository `LauraBeatris/homebrew-tap`, with a `Casks/` folder. The workflow pushes to it with a deploy key that has write access to that repository only:

```bash
ssh-keygen -t ed25519 -N "" -C "undertitle release workflow" -f tap_deploy_key
gh repo deploy-key add tap_deploy_key.pub -R LauraBeatris/homebrew-tap --allow-write --title "undertitle release workflow"
```

**Repository settings** (Settings → Secrets and variables → Actions):

| Name | Kind | Value |
| --- | --- | --- |
| `APPLE_TEAM_ID` | variable | The team ID, as in the certificate's name |
| `DEVELOPER_ID_CERT_P12` | secret | `base64 -i cert.p12 \| pbcopy` |
| `DEVELOPER_ID_CERT_PASSWORD` | secret | The `.p12`'s password |
| `NOTARY_KEY_P8` | secret | `base64 -i AuthKey_XXXX.p8 \| pbcopy` |
| `NOTARY_KEY_ID` | secret | The key ID |
| `NOTARY_ISSUER_ID` | secret | The issuer ID |
| `TAP_DEPLOY_KEY` | secret | `gh secret set TAP_DEPLOY_KEY < tap_deploy_key` (the private half) |

If the developer membership moves to another team, the certificate and the notary key move with it: issue new ones under the new team and replace the secrets and the variable.

### On a Mac

The same script runs locally, with the certificate in the login keychain and notary credentials saved once:

```bash
xcrun notarytool store-credentials undertitle --key AuthKey_XXXX.p8 --key-id XXXX --issuer <issuer-id>
cd app
TEAM_ID=<team-id> NOTARY_PROFILE=undertitle tools/release.sh
```

The disk image lands in `app/build/release`. A dry run without the certificate, which is what CI does on every pull request:

```bash
SIGN_IDENTITY=- SKIP_NOTARIZE=1 tools/release.sh
```

### Why Developer ID and notarization

Homebrew installs casks with the quarantine flag set, like a browser download. Gatekeeper then refuses to open an app that isn't signed with Developer ID and notarized, and since macOS 15 there is no Control-click way past that, only System Settings. Homebrew 5 removed `--no-quarantine`, and since September 2026 `homebrew/cask` disables casks that fail the Gatekeeper check. So an ad hoc–signed build, which is what `tools/run.sh` makes, can't go out through Homebrew.

### Not built yet

- **In-app updates.** Homebrew updates the app on `brew upgrade`. Someone who downloads the disk image directly gets no update prompt. Sparkle, with its appcast on the GitHub releases, would add one; the cask would then gain `auto_updates true`.
- **The official Homebrew cask.** `homebrew/cask` only takes notable projects, with a higher bar when the author submits their own app. Until then the tap is the way in.
