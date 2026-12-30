# Airdrift

A Windows desktop assistant for voice and typed instructions. Ask it to point out a control, navigate an app or type into a document.

![Airdrift welcome screen](preview.png)

## 1.0.0 RC 2

Download the [Windows portable and source ZIP](https://github.com/rehandesign35/airdrift/releases/tag/v1.0.0-rc.2). The Windows portable is unsigned. Verify the SHA-256 checksum before running. The [Android APK and optional launchers](https://github.com/rehandesign35/airdrift/releases/tag/v1.0.0-rc.1) are unchanged. See [Android and Wi-Fi setup](mobile/README.md) and [security](SECURITY.md).

For OpenRouter, enter your key and select Continue to load the current catalog. In Settings → Your AI, choose Free to see compatible free vision models. Selecting a paid model requires approval. Free providers can rate-limit requests.

### First session

Run the Windows EXE, choose typed input or allow the microphone, and select your AI provider. To restrict screenshots, enable One window only before starting. Leave review enabled for sensitive actions. Press Escape to stop. Cloud models can receive visible screen content, audio or prompts. Review the provider and price before sharing.

- In Your AI → More models, search OpenRouter by name or ID. Filter by price. Screen control needs vision and tools. A paid selection needs approval. With an environment key or a connection saved before price tracking, explicitly select the model in Settings to enable inference. If rate limited, wait before retrying. For missing credits or unavailable models, select another model explicitly.
- Open a private window with `open browser https://example.org/`. Try `browser new tab https://example.org/`, `browser tabs`, `browser tab 1`, `browser back`, `browser forward` and `browser close tab`. Each tab has its own temporary session and stays on its origin. Closing a tab discards its session.
- For visible labeled fields use `browser fill type City = Paris ; select Country = France`. Review each field. On interruption, inspect the page and continue from the first unconfirmed field. Form submissions are separate actions. Embedded frames, downloads and cross-origin redirects are blocked.
- Try `switch applications`, `previous app`, `file info` or `copy file`. File commands use native pickers. Copy requires confirmation, refuses overwrites and compares both files.
- Type `schedule in 5 minutes: remind me to stretch` or `schedule daily at 09:00: run my morning workflow`. Manage schedules in Settings → More → Tasks. Leave Airdrift in the tray. Missed runs coalesce. Failed or interrupted tasks pause for review. Scheduled desktop input requires approval. Keep secrets out of task descriptions.

### Troubleshooting

If a site cannot load, check the final HTTPS origin. If a field is ambiguous, give its section with `browser in Shipping > type City = London`. On a renderer crash, active input stops and the bar attempts one reload. Repeated crashes within a minute close the app. The user data folder can contain recovery.log with the last 30 renderer exits. Never share an entire profile. Check Settings → More → Updates for public releases. Portable updates require manual installation.

## Windows x64

[Download the public 0.12.0 portable release](https://github.com/rehandesign35/airdrift/releases/download/v0.12.0/Airdrift-0.12.0-win-x64-Portable.exe). Run the unsigned executable and choose an AI connection. The portable build includes the speech model and local inference engines. A local vision model requires a separate download during setup.

## Memory in 0.12.0

Open Settings → More → Memory to add, edit or forget a memory. You can also type the following in the command bar.

| Command | Result |
| --- | --- |
| remember my browser is Edge | Use Edge for “open browser” on Windows. |
| remember editor is Notepad | Use Notepad for “open my editor”. |
| remember email style is concise | Match this preference to email requests. |
| remember project correction is spell it Airdrift | Save an explicit correction for project requests. |
| remember morning workflow is daily | “Run my morning workflow” runs an existing workflow named daily through its usual checks. |
| recall browser | Show the saved value. |
| list memories | List saved names. |
| update memory browser to Chrome | Replace the existing preference. |
| forget browser | Remove the saved preference. |

Memory is explicit. It does not save screenshots, conversations or workflow contents automatically. Use English typed commands for changes. Supported app choices also apply to locally transcribed shortcuts. Direct audio services do not perform local memory lookup on raw audio.

Airdrift encrypts up to 80 short entries with the operating system's key store. Never save credentials. The sensitive-text filter cannot recognize every possible secret. The built-in model can receive up to two keyword matches per request. Other providers, including separate model servers, receive matches only when you enable **Share relevant memories**. Forgetting an item cannot recall data already sent to a provider. Keep private information out of shared screen content.

## Quick commands

Type or say a single request while the target window is active. These examples are handled locally after transcription.

| Task | Example commands |
| --- | --- |
| Arrange windows | Snap window left, Snap window right, Maximize window |
| Switch desktops | Open task view, Next virtual desktop, Previous virtual desktop |
| Windows tools | Open clipboard history, Open emoji panel |
| Launch an app | Airdrift, launch Windows Calculator |

## Run from source

1. Install Node.js 24 with npm and extract the matching source ZIP.
2. Open the extracted folder and double-click **Airdrift.cmd**. The first run downloads dependencies and builds the Windows helper.
3. Choose an AI connection in setup. Review screen sharing and microphone settings before starting a task.

You can also run `npm ci` followed by `npm start`. Some local speech and model features need additional downloads. Cloud providers may receive screenshots or audio during a session.

## Build the portable executable

On Windows x64 with the native toolchain installed, run `npm run servers` and then `npm run portable`. The release uses the Whisper and llama.cpp components from the [Opensky 0.9.19 x64 archive](https://github.com/saadkamal/opensky/releases/tag/v0.9.19), including their licenses. The Windows control helper is built from the Airdrift source.

## Design

[Brand sheet](brand.png) · [Vector icon](assets/icon.svg) · [Manrope license](assets/OFL.txt)

## Credits

Airdrift is an independent fork of [Opensky](https://github.com/saadkamal/opensky/tree/84ee4f2) by Saad Kamal and Opensky contributors, based on version 0.9.19. The upstream code is distributed under the [MIT license](LICENSE). Inherited documentation and development scripts may refer to Opensky.
