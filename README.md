# Antighravity v1.0.0 for Windows

**Work/Codex on the same Windows laptop → Antigravity** through local MCP over stdio. Independent project. No affiliation with Google or OpenAI.

## Download and install

1. In GitHub Releases, open **v1.0.0** and download **Antighravity-v1.0.0-Windows.zip** and **SHA256SUMS.txt** under Assets. The automatic source archive has a different layout.
2. Run the following in PowerShell in your downloads directory and compare the ZIP hash with the first line. Stop on mismatch. Other checksums refer to files inside the extracted directory.

~~~powershell
Get-FileHash .\Antighravity-v1.0.0-Windows.zip -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
~~~

3. Install prerequisites separately from trusted sources.

## Requirements

- Windows, Node.js 24 with node:sqlite, and the Codex CLI on PATH. Use a Work/Codex environment that loads local Codex MCP servers.
- For live use, install and sign in to Antigravity separately. The bridge expects the desktop executable under %LOCALAPPDATA%\Programs\antigravity\Antigravity.exe and the CLI under %LOCALAPPDATA%\agy\bin\agy.exe, using the standard Windows profile layout.
- No npm install or model key is needed for the offline smoke check. Model generation can consume provider quota or incur costs. Check account billing before requesting it.


4. Confirm `node --version` and `codex --version` work. Use codex.exe or the standard global npm package on PATH. Choose **Extract All** to a permanent user-writable folder outside projects. Open the extracted Antighravity-v1.0.0 directory. Review the scripts before running.
5. Run **Setup.cmd** as your normal user. It adds antighravity-local-mvp to the current Codex profile. No administrator access or automated downloads. An existing name blocks registration. Avoid concurrent config edits. If using CODEX_HOME, set an absolute path and run both scripts from the same terminal.
6. Fully reopen Work/Codex. Verify with `codex mcp get antighravity-local-mvp`. See [TOOLS.md](TOOLS.md) for all 42 tools.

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

## Verification and release status

Clean ZIP extraction and Windows profile-directory smoke test with Node 24.22.3 and an isolated CODEX_HOME on the same host. Verified setup, removal, duplicate and foreign registration refusal, preservation of another entry, synthetic folder boundaries, opt-in and revocation, snapshot, backup, separate restore, registration, configuration readback, stdio initialize/ping/list, empty list_projects, absence of UI resources, dashboard HTTP access controls and removal. Sampled Node TCP/UDP handles during the test. The bridge had none and the dashboard listened on IPv4 loopback only. This was not an OS-wide network audit.

No model requests, real projects, interactive client reload, desktop automation, browser rendering, live edits or end-to-end model checks were performed on this staged build. Earlier private tests are not public-build acceptance evidence. See THIRD_PARTY.md before distribution.
