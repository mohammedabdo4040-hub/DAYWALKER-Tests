. "$PSScriptRoot\init.ps1"
$global:WPH = $M.GetWorkPlaneHandler()
$global:GTP = New-Object Tekla.Structures.Model.TransformationPlane
[void]$WPH.SetCurrentTransformationPlane($GTP)
$global:MAT = 'S355JR'
$global:IDFILE = "$PSScriptRoot\ids.json"
$global:STAT = @{parts=0; plates=0; welds=0; bolts=0; fail=0}

# ---------- geometry ----------
$global:Xa = @(0..12 | ForEach-Object { $_ * 6000.0 })
$global:LET = @('A','B','C','D','E','F','G','H','I','J','K')
$global:Yv = @{A=0.0;B=3500.0;C=11500.0;D=19500.0;E=27500.0;F=35500.0;G=43500.0;H=51500.0;I=59500.0;J=67500.0;K=71000.0}
$global:SLP = 3230.0/32000.0
$global:KV = [math]::Sqrt(1 + $SLP*$SLP)
function global:ZR([double]$y){ 12715.0 - $SLP*[math]::Abs($y - 35500.0) }
function global:HD([double]$y){
  if($y -le 3500){ return 300 + 300*$y/3500 }
  if($y -ge 67500){ return 600 - 300*($y-67500)/3500 }
  foreach($a in 3500,19500,35500,51500){ $b=$a+16000
    if($y -ge $a -and $y -le $b){
      if($y -le $a+2040){ return 600 - 300*($y-$a)/2040 }
      elseif($y -ge $b-2040){ return 300 + 300*($y-($b-2040))/2040 }
      else { return 300 } } }
  return 300 }

# rafter segments (same on every axis)
function global:Get-RSeg {
  $L = New-Object System.Collections.ArrayList
  [void]$L.Add(@{y0=-150.0;y1=3500.0;j0='edge';j1='joint'})
  foreach($a in 3500,19500,35500,51500){ $b=$a+16000
    [void]$L.Add(@{y0=$a;y1=$a+2040;j0='joint';j1='butt'})
    [void]$L.Add(@{y0=$a+2040;y1=$b-2040;j0='butt';j1='butt'})
    [void]$L.Add(@{y0=$b-2040;y1=$b;j0='butt';j1='joint'}) }
  [void]$L.Add(@{y0=67500.0;y1=71150.0;j0='joint';j1='edge'})
  foreach($s in $L){
    $s.c0 = $s.y0 + $(if($s.j0 -eq 'joint'){25}else{0})
    $s.c1 = $s.y1 - $(if($s.j1 -eq 'joint'){25}else{0})
    $s.g  = ((ZR $s.y1) - (ZR $s.y0)) / ($s.y1 - $s.y0)
    $s.h0 = HD $s.y0; $s.h1 = HD $s.y1
    if($s.y0 -lt 0){ $s.h0 = 300 - 300*150/3500 }
    if($s.y1 -gt 71000){ $s.h1 = 300 - 300*150/3500 } }
  return ,$L }
$global:RSEG = Get-RSeg
function global:SegTop($s,[double]$y){ (ZR $s.y0) + $s.g*($y - $s.y0) }
function global:SegH($s,[double]$y){ $s.h0 + ($s.h1-$s.h0)*($y-$s.y0)/($s.y1-$s.y0) }
function global:SegIdx([double]$y){ for($i=0;$i -lt $RSEG.Count;$i++){ if($y -ge $RSEG[$i].c0 -and $y -le $RSEG[$i].c1){ return $i } }; return -1 }

# ---------- vector helpers (arrays) ----------
function global:va($a,$b){ ,@(($a[0]+$b[0]),($a[1]+$b[1]),($a[2]+$b[2])) }
function global:vsub($a,$b){ ,@(($a[0]-$b[0]),($a[1]-$b[1]),($a[2]-$b[2])) }
function global:vs($a,[double]$k){ ,@(($a[0]*$k),($a[1]*$k),($a[2]*$k)) }
function global:vx($a,$b){ ,@(($a[1]*$b[2]-$a[2]*$b[1]),($a[2]*$b[0]-$a[0]*$b[2]),($a[0]*$b[1]-$a[1]*$b[0])) }
function global:vl($a){ [math]::Sqrt($a[0]*$a[0]+$a[1]*$a[1]+$a[2]*$a[2]) }
function global:vn($a){ $l = vl $a; ,@(($a[0]/$l),($a[1]/$l),($a[2]/$l)) }
function global:PA($a){ New-Object Tekla.Structures.Geometry3d.Point($a[0],$a[1],$a[2]) }
function global:ToVec($a){ New-Object Tekla.Structures.Geometry3d.Vector($a[0],$a[1],$a[2]) }

# ---------- object helpers ----------
function global:New-Part($a,$b,[string]$prof,[string]$name,[string]$cls,[string]$pp,[string]$ap,[string]$rot='TOP',[string]$dep='MIDDLE'){
  $o = New-Object Tekla.Structures.Model.Beam
  $o.StartPoint = PA $a; $o.EndPoint = PA $b
  $o.Profile.ProfileString = $prof; $o.Material.MaterialString = $MAT
  $o.Name = $name; $o.Class = $cls; $o.Finish = 'PAINT'
  $o.PartNumber.Prefix = $pp; $o.PartNumber.StartNumber = 1
  $o.AssemblyNumber.Prefix = $ap; $o.AssemblyNumber.StartNumber = 1
  $o.Position.Plane = 'MIDDLE'; $o.Position.Rotation = $rot; $o.Position.Depth = $dep
  if($o.Insert()){ $STAT.parts++ } else { $STAT.fail++; Write-Warning "part fail $name $prof" }
  return $o }
function global:New-PlatePts($pts,[double]$t,[string]$name,[string]$cls){
  $c = New-Object Tekla.Structures.Model.ContourPlate
  foreach($q in $pts){ [void]$c.AddContourPoint((New-Object Tekla.Structures.Model.ContourPoint($q,$null))) }
  $c.Profile.ProfileString = "PL$t"; $c.Material.MaterialString = $MAT
  $c.Name = $name; $c.Class = $cls; $c.Finish = 'PAINT'
  $c.PartNumber.Prefix = 'p'; $c.PartNumber.StartNumber = 1
  $c.AssemblyNumber.Prefix = 'X'; $c.AssemblyNumber.StartNumber = 1
  $c.Position.Depth = 'MIDDLE'
  if($c.Insert()){ $STAT.plates++ } else { $STAT.fail++; Write-Warning "plate fail $name" }
  return $c }
# axis-aligned rectangles: plane X=const, Y=const, Z=const
function global:PlX([double]$x,[double]$y1,[double]$y2,[double]$z1,[double]$z2,[double]$t,[string]$n='PLATE',[string]$c='99'){ New-PlatePts @((P $x $y1 $z1),(P $x $y2 $z1),(P $x $y2 $z2),(P $x $y1 $z2)) $t $n $c }
function global:PlY([double]$y,[double]$x1,[double]$x2,[double]$z1,[double]$z2,[double]$t,[string]$n='PLATE',[string]$c='99'){ New-PlatePts @((P $x1 $y $z1),(P $x2 $y $z1),(P $x2 $y $z2),(P $x1 $y $z2)) $t $n $c }
function global:PlZ([double]$z,[double]$x1,[double]$x2,[double]$y1,[double]$y2,[double]$t,[string]$n='PLATE',[string]$c='99'){ New-PlatePts @((P $x1 $y1 $z),(P $x2 $y1 $z),(P $x2 $y2 $z),(P $x1 $y2 $z)) $t $n $c }
function global:New-Weld($main,$sec,[double]$a=6,[string]$type='WELD_TYPE_FILLET'){
  $w = New-Object Tekla.Structures.Model.Weld
  $w.MainObject = $main; $w.SecondaryObject = $sec; $w.ShopWeld = $true
  $w.TypeAbove = $type; $w.SizeAbove = $a
  if($type -eq 'WELD_TYPE_FILLET'){ $w.TypeBelow = $type; $w.SizeBelow = $a }
  if($w.Insert()){ $STAT.welds++ } else { $STAT.fail++; Write-Warning 'weld fail' }
  return $w }
function global:New-Fit($part,$org,$ax,$ay){
  $f = New-Object Tekla.Structures.Model.Fitting; $f.Father = $part
  $pl = New-Object Tekla.Structures.Model.Plane; $pl.Origin = PA $org; $pl.AxisX = ToVec $ax; $pl.AxisY = ToVec $ay
  $f.Plane = $pl; if(-not $f.Insert()){ $STAT.fail++; Write-Warning 'fit fail' } }
# bolt row of n bolts from p1 to p2 (arrays), bolt axis along $axis
function global:New-Bolts($to,$be,$p1,$p2,$axis,[int]$n,[double]$size,[string]$std='HSFG-XOX',$others=@(),[double]$extra=0,[double]$cut=200){
  $d = vsub $p2 $p1; $len = vl $d; $ax = vn $d; $ay = vx $axis $ax
  $tp = New-Object Tekla.Structures.Model.TransformationPlane((PA $p1),(ToVec $ax),(ToVec $ay))
  [void]$WPH.SetCurrentTransformationPlane($tp)
  $b = New-Object Tekla.Structures.Model.BoltArray
  $b.PartToBoltTo = $to; $b.PartToBeBolted = $be
  foreach($o in $others){ if($o){ [void]$b.AddOtherPartToBolt($o) } }
  $b.FirstPosition = P 0 0 0; $b.SecondPosition = P $len 0 0
  $b.BoltSize = $size; $b.BoltStandard = $std; $b.BoltType = 'BOLT_TYPE_SITE'
  $b.CutLength = $cut; $b.ExtraLength = $extra; $b.Tolerance = 2
  if($n -gt 1){ for($i=1;$i -lt $n;$i++){ $b.AddBoltDistX($len/($n-1)) } } else { $b.AddBoltDistX(0) }
  $b.AddBoltDistY(0)
  $ok = $b.Insert()
  [void]$WPH.SetCurrentTransformationPlane($GTP)
  if($ok){ $STAT.bolts++ } else { $STAT.fail++; Write-Warning "bolt fail" }
  return $b }

# ---------- id store ----------
$global:IDX = @{}
if(Test-Path $IDFILE){ (Get-Content $IDFILE -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $IDX[$_.Name] = [int]$_.Value } }
function global:Save-Id([string]$k,$o){ $IDX[$k] = $o.Identifier.ID }
function global:Save-Ids { $IDX | ConvertTo-Json -Compress | Set-Content $IDFILE -Encoding utf8 }
function global:Get-Obj([string]$k){ if(-not $IDX.ContainsKey($k)){ return $null }; $id = New-Object Tekla.Structures.Identifier([int]$IDX[$k]); return $M.SelectModelObject($id) }
function global:Commit([string]$msg){ [void]$M.CommitChanges(); "{0}  parts={1} plates={2} welds={3} bolts={4} fail={5}" -f $msg,$STAT.parts,$STAT.plates,$STAT.welds,$STAT.bolts,$STAT.fail }

# ---------- generic bracing (gusset -> lap plate -> tube) ----------
# nA,nB: node points on the gusset mid-plane; nrm: plane normal; side +1/-1; half: tube half size
function global:New-Brace($nA,$nB,$nrm,[int]$side,[string]$prof,[double]$half,$gA,$gB,[string]$name,[string]$cls){
  $dir = vn (vsub $nB $nA); $perp = vn (vx $nrm $dir)
  $offT = vs $nrm ($side*(6+12+$half)); $offL = vs $nrm ($side*12); $offB = vs $nrm ($side*6)
  $t1 = va (va $nA (vs $dir 350)) $offT; $t2 = va (va $nB (vs $dir -350)) $offT
  $tube = New-Part $t1 $t2 $prof $name $cls 'b' 'B' 'TOP' 'MIDDLE'
  $res = @{tube=$tube}
  foreach($end in @(@{n=$nA;d=$dir;g=$gA;k='A'},@{n=$nB;d=(vs $dir -1);g=$gB;k='B'})){
    $q1 = va (va (va $end.n (vs $end.d 100)) (vs $perp 55)) $offL
    $q2 = va (va (va $end.n (vs $end.d 450)) (vs $perp 55)) $offL
    $q3 = va (va (va $end.n (vs $end.d 450)) (vs $perp -55)) $offL
    $q4 = va (va (va $end.n (vs $end.d 100)) (vs $perp -55)) $offL
    $lap = New-PlatePts @((PA $q1),(PA $q2),(PA $q3),(PA $q4)) 12 'BRACE PLATE' $cls
    [void](New-Weld $tube $lap 6)
    $b1 = va (va $end.n (vs $end.d 170)) $offB; $b2 = va (va $end.n (vs $end.d 270)) $offB
    [void](New-Bolts $end.g $lap $b1 $b2 $nrm 2 20 'HSFG-XOX' @() 0 80)
    $res[$end.k] = $lap }
  return $res }

