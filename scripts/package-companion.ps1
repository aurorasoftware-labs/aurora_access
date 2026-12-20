$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $workspace '.deploy\companion'
$exe = Join-Path $outDir 'AuroraAccess.Companion.exe'
if (-not (Test-Path -LiteralPath $exe)) { throw 'Build the companion first.' }
if ($env:WINDOWS_SIGNING_PFX_B64 -and $env:WINDOWS_SIGNING_PASSWORD) {
  $bytes = [Convert]::FromBase64String($env:WINDOWS_SIGNING_PFX_B64)
  $certificate = [System.Security.Cryptography.X509Certificates.X509Certificate2]::new($bytes, $env:WINDOWS_SIGNING_PASSWORD, [System.Security.Cryptography.X509Certificates.X509KeyStorageFlags]::EphemeralKeySet)
  try {
    $signature = Set-AuthenticodeSignature -LiteralPath $exe -Certificate $certificate -HashAlgorithm SHA256 -TimestampServer 'http://timestamp.digicert.com'
    if ($signature.Status -ne 'Valid') { throw 'Code signing did not produce a valid signature.' }
  } finally { $certificate.Dispose(); [Array]::Clear($bytes, 0, $bytes.Length) }
}
$status = (Get-AuthenticodeSignature -LiteralPath $exe).Status.ToString()
$hash = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash.ToLowerInvariant()
"$hash  AuroraAccess.Companion.exe" | Set-Content -LiteralPath (Join-Path $outDir 'SHA256SUMS.txt')
@{ signatureStatus = $status; builtAt = [DateTime]::UtcNow.ToString('o'); sha256 = $hash; compatibility = 'Windows applications exposing UI Automation text; not universal app support' } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $outDir 'distribution.json')
Copy-Item -LiteralPath (Join-Path $workspace 'docs\WINDOWS-COMPANION.md') -Destination (Join-Path $outDir 'README.md')
Write-Output "Companion distribution prepared. Signature status: $status"
