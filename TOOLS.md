# Antighravity v1.0.0 | MCP calls

Generated from the Windows server tools/list response. All argument values are strings. Each example is the params object of a tools/call request. Examples are illustrative. Replace paths with the absolute path returned by create_project and IDs with the corresponding tool output. Never run examples as a batch.

## Conventions

Use a job ID for progress, stop and results, a plan ID for finish_plan, a snapshot or job ID for compare_files, and a backup or protected job ID for review and restore. A conversation UUID is distinct from a job ID. For read_chat, pass nextCursor back as cursor. For task_delta use the most recent cursor. A read can initialize local SQLite storage. CLI status commands can contact the provider without generating content. Write effects below describe intentional operations.

Schema SHA-256 82655b2ed6416abc50f23b1d7c8854f376828f7593eee09e7947258c6d25982f

## backup_project

Make a filtered local copy before editing. Up to 100 MiB.

- Required: folder
- Optional: none
- Model generation: no
- Effects: Filtered backup files and metadata

~~~json
{
  "name": "backup_project",
  "arguments": {
    "folder": "C:\\Example\\Projects\\Counter"
  }
}
~~~

## bridge_doctor

Local read-only installation, process and CLI capabilities check.

- Required: none
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "bridge_doctor",
  "arguments": {}
}
~~~

## chat_status

Read stored state only. No proof of live completion.

- Required: conversation
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "chat_status",
  "arguments": {
    "conversation": "00000000-0000-4000-8000-000000000001"
  }
}
~~~

## checkpoint

Save a compact project summary and next action, optional chat UUID.

- Required: folder, summary, next
- Optional: conversation
- Model generation: no
- Effects: Checkpoint record

~~~json
{
  "name": "checkpoint",
  "arguments": {
    "folder": "C:\\Example\\Projects\\Counter",
    "summary": "Demo reviewed",
    "next": "Check title"
  }
}
~~~

## clear_bridge_model

Clear bridge preference and use CLI default for future jobs.

- Required: none
- Optional: none
- Model generation: no
- Effects: Reset public bridge preference

~~~json
{
  "name": "clear_bridge_model",
  "arguments": {}
}
~~~

## compare_files

Compare folder to snapshot or bridge job baseline by id.

- Required: id
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "compare_files",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002"
  }
}
~~~

## create_folder

Create one new folder beneath an existing confirmed parent.

- Required: parent, name
- Optional: none
- Model generation: no
- Effects: New directory

~~~json
{
  "name": "create_folder",
  "arguments": {
    "parent": "C:\\Example\\Projects",
    "name": "Counter"
  }
}
~~~

## create_project

Create a project directory under projects

- Required: name
- Optional: none
- Model generation: no
- Effects: Directory under the default root

~~~json
{
  "name": "create_project",
  "arguments": {
    "name": "Counter"
  }
}
~~~

## desktop_status

Check Windows Antigravity processes, total working memory.

- Required: none
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "desktop_status",
  "arguments": {}
}
~~~

## discover_projects

Search public bridge aliases and recent job folders only.

- Required: none
- Optional: query
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "discover_projects",
  "arguments": {
    "query": "Demo"
  }
}
~~~

## finish_plan

Mark one plan done or cancelled; does not stop live jobs.

- Required: id, state
- Optional: none
- Model generation: no
- Effects: Plan status

~~~json
{
  "name": "finish_plan",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002",
    "state": "done"
  }
}
~~~

## get_results

Return captured reply and top-level folder inventory

- Required: id
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "get_results",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002"
  }
}
~~~

## get_status

Check installed CLI and local tasks

- Required: none
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "get_status",
  "arguments": {}
}
~~~

## list_backups

Recent backup IDs and coverage, optionally by folder.

- Required: none
- Optional: folder
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "list_backups",
  "arguments": {}
}
~~~

## list_chats

List conversation identifiers from public bridge jobs only

- Required: none
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "list_chats",
  "arguments": {}
}
~~~

## list_models

Ask the installed agy CLI for available models without submitting a prompt.

- Required: none
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "list_models",
  "arguments": {}
}
~~~

## list_projects

List ordinary local bridge project folders

- Required: none
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "list_projects",
  "arguments": {}
}
~~~

## model_status

Read configured CLI model and bridge preference, not the GUI selector.

- Required: none
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "model_status",
  "arguments": {}
}
~~~

## monitor_task

Read captured progress by bridge job ID

- Required: id
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "monitor_task",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002"
  }
}
~~~

## new_chat

Start a new agy project and first turn in an existing folder

- Required: folder, prompt
- Optional: model, requestId, backup
- Model generation: yes
- Effects: Starts agy. Records job and snapshot. May edit files, consume quota and create a backup when requested.

~~~json
{
  "name": "new_chat",
  "arguments": {
    "folder": "C:\\Example\\Projects\\Counter",
    "prompt": "Describe the demo page only.",
    "backup": "yes"
  }
}
~~~

## open_app

Launch or focus Antigravity. Verify the visible window separately.

- Required: none
- Optional: none
- Model generation: no
- Effects: Launches desktop app, which may write its own state

~~~json
{
  "name": "open_app",
  "arguments": {}
}
~~~

## open_folder

Validate a local directory and return its path for the desktop project picker

- Required: folder
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "open_folder",
  "arguments": {
    "folder": "C:\\Example\\Projects\\Counter"
  }
}
~~~

## plan_task

Store a non-secret task label, priority 1-5. Never executes automatically.

- Required: folder, label
- Optional: priority
- Model generation: no
- Effects: Plan metadata

~~~json
{
  "name": "plan_task",
  "arguments": {
    "folder": "C:\\Example\\Projects\\Counter",
    "label": "Review demo",
    "priority": "2"
  }
}
~~~

## project_memory

Read saved aliases and notes.

- Required: none
- Optional: alias
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "project_memory",
  "arguments": {}
}
~~~

## quota_status

Read agy quota, reset information when supplied and low quota warnings. Optional threshold percent 0-100.

- Required: none
- Optional: threshold
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "quota_status",
  "arguments": {
    "threshold": "20"
  }
}
~~~

## read_chat

Read captured replies for a UUID in this server process. Use last or all and nextCursor.

- Required: conversation
- Optional: mode, cursor
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "read_chat",
  "arguments": {
    "conversation": "00000000-0000-4000-8000-000000000001",
    "mode": "last"
  }
}
~~~

## read_response

Read the latest captured reply

- Required: id
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "read_response",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002"
  }
}
~~~

## recall

Latest saved checkpoint, recent jobs and queue for one folder.

- Required: folder
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "recall",
  "arguments": {
    "folder": "C:\\Example\\Projects\\Counter"
  }
}
~~~

## record_review

Save the independent reviewer verdict for this exact version.

- Required: id, verdict, summary, fingerprint
- Optional: none
- Model generation: no
- Effects: Review record tied to the current fingerprint

~~~json
{
  "name": "record_review",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002",
    "verdict": "pass",
    "summary": "Demo reviewed",
    "fingerprint": "0000000000000000000000000000000000000000000000000000000000000000"
  }
}
~~~

## remember_project

Save user-approved local alias, folder and short note. No secrets.

- Required: alias, folder
- Optional: note
- Model generation: no
- Effects: Alias and note

~~~json
{
  "name": "remember_project",
  "arguments": {
    "alias": "Demo",
    "folder": "C:\\Example\\Projects\\Counter",
    "note": "Synthetic example"
  }
}
~~~

## restore_copy

Recover to a new sibling directory, never overwrite existing data.

- Required: id
- Optional: none
- Model generation: no
- Effects: New sibling directory inside approved scope

~~~json
{
  "name": "restore_copy",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002"
  }
}
~~~

## resume_chat

Resume a confirmed CLI UUID for this folder

- Required: folder, conversation, prompt
- Optional: model, requestId, backup
- Model generation: yes
- Effects: Starts agy. Records job and snapshot. May edit files, consume quota and create a backup when requested.

~~~json
{
  "name": "resume_chat",
  "arguments": {
    "folder": "C:\\Example\\Projects\\Counter",
    "conversation": "00000000-0000-4000-8000-000000000001",
    "prompt": "Describe the demo page only.",
    "backup": "yes"
  }
}
~~~

## review_changes

Check changes against backup or protected job ID without executing project code.

- Required: id
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "review_changes",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002"
  }
}
~~~

## review_excerpt

Read a small redacted before/after excerpt for one changed text file.

- Required: id, file
- Optional: line
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "review_excerpt",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002",
    "file": "index.html",
    "line": "1"
  }
}
~~~

## send_prompt

Run one agy turn in an existing folder as a separate turn

- Required: folder, prompt
- Optional: model, requestId, backup
- Model generation: yes
- Effects: Starts agy. Records job and snapshot. May edit files, consume quota and create a backup when requested.

~~~json
{
  "name": "send_prompt",
  "arguments": {
    "folder": "C:\\Example\\Projects\\Counter",
    "prompt": "Describe the demo page only.",
    "backup": "yes"
  }
}
~~~

## set_bridge_model

Select a verified model for future bridge CLI jobs only, on explicit request.

- Required: model
- Optional: none
- Model generation: no
- Effects: Public bridge preference after CLI catalog check

~~~json
{
  "name": "set_bridge_model",
  "arguments": {
    "model": "example-model-from-list"
  }
}
~~~

## snapshot_project

Save local file fingerprints for later comparison.

- Required: folder
- Optional: none
- Model generation: no
- Effects: File fingerprint baseline

~~~json
{
  "name": "snapshot_project",
  "arguments": {
    "folder": "C:\\Example\\Projects\\Counter"
  }
}
~~~

## stop_task

Interrupt one running bridge job

- Required: id
- Optional: none
- Model generation: no
- Effects: Interrupts the process and records status. No rollback.

~~~json
{
  "name": "stop_task",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002"
  }
}
~~~

## task_board

Latest 10 jobs and open plans, optional folder filter.

- Required: none
- Optional: folder
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "task_board",
  "arguments": {}
}
~~~

## task_delta

Compact changes only; pass previous cursor and optional wait seconds 0-25.

- Required: id
- Optional: cursor, wait
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "task_delta",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002",
    "wait": "2"
  }
}
~~~

## task_history

List saved bridge task metadata, no prompts.

- Required: none
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "task_history",
  "arguments": {}
}
~~~

## verify_backup

Verify the file contents against saved SHA-256 fingerprints.

- Required: id
- Optional: none
- Model generation: no
- Effects: Read only

~~~json
{
  "name": "verify_backup",
  "arguments": {
    "id": "00000000-0000-4000-8000-000000000002"
  }
}
~~~
