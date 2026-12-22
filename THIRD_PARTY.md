# Source and distribution notes

- Local bridge modules derive from the private Antighravity 2.5.0 source. This staging copy removes remote features and uses a standalone local dashboard.
- redactor.cjs adapts bridge/src/redactor.ts from h104651/chatgpt-control-antigravity (https://github.com/h104651/chatgpt-control-antigravity). The original local source reported author permission for private integration. The project owner reports approval. This package does not contain the grant or a verified upstream revision. Confirm the scope covers public redistribution of the adaptation and retain required notices before release. No MIT license is inferred.
- No blanket license is assigned by this snapshot. Review provenance and required notices for any other borrowed code before distribution. Source names alone do not establish rights.
- External runtime dependencies are installed separately: Node.js 24 (including built-in SQLite), Windows PowerShell and Explorer, Codex and Antigravity desktop/CLI. They retain their own terms. No third-party binaries, npm packages, logos or vendor artwork are included.
