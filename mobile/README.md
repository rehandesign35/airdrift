# Airdrift Mobile 1.0.0

## On the phone

Install the APK, open Airdrift and choose Open Accessibility settings. Select Airdrift controls and review the Android permission prompt. The floating menu uses one tap per action. Drag its icon away from the middle of the screen before scrolling. Hide it from the menu, or disable the service in Accessibility settings. Local navigation works offline. Accessibility is optional. Review screen reads visible labels, skipping password and editable nodes. Labels can still contain personal information. Edit them before confirming any AI request. No background screen capture is needed. Disable accessibility in Android settings at any time.

### Independent assistant

Type help or choose Speak a command and confirm the text. Android speech services may send audio online. For home, back, recents, notifications and scrolling, confirm the requested action. AI answers are advisory. Screen understanding uses text labels and cannot interpret unlabeled images.

Use AI settings to choose an OpenRouter key and model, an OpenAI model ID or an existing compatible server listening on 127.0.0.1 port 8080 with a /v1 endpoint. No model is bundled. Choose a free model explicitly. Review the destination and message before each request. Credentials and saved memory are protected by Android Keystore. Use remember style = brief, recall style or forget style. Never save secrets as memory.

Try in 10 minutes: take a break or every 60 minutes: stretch. Grant notification permission when prompted and repeat the command. Android schedules reminders across restarts, with a 15-minute recurring minimum. Battery saving can delay them. Check Scheduled reminders to cancel one. No always-on service or battery exemption is required for reminders.

## On Windows x64

Extract the entire Airdrift USB zip. Enable Developer options and USB debugging on the phone, connect one device with a data cable, then open Airdrift-USB.cmd. Approve the computer on the phone. Choose 1 for a live mirror or 2 to install the companion app. If approval was pending, run the launcher again.

Use your mouse and keyboard in the mirror. To use Airdrift Desktop with the phone, select the Airdrift Mobile window in one-window mode. A cloud provider may receive the contents of the mirror during desktop sessions. Close the mirror to end the session. Disable USB debugging and revoke USB debugging authorizations in Developer options when finished.

The mirror uses the official scrcpy 5.2 Windows x64 package from https://github.com/Genymobile/scrcpy/releases/tag/v5.2. Its license is included in the scrcpy folder. USB mirroring works independently of the Android accessibility service. Manufacturer settings, work profiles and protected content can restrict control or screen capture.

## Compatibility and development

The APK targets Android 7.0 or later (API 24+, target API 35). Physical-device testing is pending. Standalone AI and optional Windows mirroring are separate modes.

Open the mobile project in Android Studio with JDK 17, Android SDK 35 and Gradle 8.9, or run gradle assembleDebug. Use a separate device profile for debug builds signed with a different key.

## Wi-Fi on Android 11 and later

Extract the whole Windows kit. Use a trusted private IPv4 Wi-Fi network. Enable Developer options and Wireless debugging. Launch Airdrift-WiFi.exe, press P, and choose Pair device with pairing code on Android. Match both address and port before entering the one-time code in the Android platform tools prompt. Android authorizes this computer for debugging, including access beyond the mirror. ADB discovers and reconnects paired TLS transports via mDNS. If needed, refresh after reconnecting. Networks that block multicast are unsupported. Select the device and choose view-only or interactive control. For desktop AI, use One window only with Airdrift Mobile. Screens may be shared with your selected provider. Close the mirror to stop control. Disconnecting does not revoke trust. Forget the PC on the phone and disable Wireless debugging to prevent reconnects. Do not enable legacy TCP mode.

Build Wireless.cs with the .NET Framework C# compiler and put Airdrift-WiFi.exe next to the scrcpy folder. Run with --self-test to check the transport filters offline.
