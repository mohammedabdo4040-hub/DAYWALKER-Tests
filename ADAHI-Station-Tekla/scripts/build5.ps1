. "$PSScriptRoot\peblib.ps1"
$sw = [Diagnostics.Stopwatch]::StartNew()
$CLS = '20','80','81','82','83','84','85','86'
foreach($t in 'BEAM','CONTOURPLATE'){ $s = $M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::$t); $l=@(); while($s.MoveNext()){ if($s.Current.Class -in $CLS){ $l += $s.Current } }; foreach($o in $l){ [void]$o.Delete() } }; [void]$M.CommitChanges()
$global:NC=0; $CM='C30/37'; $PM='Misc_Undefined'
function B([string]$type,$a,$b,[string]$prof,[string]$name,[string]$cls,[string]$mat,[string]$rot='TOP'){
  $o = New-Object Tekla.Structures.Model.Beam([Tekla.Structures.Model.Beam+BeamTypeEnum]::$type)
  $o.StartPoint = PA $a; $o.EndPoint = PA $b; $o.Profile.ProfileString = $prof; $o.Material.MaterialString = $mat
  $o.Name=$name; $o.Class=$cls; $p = if($cls -eq '20'){'CO'}else{'CL'}; $o.PartNumber.Prefix=$p; $o.AssemblyNumber.Prefix=$p
  $o.Position.Plane='MIDDLE'; $o.Position.Rotation=$rot; $o.Position.Depth='MIDDLE'
  if($o.Insert()){ $global:NC++ } else { Write-Warning "fail $name $prof" }; return $o }
# vertical concrete member, plan box x1..x2 / y1..y2
function VC([string]$type,[double]$x1,[double]$x2,[double]$y1,[double]$y2,[double]$z1,[double]$z2,[string]$name){
  [void](B $type @((($x1+$x2)/2),(($y1+$y2)/2),$z1) @((($x1+$x2)/2),(($y1+$y2)/2),$z2) "$([math]::Round($x2-$x1))*$([math]::Round($y2-$y1))" $name '20' $CM) }
# wall panel along X or Y between two plan points, thickness t, z1..z2
function Wall($p1,$p2,[double]$t,[double]$z1,[double]$z2,[string]$name){ $zm=($z1+$z2)/2
  [void](B 'PANEL' @($p1[0],$p1[1],$zm) @($p2[0],$p2[1],$zm) "$([math]::Round($z2-$z1))*$([math]::Round($t))" $name '20' $CM) }
function Slab($x1,$x2,$y1,$y2,[double]$ztop,[double]$t,[string]$name){
  $c = New-Object Tekla.Structures.Model.ContourPlate; $z=$ztop-$t/2
  foreach($q in @((P $x1 $y1 $z),(P $x2 $y1 $z),(P $x2 $y2 $z),(P $x1 $y2 $z))){ [void]$c.AddContourPoint((New-Object Tekla.Structures.Model.ContourPoint($q,$null))) }
  $c.Profile.ProfileString = "$t"; $c.Material.MaterialString=$CM; $c.Name=$name; $c.Class='20'; $c.PartNumber.Prefix='CO'; $c.AssemblyNumber.Prefix='CO'; $c.Position.Depth='MIDDLE'
  if($c.Insert()){ $global:NC++ } else { Write-Warning "slab fail $name" } }

# ================= CONCRETE (SS-101 / SS-304 / SS-505 / SS-510) - location and shape only =================
$WL='B','D','F','H','J'; $XW=57000.0   # D/F/H walls stop at the cross wall between axes 10 and 11 (SS-304)
# A / K : pedestal + pad footing (+371.80 steel base)
foreach($x in $Xa){ foreach($yc in 0.0,71000.0){ VC 'COLUMN' ($x-300) ($x+300) ($yc-300) ($yc+300) -1500 -40 'PEDESTAL'; VC 'PAD_FOOTING' ($x-1000) ($x+1000) ($yc-1000) ($yc+1000) -2100 -1500 'PAD FOOTING' } }
# RC columns on B D F H J, bunker FFL 363.80 -> +3200
foreach($x in $Xa){ foreach($L in $WL){ $y=$Yv[$L]; VC 'COLUMN' ([math]::Max($x-400,-200)) ([math]::Min($x+400,72200)) ($y-400) ($y+400) -8000 3160 'RC COLUMN' } }
# walls 600 between the columns: B / J full length, D / F / H up to the cross wall (lowered to -830 under the walkway)
for($n=0;$n -lt 12;$n++){ $x1=$Xa[$n]+400; $x2=$Xa[$n+1]-400; if($n -eq 0){$x1=400}; if($n -eq 11){$x2=71600}
  foreach($L in 'B','J'){ $y=$Yv[$L]; Wall @($x1,$y) @($x2,$y) 600 -8000 0 'RC WALL' }
  foreach($L in 'D','F','H'){ $y=$Yv[$L]; if($x1 -ge $XW){ continue }; $xe=[math]::Min($x2,$XW-300)
    if($n -eq 6){ Wall @($x1,$y) @(37000,$y) 600 -8000 0 'RC WALL'; Wall @(37000,$y) @(41000,$y) 600 -8000 -860 'RC WALL'; Wall @(41000,$y) @($xe,$y) 600 -8000 0 'RC WALL' }
    else { Wall @($x1,$y) @($xe,$y) 600 -8000 0 'RC WALL' } } }
# end walls (axes 1 / 13) and cross wall, between the B and J walls
foreach($e in @(@(100.0),@(71900.0),@($XW))){ $x=$e[0]
  for($i=1;$i -lt 9;$i++){ $La=$LET[$i]; $Lb=$LET[$i+1]
    $y1 = $Yv[$La] + $(if($La -in $WL){ if($x -eq $XW){300}else{400} }else{0}); $y2 = $Yv[$Lb] - $(if($Lb -in $WL){ if($x -eq $XW){300}else{400} }else{0})
    Wall @($x,$y1) @($x,$y2) 600 -8000 0 $(if($x -eq $XW){'RC CROSS WALL'}else{'RC END WALL'}) } }
# stubs under the gable columns C E G I (to +3200)
foreach($xg in 0.0,72000.0){ foreach($L in 'C','E','G','I'){ $y=$Yv[$L]; $xst = if($xg -eq 0){-200}else{71600}; VC 'COLUMN' $xst ($xst+600) ($y-300) ($y+300) 0 3160 'RC STUB' } }
# raft 600 + inverted-trapezoid downstands under the wall / column lines + sloped floor fillets (SS-505)
Slab -200 72200 3200 67800 -8000 600 'BUNKER RAFT'
foreach($L in $WL){ $y=$Yv[$L]; $o = B 'STRIP_FOOTING' @(-200,$y,-9000) @(72200,$y,-9000) 'TRPZM800*2000*4000' 'RAFT DOWNSTAND' '20' $CM 'BELOW' }
function Fillet([double]$x1,[double]$x2,[double]$face,[int]$dir){ # dir +1: fillet grows toward +Y from the face
  $yc = $face + $dir*1500; $a=@($x1,$yc,-7750); $b=@($x2,$yc,-7750); if($dir -gt 0){ $t=$a; $a=$b; $b=$t }
  [void](B 'STRIP_FOOTING' $a $b 'TRIANGLE500*3000' 'FLOOR FILLET' '20' $CM) }
for($n=0;$n -lt 12;$n++){ $x1=$Xa[$n]+400; $x2=$Xa[$n+1]-400; if($n -eq 0){$x1=400}; if($n -eq 11){$x2=71600}
  Fillet $x1 $x2 3800 1; Fillet $x1 $x2 67200 -1
  foreach($L in 'D','F','H'){ $y=$Yv[$L]; Fillet $x1 $x2 ($y+300) 1; Fillet $x1 $x2 ($y-300) -1 } }
# crane corbels on the RC columns (bearing +3200, grout 20)
$cor=@{4250.0=@(3900,4500);18750.0=@(18500,19100);20250.0=@(19900,20500);34750.0=@(34500,35100);36250.0=@(35900,36500);50750.0=@(50500,51100);52250.0=@(51900,52500);66750.0=@(66500,67100)}
foreach($k in $cor.Keys){ foreach($x in $Xa){ VC 'COLUMN' ([math]::Max($x-400,-200)) ([math]::Min($x+400,72200)) $cor[$k][0] $cor[$k][1] 2600 3180 'CRANE CORBEL' } }
# walkway girder seats (BP.04 / BP.04') on the walls B D F H J
foreach($a in 3500.0,19500.0,35500.0,51500.0){ $b=$a+16000; foreach($gx in 37450.0,40550.0){
  VC 'COLUMN' ($gx-250) ($gx+250) ($a+300) ($a+620) -1430 -860 'WALKWAY SEAT'; VC 'COLUMN' ($gx-250) ($gx+250) ($b-620) ($b-300) -1430 -860 'WALKWAY SEAT' } }
# ground slabs A-B / J-K (+371.80)
Slab 400 71600 400 3200 0 200 'GROUND SLAB'; Slab 400 71600 67800 70600 0 200 'GROUND SLAB'
[void]$M.CommitChanges(); "concrete: $NC  ($([math]::Round($sw.Elapsed.TotalSeconds))s)"

# ================= SANDWICH PANEL 140 = ONE PART per module: PU foam core (main) + liner 0.5 + outer sheet 0.5 + 4 trapezoid ribs, merged by Boolean ADD =================
$RIB='TRPZM40*120*40'; $RO=@(-375,-125,125,375); $OPC=[Tekla.Structures.Model.BooleanPart]::BooleanOperativeClassName; $global:NPNL=0
function AddTo($main,$a,$b,[string]$prof,[string]$rot='TOP'){
  $o = B 'BEAM' $a $b $prof 'ADD' $OPC $PM $rot
  $bp = New-Object Tekla.Structures.Model.BooleanPart; $bp.Father=$main; [void]$bp.SetOperativePart($o); $bp.Type=[Tekla.Structures.Model.BooleanPart+BooleanTypeEnum]::BOOLEAN_ADD
  [void]$bp.Insert(); [void]$o.Delete() }
# --- roof: modules 1000 wide across X, running eave -> ridge, laid on the purlins (purlin top = 200 normal to roof)
foreach($sl in @(@(-560.0,35500.0,1),@(35500.0,71560.0,-1))){
  $ya=$sl[0]; $yb=$sl[1]; $g = if($sl[2] -gt 0){$SLP}else{-$SLP}; $nv=@(0,(-$g/$KV),(1/$KV))
  for($i=0;$i -le 72;$i++){ $xc = 1000.0*$i
    $A0=@($xc,$ya,(ZR $ya)); $B0=@($xc,$yb,(ZR $yb))
    $pnl = B 'BEAM' (va $A0 (vs $nv 250)) (va $B0 (vs $nv 250)) '99*1000' 'ROOF SANDWICH PANEL 140' '80' $PM; $global:NPNL++
    foreach($ly in 200.25,299.75){ AddTo $pnl (va $A0 (vs $nv $ly)) (va $B0 (vs $nv $ly)) '0.5*1000' }
    foreach($r in $RO){ $dd=@($r,0,0); AddTo $pnl (va (va $A0 $dd) (vs $nv 320)) (va (va $B0 $dd) (vs $nv 320)) $RIB } } }
[void]$M.CommitChanges(); "roof panels: $NPNL  ($([math]::Round($sw.Elapsed.TotalSeconds))s)"
# --- walls: horizontal modules 1000 high spanning bay to bay, on the girt outer face, ribs outward
function WallRows($p1,$p2,$out,[string]$ribRot,[double]$ztop1,[double]$ztop2,[double]$zb){
  $zmax=[math]::Max($ztop1,$ztop2); $z=$zb
  while($z -lt $zmax - 5){ $h=[math]::Min(1000,$zmax-$z); $zc=$z+$h/2
    $o=vs $out 50
    $pnl = B 'BEAM' @(($p1[0]+$o[0]),($p1[1]+$o[1]),$zc) @(($p2[0]+$o[0]),($p2[1]+$o[1]),$zc) "$([math]::Round($h,1))*99" 'WALL SANDWICH PANEL 140' '81' $PM; $global:NPNL++
    foreach($t in 0.25,99.75){ $o=vs $out $t; AddTo $pnl @(($p1[0]+$o[0]),($p1[1]+$o[1]),$zc) @(($p2[0]+$o[0]),($p2[1]+$o[1]),$zc) "$([math]::Round($h,1))*0.5" }
    foreach($r in $RO){ if([math]::Abs($r) + 60 -gt $h/2){ continue }; $o=vs $out 120
      AddTo $pnl @(($p1[0]+$o[0]),($p1[1]+$o[1]),($zc+$r)) @(($p2[0]+$o[0]),($p2[1]+$o[1]),($zc+$r)) $RIB $ribRot }
    # trim to the roof line where the row reaches it
    if($z+$h -gt [math]::Min($ztop1,$ztop2) + 1){ $dl=vl (vsub @($p2[0],$p2[1],0) @($p1[0],$p1[1],0)); $u=vn (vsub @($p2[0],$p2[1],0) @($p1[0],$p1[1],0))
      $cp = New-Object Tekla.Structures.Model.CutPlane; $cp.Father=$pnl; $pl=New-Object Tekla.Structures.Model.Plane
      $pl.Origin = P $p1[0] $p1[1] $ztop1; $pl.AxisX = ToVec @($out[0],$out[1],0); $pl.AxisY = ToVec @(($u[0]*$dl),($u[1]*$dl),($ztop2-$ztop1))
      $nn = vx @($out[0],$out[1],0) @(($u[0]*$dl),($u[1]*$dl),($ztop2-$ztop1)); if($nn[2] -lt 0){ $pl.AxisX = ToVec @((-$out[0]),(-$out[1]),0) }
      $cp.Plane=$pl; [void]$cp.Insert() }
    $z += 1000 } }
$zt = (ZR (-500.0)) + 200
for($n=0;$n -lt 12;$n++){ $xa1 = if($n -eq 0){-500.0}else{[double]$Xa[$n]}; $xa2 = if($n -eq 11){72500.0}else{[double]$Xa[$n+1]}
  WallRows @($xa1,-360.0) @($xa2,-360.0) @(0,-1,0) 'BACK' $zt $zt 3900
  WallRows @($xa1,71360.0) @($xa2,71360.0) @(0,1,0) 'FRONT' $zt $zt 3900 }
[void]$M.CommitChanges(); "long walls: $NPNL  ($([math]::Round($sw.Elapsed.TotalSeconds))s)"
for($i=0;$i -lt 10;$i++){ $y1 = if($i -eq 0){-500.0}else{[double]$Yv[$LET[$i]]}; $y2 = if($i -eq 9){71500.0}else{[double]$Yv[$LET[$i+1]]}
  $r1=(ZR $y1)+200; $r2=(ZR $y2)+200
  WallRows @(-360.0,$y1) @(-360.0,$y2) @(-1,0,0) 'FRONT' $r1 $r2 3900
  WallRows @(72360.0,$y1) @(72360.0,$y2) @(1,0,0) 'BACK' $r1 $r2 3900 }
[void]$M.CommitChanges(); "gables: $NPNL  ($([math]::Round($sw.Elapsed.TotalSeconds))s)"
# --- block walls 200 (ground -> 3900)
foreach($w in @(@(@(-400,-300),@(72400,-300)),@(@(-400,71300),@(72400,71300)),@(@(-300,-200),@(-300,71200)),@(@(72300,-200),@(72300,71200)))){
  [void](B 'PANEL' @($w[0][0],$w[0][1],1950) @($w[1][0],$w[1][1],1950) '3900*200' 'BLOCK WALL 200' '82' $PM) }
[void]$M.CommitChanges(); "total: $NC  time $([math]::Round($sw.Elapsed.TotalSeconds))s"
