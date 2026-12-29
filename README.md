# Airdrift

A Windows desktop assistant for voice and typed instructions. Ask it to point out a control, navigate an app or type into a document.

![Airdrift welcome screen](preview.png)

## Windows x64

[Download Airdrift 0.11.0 portable](https://github.com/rehandesign35/airdrift/releases/download/v0.11.0/Airdrift-0.11.0-win-x64-Portable.exe). Run the unsigned executable and choose an AI connection. The portable build includes the speech model and local inference engines. A local vision model requires a separate download during setup.

## Quick commands

Type or say a single request while the target window is active. These examples are handled locally after transcription.

| Task | Example commands |
| --- | --- |
| Arrange windows | Snap window left, Snap window right, Maximize window |
| Switch desktops | Open task view, Next virtual desktop, Previous virtual desktop |
| Windows tools | Open clipboard history, Open emoji panel |
| Launch an app | Airdrift, launch Windows Calculator |

## Run from source

1. Install Node.js 24 with npm and extract the [source archive](https://github.com/rehandesign35/airdrift/archive/refs/heads/main.zip).
2. Open the extracted folder and double-click **Airdrift.cmd**. The first run downloads dependencies and builds the Windows helper.
3. Choose an AI connection in setup. Review screen sharing and microphone settings before starting a task.

You can also run `npm ci` followed by `npm start`. Some local speech and model features need additional downloads. Cloud providers may receive screenshots or audio during a session.

## Build the portable executable

On Windows x64 with the native toolchain installed, run `npm run servers` and then `npm run portable`. The release uses the Whisper and llama.cpp components from the [Opensky 0.9.19 x64 archive](https://github.com/saadkamal/opensky/releases/tag/v0.9.19), including their licenses. The Windows control helper is built from the Airdrift source.

## Design

[Brand sheet](brand.png) · [Vector icon](assets/icon.svg) · [Manrope license](assets/OFL.txt)

## Credits

Airdrift is an independent fork of [Opensky](https://github.com/saadkamal/opensky/tree/84ee4f2) by Saad Kamal and Opensky contributors, based on version 0.9.19. The upstream code is distributed under the [MIT license](LICENSE). Inherited documentation and development scripts may refer to Opensky.
