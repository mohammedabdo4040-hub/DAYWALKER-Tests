. "$PSScriptRoot\peblib.ps1"
$sw = [Diagnostics.Stopwatch]::StartNew()
Wipe-All; $global:IDX=@{}
function Fit3($r,[double]$y){ foreach($p in $r.web,$r.ft,$r.fb){ if($p){ New-Fit $p @(0,$y,0) @(1,0,0) @(0,0,1) } } }

$global:CL = @('A','B','D','F','H','J','K')
$null = @(); if($false){ for($i=0;$i -lt 6;$i++){ $a=$CL[$i]; $b=$CL[$i+1]; $global:RSP += ,@(($Yv[$a]+$HH[$a]+20),($Yv[$b]-$HH[$b]-20)) } }
function global:HW([int]$k,[double]$y){ $y0=$RSP[$k][0]; $y1=$RSP[$k][1]
  if($k -eq 0){ return 300 + 300*($y-$y0)/($y1-$y0) }
  if($k -eq 5){ return 600 - 300*($y-$y0)/($y1-$y0) }
  if($y -le $y0+2040){ return 600 - 300*($y-$y0)/2040 } elseif($y -ge $y1-2040){ return 300 + 300*($y-($y1-2040))/2040 } else { return 300 } }
function global:LineZ([int]$k,[double]$y){ $y0=$RSP[$k][0]; $y1=$RSP[$k][1]; $g=((ZR $y1)-(ZR $y0))/($y1-$y0); (ZR $y0)+$g*($y-$y0) }

# ================= COLUMNS (DET.01/02/03, BP.01-03) =================
$COLS=@{}
for($xi=0;$xi -lt 13;$xi++){ $x=$Xa[$xi]
  foreach($L in $LET){ $yc=$Yv[$L]; $gable = $L -in 'C','E','G','I'
    if($gable){ continue }
    switch($L){ {$_ -in 'A','K'} {$base=0.0;$hb=300;$ht=300} {$_ -in 'B','J'} {$base=3200.0;$hb=300;$ht=600} {$_ -in 'D','F','H'} {$base=3200.0;$hb=400;$ht=400} default {$base=3200.0;$hb=300;$ht=300} }
    $top = (ZR $yc) + 150; $yl = $yc + $ht/2
    $cm = New-PEB @($x,$yl,$base) @($x,$yl,$top) @($hb,$ht) @(0,($top-$base)) 10 200 10 200 6 'COLUMN' 'C'
    $ybc = $yl - $hb/2; $ya=$yc-$ht/2-10; $yb2=$yc+$ht/2+10
    if($L -in 'B','J'){ for($it=0;$it -lt 3;$it++){ $zq=(ZR $ya)-10; $ya = $yl - 10 - ($hb + ($ht-$hb)*($zq-$base)/($top-$base)) } }   # cap ends on the sloped flange face
    # column top cut to the underside of the rafter top flange (sloped), cap plate flush with rafter top (DET.02/03)
    if($L -eq 'F'){ $za=(ZR ($yc-220))-10; $zb2=$za } else { $za=(ZR $ya)-10; $zb2=(ZR $yb2)-10 }
    foreach($pp in $cm.web,$cm.ft,$cm.fb){ New-Fit $pp @($x,$ya,$za) @(1,0,0) @(0,($yb2-$ya),($zb2-$za)) }
    $cap = New-PlatePts @((P ($x-100) ($ya+1) ($za+5)),(P ($x+100) ($ya+1) ($za+5)),(P ($x+100) ($yb2-1) ($zb2+5)),(P ($x-100) ($yb2-1) ($zb2+5))) 10 'CAP PLATE' '33'
    $top = [math]::Max($za,$zb2)
    foreach($pp in $cm.web,$cm.ft,$cm.fb){ [void](New-Weld $pp $cap 8) }
    $tb = 20; $ea = if($L -in 'B','J'){60}else{35}; $eb = $ea + 35
    if($L -in 'B','J'){ foreach($pp in $cm.web,$cm.ft,$cm.fb){ New-Fit $pp @($x,0,$base) @(1,0,0) @(0,1,0) } }
    $bp = PlZ ($base-$tb/2) ($x-110) ($x+110) ($ybc-$hb/2-$eb) ($ybc+$hb/2+$eb) $tb 'BASE PLATE' '33'
    foreach($pp in $cm.web,$cm.ft,$cm.fb){ [void](New-Weld $pp $bp 8) }
    foreach($sd in -1,1){ $i0 = if($sd -lt 0 -and $L -in 'B','J'){18}else{10}; $st = PlX $x ($ybc+$sd*($hb/2+$i0)) ($ybc+$sd*($hb/2+70)) $base ($base+150) 10 'STIFFENER' '33'; $fsd = if($sd -gt 0){$cm.ft}else{$cm.fb}; [void](New-Weld $fsd $st 6); [void](New-Weld $bp $st 6) }
    foreach($dy in @((-$hb/2-$ea),($hb/2+$ea))){ [void](New-Bolts $bp $bp @(($x-80),($ybc+$dy),($base-10)) @(($x+80),($ybc+$dy),($base-10)) @(0,0,1) 2 20 '8.8XOX' @() 400 100) }
    $COLS["$xi|$L"] = @{cm=$cm;base=$base;top=((ZR $yc)+150);hb=$hb;ht=$ht;cap=$cap}
    Save-Id "cw|$xi|$L" $cm.web; Save-Id "cft|$xi|$L" $cm.ft; Save-Id "cfb|$xi|$L" $cm.fb; Save-Id "cap|$xi|$L" $cap } }
Commit "columns"

# ================= RAFTERS + MOMENT END PLATES =================
for($xi=0;$xi -lt 13;$xi++){ $x=$Xa[$xi]; $RF=@{}
  for($k=0;$k -lt 6;$k++){ $y0=$RSP[$k][0]; $y1=$RSP[$k][1]; $s0=$y0-80; $s1=$y1+80
    $p1=@($x,$s0,((LineZ $k $s0)-10)); $p2=@($x,$s1,((LineZ $k $s1)-10))
    if($k -eq 0 -or $k -eq 5){ $dp=@([math]::Round((HW $k $s0)),[math]::Round((HW $k $s1))); $ds=@(0,(($s1-$s0)*$KV)) }
    else { $he=[math]::Round(600+300*80/2040); $dp=@($he,300,300,$he); $ds=@(0,((2040+80)*$KV),(($y1-$y0-4080)*$KV),((2040+80)*$KV)) }
    $r = New-PEB $p1 $p2 $dp $ds 10 200 10 200 6 'RAFTER' 'R'
    Fit3 $r $y0; Fit3 $r $y1; $RF[$k]=$r
    Save-Id "rw|$xi|$k" $r.web; Save-Id "rt|$xi|$k" $r.ft; Save-Id "rb|$xi|$k" $r.fb
    foreach($e in @(@($y0,-1,$CL[$k]),@($y1,1,$CL[$k+1]))){ $ye=$e[0]; $sd=$e[1]; $Lc=$e[2]; $col=$COLS["$xi|$Lc"]
      $zt=(LineZ $k $ye); $zb=$zt-20-(HW $k $ye)*$KV
      $nb = if($Lc -in 'A','K'){2}else{8}; $ed = if($Lc -in 'A','K'){60}else{70}
      $fl = if($sd -gt 0){ $col.cm.fb } else { $col.cm.ft }
      if($sd -gt 0 -and $Lc -in 'B','J'){
        # tapered column: the -Y flange is sloped -> rafter end and end plate follow the flange face
        $FY = { param([double]$z) $Yv[$Lc] + $col.ht/2 - 10 - ($col.hb + ($col.ht-$col.hb)*($z-$col.base)/($col.top-$col.base)) }
        $ft1 = & $FY $zt; $fb1 = & $FY $zb
        foreach($pp in $r.web,$r.ft,$r.fb){ New-Fit $pp @($x,($ft1-20),$zt) @(1,0,0) @(0,($fb1-$ft1),($zb-$zt)) }
        $ep = New-PlatePts @((P ($x-100) ($ft1-10) $zt),(P ($x+100) ($ft1-10) $zt),(P ($x+100) ($fb1-10) $zb),(P ($x-100) ($fb1-10) $zb)) 20 'END PLATE' '43'
        foreach($pp in $r.web,$r.ft,$r.fb){ [void](New-Weld $pp $ep 8) }
        $za1=$zt-$ed; $zb1=$zb+$ed
        foreach($dx in -60,60){ [void](New-Bolts $fl $ep @(($x+$dx),(& $FY $za1),$za1) @(($x+$dx),(& $FY $zb1),$zb1) @(0,1,0) $nb 24 'HSFG-XOX' @() 0 100) }
      } else {
      $ep = PlY ($ye+$sd*10) ($x-100) ($x+100) $zb $zt 20 'END PLATE' '43'
      foreach($pp in $r.web,$r.ft,$r.fb){ [void](New-Weld $pp $ep 8) }
      $yb = $ye + $sd*20
      foreach($dx in -60,60){ [void](New-Bolts $fl $ep @(($x+$dx),$yb,($zt-$ed)) @(($x+$dx),$yb,($zb+$ed)) @(0,1,0) $nb 24 'HSFG-XOX' @() 0 100) } }
      if($sd -gt 0){ $col.zLo = $zb+5 } else { $col.zHi = $zb+5 } } }
  # one continuous (sloped) stiffener pair per column, in line with both rafter bottom flanges
  foreach($Lc in $CL){ $col=$COLS["$xi|$Lc"]; $zA = if($col.zLo){$col.zLo}else{$col.zHi}; $zB = if($col.zHi){$col.zHi}else{$col.zLo}
    $yl = $Yv[$Lc] + $col.ht/2
    $hA = if($Lc -in 'B','J'){ $col.hb + ($col.ht-$col.hb)*($zA-$col.base)/($col.top-$col.base) } else { $col.ht }
    $hB = if($Lc -in 'B','J'){ $col.hb + ($col.ht-$col.hb)*($zB-$col.base)/($col.top-$col.base) } else { $col.ht }
    foreach($sx in -1,1){ $st = New-PlatePts @((P ($x+$sx*3) ($yl-$hA+1) $zA),(P ($x+$sx*95) ($yl-$hA+1) $zA),(P ($x+$sx*95) ($yl-1) $zB),(P ($x+$sx*3) ($yl-1) $zB)) 10 'STIFFENER' '33'
      [void](New-Weld $col.cm.web $st 6) } }
  if($xi -eq 0){ Commit "axis 1"; $s=$RF[1].fb.GetSolid(); "B-D bottom flange Z: $([math]::Round($s.MinimumPoint.Z))..$([math]::Round($s.MaximumPoint.Z))  Y: $([math]::Round($s.MinimumPoint.Y))..$([math]::Round($s.MaximumPoint.Y))" } }
Commit "rafters"
# ================= GABLE COLUMNS (seated under the rafter, sloped cap PL20, 2 M20) =================
function UnderZ($part,[double]$x,[double]$y){ $l = $part.GetSolid().Intersect((P $x $y 30000),(P $x $y -1000)); $z=1e9; foreach($q in $l){ if($q.Z -lt $z){ $z=$q.Z } }; return $z }
foreach($xi in 0,12){ $x=$Xa[$xi]; foreach($L in 'C','E','G','I'){ $yc=$Yv[$L]; $k=SpanIdx $yc; $rb = Get-Obj "rb|$xi|$k"
  $u1 = UnderZ $rb $x ($yc-125); $u2 = UnderZ $rb $x ($yc+125); $base=3200.0
  $top = ($u1+$u2)/2
  $cm = New-PEB @(($x-150),$yc,$base) @(($x-150),$yc,$top) @(300,300) @(0,($top-$base)) 10 200 10 200 6 'COLUMN' 'C' @{o=@($x,$yc,0);x=@(0,1,0);y=@(-1,0,0)}
  foreach($pp in $cm.web,$cm.ft,$cm.fb){ New-Fit $pp @($x,($yc-125),($u1-20)) @(1,0,0) @(0,250,($u2-$u1)) }
  $cap = New-PlatePts @((P ($x-175) ($yc-125) ($u1-10)),(P ($x+175) ($yc-125) ($u1-10)),(P ($x+175) ($yc+125) ($u2-10)),(P ($x-175) ($yc+125) ($u2-10))) 20 'CAP PLATE' '33'
  foreach($pp in $cm.web,$cm.ft,$cm.fb){ [void](New-Weld $pp $cap 8) }
  $nb = vn @(0,(-($u2-$u1)),250)
  [void](New-Bolts $cap $rb @(($x-60),($yc-70),($top-70*($u2-$u1)/250)) @(($x+60),($yc+70),($top+70*($u2-$u1)/250)) $nb 2 20 'HSFG-XOX' @() 0 120)
  $bp = PlZ ($base-10) ($x-250) ($x+250) ($yc-110) ($yc+110) 20 'BASE PLATE' '33'
  foreach($pp in $cm.web,$cm.ft,$cm.fb){ [void](New-Weld $pp $bp 8) }
  foreach($dx in -205,205){ [void](New-Bolts $bp $bp @(($x+$dx),($yc-80),($base-10)) @(($x+$dx),($yc+80),($base-10)) @(0,0,1) 2 20 '8.8XOX' @() 400 100) }
  Save-Id "cw|$xi|$L" $cm.web; Save-Id "cft|$xi|$L" $cm.ft; Save-Id "cfb|$xi|$L" $cm.fb; Save-Id "cap|$xi|$L" $cap } }
Commit "gable columns"
Save-Ids
($RSP | % { "$([math]::Round($_[0]))..$([math]::Round($_[1]))" }) -join ' | '
"time: $([math]::Round($sw.Elapsed.TotalSeconds))s"





