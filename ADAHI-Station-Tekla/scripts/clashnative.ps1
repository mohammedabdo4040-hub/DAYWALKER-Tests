. "$PSScriptRoot\init.ps1"
Add-Type -Path "$PSScriptRoot\ClashNative.cs" -ReferencedAssemblies "$TSRT\Tekla.Structures.dll","$TSBIN\Tekla.Structures.Model.dll","System.Core.dll","C:\Windows\Microsoft.NET\Framework64\v4.0.30319\netstandard.dll"
$skip = if($global:CLSKIP){ $global:CLSKIP } elseif($args.Count -gt 0){ $args[0] } else { '20|21|22|24|80|81|82|90' }
$tag  = if($global:CLTAG){ $global:CLTAG } elseif($args.Count -gt 1){ $args[1] } else { 'steel' }
$sw=[Diagnostics.Stopwatch]::StartNew()
$r = [ClashNative]::Run($M, $skip, 1500, $true)
"tekla clashes: $($r.Count)  (done event: $([ClashNative]::Total()))  time $([math]::Round($sw.Elapsed.TotalSeconds))s"
$cache=@{}
function Nm([int]$id){ if(-not $cache.ContainsKey($id)){ $o=$M.SelectModelObject((New-Object Tekla.Structures.Identifier($id)))
    $cache[$id] = if($o -is [Tekla.Structures.Model.BoltGroup]){ "BOLT M$($o.BoltSize) ($($o.PartToBoltTo.Name)/$($o.PartToBeBolted.Name))" } elseif($o){ "$($o.Name) [$($o.Class)]" } else { "#$id" } }; $cache[$id] }
$rows = $r | % { $a=Nm $_.Id1; $b=Nm $_.Id2; $p=@($a,$b) | Sort-Object; [pscustomobject]@{A=$p[0];B=$p[1];Type=$_.Type;Overlap=[math]::Round($_.Overlap,1);Id1=$_.Id1;Id2=$_.Id2} }
$rows | Export-Csv "$PSScriptRoot\clash_$tag.csv" -NoTypeInformation
$rows | Group-Object A,B,Type | Sort-Object Count -Desc | Select -First 50 | % { $f=$_.Group[0]; $mx=($_.Group | Measure-Object Overlap -Maximum).Maximum; "{0,5}  {1}  x  {2}  [{3}] maxOverlap={4}  e.g. {5}/{6}" -f $_.Count,$f.A,$f.B,$f.Type,$mx,$f.Id1,$f.Id2 }
