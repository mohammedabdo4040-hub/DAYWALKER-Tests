$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force artifacts | Out-Null
$manifest = Get-Content qa/edition2-manifest.json -Raw | ConvertFrom-Json
$zip = Join-Path $PWD 'edition2.zip'
$output = [System.IO.File]::Create($zip)
try { for ($i=0; $i -lt $manifest.parts; $i++) { $bytes=[System.IO.File]::ReadAllBytes((Join-Path $PWD ('edition2-payload/app.part{0:d2}' -f $i))); $output.Write($bytes,0,$bytes.Length) } } finally { $output.Dispose() }
if ((Get-FileHash $zip -Algorithm SHA256).Hash.ToLowerInvariant() -ne $manifest.payloadSha256) { throw 'Edition2 payload hash mismatch' }
node qa/reconstruct-exe.cjs
if ($LASTEXITCODE -ne 0) { throw 'Executable reconstruction failed' }
$dist = Join-Path $PWD 'node_modules/electron/dist'
Move-Item (Join-Path $dist 'DAYWALKER.exe') (Join-Path $dist 'DAYWALKER2.exe') -Force
if ((Get-FileHash (Join-Path $dist 'DAYWALKER2.exe') -Algorithm SHA256).Hash.ToLowerInvariant() -ne $manifest.exeSha256) { throw 'Executable mismatch' }
$app=Join-Path $dist 'resources/app'
if (Test-Path $app) { Remove-Item -LiteralPath $app -Recurse -Force }
Expand-Archive -LiteralPath $zip -DestinationPath $app -Force
Copy-Item 'qa/edition2-files/company-documents.js' (Join-Path $app 'company-documents.js') -Force
node qa/release-rc4.cjs
if ($LASTEXITCODE -ne 0) { throw 'Release metadata preparation failed' }
node qa/edition2-isolation.cjs
if ($LASTEXITCODE -ne 0) { throw 'Edition isolation preparation failed' }
$revisionZip=Join-Path $PWD 'design-revision.zip'
$revisionStream=[System.IO.File]::Create($revisionZip)
try { for ($i=0; $i -lt $manifest.designRevision.parts; $i++) { $b=[System.IO.File]::ReadAllBytes((Join-Path $PWD ('design-revision/part{0:d2}' -f $i))); $revisionStream.Write($b,0,$b.Length) } } finally { $revisionStream.Dispose() }
if ((Get-FileHash $revisionZip -Algorithm SHA256).Hash.ToLowerInvariant() -ne $manifest.designRevision.sha256) { throw 'Design revision mismatch' }
Expand-Archive -LiteralPath $revisionZip -DestinationPath $app -Force
node qa/finish-assets.cjs
if ($LASTEXITCODE -ne 0) { throw 'Final stamp assets failed' }
node qa/header-vector.cjs
if ($LASTEXITCODE -ne 0) { throw 'Original header typography failed' }
$stampZip=Join-Path $PWD 'stamp-assets.zip'
$stampStream=[System.IO.File]::Create($stampZip)
try { for ($i=0; $i -lt 13; $i++) { $b=[System.IO.File]::ReadAllBytes((Join-Path $PWD ('stamp-revision/part{0:d2}' -f $i))); $stampStream.Write($b,0,$b.Length) } } finally { $stampStream.Dispose() }
if ((Get-FileHash $stampZip -Algorithm SHA256).Hash.ToLowerInvariant() -ne '425052948d84e0c2dd72274ce3c1b0fa9f6e16d1ba24cf86f57ea9a2d03f5737') { throw 'Stamp assets hash mismatch' }
Expand-Archive -LiteralPath $stampZip -DestinationPath qa/stamp-assets -Force
node qa/refine-documents.cjs
if ($LASTEXITCODE -ne 0) { throw 'Document refinement failed' }
node qa/designer-stamp.cjs
if ($LASTEXITCODE -ne 0) { throw 'Designer stamp integration failed' }
foreach ($entry in $manifest.files.PSObject.Properties) { if ((Get-FileHash (Join-Path $app $entry.Name) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.Value) { throw ('File mismatch: '+$entry.Name) } }
@{windows=[System.Environment]::OSVersion.VersionString;version=$manifest.version;payloadSha256=$manifest.payloadSha256;exeSha256=$manifest.exeSha256;verifiedFiles=$manifest.files.PSObject.Properties.Count} | ConvertTo-Json | Set-Content artifacts/identity.json -Encoding utf8

