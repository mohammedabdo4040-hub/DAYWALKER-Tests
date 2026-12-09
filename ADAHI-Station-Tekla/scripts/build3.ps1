. "$PSScriptRoot\peblib.ps1"
$sw = [Diagnostics.Stopwatch]::StartNew()
function vdot($a,$b){ $a[0]*$b[0]+$a[1]*$b[1]+$a[2]*$b[2] }
function Hull($pts,$u,$v){ $c=@(0,0,0); foreach($p in $pts){ $c=va $c (vs $p (1.0/$pts.Count)) }
  $s = $pts | Sort-Object { $d=vsub $_ $c; [math]::Atan2((vdot $d $v),(vdot $d $u)) }; return ,@($s | % { PA $_ }) }
# ---------- bracing end (DET.04): gusset on support web + tube sealed by CAP PLATE + FIN PLATE lapped on gusset, 4 bolts ----------
function End-Fit($node,$dir,$nrm,$tube,$plate,[double]$bd,[double]$half){
  $perp = vn (vx $nrm $dir); $o = vs $nrm 10
  $fp = @((va (va (va $node (vs $dir 150)) (vs $perp 65)) $o),(va (va (va $node (vs $dir 370)) (vs $perp 65)) $o),(va (va (va $node (vs $dir 370)) (vs $perp -65)) $o),(va (va (va $node (vs $dir 150)) (vs $perp -65)) $o))
  $fin = New-PlatePts @($fp | % { PA $_ }) 10 'FIN PLATE' '5'
  $cc = va (va $node (vs $dir 375)) $o
  $cp = @((va (va $cc (vs $perp $half)) (vs $nrm $half)),(va (va $cc (vs $perp -$half)) (vs $nrm $half)),(va (va $cc (vs $perp -$half)) (vs $nrm -$half)),(va (va $cc (vs $perp $half)) (vs $nrm -$half)))
  $cap = New-PlatePts @($cp | % { PA $_ }) 10 'BRACE CAP PLATE' '5'
  [void](New-Weld $tube $cap 6); [void](New-Weld $cap $fin 6)
  $ob = vs $nrm 5
  foreach($pp in 30,-30){ [void](New-Bolts $plate $fin (va (va (va $node (vs $dir 200)) (vs $perp $pp)) $ob) (va (va (va $node (vs $dir 280)) (vs $perp $pp)) $ob) $nrm 2 $bd 'HSFG-XOX' @() 0 60) } }
function Brace-End($node,$dir,$nrm,$sup,$webPts,$tube,[double]$bd,[double]$half){
  $perp = vn (vx $nrm $dir)
  $pts = @($webPts[0],$webPts[1],(va (va $node (vs $dir 330)) (vs $perp 80)),(va (va $node (vs $dir 330)) (vs $perp -80)))
  $g = New-PlatePts (Hull $pts $dir $perp) 10 'GUSSET PLATE' '5'; [void](New-Weld $sup $g 6)
  End-Fit $node $dir $nrm $tube $g $bd $half }
# X brace: A1->B2 continuous, A2->B1 split at the crossing on two crossing plates welded to the continuous tube (DET.05)
function X-Brace($A1,$B2,$A2,$B1,$nrm,$supA,$supB,$wA1,$wB2,$wA2,$wB1,[string]$prof,[string]$name){
  $o = vs $nrm 10; $hf = if($prof -like 'SHS150*'){75}else{60}
  $d1 = vn (vsub $B2 $A1)
  $t1 = New-Part (va (va $A1 (vs $d1 380)) $o) (va (va $B2 (vs $d1 -380)) $o) $prof $name '5' 'b' 'B' 'TOP' 'MIDDLE'
  Brace-End $A1 $d1 $nrm $supA $wA1 $t1 20 $hf; Brace-End $B2 (vs $d1 -1) $nrm $supB $wB2 $t1 20 $hf
  $d2 = vn (vsub $B1 $A2)
  $w = vsub $A2 $A1; $den = (vdot $d1 $d1)*(vdot $d2 $d2)-[math]::Pow((vdot $d1 $d2),2)
  $tt = ((vdot $w $d1)*(vdot $d2 $d2) - (vdot $w $d2)*(vdot $d1 $d2))/$den; $C = va $A1 (vs $d1 $tt)
  $u = $d2; $wv = vn (vx $nrm $d2); $ka1 = vdot $d1 $u; $kb1 = vdot $d1 $wv
  $ends=@{}
  foreach($sg in -1,1){
    $mu = -$kb1; $mw = $ka1; if($sg*$mu -lt 0){ $mu=-$mu; $mw=-$mw }
    $sv=@{}; foreach($aa in 75,-75){ $sv[$aa] = ($hf + 3 - $aa*$mw)/($sg*$mu) }
    $sN = [math]::Max($sv[75],$sv[-75])
    $pts = @((va (va $C (vs $wv 75)) (vs $u ($sg*$sv[75]))),(va (va $C (vs $wv 75)) (vs $u ($sg*($sN+330)))),(va (va $C (vs $wv -75)) (vs $u ($sg*($sN+330)))),(va (va $C (vs $wv -75)) (vs $u ($sg*$sv[-75]))))
    $xp = New-PlatePts @($pts | % { PA $_ }) 10 'CROSSING PLATE' '5'; [void](New-Weld $t1 $xp 6)
    $ends[$sg] = @{node=(va $C (vs $u ($sg*$sN))); plate=$xp; s=$sN} }
  $h1 = New-Part (va (va $A2 (vs $d2 380)) $o) (va (va $C (vs $u (-($ends[-1].s+380)))) $o) $prof $name '5' 'b' 'B' 'TOP' 'MIDDLE'
  $h2 = New-Part (va (va $C (vs $u ($ends[1].s+380))) $o) (va (va $B1 (vs $d2 -380)) $o) $prof $name '5' 'b' 'B' 'TOP' 'MIDDLE'
  Brace-End $A2 $d2 $nrm $supA $wA2 $h1 20 $hf; Brace-End $B1 (vs $d2 -1) $nrm $supB $wB1 $h2 20 $hf
  End-Fit $ends[-1].node (vs $u -1) $nrm $h1 $ends[-1].plate 16 $hf
  End-Fit $ends[1].node $u $nrm $h2 $ends[1].plate 16 $hf }
function New-Strut([double]$x1,[double]$x2,[double]$y,[double]$z){
  $tb = New-Part @(($x1+18),$y,$z) @(($x2-18),$y,$z) 'SHS120*4' 'STRUT' '2' 's' 'S' 'TOP' 'MIDDLE'
  $ea = PlX ($x1+10.5) ($y-130) ($y+130) ($z-130) ($z+130) 15 'END PLATE' '2'; $eb = PlX ($x2-10.5) ($y-130) ($y+130) ($z-130) ($z+130) 15 'END PLATE' '2'
  [void](New-Weld $tb $ea 6); [void](New-Weld $tb $eb 6); return @{a=$ea;b=$eb} }
function Bolt-Node($sup,$x,$y,$z,$epR,$epL){ $be = if($epR){$epR}else{$epL}; $oth = if($epR -and $epL){ @($epL) } else { @() }
  foreach($dy in -90,90){ [void](New-Bolts $sup $be @($x,($y+$dy),($z+90)) @($x,($y+$dy),($z-90)) @(1,0,0) 2 20 'HSFG-XOX' $oth 0 80) } }
function StrutZ([string]$L){ $y=$Yv[$L]; if($L -in 'C','E','G','I'){ (ZR $y) - 10 - 150*$KV } elseif($L -in 'A','K'){ (ZR $y) - 20 - 300*$KV - 250 } else { (ZR $y) - 20 - 600*$KV - 250 } }
function Sup([int]$xi,[string]$L){ if($L -in 'C','E','G','I'){ Get-Obj ("rw|$xi|" + (SpanIdx $Yv[$L])) } else { Get-Obj "cw|$xi|$L" } }

# ================= CRANE GIRDERS (UP.FL 400x30, WEB 800x10, BT.FL 250x20) =================
foreach($y in 4250.0,18750.0,20250.0,34750.0,36250.0,50750.0,52250.0,66750.0){
  for($n=0;$n -lt 12;$n++){ $x1=$Xa[$n]+5; $x2=$Xa[$n+1]-5
    $g = New-PEB @($x1,$y,4020) @($x2,$y,4020) @(800,800) @(0,($x2-$x1)) 30 400 20 250 10 'CRANE GIRDER' 'CG'
    foreach($xs in ($x1+150),($x2-150)){ foreach($sd in -1,1){ $st = PlX $xs ($y+$sd*5) ($y+$sd*120) 3221 4019 12 'STIFFENER' '53'; [void](New-Weld $g.web $st 6) } }
    foreach($xb in ($x1+60),($x2-60)){ [void](New-Bolts $g.fb $g.fb @($xb,($y-80),3210) @($xb,($y+80),3210) @(0,0,1) 2 30 '8.8XOX' @() 300 60) } } }
Commit "crane girders"

# ================= WALKWAY (DET.06, BP.04) =================
foreach($a in 3500.0,19500.0,35500.0,51500.0){ $b=$a+16000; $gs=@{}
  foreach($gx in 37450.0,40550.0){
    $g = New-PEB @($gx,($a+405),-45) @($gx,($b-405),-45) @(800,800) @(0,($b-$a-810)) 15 250 15 250 10 'WALKWAY GIRDER' 'W'; $gs[$gx]=$g
    foreach($ys in ($a+555),($b-555)){ foreach($sd in -1,1){ $st = PlY $ys ($gx+$sd*5) ($gx+$sd*120) -844 -46 12 'STIFFENER' '63'; [void](New-Weld $g.web $st 6) } }
    foreach($ys in ($a+470),($b-470)){ [void](New-Bolts $g.fb $g.fb @(($gx-80),$ys,-852) @(($gx+80),$ys,-852) @(0,0,1) 2 20 '8.8XOX' @() 300 60) } }
  for($k=1;$k -le 7;$k++){ $y=$a+2000*$k
    $bm = New-PEB @(37585,$y,-40) @(40415,$y,-40) @(300,300) @(0,2830) 10 200 10 200 6 'WALKWAY BEAM' 'WB'
    foreach($e in @(@(37450.0,37455.0,37675.0,37630.0),@(40550.0,40325.0,40545.0,40370.0))){
      $fin = PlY ($y+8) $e[1] $e[2] -300 -70 10 'FIN PLATE' '63'; [void](New-Weld $gs[$e[0]].web $fin 6)
      [void](New-Bolts $fin $bm.web @($e[3],($y+3),-105) @($e[3],($y+3),-265) @(0,1,0) 3 20 'HSFG-XOX' @() 0 60) } } }
# grating 30 (top = FFL 371.80) on the walkway girders + beams, incl. the strips over the walls between bays; handrail both sides
$WAs=3500.0,19500.0,35500.0,51500.0
foreach($a in $WAs){ $b=$a+16000; $yEnd = if($a -lt 51500){ $b+405 }else{ $b-405 }
  for($yy=$a+405; $yy -lt $yEnd-1; $yy+=1000){ $y2=[math]::Min($yy+1000,$yEnd); [void](New-Part @(39000,$yy,-15) @(39000,$y2,-15) '30*3350' 'WALKWAY GRATING' '64' 'g' 'WG' 'TOP' 'MIDDLE') }
  foreach($hx in 37350.0,40650.0){ for($r=0;$r -lt 2;$r++){ $hz = @(1100,550)[$r]; $hxr = if($r -eq 0){$hx}else{$hx + [math]::Sign(39000-$hx)*49}; [void](New-Part @($hxr,($a+405),$hz) @($hxr,$yEnd,$hz) 'CHS48.3*3.2' 'WALKWAY HANDRAIL' '64' 'h' 'HR' 'TOP' 'MIDDLE') }
    for($yp=$a+405; $yp -le $(if($a -lt 51500){$yEnd-1}else{$yEnd+1}); $yp+=2000){ [void](New-Part @($hx,$yp,0) @($hx,$yp,1075) 'CHS48.3*3.2' 'WALKWAY HANDRAIL POST' '64' 'h' 'HR' 'TOP' 'MIDDLE') } } }
Commit "walkway"

# ================= ROOMS (DET.07) =================
function ColFace([int]$xi,[string]$L,[double]$z,[int]$side){ # face y of column flange facing +side
  $yl = $Yv[$L] + $(if($L -in 'B','J'){300}elseif($L -in 'D','F','H'){200}else{150})
  if($L -in 'B','J'){ $top=(ZR $Yv[$L])-10; $h = 300+300*($z-3200)/($top-3200) } elseif($L -in 'D','F','H'){ $h=400 } else { $h=300 }
  if($side -gt 0){ return $yl+10 } else { return $yl-$h-10 } }
function Room([int]$ia,[double]$zt,[string]$sd){
  $xL=$Xa[$ia]; $xR=$Xa[$ia+1]
  if($sd -eq 'K'){ $La='J';$Lb='K';$ylo=67500.0 } else { $La='A';$Lb='B';$ylo=0.0 }
  $yb=@{}
  foreach($x in $xL,$xR){ $xi=[int]($x/6000)
    $concA = ($zt -lt 3200 -and $La -eq 'J'); $concB = ($zt -lt 3200 -and $Lb -eq 'B')
    $y1 = if($concA){ 67920.0 } else { (ColFace $xi $La $zt 1) + 10 }
    $y2 = if($concB){ 3080.0 } else { (ColFace $xi $Lb $zt -1) - 10 }
    $bm = New-PEB @($x,$y1,($zt-10)) @($x,$y2,($zt-10)) @(300,300) @(0,($y2-$y1)) 10 200 10 200 6 'ROOM BEAM' 'RB'; $yb[$x]=$bm
    foreach($e in @(@($y1,-1,$La,$concA),@($y2,1,$Lb,$concB))){ if($e[3]){ continue }
      $ep = PlY ($e[0]+$e[1]*5) ($x-100) ($x+100) ($zt-320) $zt 10 'END PLATE' '73'; foreach($pp in $bm.web,$bm.ft,$bm.fb){ [void](New-Weld $pp $ep 6) }
      $fl = if($e[1] -gt 0){ Get-Obj "cfb|$xi|$($e[2])" } else { Get-Obj "cft|$xi|$($e[2])" }
      foreach($dx in -55,55){ [void](New-Bolts $fl $ep @(($x+$dx),($e[0]+$e[1]*10),($zt-60)) @(($x+$dx),($e[0]+$e[1]*10),($zt-260)) @(0,1,0) 3 20 'HSFG-XOX' @() 0 60) } } }
  for($k=1;$k -le 4;$k++){ $y=$ylo+700*$k
    $jb = New-PEB @(($xL+110),$y,($zt-10)) @(($xR-110),$y,($zt-10)) @(300,300) @(0,($xR-$xL-220)) 10 200 10 200 6 'ROOM JOIST' 'RB'
    foreach($e in @(@($xL,($xL+3),($xL+200),($xL+155)),@($xR,($xR-200),($xR-3),($xR-155)))){
      $fin = PlY ($y+8) $e[1] $e[2] ($zt-270) ($zt-40) 10 'FIN PLATE' '73'; [void](New-Weld $yb[$e[0]].web $fin 6)
      [void](New-Bolts $fin $jb.web @($e[3],($y+3),($zt-75)) @($e[3],($y+3),($zt-235)) @(0,1,0) 3 20 'HSFG-XOX' @() 0 60) } } }
foreach($sd in 'K','A'){ Room 0 2925.0 $sd; Room 7 6850.0 $sd }
Commit "rooms"

# ================= ROOF STRUTS (SHS120x4, 4 M20) =================
foreach($L in $LET){ $y=$Yv[$L]; $z=StrutZ $L; $st=@{}
  for($n=0;$n -lt 12;$n++){ $st[$n] = New-Strut $Xa[$n] $Xa[$n+1] $y $z }
  for($n=0;$n -le 12;$n++){ $R = if($n -lt 12){$st[$n].a}else{$null}; $Lp = if($n -gt 0){$st[$n-1].b}else{$null}; Bolt-Node (Sup $n $L) $Xa[$n] $y $z $R $Lp } }
Commit "roof struts"

# ================= WALL BRACING =================
$bays=0,5,11
$wall=@(@{L='A';y=0.0;t=@(@(0.0,4500.0),@(4500.0,0.0));mid=4500.0},@{L='K';y=71000.0;t=@(@(0.0,4500.0),@(4500.0,0.0));mid=4500.0},
 @{L='B';y=3650.0;t=@(,@(3200.0,0.0));mid=0},@{L='J';y=67650.0;t=@(,@(3200.0,0.0));mid=0},
 @{L='D';y=19500.0;t=@(@(3200.0,7000.0),@(7000.0,0.0));mid=7000.0},@{L='H';y=51500.0;t=@(@(3200.0,7000.0),@(7000.0,0.0));mid=7000.0},
 @{L='F';y=35500.0;t=@(@(3200.0,7800.0),@(7800.0,0.0));mid=7800.0})
$nW=@(0,1,0)
foreach($w in $wall){ $zs=StrutZ $w.L; $y=$w.y
  foreach($n in $bays){ $cA=Get-Obj "cw|$n|$($w.L)"; $cB=Get-Obj "cw|$($n+1)|$($w.L)"; $x1=$Xa[$n]; $x2=$Xa[$n+1]
    $prof = if($w.L -in 'B','J' -and $n -ne 5){'SHS150*5'}else{'SHS120*4'}
    foreach($tr in $w.t){ $z1=$tr[0]+400; $z2=$(if($tr[1] -eq 0){$zs}else{$tr[1]})-400
      $wp = { param([double]$x,[double]$s,[double]$z) ,@(@(($x+$s*3),$y,($z-150)),@(($x+$s*3),$y,($z+150))) }
      X-Brace @($x1,$y,$z1) @($x2,$y,$z2) @($x1,$y,$z2) @($x2,$y,$z1) $nW $cA $cB (& $wp $x1 1 $z1) (& $wp $x2 -1 $z2) (& $wp $x1 1 $z2) (& $wp $x2 -1 $z1) $prof 'WALL BRACING' }
    if($w.mid -gt 0){ $ms = New-Strut $x1 $x2 $y $w.mid; Bolt-Node $cA $x1 $y $w.mid $ms.a $null; Bolt-Node $cB $x2 $y $w.mid $null $ms.b } } }
Commit "wall bracing"

# ================= ROOF BRACING =================
function NodeOff([string]$L){ if($L -in $CL){ $HH[$L]+260 } else { 300 } }
foreach($n in $bays){ $x1=$Xa[$n]; $x2=$Xa[$n+1]
  for($i=0;$i -lt 10;$i++){ $ya=$Yv[$LET[$i]]+(NodeOff $LET[$i]); $yb=$Yv[$LET[$i+1]]-(NodeOff $LET[$i+1])
    $g=((ZR $yb)-(ZR $ya))/($yb-$ya); $nl=[math]::Sqrt(1+$g*$g); $nrm=@(0,(-$g/$nl),(1/$nl))
    $za=(ZR $ya)-10-160*$KV; $zb=(ZR $yb)-10-160*$KV
    $ka=SpanIdx $ya; $kb=SpanIdx $yb
    $sA = Get-Obj "rw|$n|$ka"; $sB = Get-Obj "rw|$($n+1)|$ka"
    $wp = { param([double]$x,[double]$s,[double]$yy,[double]$zz) ,@(@(($x+$s*3),($yy-150),($zz-150*$g)),@(($x+$s*3),($yy+150),($zz+150*$g))) }
    X-Brace @($x1,$ya,$za) @($x2,$yb,$zb) @($x1,$yb,$zb) @($x2,$ya,$za) $nrm $sA $sB (& $wp $x1 1 $ya $za) (& $wp $x2 -1 $yb $zb) (& $wp $x1 1 $yb $zb) (& $wp $x2 -1 $ya $za) 'SHS120*4' 'ROOF BRACING' } }
Commit "roof bracing"
Save-Ids
"time: $([math]::Round($sw.Elapsed.TotalSeconds))s"


