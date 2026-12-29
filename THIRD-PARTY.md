# Runtime dependency review

Airdrift retains the MIT license for Opensky and the OFL for Manrope in assets/OFL.txt. The desktop distribution includes Electron and Chromium notices, and the packaged Whisper and llama.cpp license files. The device kit carries the original scrcpy Apache 2.0 license. The local device kit includes additional notices in mobile/notices. Keep the matching native source archives with any proposed distribution. Public redistribution terms, including Android SDK terms, still require review. Android app code uses the platform SDK without third-party runtime libraries.

The npm audit report for this build listed zero known vulnerabilities. It does not cover native binaries, mobile platform tools or unknown issues. The table reflects production and optional packages from package-lock.json across operating systems.

| Package | Version | Declared license |
| --- | --- | --- |
| @koromix/koffi-android-arm64 | 3.5.0 | MIT |
| @koromix/koffi-android-x64 | 3.5.0 | MIT |
| @koromix/koffi-darwin-arm64 | 3.5.0 | MIT |
| @koromix/koffi-darwin-x64 | 3.5.0 | MIT |
| @koromix/koffi-freebsd-arm64 | 3.5.0 | MIT |
| @koromix/koffi-freebsd-ia32 | 3.5.0 | MIT |
| @koromix/koffi-freebsd-x64 | 3.5.0 | MIT |
| @koromix/koffi-linux-arm | 3.5.0 | MIT |
| @koromix/koffi-linux-arm64 | 3.5.0 | MIT |
| @koromix/koffi-linux-ia32 | 3.5.0 | MIT |
| @koromix/koffi-linux-loong64 | 3.5.0 | MIT |
| @koromix/koffi-linux-ppc64 | 3.5.0 | MIT |
| @koromix/koffi-linux-riscv64 | 3.5.0 | MIT |
| @koromix/koffi-linux-x64 | 3.5.0 | MIT |
| @koromix/koffi-openbsd-arm64 | 3.5.0 | MIT |
| @koromix/koffi-openbsd-ia32 | 3.5.0 | MIT |
| @koromix/koffi-openbsd-x64 | 3.5.0 | MIT |
| @koromix/koffi-win32-arm64 | 3.5.0 | MIT |
| @koromix/koffi-win32-ia32 | 3.5.0 | MIT |
| @koromix/koffi-win32-x64 | 3.5.0 | MIT |
| @tesseract.js-data/eng | 1.0.0 | MIT |
| argparse | 2.0.1 | Python-2.0 |
| builder-util-runtime | 9.7.0 | MIT |
| comlink | 4.4.2 | Apache-2.0 |
| debug | 4.4.3 | MIT |
| electron-updater | 6.8.11 | MIT |
| fs-extra | 10.1.0 | MIT |
| graceful-fs | 4.2.12 | BlueOak-1.0.0 |
| js-yaml | 4.3.3 | MIT |
| jsonfile | 6.2.1 | MIT |
| koffi | 3.5.0 | MIT |
| lazy-val | 1.0.5 | MIT |
| lodash.escaperegexp | 4.1.2 | MIT |
| lodash.isequal | 4.5.0 | MIT |
| ms | 2.1.3 | MIT |
| sax | 1.6.1 | BlueOak-1.0.0 |
| tesseract-wasm | 0.11.0 | BSD-2-Clause |
| tiny-typed-emitter | 2.1.0 | MIT |
| universalify | 2.0.1 | MIT |
| ws | 8.23.2 | MIT |

## Native validation of the Windows 1.0.0 candidate

The 16 original scrcpy files matched [scrcpy 5.2 win64](https://github.com/Genymobile/scrcpy/releases/tag/v5.2), archive SHA-256 f5f70ed1f7fa09577f1b6d79743623bfd52f325c5e4d3c37eec6771d8234e0fa. Its [dependency build scripts](https://github.com/Genymobile/scrcpy/tree/v5.2/app/deps) identify these inputs. Source download digests matched the scripts.

| Component | Evidence and notices |
| --- | --- |
| scrcpy client and server | Apache 2.0, LICENSE.txt in the original folder |
| Android platform tools 37.0.4 | adb.exe, AdbWinApi.dll and AdbWinUsbApi.dll match Google's archive. See Android-platform-tools-NOTICE.txt and [SDK terms](https://developer.android.com/studio/terms). |
| FFmpeg 9.1 | Four shared DLLs identify LGPL 2.1 or later. No enable-gpl flag found. See FFmpeg-COPYING.LGPLv2.1.txt and FFmpeg-LICENSE.md.txt. |
| dav1d 1.5.5 | Enabled by the FFmpeg build. See BSD notice in dav1d-COPYING.txt. |
| libusb 1.0.30 | Shared DLL, LGPL 2.1. See libusb-COPYING.txt. |
| SDL 3.4.22 | Shared DLL, zlib license. See SDL-LICENSE.txt. |

The original eight speech and inference files matched [Opensky 0.9.19 for Windows x64](https://github.com/saadkamal/opensky/releases/tag/v0.9.19), archive SHA-256 4e479066bcf2a4e3c1df67f61b4f9dd6138c068f39a1fa775ab5303081678a6e. The three Windows Whisper executables now use the local time-offset patch. See NATIVE-REVIEW.md for the build details. The two engine folders carry MIT notices. Archive identity does not establish the exact upstream commits, model licensing or every statically linked dependency. Electron ships LICENSE.electron.txt and LICENSES.chromium.html. The UI Automation helper is built from app/controls/windows-helper.cs.

This inventory checks provenance and included notices. It is not a complete vulnerability assessment or authorization to redistribute. See [FFmpeg's distribution guidance](https://ffmpeg.org/legal.html).
