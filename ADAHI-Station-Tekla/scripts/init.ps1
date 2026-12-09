$ErrorActionPreference = 'Stop'
$global:TSRT = "C:\Program Files\Tekla Structures\2026.0\bin\Net48Runtime"
$global:TSBIN = "C:\Program Files\Tekla Structures\2026.0\bin"
[AppDomain]::CurrentDomain.add_AssemblyResolve({ param($s,$e) $n=($e.Name -split ',')[0]; foreach($d in "C:\Program Files\Tekla Structures\2026.0\bin\Net48Runtime","C:\Program Files\Tekla Structures\2026.0\bin"){ $f=Join-Path $d "$n.dll"; if(Test-Path $f){ return [Reflection.Assembly]::LoadFrom($f) } }; $null })
[void][Reflection.Assembly]::LoadFrom("$TSRT\Tekla.Structures.dll")
[void][Reflection.Assembly]::LoadFrom("$TSBIN\Tekla.Structures.Model.dll")
$global:M = New-Object Tekla.Structures.Model.Model
if(-not $M.GetConnectionStatus()){ throw "No Tekla connection" }
function global:P([double]$x,[double]$y,[double]$z){ New-Object Tekla.Structures.Geometry3d.Point($x,$y,$z) }
function global:Get-RP($o,[string]$name,[string]$kind='s'){
  if($kind -eq 'd'){ $v=0.0 } elseif($kind -eq 'i'){ $v=0 } else { $v='' }
  [void]$o.GetReportProperty($name,[ref]$v); $v }
