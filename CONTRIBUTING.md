# contributing

Undertitle is small on purpose: one job, done quietly. Changes that keep it that way are welcome.

### before you start

For anything bigger than a fix, open an issue first and say what you'd like to change. It saves you building something that doesn't fit.

### building

Each folder stands on its own, and its README covers building and testing it:

- [`app/`](app): the Mac app. Swift, generated with XcodeGen.
- [`extension/`](extension): the browser extension. TypeScript, Manifest V3.
- [`site/`](site): the landing page. Next.js.

[`docs/protocol.md`](docs/protocol.md) is the contract between the app and the extension. A change to what crosses the local connection changes that file first.

### adding a streaming service

Each service gets its own small subtitle reader in the extension. "Adding a service" in [`extension/README.md`](extension/README.md) lists the four functions a reader needs. The app doesn't change.

### pull requests

- Run the tests for the part you touched. The commands are in its README.
- Keep one change to one pull request, and say what it does and how you checked it.
- Nothing new may leave the Mac. The extension sends only what the protocol names, and only to `127.0.0.1`.

### security

If you find a way to make the app or the extension leak something, or accept a connection it shouldn't, write to hello@undertitle.app before opening a public issue.

### license

By contributing, you agree that your work is released under the [MIT license](LICENSE).
