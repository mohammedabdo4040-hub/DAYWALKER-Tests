. "$PSScriptRoot\peblib.ps1"
$sw = [Diagnostics.Stopwatch]::StartNew()
foreach($t in 'BEAM','CONTOURPLATE'){ $s = $M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::$t); $list=@(); while($s.MoveNext()){ if($s.Current.Name -in 'PURLIN','GIRT','SAG ROD','PURLIN CLEAT','GIRT CLEAT'){ $list += $s.Current } }; foreach($o in $list){ try{ [void]$o.Delete() }catch{} } }; [void]$M.CommitChanges()
$PZ = 'ZZ200-2-20-70'
function Slope([double]$y){ if($y -lt 35500){ $SLP } else { -$SLP } }

# ---- purlin lines (1600 / 1750 spacing), shifted off the column caps ----
$ys = New-Object System.Collections.Generic.SortedSet[double]
for($i=0;$i -lt 10;$i++){ $ya=$Yv[$LET[$i]]; $yb=$Yv[$LET[$i+1]]; $k = if(($yb-$ya) -lt 4000){2}else{5}; for($j=0;$j -le $k;$j++){ [void]$ys.Add($ya + ($yb-$ya)*$j/$k) } }
$map = @{0.0=@(300.0);3500.0=@(3970.0);19500.0=@(19870.0);35500.0=@(35130.0,35870.0);51500.0=@(51130.0);67500.0=@(67030.0);71000.0=@(70700.0)}
$PY = @(); foreach($y in $ys){ if($map.ContainsKey($y)){ $PY += $map[$y] } else { $PY += $y } }
"purlin lines: $($PY.Count)"
$PURL=@{}
foreach($yp in $PY){ $k = SpanIdx $yp; $zt = LineZ $k $yp; $g = Slope $yp; $kv=[math]::Sqrt(1+$g*$g)
  $n3 = @(0,(-$g/$kv),(1/$kv)); $t3 = @(0,(1/$kv),($g/$kv)); $ang = [math]::Atan($g)*180/[math]::PI
  $pu = @{}
  for($n=0;$n -lt 12;$n++){ $x1 = if($n -eq 0){-200}else{$Xa[$n]+5}; $x2 = if($n -eq 11){72200}else{$Xa[$n+1]-5}
    $o = New-Part @($x1,$yp,$zt) @($x2,$yp,$zt) $PZ 'PURLIN' '11' 'pu' 'PU' 'TOP' 'FRONT'
    $o.Position.RotationOffset = $ang; [void]$o.Modify(); $pu[$n]=$o }
  $PURL[$yp]=$pu
  for($n=0;$n -le 12;$n++){ $x = $Xa[$n]; $rt = Get-Obj "rt|$n|$k"; $B=@($x,$yp,$zt)
    $c0 = va $B (vs $t3 3.5)
    $clt = New-PlatePts @((PA (va $c0 @(-80,0,0))),(PA (va $c0 @(80,0,0))),(PA (va (va $c0 @(80,0,0)) (vs $n3 140))),(PA (va (va $c0 @(-80,0,0)) (vs $n3 140)))) 5 'PURLIN CLEAT' '11'
    [void](New-Weld $rt $clt 4)
    $R = if($n -lt 12){$pu[$n]}else{$null}; $Lp = if($n -gt 0){$pu[$n-1]}else{$null}
    $be = if($R){$R}else{$Lp}; $oth = if($R -and $Lp){@($Lp)}else{@()}
    $b0 = va (va $B (vs $t3 1)) (vs $n3 100)
    [void](New-Bolts $clt $be (va $b0 @(-40,0,0)) (va $b0 @(40,0,0)) $t3 2 12 '8.8XOX' $oth 0 40) } }
Commit "purlins"
# orientation self-check: purlin top should lean toward the ridge-side normal
$tp = $PURL[$PY[3]][3].GetSolid(); "purlin bbox Y $([math]::Round($tp.MinimumPoint.Y))..$([math]::Round($tp.MaximumPoint.Y)) at line $($PY[3])"

# ---- sag rods 2 x D16 per bay, each roof slope ----
for($n=0;$n -lt 12;$n++){ foreach($dx in 2000,4000){ $x = $Xa[$n] + $dx
  foreach($r in @(@(300.0,35130.0),@(35870.0,70700.0))){
    [void](New-Part @($x,$r[0],((ZR $r[0])+100)) @($x,$r[1],((ZR $r[1])+100)) 'D16' 'SAG ROD' '14' 'sr' 'SR' 'TOP' 'MIDDLE') } } }
Commit "sag rods"

# cleat above or below the girt web: above unless the Z-girt's upturned flange sits on the cleat's column-side edge
function global:CleatDZ($girt,[double]$px,[double]$py,[double]$z){ $s=$girt.GetSolid()
  $q=$s.Intersect((New-Object Tekla.Structures.Geometry3d.LineSegment((P $px $py ($z+1.5)),(P $px $py ($z+90)))))
  if($q -and $q.Count -gt 0){ -5.0 } else { 5.0 } }
# ---- girts: long walls A & K (cleat welded to outer flange) ----
$lv = 4000.0,5300.0,6600.0,7900.0
foreach($w in @(@('A',-1.0,-150.0,'cfb'),@('K',1.0,71150.0,'cft'))){
  $sd=$w[1]; $face=$w[2]; $yg = $face + $sd*110
  foreach($z in $lv){ $gt=@{}
    for($n=0;$n -lt 12;$n++){ $x1 = if($n -eq 0){-150}else{$Xa[$n]+5}; $x2 = if($n -eq 11){72150}else{$Xa[$n+1]-5}
      $gt[$n] = New-Part @($x1,$yg,$z) @($x2,$yg,$z) $PZ 'GIRT' '12' 'g' 'G' 'FRONT' 'MIDDLE' }
    for($n=0;$n -le 12;$n++){ $x=$Xa[$n]; $col = Get-Obj "$($w[3])|$n|$($w[0])"
      $R = if($n -lt 12){$gt[$n]}else{$null}; $Lp = if($n -gt 0){$gt[$n-1]}else{$null}
      $be = if($R){$R}else{$Lp}; $oth = if($R -and $Lp){@($Lp)}else{@()}
      $dz = CleatDZ $be ($x+$(if($R){40}else{-40})) ($face+$sd*11) $z
      $clt = PlZ ($z+$dz) ($x-80) ($x+80) ($face+$sd*10) ($face+$sd*190) 5 'GIRT CLEAT' '12'; [void](New-Weld $col $clt 4)
      [void](New-Bolts $clt $be @(($x-40),$yg,($z+$dz/2)) @(($x+40),$yg,($z+$dz/2)) @(0,0,1) 2 12 '8.8XOX' $oth 0 40) } } }
Commit "long-wall girts"

# ---- girts: gable walls (axes 1 and 13) ----
$glv = 4000.0,5300.0,6600.0,7900.0,9200.0,10500.0,11800.0
function YCen([string]$L,[double]$z){ $ht = if($L -in 'B','J'){600}elseif($L -in 'D','F','H'){400}else{300}; $yl=$Yv[$L]+$ht/2
  if($L -in 'B','J'){ $hz = 300 + 300*($z-3200)/((ZR $Yv[$L])-3200) } else { $hz=$ht }; return $yl-$hz/2 }
foreach($ax in @(@(0,-1.0),@(12,1.0))){
  $n=$ax[0]; $sd=$ax[1]; $x0=$Xa[$n]; $xg = $x0 + $sd*260
  foreach($z in $glv){ $gt=@{}
    for($i=0;$i -lt 10;$i++){ $La=$LET[$i]; $Lb=$LET[$i+1]
      if($z + 600 -gt [math]::Min((ZR $Yv[$La]),(ZR $Yv[$Lb]))){ continue }
      $y1 = if($i -eq 0){-150}else{$Yv[$La]+5}; $y2 = if($i -eq 9){71150}else{$Yv[$Lb]-5}
      $gt[$i] = New-Part @($xg,$y1,$z) @($xg,$y2,$z) $PZ 'GIRT' '12' 'g' 'G' 'FRONT' 'MIDDLE' }
    for($i=0;$i -le 10;$i++){ $L=$LET[$i]
      $R = if($gt.ContainsKey($i)){$gt[$i]}else{$null}; $Lp = if($gt.ContainsKey($i-1)){$gt[$i-1]}else{$null}
      if(-not $R -and -not $Lp){ continue }
      if($L -in 'C','E','G','I'){ $y=$Yv[$L]; $a=Get-Obj "cft|$n|$L"; $b=Get-Obj "cfb|$n|$L"
        $col = if(($a.GetSolid().MinimumPoint.X - $b.GetSolid().MinimumPoint.X)*$sd -gt 0){$a}else{$b}; $face = $x0 + $sd*160 }
      else { $y = YCen $L $z; $col = Get-Obj "cw|$n|$L"; $face = $x0 + $sd*3 }
      $be = if($R){$R}else{$Lp}; $oth = if($R -and $Lp){@($Lp)}else{@()}
      $dz = CleatDZ $be ($x0+$sd*161) ($y+$(if($R){40}else{-40})) $z
      $clt = PlZ ($z+$dz) $face ($x0+$sd*350) ($y-60) ($y+60) 5 'GIRT CLEAT' '12'; [void](New-Weld $col $clt 4)
      [void](New-Bolts $clt $be @($xg,($y-40),($z+$dz/2)) @($xg,($y+40),($z+$dz/2)) @(0,0,1) 2 12 '8.8XOX' $oth 0 40) } } }
Commit "gable girts"
"time: $([math]::Round($sw.Elapsed.TotalSeconds))s"



