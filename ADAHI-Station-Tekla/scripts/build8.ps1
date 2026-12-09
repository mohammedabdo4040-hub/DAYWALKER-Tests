. "$PSScriptRoot\peblib.ps1"
# ================= BUNKER STAINLESS LINING 316L t=1.5 (AR-B01-101 / AR-301, BoQ) - class 90, prefix SS =================
$sw = [Diagnostics.Stopwatch]::StartNew()
foreach($t in 'BEAM','CONTOURPLATE'){ $s = $M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::$t); $l=@(); while($s.MoveNext()){ if($s.Current.Class -eq '90'){ $l += $s.Current } }; foreach($o in $l){ [void]$o.Delete() } }; [void]$M.CommitChanges()
$global:NL=0; $SM='SS-316L'; $global:LIN=@()
function Lin($pts,[string]$name){ $c = New-Object Tekla.Structures.Model.ContourPlate
  foreach($q in $pts){ [void]$c.AddContourPoint((New-Object Tekla.Structures.Model.ContourPoint((PA $q),$null))) }
  $c.Profile.ProfileString='1.5'; $c.Material.MaterialString=$SM; $c.Name=$name; $c.Class='90'; $c.PartNumber.Prefix='ss'; $c.AssemblyNumber.Prefix='SS'; $c.Position.Depth='MIDDLE'
  if($c.Insert()){ $global:NL++; $global:LIN += $c } else { Write-Warning "lining fail $name" }; return $c }
# vertical sheet in plane y = yf, x1..x2, z1..z2
function LY([double]$yf,[double]$x1,[double]$x2,[double]$z1,[double]$z2){ [void](Lin @(@($x1,$yf,$z1),@($x2,$yf,$z1),@($x2,$yf,$z2),@($x1,$yf,$z2)) 'BUNKER LINING WALL') }
function LX([double]$xf,[double]$y1,[double]$y2,[double]$z1,[double]$z2){ [void](Lin @(@($xf,$y1,$z1),@($xf,$y2,$z1),@($xf,$y2,$z2),@($xf,$y1,$z2)) 'BUNKER LINING WALL') }
$t2=0.75; $XE=400.0; $XC=56700.0; $ZF=-8000.0; $ZT=-7500.0
$cmp = @(@('B','D'),@('D','F'),@('F','H'),@('H','J'))
foreach($cp in $cmp){ $L1=$cp[0]; $L2=$cp[1]; $f1=$Yv[$L1]+300; $f2=$Yv[$L2]-300
  foreach($side in @(@($L1,$f1,1),@($L2,$f2,-1))){ $L=$side[0]; $fw=$side[1]; $sg=$side[2]; $yl=$fw+$sg*$t2; $yc=$Yv[$L]+$sg*(400+$t2)
    for($n=0;$n -lt 10;$n++){ $x=$Xa[$n]; $xn=$Xa[$n+1]
      # wall panel between columns (top at 0, or -830 under the walkway on D/F/H in bay 37000-41000)
      $wa=[math]::Max($x+400,$XE); $wb=[math]::Min($xn-400,$XC)
      if($wb -gt $wa){ if($L -in 'D','F','H' -and $n -eq 6){ LY $yl $wa 37000 $ZT 0; LY $yl 37000 41000 $ZT -860; LY $yl 41000 $wb $ZT 0 } else { LY $yl $wa $wb $ZT 0 } }
      # column at xn (wrap 3 faces), not past the cross wall
      if($xn -le 54000){ $ztop = 0.0
        LY $yc ($xn-400) ($xn+400) $ZT $ztop
        LX ($xn-400-$t2) $yl $yc $ZT $ztop; LX ($xn+400+$t2) $yl $yc $ZT $ztop } }
    }
  # end wall / cross wall
  LX ($XE+$t2) $f1 $f2 $ZT 0; LX ($XC-$t2) $f1 $f2 $ZT 0
  # floor: fillets 3000 x 500 along both long walls + flat floor between the toes
  foreach($fl in @(@($f1,1),@($f2,-1))){ $fw=$fl[0]; $sg=$fl[1]
    [void](Lin @(@($XE,($fw+$sg*$t2),($ZT+$t2)),@($XC,($fw+$sg*$t2),($ZT+$t2)),@($XC,($fw+$sg*3000),($ZF+$t2)),@($XE,($fw+$sg*3000),($ZF+$t2))) 'BUNKER LINING FILLET') }
  [void](Lin @(@($XE,($f1+3000),($ZF+$t2)),@($XC,($f1+3000),($ZF+$t2)),@($XC,($f2-3000),($ZF+$t2)),@($XE,($f2-3000),($ZF+$t2))) 'BUNKER LINING FLOOR') }
# openings around the walkway girder seats (x gx+-250, z -1400..-830)
$cuts=0
foreach($o in $LIN){ $b=$o.GetSolid(); $mn=$b.MinimumPoint; $mx=$b.MaximumPoint; if($mx.Z -lt -1430 -or $mn.Z -gt -860){ continue }
  foreach($gx in 37450.0,40550.0){ if($mx.X -le $gx-250 -or $mn.X -ge $gx+250){ continue }
    $cut = New-Object Tekla.Structures.Model.Beam; $cy=($mn.Y+$mx.Y)/2
    $cut.StartPoint = New-Object Tekla.Structures.Geometry3d.Point($gx,($cy-50),-1145); $cut.EndPoint = New-Object Tekla.Structures.Geometry3d.Point($gx,($cy+50),-1145)
    $cut.Profile.ProfileString='572*502'; $cut.Class=[Tekla.Structures.Model.BooleanPart]::BooleanOperativeClassName; $cut.Position.Plane='MIDDLE'; $cut.Position.Rotation='TOP'; $cut.Position.Depth='MIDDLE'; [void]$cut.Insert()
    $bp = New-Object Tekla.Structures.Model.BooleanPart; $bp.Father=$o; [void]$bp.SetOperativePart($cut); $bp.Type=[Tekla.Structures.Model.BooleanPart+BooleanTypeEnum]::BOOLEAN_CUT; if($bp.Insert()){ $cuts++ }; [void]$cut.Delete() } }
[void]$M.CommitChanges()
$area=0.0; foreach($o in $LIN){ $v=0.0; [void]$o.GetReportProperty('AREA',[ref]$v); $area+=$v }
"lining sheets: $NL  seat openings: $cuts  area (both faces/2) ~ $([math]::Round($area/2e6)) m2  time $([math]::Round($sw.Elapsed.TotalSeconds))s"
