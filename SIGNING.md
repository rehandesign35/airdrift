# Release preparation

Windows code signing is deferred to a future release. Development, testing and unsigned packaging require no certificate.

The Windows build uses the local portable packaging template with publishing disabled. For a signed distribution, use an authorized Authenticode identity from the Windows certificate store or the organization's signing service. Sign the unpacked application before compression and the final portable afterward. Use SHA-256 with a trusted RFC 3161 timestamp. Run signtool verify /pa /all /v on each signed binary. Recompute checksums after signing. No Windows signing identity is included.

For Android, keep the existing release keystore and password file outside the source tree. Build and align first. Sign the aligned APK with Android SDK apksigner using the existing keystore and a private password file. Verify with apksigner verify --verbose --print-certs and compare the certificate SHA-256 against the previously distributed app. A debug key cannot update that app. Do not commit keystores, passwords or test profiles.

Before signing the Windows 1.0.0 candidate, run `node scripts/verify-windows-engines.js path/to/win-unpacked/resources` to check the local speech rebuild and upstream asset hashes. Review and update these pins only for an intentional engine upgrade.

## Windows staging

Run ./scripts/sign-windows.ps1 -Path <staging-exe> without switches for a read-only preflight. Use only a reviewed copy in staging. Resolve the Whisper advisory in NATIVE-REVIEW.md before a public build. For a Windows certificate store identity, add -Sign -Thumbprint <authorized-thumbprint> -ExpectedSha256 <reviewed-file-digest> and optionally -Store LocalMachine. The helper uses Microsoft SignTool on PATH and DigiCert RFC 3161 timestamping. Sign Airdrift.exe first, repackage, then repeat with the new portable digest. Discard staging copies after any failure. A remote signing service may require its own client.
