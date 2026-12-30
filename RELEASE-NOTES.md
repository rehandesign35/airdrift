# Airdrift 1.1.0 · Intelligent Automation Update

Development branch only. Open Settings → More → Agents and history for the new dashboard, consent-based demonstrations, recovery queue, smart text routing and multi-agent coordination. Includes the local RC 2 fixes, agent controls, support-case review and phone pairing. Existing Android source is unchanged.

Read [installation, feature coverage and verification limits](docs/automation.md) before use. The suite has not been run for 1.1.0. A signed or packaged release is not included.

# Airdrift 1.0.0 RC 2

OpenRouter now shows free and paid vision models directly in Settings → Your AI. Key setup loads the catalog after validation, and free options appear first in More models. Switching filters does not authorize a paid selection. This prerelease updates Windows and the source archive. Android remains unchanged from RC 1.

Windows adds scheduled workflows, OpenRouter price and vision filters, isolated browser tabs, verified form entry, file copy verification and crash recovery. Android adds reviewed voice and typed commands, local accessibility controls, explicit screen-label sharing, encrypted preferences and system-scheduled reminders. The Windows companion supports USB and Android 11+ wireless debugging.

Read the installation and privacy guidance in README.md and mobile/README.md before enabling access. Pair only trusted computers and revoke debugging permissions when finished. Windows packages are unsigned. Android uses the existing app signer.

OpenRouter inference now requires a saved model with a recorded price choice. Re-select older connections before use. A synthetic free-model vision request succeeded at zero reported cost. Other free endpoints returned rate limits or service errors. A free streaming request with tools enabled subsequently identified the synthetic image correctly and returned no tool calls. The device kit now includes additional notices. Physical-device tests, paid billing, battery measurements and final redistribution clearance are pending. Windows signing is deferred to a future release. This candidate has not been cleared for public distribution.

On the Android 7 API 24 x86 emulator, the signed APK installed and launched. Typed help opened local commands. A confirmed memory value survived force-stop and relaunch. One-time and recurring reminders were created and cancelled. Android posted a notification after forced execution of the recurring job. The accessibility overlay displayed Settings labels for review without sharing. Accessibility was disabled afterward and the emulator was shut down. Software emulation required longer timeouts and disabled animations. Timing and battery behavior remain unverified.

The bundled Windows speech server now rejects request-supplied time offsets to mitigate CVE-2026-150756. See NATIVE-REVIEW.md for scope and outstanding review items.
