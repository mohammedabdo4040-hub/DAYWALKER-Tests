. "$PSScriptRoot\init.ps1"
function RPd($o,$n){ $v=0.0; [void]$o.GetReportProperty($n,[ref]$v); $v }
function PP($p,$v,[double]$k){ New-Object Tekla.Structures.Geometry3d.Point(($p.X+$v.X*$k),($p.Y+$v.Y*$k),($p.Z+$v.Z*$k)) }
function Dot($p,$q,$v){ ($p.X-$q.X)*$v.X + ($p.Y-$q.Y)*$v.Y + ($p.Z-$q.Z)*$v.Z }
$sel = $M.GetModelObjectSelector().GetAllObjectsWithType([Type[]]@([Tekla.Structures.Model.BoltArray]))
$rows = New-Object System.Collections.Generic.List[object]; $sol=@{}
while($sel.MoveNext()){ $g=$sel.Current
  $cs = $g.GetCoordinateSystem(); $ax = $cs.AxisX.Cross($cs.AxisY); $ax.Normalize(); $u=$cs.AxisX.GetNormal(); $w=$ax.Cross($u); $w.Normalize()
  $parts = @($g.PartToBoltTo,$g.PartToBeBolted); if($g.OtherPartsToBolt){ foreach($o in $g.OtherPartsToBolt){ $parts += $o } }
  $bp = @($g.BoltPositions); $chk = @($bp[0]); if($bp.Count -gt 1){ $chk += $bp[-1] }
  $grip=0.0; $plies=0; $seen=@{}; $emin=1e9; $eP=''
  foreach($pt in $parts){ $id=$pt.Identifier.ID; if($seen.ContainsKey($id)){ continue }; $seen[$id]=1
    if(-not $sol.ContainsKey($id)){ $sol[$id]=$pt.GetSolid() }; $S=$sol[$id]; $first=$true
    foreach($p0 in $chk){
      $a = PP $p0 $ax -400; $b = PP $p0 $ax 400
      $l = $S.Intersect((New-Object Tekla.Structures.Geometry3d.LineSegment($a,$b)))
      if(-not $l -or $l.Count -lt 2){ continue }
      $ds = @($l | % { Dot $_ $a $ax } | Sort-Object)
      $best=1e9; $t0=0; $t1=0; for($i=0;$i -lt $ds.Count-1;$i+=2){ $dd=[math]::Min([math]::Abs($ds[$i]-400),[math]::Abs($ds[$i+1]-400)); if($ds[$i] -le 400 -and $ds[$i+1] -ge 400){ $dd=0 }; if($dd -lt $best){ $best=$dd; $t0=$ds[$i]; $t1=$ds[$i+1] } }
      if($best -ge 80){ continue }
      if($first){ $grip += ($t1-$t0); $plies++; $first=$false }
      $m = PP $a $ax (($t0+$t1)/2)
      foreach($dv in $u,$w){ foreach($sg in 1,-1){ $e = PP $m $dv (300*$sg); $q = $S.Intersect((New-Object Tekla.Structures.Geometry3d.LineSegment($m,$e)))
        if($q -and $q.Count -ge 1){ $dm = ($q | % { [math]::Abs((Dot $_ $m $dv)) } | Measure-Object -Minimum).Minimum; if($dm -lt $emin){ $emin=$dm; $eP=$pt.Name } } } } } }
  $rows.Add([pscustomobject]@{ Id=$g.Identifier.GUID; Std=$g.BoltStandard; D=$g.BoltSize; N=$bp.Count; L=[math]::Round((RPd $g 'LENGTH')); Grip=[math]::Round($grip,1); Plies=$plies; Edge=[math]::Round($emin,1); EdgePart=$eP;
    A=$g.PartToBoltTo.Name; B=$g.PartToBeBolted.Name }) }
$rows | Export-Csv "$PSScriptRoot\bolts.csv" -NoTypeInformation
"groups: $($rows.Count)  bolts: $(($rows | Measure-Object N -Sum).Sum)"
"--- by type"
$rows | Group-Object Std,D,A,B | Sort-Object Count -Descending | Select-Object -First 40 | % { $f=$_.Group[0]; $ls=($_.Group | % L | Sort-Object -Unique) -join '/'; $gs=($_.Group | % Grip | Sort-Object -Unique | select -First 4) -join '/'; $em=($_.Group | Measure-Object Edge -Minimum).Minimum
  "{0,4} | {1} M{2} | {3} / {4} | L={5} grip={6} plies={7} minEdge={8}" -f $_.Count,$f.Std,$f.D,$f.A,$f.B,$ls,$gs,$f.Plies,$em }
"--- edge < 1.2 d0 (EN 1993-1-8) or no grip"
$bad = $rows | ? { $_.Edge -lt 1.2*($_.D+2) -or $_.Plies -lt 2 }
"bad groups: $($bad.Count)"
$bad | Group-Object D,A,B,EdgePart,Edge,Plies | Sort-Object Count -Descending | Select-Object -First 30 | % { $f=$_.Group[0]; "{0,4} | M{1} | {2} / {3} | edge={4} on {5} plies={6}  e.g. {7}" -f $_.Count,$f.D,$f.A,$f.B,$f.Edge,$f.EdgePart,$f.Plies,$f.Id }
