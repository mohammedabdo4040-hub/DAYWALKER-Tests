. "$PSScriptRoot\peblib.ps1"
# ===== STORAGE BUILDING (AR-B02-101/201/301/501..503/601, SS-B02-001) - RC frame + block walls =====
# placed per site plan AR-MP-102: grid 1/A at plant (-570,-42310), axis 1->3 rotated -38.6 deg from plant X
$sw = [Diagnostics.Stopwatch]::StartNew()
$SBC = '21','24','25','26'
foreach($t in 'BEAM','CONTOURPLATE'){ $s=$M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::$t); $l=@(); while($s.MoveNext()){ if($s.Current.Class -in $SBC){ $l+=$s.Current } }; foreach($o in $l){ [void]$o.Delete() } }
$gs=$M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::GRID); while($gs.MoveNext()){ if($gs.Current.Name -eq 'STORAGE'){ [void]$gs.Current.Delete() } }
[void]$M.CommitChanges()

$ang = -38.6*[math]::PI/180
$O  = New-Object Tekla.Structures.Geometry3d.Point(-570,-42310,0)
$ux = New-Object Tekla.Structures.Geometry3d.Vector([math]::Cos($ang),[math]::Sin($ang),0)
$uy = New-Object Tekla.Structures.Geometry3d.Vector(-[math]::Sin($ang),[math]::Cos($ang),0)
$WPH = $M.GetWorkPlaneHandler(); $TP0 = $WPH.GetCurrentTransformationPlane()
[void]$WPH.SetCurrentTransformationPlane((New-Object Tekla.Structures.Model.TransformationPlane($O,$ux,$uy)))
try {
$global:NS=0; $CM='C30/37'; $BM='Misc_Undefined'; $ST='S235JR'
function SBm([string]$type,$a,$b,[string]$prof,[string]$name,[string]$cls,[string]$mat,[string]$rot='TOP'){
  $o = New-Object Tekla.Structures.Model.Beam([Tekla.Structures.Model.Beam+BeamTypeEnum]::$type)
  $o.StartPoint = PA $a; $o.EndPoint = PA $b; $o.Profile.ProfileString=$prof; $o.Material.MaterialString=$mat
  $o.Name=$name; $o.Class=$cls; $p = switch($cls){ '21'{'SC'} '24'{'SW'} '25'{'SD'} default{'SL'} }; $o.PartNumber.Prefix=$p; $o.AssemblyNumber.Prefix=$p
  $o.Position.Plane='MIDDLE'; $o.Position.Rotation=$rot; $o.Position.Depth='MIDDLE'
  if($o.Insert()){ $global:NS++ } else { Write-Warning "fail $name $prof" }; return $o }
function SVC([string]$type,[double]$xc,[double]$yc,[double]$bx,[double]$by,[double]$z1,[double]$z2,[string]$name){
  [void](SBm $type @($xc,$yc,$z1) @($xc,$yc,$z2) "$([math]::Round($bx))*$([math]::Round($by))" $name '21' $CM) }
function SSlab($x1,$x2,$y1,$y2,[double]$ztop,[double]$t,[string]$name){
  $c = New-Object Tekla.Structures.Model.ContourPlate; $z=$ztop-$t/2
  foreach($q in @((P $x1 $y1 $z),(P $x2 $y1 $z),(P $x2 $y2 $z),(P $x1 $y2 $z))){ [void]$c.AddContourPoint((New-Object Tekla.Structures.Model.ContourPoint($q,$null))) }
  $c.Profile.ProfileString="$t"; $c.Material.MaterialString=$CM; $c.Name=$name; $c.Class='21'; $c.PartNumber.Prefix='SC'; $c.AssemblyNumber.Prefix='SC'; $c.Position.Depth='MIDDLE'
  if($c.Insert()){ $global:NS++ } else { Write-Warning "slab fail $name" } }
# horizontal member along a line, section h x b, top at ztop
function HB($p1,$p2,[double]$b,[double]$h,[double]$ztop,[string]$name,[string]$cls,[string]$mat){ $z=$ztop-$h/2
  SBm 'BEAM' @($p1[0],$p1[1],$z) @($p2[0],$p2[1],$z) "$([math]::Round($h))*$([math]::Round($b))" $name $cls $mat }
$OPC=[Tekla.Structures.Model.BooleanPart]::BooleanOperativeClassName
# rectangular opening through wall $w (along X if $alongX) centred c, width wd, z1..z2
function Opening($w,[bool]$alongX,[double]$line,[double]$c,[double]$wd,[double]$z1,[double]$z2){ $zc=($z1+$z2)/2
  $cut = New-Object Tekla.Structures.Model.Beam
  if($alongX){ $cut.StartPoint=P $c ($line-300) $zc; $cut.EndPoint=P $c ($line+300) $zc } else { $cut.StartPoint=P ($line-300) $c $zc; $cut.EndPoint=P ($line+300) $c $zc }
  $cut.Profile.ProfileString="$([math]::Round($z2-$z1))*$([math]::Round($wd))"; $cut.Class=$OPC; $cut.Position.Plane='MIDDLE'; $cut.Position.Rotation='TOP'; $cut.Position.Depth='MIDDLE'; [void]$cut.Insert()
  $bp = New-Object Tekla.Structures.Model.BooleanPart; $bp.Father=$w; [void]$bp.SetOperativePart($cut); $bp.Type=[Tekla.Structures.Model.BooleanPart+BooleanTypeEnum]::BOOLEAN_CUT
  [void]$bp.Insert(); [void]$cut.Delete() }

$GX = 0.0,7125.0,14250.0; $GY = 0.0,7200.0,14250.0
$zSOG=650.0; $zFFL=750.0; $zRoof=5000.0; $zPar=5650.0; $zFt=-300.0
# grid
$g = New-Object Tekla.Structures.Model.Grid
$g.CoordinateX='0 7125 7125'; $g.LabelX='1 2 3'; $g.CoordinateY='0 7200 7050'; $g.LabelY='A B C'; $g.CoordinateZ='0 750 5000'; $g.LabelZ='+371.80 +372.55 +376.80'
$g.Name='STORAGE'; $g.ExtensionLeftX=2000; $g.ExtensionRightX=2000; $g.ExtensionLeftY=2000; $g.ExtensionRightY=2000; $g.ExtensionLeftZ=1000; $g.ExtensionRightZ=1000; [void]$g.Insert()

# ---- foundations, pedestals, columns (SS-B02-001): C1 400x400 offset to the outer faces, C2 500x500 at B/2
$off = @(75.0,0.0,-75.0)
for($i=0;$i -lt 3;$i++){ for($j=0;$j -lt 3;$j++){ $xc=$GX[$i]+$off[$i]; $yc=$GY[$j]+$off[$j]; $mid=($i -eq 1 -and $j -eq 1)
  $f = if($mid){1800}else{1400}; $c = if($mid){500}else{400}
  SVC 'PAD_FOOTING' $xc $yc ($f+200) ($f+200) ($zFt-600) ($zFt-500) 'STORE PC FOOTING'
  SVC 'PAD_FOOTING' $xc $yc $f $f ($zFt-500) $zFt $(if($mid){'STORE FOOTING F2'}else{'STORE FOOTING F1'})
  SVC 'COLUMN' $xc $yc ($c+100) ($c+100) $zFt -50 'STORE NECK COLUMN'
  SVC 'COLUMN' $xc $yc $c $c 0 4300 $(if($mid){'STORE COLUMN C2'}else{'STORE COLUMN C1'}) } }
# ---- ground beams GB1 250x700 (top = SOG top) and roof beams B1 250x700 (top = slab top), between column faces
foreach($y in $GY){ [void](HB @(200,$y) @(6925,$y) 250 700 $zSOG 'STORE GROUND BEAM GB1' '21' $CM); [void](HB @(7325,$y) @(14050,$y) 250 700 $zSOG 'STORE GROUND BEAM GB1' '21' $CM)
                    [void](HB @(200,$y) @(6925,$y) 250 700 $zRoof 'STORE ROOF BEAM B1' '21' $CM);   [void](HB @(7325,$y) @(14050,$y) 250 700 $zRoof 'STORE ROOF BEAM B1' '21' $CM) }
foreach($x in $GX){ [void](HB @($x,200) @($x,7000) 250 700 $zSOG 'STORE GROUND BEAM GB1' '21' $CM); [void](HB @($x,7400) @($x,14050) 250 700 $zSOG 'STORE GROUND BEAM GB1' '21' $CM)
                    [void](HB @($x,200) @($x,7000) 250 700 $zRoof 'STORE ROOF BEAM B1' '21' $CM);   [void](HB @($x,7400) @($x,14050) 250 700 $zRoof 'STORE ROOF BEAM B1' '21' $CM) }
# ---- slab on grade 150 (+372.45) and roof slab 250 (+376.80), panels between the beams
foreach($a in @(@(125,7000,125,7075),@(7250,14125,125,7075),@(125,7000,7325,14125),@(7250,14125,7325,14125))){
  SSlab $a[0] $a[1] $a[2] $a[3] $zSOG 150 'STORE SLAB ON GRADE'; SSlab $a[0] $a[1] $a[2] $a[3] $zRoof 250 'STORE ROOF SLAB' }
# entrance steps at D01 (A side, outside)
SSlab 7320 9920 -1025 -125 ($zFFL-150) 450 'STORE ENTRANCE STEP'; SSlab 7320 9920 -1325 -1025 ($zFFL-450) 150 'STORE ENTRANCE STEP'

# ---- block walls (AR-B02-601): W01 250 external, W02/W03 120 internal; parapet 250 to +377.45
$W=@{}
foreach($y in 0.0,14250.0){ $W["x$y"] = @( (HB @(-125,$y) @(14375,$y) 250 ($zRoof-700-$zSOG) ($zRoof-700) 'STORE BLOCK WALL W01' '24' $BM) ) }
foreach($x in 0.0,14250.0){ $W["y$x"] = @( (HB @($x,125) @($x,14125) 250 ($zRoof-700-$zSOG) ($zRoof-700) 'STORE BLOCK WALL W01' '24' $BM) ) }
foreach($y in 0.0,14250.0){ [void](HB @(-125,$y) @(14375,$y) 250 ($zPar-$zRoof) $zPar 'STORE PARAPET' '24' $BM) }
foreach($x in 0.0,14250.0){ [void](HB @($x,125) @($x,14125) 250 ($zPar-$zRoof) $zPar 'STORE PARAPET' '24' $BM) }
# security room 3378 x 3000 and WC 2000 x 1800 in the A/3 corner
$sx = 14125-3378-60; $sy = 125+3000+60; $wx = 14125-2000-60; $wy = $sy+60+1800+60
$ws1 = HB @($sx,125) @($sx,($wy+60)) 120 ($zRoof-250-$zSOG) ($zRoof-250) 'STORE BLOCK WALL W02' '24' $BM
$ws2 = HB @(($sx+60),$sy) @(14125,$sy) 120 ($zRoof-250-$zSOG) ($zRoof-250) 'STORE BLOCK WALL W02' '24' $BM
$ws3 = HB @(($sx+60),$wy) @(14125,$wy) 120 ($zRoof-250-$zSOG) ($zRoof-250) 'STORE BLOCK WALL W03' '24' $BM
$ws4 = HB @($wx,($sy+60)) @($wx,($wy-60)) 120 ($zRoof-250-$zSOG) ($zRoof-250) 'STORE BLOCK WALL W03' '24' $BM

# ---- openings + doors / windows (AR-B02-501/502)
function Leaf([bool]$alongX,[double]$line,[double]$c,[double]$wd,[double]$z1,[double]$z2,[double]$t,[string]$name){
  $zm=($z1+$z2)/2; if($alongX){ $a=@(($c-$wd/2),$line,$zm); $b=@(($c+$wd/2),$line,$zm) } else { $a=@($line,($c-$wd/2),$zm); $b=@($line,($c+$wd/2),$zm) }
  $o = New-Object Tekla.Structures.Model.Beam([Tekla.Structures.Model.Beam+BeamTypeEnum]::PANEL); $o.StartPoint=PA $a; $o.EndPoint=PA $b
  $o.Profile.ProfileString="$([math]::Round($z2-$z1))*$([math]::Round($t))"; $o.Material.MaterialString=$(if($name -like '*WINDOW*'){'Misc_Undefined'}else{$ST})
  $o.Name=$name; $o.Class='25'; $o.PartNumber.Prefix='SD'; $o.AssemblyNumber.Prefix='SD'; $o.Position.Plane='MIDDLE'; $o.Position.Rotation='TOP'; $o.Position.Depth='MIDDLE'
  if($o.Insert()){ $global:NS++ } }
$NO=0
function Hole($w,[bool]$alongX,[double]$line,[double]$c,[double]$wd,[double]$z1,[double]$z2,[double]$t,[string]$name){
  Opening $w $alongX $line $c $wd $z1 $z2; Leaf $alongX $line $c ($wd-20) ($z1+5) ($z2-10) $t $name; $global:NO++ }
$wA=$W['x0'][0]; $wC=$W['x14250'][0]; $w1=$W['y0'][0]; $w3=$W['y14250'][0]
Hole $wA $true 0 8620 2000 $zFFL ($zFFL+2600) 60 'STORE DOOR D01 STEEL DOUBLE'
foreach($c in 3540.0,12440.0){ Hole $wA $true 0 $c 2000 ($zFFL+900) ($zFFL+2200) 80 'STORE WINDOW WN01 SLIDING AL' }
foreach($c in 3563.0,10689.0){ Hole $wC $true 14250 $c 2000 ($zFFL+900) ($zFFL+2200) 80 'STORE WINDOW WN01 SLIDING AL' }
Hole $w3 $false 14250 4185 850 ($zFFL+1550) ($zFFL+2150) 60 'STORE WINDOW WN02 HINGED'
Hole $ws1 $false $sx 2400 1000 $zFFL ($zFFL+2200) 50 'STORE DOOR D02 FIRE RATED'
Hole $ws4 $false $wx 4200 900 $zFFL ($zFFL+2150) 45 'STORE DOOR D03 WC'

# ---- steel roof access ladder (AR-B02-503) on the grid-1 wall near A: channel side rails, D20 rungs @300, brackets
$lx=-125-200; $ly=1000; $zt=$zPar+1065
foreach($dy in -225.0,225.0){ [void](SBm 'BEAM' @($lx,($ly+$dy),($zFFL-150)) @($lx,($ly+$dy),$zt) 'UPN80' 'STORE LADDER SIDERAIL' '26' $ST $(if($dy -lt 0){'TOP'}else{'BELOW'})) }
for($z=$zFFL+150;$z -le $zPar+150;$z+=300){ [void](SBm 'BEAM' @($lx,($ly-202),$z) @($lx,($ly+202),$z) 'D20' 'STORE LADDER RUNG' '26' $ST) }
foreach($z in ($zFFL+600),($zFFL+2400),($zFFL+4200)){ foreach($dy in -225.0,225.0){ [void](SBm 'BEAM' @(-125,($ly+$dy),$z) @(($lx+40),($ly+$dy),$z) 'PL6*50' 'STORE LADDER BRACKET' '26' $ST) } }
foreach($dy in -225.0,225.0){ [void](SBm 'BEAM' @(($lx+40),($ly+$dy),($zPar+900)) @(125,($ly+$dy),($zPar+900)) 'CHS48.3*3.2' 'STORE LADDER HANDRAIL' '26' $ST) }
[void]$M.CommitChanges()
} finally { [void]$WPH.SetCurrentTransformationPlane($TP0) }
"storage building parts: $NS  openings: $NO  time $([math]::Round($sw.Elapsed.TotalSeconds))s"
