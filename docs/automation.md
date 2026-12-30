# Airdrift 1.1.0 · Intelligent Automation Update

Development source for Windows, dated 31 December 2026. This branch is untested. It does not replace a packaged RC 2 installation.

## Install and run

1. Check out the release/1.1.0 branch of rehandesign35/airdrift in a separate working directory, or use the updated Source checkout. Keep your old installation and profile backed up.
2. Use a Windows development account with enough disk space, Node.js 24 and npm. From the source root, install dependencies with `npm.cmd ci` in a fresh checkout. An existing checkout with current dependencies can use `npm.cmd start` directly. The development launcher prepares the Windows accessibility helper.
3. Quit the old desktop process before launching. Complete setup and choose your models in Your AI. Go to **Settings → More → Agents and history**.
4. Open **Router**, select models you are allowed to use, and save the routes. Local Only is the initial policy. Paid use starts disabled. Set daily and monthly limits and a conservative per-call reserve before allowing paid use.
5. Select **Team**. Start with one agent or select multiple contributors and run the coordinator. Open **Dashboard** to inspect results. See [the agent guide](agents.md) for profiles, cases, history, phone pairing and backup AI.

## Feature status and limits

| Area | Implementation in this branch | Verification still needed |
| --- | --- | --- |
| Watch & Learn | Opt-in isolated HTTPS demonstrations capture supported navigation keys and recognized clicks. Windows mode observes button clicks in one foreground window. Pause, resume, stop, edit, copy, delete, replay and schedule are available. | Verify Windows accessibility mappings and all target apps. No general desktop keyboard recording. Some controls produce a variable or are omitted. Review each draft. |
| Self-recovery | Encrypted queue checkpoints, bounded retries, alternate authorized text routes, repeat protection, visible errors, task inspection and interrupted-task confirmation. | Forced-termination and frozen-window trials. Uncertain desktop work is held for manual inspection. A paused in-flight desktop action cannot resume automatically. |
| Router | Six selection policies, per-agent provider choices, task complexity and model-name heuristics, observed latency and spend, model allow-list, explicit paid permission and a UTC ledger. | Live endpoint, usage, timeouts and billing behavior for each service. Team jobs use text-compatible models. Live voice-only services remain in the existing voice path. |
| Team | Jobs, Support, Planning, Research, Writing and Verification. One coordinator plan, sequential or parallel contributors, and a final review. Isolated text contexts and shared project notes by permission. | Real tasks, contention and restart behavior. Background agents analyze provided evidence. They do not browse or operate separate desktops. |
| Dashboard | Task outcomes, progress, activity, model usage, costs, agent results, recovery, approvals, themes, date filters, task controls, and CSV/JSON exports. | Windows rendering, accessibility, regional UI wording and export checks. Statistics cover the new queue and its workflows. They exclude unrelated account activity. |

## Record and replay

Under Watch & Learn, enter a public HTTPS demonstration URL or select Windows button capture. Confirm consent. In Windows mode switch to the desired window within four seconds. Keep the recording indicator visible. Switching away ends native capture. The demo browser runs in a fresh restricted session. No form values, password contents, arbitrary keystrokes, cookies, or screen images are saved in a demonstration.

Stop, choose Use draft, inspect each command and save under a unique name. Use a harmless test window and keep the correct target in front before replay. Desktop replay uses the existing guarded workflow executor. The recorder cannot guarantee it understood every action.

Each line contains one command. For example, a workflow may contain these steps.

```text
wait for Options
click Options
expect checked Preview
delay 750
repeat 2 press tab
type {{query}}
```

A condition is a required state. The sequence stops if the condition fails. Supply variables as JSON such as `{"query":"spring catalog"}`. Variables stay in memory only. Do not use sensitive values. Up to eight repetitions per line and 64 expanded steps are supported. Schedule input-free workflows with expressions such as `daily at 09:00`. Editing a workflow invalidates its old scheduled revision. Manage schedules in Settings → Tasks. The app must be running, awake and unlocked.

## Recovery, cost and privacy

On restart, inspect interrupted work and choose Resume explicitly. Inspect the affected app before issuing a new request for any uncertain action. Retries apply to read-only control lookups and isolated model requests. There is no blind replay of a partially executed sequence. Esc retains its desktop stop behavior. Use the dashboard controls to pause or stop queued workers.

The dashboard treats user-entered manual time minus elapsed team time as an estimate, with a floor of zero. Success is completed divided by completed plus failed and uncertain jobs. Missing provider token counts are unavailable. Amounts flagged with an asterisk include reserved charges. A reservation is an application-side estimate. Actual provider pricing can exceed it. Missing charges keep the reserve. Limits apply only to team routing. The earlier Google-to-DeepSeek backup has a separate monthly policy. Local Only in Router governs team tasks. Choose a local desktop provider separately for regular desktop requests.

A dependent agent receives the output of earlier assignments, which can include information from their notes. Confirm the model selection and recipients before sharing. Queue results are stored with system encryption. Clear tasks separately from chat history. Activity exports are unencrypted and require choosing a new destination. Do not publish your exports or profiles.

## Verification record

The 1.1.0 regression suite was not run at the user's final direction. No pass, fail or skip counts are available for this version. Test sources cover recording filters, conditions, variables, routing restrictions, recovery, concurrent workers, cost reservations, restart safety, workflow revisions and CSV escaping. Run `npm.cmd test` before distribution. Earlier RC 2 results do not validate this branch.

Windows startup, shutdown, memory use, live crash recovery, device pairing and real AI billing have not been verified for this version. There is no Windows package or signing change. C had about 12 MB free after recovering space. The session could not write to D. Keep the existing RC 2 package until a build has been validated.
