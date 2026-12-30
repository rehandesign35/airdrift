# Agents and history

Open **Settings → More → Agents and history** in the updated desktop app. If you are running the project locally, quit the previous Airdrift instance first. In the Source folder run `npm.cmd start` on Windows. The existing packaged RC 2 shortcut still starts the older version.

## Choose an agent

Select Jobs or Support, or create a new agent and save it. Pick **No agent** to return to normal use. Agent tasks have up to 120 rounds. Regular tasks have up to 60. Stop, repeated-action detection and screen checks can end a task earlier.

**Open Chrome** starts a separate Chrome user-data directory for the selected agent. Sign into the sites you need in that window. Confirm the intended window is visible before giving a task. Selecting an agent does not close earlier windows or prevent the assistant from seeing other apps on a shared screen. Airdrift's built-in browser commands use their own separate sessions.

Choose a review level before starting work.

- **Every action** asks about reviewable input, including clicks and typing. Navigation and scrolling can proceed.
- **Sensitive actions** asks when Airdrift identifies a consequential action.
- **Full** allows sending and submitting without a separate prompt. Recognized payments, refunds, deletions, program launches, acceptance of terms and recordings still require review. Screen recognition can miss effects. Use Every action in unfamiliar apps.

Switch on **Learn short notes** to allow the model to append a preference to its final answer for automatic saving. Review notes in the agent panel and remove unwanted items. Instructions and notes are sent to the chosen AI with its session. Avoid sensitive information. Changes to notes made in Settings start a fresh conversation.

## Work a support case

1. Select Support, open one conversation and bring the relevant evidence into view.
2. In **Cases**, enter any constraints and choose **Read current case**. While reviewing, the model may inspect and scroll. It can only check information it can see.
3. Check the customer reference, facts, full reply and steps. **Change** asks for another proposal. **Skip** discards the proposal without sending.
4. **Approve plan** starts execution. Sensitive input remains subject to desktop review. The model is asked to verify the case, send the approved reply, check delivery and open the next case. Verify the outcome before continuing. If anything looks wrong, use **Stop**.

## History and privacy

History is enabled initially and uses the operating system's encrypted storage. Search returns up to 100 matches from the latest 500 text exchanges. Screenshots are excluded. Text can still contain personal data. Disable **Save history** to stop recording new exchanges. **Clear history** removes saved exchanges for all agents. It leaves notes and the monthly backup spending record intact.

## Connect an Android browser

1. Sign in to Tailscale on both devices. Keep the computer awake and unlocked. Use a private tailnet with access restricted to trusted devices.
2. In **Phone**, select **Pair phone**. The desktop listens only on loopback. In a terminal on the computer, start a dedicated private [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve) endpoint and leave the terminal open.

   ```powershell
   tailscale serve --https=8443 http://127.0.0.1:48731
   ```

3. Open the printed HTTPS address in the phone browser. Enter the single-use code shown on the desktop within five minutes. Keep the code private. Do not use Funnel or a public proxy.
4. Use **Control** for commands, answers and on-demand screenshots. **Cases** shows proposals. A paired phone can approve desktop actions. Enable notifications if desired. Notifications require permission and a live page that can still poll. A suspended tab may miss alerts.
5. Choose **Disconnect** on desktop and end the Serve command with Ctrl+C. Locking or suspending the desktop also revokes the session. Pair again after a page reload or after eight hours.

## Google limits and paid backup

Normal Google mode automatically waits and retries recognized per-minute limits up to twice. Daily quota errors can use DeepSeek Flash only if you save a DeepSeek key under **Your AI**, return to Google normal mode and enable a monthly cap under **Backup AI**.

Backup defaults to **Off**. Selecting $2, $5 or $10 allows the conversation, current request and screen content to go to DeepSeek. The cap covers Airdrift backup requests on this installation in the UTC calendar month. It cannot enforce provider-wide spending limits.

Before sending, Airdrift reserves $0.31 against the cap and limits output to 4,096 tokens. It reconciles the reservation with reported cost, or estimates from reported token counts using peak uncached rates. Missing usage keeps the reservation. Check [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/) before enabling backup, especially after price changes. No backup calls are made when the remaining limit cannot cover a reservation.

Automatic updates start disabled in this build.
