param(
    [Parameter(Mandatory)][string]$Path,
    [ValidatePattern('^[A-Fa-f0-9]{40}$')][string]$Thumbprint,
    [ValidateSet('CurrentUser','LocalMachine')][string]$Store = 'CurrentUser',
    [switch]$Sign,
    [string]$ExpectedSha256
)
$ErrorActionPreference = 'Stop'
$file = Get-Item -LiteralPath $Path
if ($file.Name -notmatch '^Airdrift(?:-\d+\.\d+\.\d+-win-x64-Portable)?\.exe$') { throw 'Expected the Airdrift desktop or portable executable.' }
$digest = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
$signature = Get-AuthenticodeSignature -LiteralPath $file.FullName
$certs = @(Get-ChildItem "Cert:\$Store\My" -CodeSigningCert | Where-Object {
    $_.HasPrivateKey -and $_.NotBefore -le (Get-Date) -and $_.NotAfter -gt (Get-Date)
})
Write-Output "$($file.Name) $digest $($signature.Status) eligible certificates $($certs.Count)"
if (-not $Sign) { return }
if ($ExpectedSha256 -ne $digest -or $signature.Status -ne 'NotSigned') { throw 'Expected a reviewed, unsigned build with matching SHA256.' }
$cert = @($certs | Where-Object Thumbprint -eq $Thumbprint)
if ($cert.Count -ne 1 -or -not $cert[0].Verify()) { throw 'Select a trusted code-signing certificate with a private key.' }
$tool = (Get-Command signtool.exe -CommandType Application -ErrorAction Stop).Source
$trust = Get-AuthenticodeSignature -LiteralPath $tool
if ($trust.Status -ne 'Valid' -or $trust.SignerCertificate.Subject -notmatch 'O=Microsoft Corporation,') { throw 'Untrusted SignTool.' }
$location = @()
if ($Store -eq 'LocalMachine') { $location = @('/sm') }
& $tool sign @location /s My /sha1 $Thumbprint /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 $file.FullName
if ($LASTEXITCODE -ne 0) { throw 'Signing failed. Discard this staging copy.' }
& $tool verify /pa /all /v $file.FullName
if ($LASTEXITCODE -ne 0) { throw 'Signature verification failed.' }
$signed = Get-AuthenticodeSignature -LiteralPath $file.FullName
if ($signed.Status -ne 'Valid' -or $signed.SignerCertificate.Thumbprint -ne $Thumbprint -or !$signed.TimeStamperCertificate) {
    throw 'Publisher or timestamp verification failed.'
}
Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256
