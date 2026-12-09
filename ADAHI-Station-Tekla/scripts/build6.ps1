. "$PSScriptRoot\peblib.ps1"
# ================= DOORS & GATES (AR-B01-102 / 201 / 202, details AR-501 / 502) =================
$sw = [Diagnostics.Stopwatch]::StartNew()
foreach($t in 'BEAM','CONTOURPLATE'){ $s = $M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::$t); $l=@(); while($s.MoveNext()){ if($s.Current.Class -in '87','88'){ $l += $s.Current } }; foreach($o in $l){ [void]$o.Delete() } }; [void]$M.CommitChanges()
$PM='Misc_Undefined'; $ND=0
# wall frames: n = outward normal, a = along-wall axis (unit), o = coordinate of the support line (girt face side)
$WF = @{ X1=@{n=@(-1,0,0);a=@(0,1,0);base=@(0,0,0)}; X13=@{n=@(1,0,0);a=@(0,1,0);base=@(72000,0,0)}; YA=@{n=@(0,-1,0);a=@(1,0,0);base=@(0,0,0)}; YK=@{n=@(0,1,0);a=@(1,0,0);base=@(0,71000,0)} }
$D1=@(); foreach($i in 1..8){ $D1 += @{wl='X1';c=($Yv[$LET[$i]]+$Yv[$LET[$i+1]])/2;wd=4200;H=3300;S=2150;t='D1';name='D1 ROLLER SHUTTER DOOR 4200x3300'} }
$DOORS = $D1 + @(
 @{wl='X1';c=20400;wd=1000;H=2100;S=2150;t='D6';name='D6 STEEL DOOR 1000x2100'},@{wl='X1';c=36400;wd=1000;H=2100;S=2150;t='D6';name='D6 STEEL DOOR 1000x2100'},@{wl='X1';c=52400;wd=1000;H=2100;S=2150;t='D6';name='D6 STEEL DOOR 1000x2100'},
 @{wl='X1';c=1750;wd=1200;H=2200;S=0;t='D4';name='D4 STEEL DOOR 1200x2200'},@{wl='X1';c=69250;wd=1200;H=2200;S=0;t='D4';name='D4 STEEL DOOR 1200x2200'},
 @{wl='YA';c=16000;wd=1000;H=2100;S=0;t='D5';name='D5 STEEL DOOR 1000x2100'},@{wl='YA';c=66900;wd=1000;H=2100;S=0;t='D5';name='D5 STEEL DOOR 1000x2100'},
 @{wl='YK';c=6900;wd=1000;H=2100;S=0;t='D5';name='D5 STEEL DOOR 1000x2100'},@{wl='YK';c=59500;wd=1000;H=2100;S=0;t='D5';name='D5 STEEL DOOR 1000x2100'} )
# point on a wall: along-wall c, outward offset d (from the axis line), height z
function WP($f,[double]$c,[double]$d,[double]$z){ $p = va (va $f.base (vs $f.a $c)) (vs $f.n $d); @($p[0],$p[1],$z) }
# collect wall parts once (cladding / block / girts) with their boxes
$TGT=@(); foreach($t in 'BEAM','CONTOURPLATE'){ $s=$M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::$t); while($s.MoveNext()){ $o=$s.Current; if($o.Class -in '81','82','85','86','12'){ $b=$o.GetSolid(); $TGT += ,@($o,$b.MinimumPoint,$b.MaximumPoint) } } }
"wall parts to test: $($TGT.Count)"
function CutBox($f,[double]$c1,[double]$c2,[double]$d1,[double]$d2,[double]$z1,[double]$z2,[string[]]$classes){
  $p1 = WP $f $c1 $d1 $z1; $p2 = WP $f $c2 $d2 $z2
  $mn=@([math]::Min($p1[0],$p2[0]),[math]::Min($p1[1],$p2[1]),$z1); $mx=@([math]::Max($p1[0],$p2[0]),[math]::Max($p1[1],$p2[1]),$z2); $n=0
  foreach($e in $TGT){ $o=$e[0]; if($o.Class -notin $classes){ continue }; $a=$e[1]; $b=$e[2]
    if($a.X -ge $mx[0] -or $b.X -le $mn[0] -or $a.Y -ge $mx[1] -or $b.Y -le $mn[1] -or $a.Z -ge $mx[2] -or $b.Z -le $mn[2]){ continue }
    $cut = New-Object Tekla.Structures.Model.Beam; $zc=($z1+$z2)/2
    $cut.StartPoint = PA (WP $f (($c1+$c2)/2) $d1 $zc); $cut.EndPoint = PA (WP $f (($c1+$c2)/2) $d2 $zc)
    $cut.Profile.ProfileString = "$([math]::Round($z2-$z1))*$([math]::Round($c2-$c1))"; $cut.Class = [Tekla.Structures.Model.BooleanPart]::BooleanOperativeClassName
    $cut.Position.Plane='MIDDLE'; $cut.Position.Rotation='TOP'; $cut.Position.Depth='MIDDLE'; [void]$cut.Insert()
    $bp = New-Object Tekla.Structures.Model.BooleanPart; $bp.Father=$o; [void]$bp.SetOperativePart($cut); $bp.Type=[Tekla.Structures.Model.BooleanPart+BooleanTypeEnum]::BOOLEAN_CUT
    if($bp.Insert()){ $n++ }; [void]$cut.Delete() }
  return $n }
function DB($a,$b,[string]$prof,[string]$name,[string]$cls,[string]$mat){ $o = New-Object Tekla.Structures.Model.Beam; $o.StartPoint=PA $a; $o.EndPoint=PA $b; $o.Profile.ProfileString=$prof; $o.Material.MaterialString=$mat; $o.Name=$name; $o.Class=$cls
  $o.PartNumber.Prefix = if($cls -eq '88'){'dj'}else{'DR'}; $o.AssemblyNumber.Prefix = if($cls -eq '88'){'DJ'}else{'DR'}; $o.Position.Plane='MIDDLE'; $o.Position.Rotation='TOP'; $o.Position.Depth='MIDDLE'
  if($o.Insert()){ $script:ND++ } else { Write-Warning "door part fail $name" }; return $o }
$GL = 4000.0,5300.0,6600.0,7900.0,9200.0,10500.0,11800.0
$cuts=0
foreach($d in $DOORS){ $f=$WF[$d.wl]; $c=$d.c; $hw=$d.wd/2; $z0=$d.S; $z1=$d.S+$d.H
  $off = if($d.wl -like 'X*'){160}else{160}   # girt / cladding zone starts 160 outside the axis
  # opening through block wall + sandwich panel layers, girts cut back to the jambs
  $cuts += CutBox $f ($c-$hw) ($c+$hw) ($off-2) 720 $z0 $z1 @('81','82','85','86')
  $ztop = ($GL | ? { $_ -ge $z1 + 150 } | Select-Object -First 1); if(-not $ztop){ $ztop = $z1 + 1200 }
  $cuts += CutBox $f ($c-$hw-150) ($c+$hw+150) ($off-2) 720 $z0 ($ztop-40) @('12')
  # steel door frame: 2 jambs SHS150*5 (ground -> girt above) + header SHS150*5, on the girt line
  $ja = DB (WP $f ($c-$hw-75) 260 0) (WP $f ($c-$hw-75) 260 ($ztop-70)) 'SHS150*5' 'DOOR JAMB' '88' $MAT
  $jb = DB (WP $f ($c+$hw+75) 260 0) (WP $f ($c+$hw+75) 260 ($ztop-70)) 'SHS150*5' 'DOOR JAMB' '88' $MAT
  $hd = DB (WP $f ($c-$hw) 260 ($z1+75)) (WP $f ($c+$hw) 260 ($z1+75)) 'SHS150*5' 'DOOR HEADER' '88' $MAT
  [void](New-Weld $ja $hd 5); [void](New-Weld $jb $hd 5)
  # door leaf in the cladding plane
  $leaf = DB (WP $f ($c-$hw) 430 (($z0+$z1)/2)) (WP $f ($c+$hw) 430 (($z0+$z1)/2)) "$($d.H)*50" $d.name '87' $PM
  if($d.t -eq 'D1'){ [void](DB (WP $f ($c-$hw-100) 760 ($z1+250)) (WP $f ($c+$hw+100) 760 ($z1+250)) '500*500' 'D1 SHUTTER BOX' '87' $PM)
    foreach($sd in -1,1){ [void](DB (WP $f ($c+$sd*($hw+40)) 560 $z0) (WP $f ($c+$sd*($hw+40)) 560 $z1) '80*80' 'D1 SHUTTER GUIDE' '87' $PM) } } }
[void]$M.CommitChanges()
"doors: $($DOORS.Count)  door/frame parts: $ND  boolean cuts: $cuts  time $([math]::Round($sw.Elapsed.TotalSeconds))s"
