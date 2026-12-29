# Airdrift 1.0.0 Windows dependency review

**Hold public distribution.** The Windows portable is unsigned. The original engine inventory came from a6a2881. Three Whisper executables have since been rebuilt locally.

## Advisory results

- [Whisper CVE-2026-150756](https://osv.dev/vulnerability/CVE-2026-150756) affects the speech server at the pinned 1.9.6 revision. The advisory reports an out-of-bounds read. Airdrift uses loopback and a dynamic port, which limit network exposure. Local access remains possible. The local build rejects offset_t before parsing the request and removes the parameter assignment. This mitigates the HTTP input path. The upstream library still carries the advisory. The latest upstream release checked was 1.9.6 and Opensky 0.9.20 still pins it. Move to a reviewed upstream fix when available and repeat OSV and speech checks.
- [CVE-2026-155920](https://osv.dev/vulnerability/CVE-2026-155920) and [CVE-2026-158483](https://osv.dev/vulnerability/CVE-2026-158483) matched llama.cpp. Both describe the separate RPC server. The build targets llama-server. No standalone RPC server ships. These findings do not establish an exposed RPC service in Airdrift.
- OSV returned no matches for the release commits of Electron 45.7.0, FFmpeg 9.1, SDL 3.4.22, libusb 1.0.30, dav1d 1.5.5 and scrcpy 5.2. Exact phrase searches in NVD returned no matches for those six versions. npm audit reported zero known vulnerabilities. Coverage varies by project. These checks cannot exclude issues in bundled libraries, platform tools, OCR binaries or vendor patches.

## Provenance and licenses

Both original engine build scripts matched the Git blobs in [Opensky 0.9.19](https://github.com/saadkamal/opensky/tree/v0.9.19/scripts). The pins identify expected source revisions. The matching engine archive and eight file hashes do not independently prove reproducible compilation.

The [Whisper model](https://huggingface.co/ggerganov/whisper.cpp/blob/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-base-q5_1.bin) matched the upstream LFS SHA-256. Retain the [OpenAI license](https://github.com/openai/whisper/blob/main/LICENSE) with the ggml notices. Supplemental notices in the review archive include OpenAI, Apache 2.0 for OCR data and Leptonica. Include applicable notices with any future binaries.

The [Android SDK terms](https://developer.android.com/studio/terms) distinguish SDK redistribution restrictions from individual open source licenses in sections 3.4 and 3.5. Confirm the rights for all three compiled ADB files or omit those files and require separately installed platform tools before public distribution. Keep the native sources ZIP with the kit and check [FFmpeg distribution guidance](https://ffmpeg.org/legal.html). Confirm matching source, build scripts and relinking rights for LGPL components. Verify attribution for lazy-val, the OCR data wrapper and embedded native libraries before release. No legal clearance is implied.

## Local Windows speech rebuild

Used whisper.cpp 96ec4d9823e9d0211944172da35f9f29134af990 and packaging/servers/whisper-first-window.patch with parent.cmake. The three executables now have local hashes in scripts/verify-windows-engines.js. Rebuilds with a different compiler may differ. The packaging check rejects servers missing the offset guard marker. The real speech test requires a 400 for a zero offset and a 200 for the same clip without that field.

Built with LLVM-MinGW 20261215 UCRT x64 (archive SHA-256 3a8a99a53ba23f48e8f9c41214e3170a97aeb1b0b7d9dd2eb4e2c514669a2797), CMake 3.31.6 and Ninja 1.11.1.4. Used static linking, no OpenMP or native tuning, AVX2/F16C/FMA/BMI2 on optimized x64, those features and AVX off for compatibility, and armv8.2-a+dotprod+fp16 for ARM64. MinGW runtime notices correspond to revision 6bbf64ca2c67b4571e8bd46024f6cdfe2f9c4875. Supplemental notices are in THIRD-PARTY-NOTICES in the portable payload. Windows signing is deferred.
