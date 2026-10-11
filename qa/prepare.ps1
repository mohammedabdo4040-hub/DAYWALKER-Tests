$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force artifacts | Out-Null
$manifest = Get-Content qa/manifest.json -Raw | ConvertFrom-Json
@{ stage='preparing'; version=$manifest.version; utc=(Get-Date).ToUniversalTime().ToString('o') } | ConvertTo-Json | Set-Content artifacts/preparation.json -Encoding utf8
$zip = Join-Path $PWD 'app.zip'
$output = [System.IO.File]::Create($zip)
try {
  for ($i = 0; $i -lt $manifest.parts; $i++) {
    $part = Join-Path $PWD ('payload/app.zip.part{0:d2}' -f $i)
    $bytes = [System.IO.File]::ReadAllBytes($part)
    $output.Write($bytes, 0, $bytes.Length)
  }
} finally { $output.Dispose() }
$zipHash = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLowerInvariant()
if ($zipHash -ne $manifest.payloadSha256) { throw 'Application ZIP hash mismatch' }
$dist = Join-Path $PWD 'node_modules/electron/dist'
node qa/reconstruct-exe.cjs
if ($LASTEXITCODE -ne 0) { throw 'Exact executable reconstruction failed' }
$electron = Join-Path $dist 'DAYWALKER.exe'
$exeHash = (Get-FileHash $electron -Algorithm SHA256).Hash.ToLowerInvariant()
$identity = @{ version=$manifest.version; expectedElectron=$manifest.electron; zipSha256=$zipHash; exeSha256=$exeHash; exactExecutableMatch=($exeHash -eq $manifest.exeSha256); windows=[System.Environment]::OSVersion.VersionString; utc=(Get-Date).ToUniversalTime().ToString('o') }
$identity | ConvertTo-Json | Set-Content artifacts/identity.json -Encoding utf8
if ($exeHash -ne $manifest.exeSha256) { throw 'Electron executable does not match original DAYWALKER.exe; refusing an equivalence claim' }
$app = Join-Path $dist 'resources/app'
New-Item -ItemType Directory -Force $app | Out-Null
Expand-Archive -LiteralPath $zip -DestinationPath $app -Force
foreach ($entry in $manifest.files.PSObject.Properties) {
  $actual = (Get-FileHash (Join-Path $app $entry.Name) -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actual -ne $entry.Value) { throw ('Application file hash mismatch: ' + $entry.Name) }
}
Write-Host ('Verified DAYWALKER ' + $manifest.version + ': original executable and all active application files match.')
node qa/apply-candidate.cjs
if ($LASTEXITCODE -ne 0) { throw 'Candidate verification failed' }
