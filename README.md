# Antigravity MCP for ChatGPT Work & Codex

Connect ChatGPT Work or Codex to Google Antigravity on your own computer. Use the MCP to open Antigravity, submit coding tasks, follow progress, and review changes without copying prompts between apps. This is an independent project; it is not affiliated with Google or OpenAI.

**Version 1:** runs locally on Windows. Standard ChatGPT chats and the mobile app are not supported in this release.

## Download and install

**[Download for Windows](https://github.com/ahmadsheikhdaher/antighravity-local/releases/download/v1.0.0/Antighravity-v1.0.0-Windows.zip)** · [Version 1 release notes](https://github.com/ahmadsheikhdaher/antighravity-local/releases/tag/v1.0.0) · [SHA-256 checksums](https://github.com/ahmadsheikhdaher/antighravity-local/releases/download/v1.0.0/SHA256SUMS.txt)

1. Install **Node.js 24+**, the **Codex CLI** and **Antigravity** on Windows. Confirm `node --version` and `codex --version` work in PowerShell. Sign in to Antigravity for live tasks.
2. Download the Windows ZIP above and choose **Extract All**. Keep the extracted folder in a stable user-writable location, outside your projects. Do not use GitHub’s automatic source archive for this setup.
3. Open the extracted folder and double-click **`Setup.cmd`** as your normal Windows user. No admin access, automatic downloads, public server, or API key is needed for the setup and read-only smoke check.
4. Fully close and reopen Work/Codex. Verify the registration with `codex mcp get antighravity-local-mvp`. See [all 42 tools and examples](TOOLS.md).
5. To uninstall, run **`Remove.cmd`** from the same folder. It removes only the registration for this copy and leaves project files and backups alone.

The bridge uses a Work/Codex environment that loads local MCP servers. It expects the standard Windows Antigravity desktop and CLI installation paths. An existing MCP entry with the same name blocks setup. If you use `CODEX_HOME`, set an absolute path and run setup and removal from the same terminal. Live model generation can use your provider quota or incur costs.

To verify your download in PowerShell, compare the ZIP’s hash with the first line of the checksum file:

~~~powershell
Get-FileHash .\Antighravity-v1.0.0-Windows.zip -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
~~~

## First read without model generation

From the extracted folder, run in PowerShell. This calls the local server without a conversation or model request.

```powershell
'{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}' | node --no-warnings .\bridge.cjs
```


An empty list is normal. Use create_project with a simple name such as Counter. Use the returned absolute folder path. open_folder validates only. The project may need to be opened manually in Antigravity. send_prompt may start a new conversation. Use resume_chat with the original folder and a conversation UUID from a recent public bridge job for continuity. For editing request backup="yes". Set a unique requestId per task and reuse it only for identical retries. Agent work can consume quota, incur charges and change files. Selective backups may include sensitive files and do not replace independent copies.

## Local project boundaries

Default project root: `%USERPROFILE%\AppData\Local\AntighravityPublicV1\projects`. Keep the parent directory private. It also holds public bridge settings, SQLite records and backups. No desktop chat database is imported. Discovery searches recent public bridge jobs and saved aliases. list_projects lists immediate child folders of the default root. list_chats returns public job conversation identifiers. read_chat returns replies captured by this process only.

To opt into another root, manually create `%USERPROFILE%\AppData\Local\AntighravityPublicV1\roots.json` in UTF-8, creating the parent if needed. Supply an array of existing absolute paths to dedicated local project directories. Example:

~~~json
["D:\\DemoProjects"]
~~~

Use local fixed drives. Avoid network mappings, system folders, profile folders and sensitive directories. Canonical path checks reject drive roots, junctions and symbolic links in selected paths. Invalid roots can block startup. Remove an entry or use [] to revoke all extras. Restart Work/Codex and the dashboard after changes. Use project subfolders so recovery can create a sibling within scope. Protect the configuration and paths from untrusted writes. The folder policy does not sandbox the agent, its commands, nested links or concurrent filesystem changes.

## Local dashboard

Run Dashboard.cmd from this folder for the local browser dashboard. It refreshes saved records every 15 seconds on an ephemeral 127.0.0.1 port. Keep the URL private. Close the terminal with Ctrl+C to stop it. Reopen the launcher if the page loses authorization. Saved status does not prove a live process.


## Removal

Stop the dashboard and finish active tasks. Run **Remove.cmd** from the same extracted directory using the same profile and Node executable before moving the folder. Removal checks the command and arguments. If they differ, inspect the registration first. Restart Work/Codex. User data, projects and backups remain. Review those separately before removing anything manually.

## Practical example: a local counter

![Diagram of a verified local test from Codex through Antigravity to a working browser counter](docs/verified-local-counter.svg)

In a real test of the earlier local build, Codex sent a request through the MCP bridge. Antigravity created a one-file counter, then added Reset and resumed the original conversation to update the title. In the browser, Increase moved the counter from 0 to 1, and Reset moved it back to 0. This illustration documents that test; the public package’s checks are described below.

## Verification and release status

Clean ZIP extraction and Windows profile-directory smoke test with Node 24.22.3 and an isolated CODEX_HOME on the same host. Verified setup, removal, duplicate and foreign registration refusal, preservation of another entry, synthetic folder boundaries, opt-in and revocation, snapshot, backup, separate restore, registration, configuration readback, stdio initialize/ping/list, empty list_projects, absence of UI resources, dashboard HTTP access controls and removal. Sampled Node TCP/UDP handles during the test. The bridge had none and the dashboard listened on IPv4 loopback only. This was not an OS-wide network audit.

No model requests, real projects, interactive client reload, desktop automation, browser rendering, live edits or end-to-end model checks were performed on this staged build. Earlier private tests are not public-build acceptance evidence. See THIRD_PARTY.md before distribution.
