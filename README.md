# Airdrift

A Windows desktop assistant for voice and typed instructions. Ask it to point out a control, navigate an app or type into a document.

![Airdrift welcome screen](preview.png)

## Run from source

1. Install Node.js 24 with npm and extract the [source archive](https://github.com/rehandesign35/airdrift/archive/refs/heads/main.zip).
2. Open the extracted folder and double-click **Airdrift.cmd**. The first run downloads dependencies and builds the Windows helper.
3. Choose an AI connection in setup. Review screen sharing and microphone settings before starting a task.

You can also run `npm ci` followed by `npm start`. Some local speech and model features need additional downloads. Cloud providers may receive screenshots or audio during a session.

## Design

[Brand sheet](brand.png) · [Vector icon](assets/icon.svg) · [Manrope license](assets/OFL.txt)

## Credits

Airdrift is an independent fork of [Opensky](https://github.com/saadkamal/opensky/tree/84ee4f2) by Saad Kamal and Opensky contributors, based on version 0.9.19. The upstream code is distributed under the [MIT license](LICENSE). Inherited documentation and development scripts may refer to Opensky.
