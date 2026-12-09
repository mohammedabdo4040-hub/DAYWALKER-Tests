. "$PSScriptRoot\peblib.ps1"
# ================= STAIRS (AR-B01-102 / AR-301) - class 89, prefix ST =================
$sw = [Diagnostics.Stopwatch]::StartNew()
foreach($t in 'BEAM'){ $s = $M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::$t); $l=@(); while($s.MoveNext()){ if($s.Current.Class -eq '89'){ $l += $s.Current } }; foreach($o in $l){ [void]$o.Delete() } }; [void]$M.CommitChanges()
$global:NS=0
function SB($a,$b,[string]$prof,[string]$name,[string]$rot='TOP',[string]$dep='MIDDLE'){ $o = New-Object Tekla.Structures.Model.Beam; $o.StartPoint=PA $a; $o.EndPoint=PA $b; $o.Profile.ProfileString=$prof; $o.Material.MaterialString=$MAT
  $o.Name=$name; $o.Class='89'; $o.PartNumber.Prefix='st'; $o.AssemblyNumber.Prefix='ST'; $o.Position.Plane='MIDDLE'; $o.Position.Rotation=$rot; $o.Position.Depth=$dep
  if($o.Insert()){ $global:NS++ } else { Write-Warning "stair fail $name $prof" }; return $o }
# channel orientation: flip TOP<->BELOW until the web lies on side 'want' (horizontal unit vector)
function OrientC($o,$want){
  $s=$o.StartPoint; $e=$o.EndPoint; $m=New-Object Tekla.Structures.Geometry3d.Point((($s.X+$e.X)/2),(($s.Y+$e.Y)/2),(($s.Z+$e.Z)/2))
  $a=New-Object Tekla.Structures.Geometry3d.Point(($m.X-$want[0]*200),($m.Y-$want[1]*200),$m.Z); $b=New-Object Tekla.Structures.Geometry3d.Point(($m.X+$want[0]*200),($m.Y+$want[1]*200),$m.Z)
  $q=$o.GetSolid().Intersect((New-Object Tekla.Structures.Geometry3d.LineSegment($a,$b))); if(-not $q -or $q.Count -lt 2){ Write-Warning 'orient: no hit'; return }
  $tm = ($q | % { ($_.X-$m.X)*$want[0] + ($_.Y-$m.Y)*$want[1] } | Measure-Object -Average).Average
  if($tm -lt 0){ $o.Position.Rotation = if("$($o.Position.Rotation)" -eq 'TOP'){'BELOW'}else{'TOP'}; [void]$o.Modify() } }
# straight flight running along Y: top nosing at (yTop, zTop), going toward dir (+1/-1) and down to zBot; centre line x = xc, clear width w
# land = bottom ends on a landing (stringer stops at the landing beam), otherwise on the floor
function Flight([double]$xc,[double]$w,[double]$yTop,[int]$dir,[double]$zTop,[double]$zBot,[bool]$land,[int]$noRail=0,[int]$topRail=0){
  $rise=$zTop-$zBot; $n=[math]::Ceiling($rise/180); $r=$rise/$n; $g=270.0; $run=($n-1)*$g; $slope=$r/$g
  $sxs = @(($xc-$w/2-50),($xc+$w/2+50)); $str=@()
  $zA = $zTop - 40 - 40*$slope; $sE = if($land){ $run-40 } else { 40 + ($zA-($zBot-40))/$slope }; $zE = $zTop - 40 - $sE*$slope
  foreach($sx in $sxs){   # stringer UPN200, web vertical toward the treads, 40 clear of the landing beams
    $sg = SB @($sx,($yTop+$dir*40),$zA) @($sx,($yTop+$dir*$sE),$zE) 'UPN200' 'STAIR STRINGER'; $str += $sg; OrientC $sg @($(if($sx -lt $xc){1}else{-1}),0)
    New-Fit $sg @($sx,($yTop+$dir*36),0) @(1,0,0) @(0,0,1)
    if($land){ New-Fit $sg @($sx,($yTop+$dir*($run-36)),0) @(1,0,0) @(0,0,1) } else { New-Fit $sg @($sx,0,$zBot) @(1,0,0) @(0,1,0) } }
  for($i=1;$i -lt $n;$i++){ $zt=$zTop-$i*$r; $s0=($i-1)*$g+5; $s1=$i*$g-5; if($i -eq 1){ $s0=40 }; if($land -and $i -eq $n-1){ $s1=$run-40 }
    $tr = SB @(($xc-$w/2-12),($yTop+$dir*($s0+$s1)/2),($zt-15)) @(($xc+$w/2+12),($yTop+$dir*($s0+$s1)/2),($zt-15)) "30*$([int]($s1-$s0))" 'STAIR TREAD GRATING'
    foreach($s in $str){ [void](New-Weld $s $tr 4) } }
  # handrails CHS48.3 at 900 above the nosing line on the outer face of the stringers, posts every ~1500
  foreach($sx in $sxs){ if($noRail -ne 0 -and [math]::Sign($sx-$xc) -eq $noRail){ continue }; $hz=900; $onTop = ($topRail -ne 0 -and [math]::Sign($sx-$xc) -eq $topRail); $hx = if($onTop){ $sx } else { $sx + [math]::Sign($sx-$xc)*62.5 }
    [void](SB @($hx,$yTop,($zTop+$hz)) @($hx,($yTop+$dir*$run),($zTop-($n-1)*$r+$hz)) 'CHS48.3*3.2' 'STAIR HANDRAIL')
    $np=[math]::Max(2,[math]::Ceiling($run/1500)+1); for($k=0;$k -lt $np;$k++){ $yy=$yTop+$dir*$run*$k/($np-1); $zn=$zTop-($run*$k/($np-1))*$slope
      $zb0 = if($onTop){ $zn+82 } elseif($k -eq 0){ $zTop } elseif($land -and $k -eq $np-1){ $zBot } else { $zn-150 }; [void](SB @($hx,$yy,$zb0) @($hx,$yy,($zn+$hz-50)) 'CHS48.3*3.2' 'STAIR POST') } }
  return $str }
# landing: frame UPN160 (long sides full, short sides between) + grating, top at z, posts SHS100*4 down to zPost
function Landing([double]$x1,[double]$x2,[double]$y1,[double]$y2,[double]$z,[double]$zPost){
  $fr=@(); foreach($e in @(@(@($x1,$y1),@($x2,$y1)),@(@($x2,($y1+33)),@($x2,($y2-33))),@(@($x2,$y2),@($x1,$y2)),@(@($x1,($y2-33)),@($x1,($y1+33))))){ $bm = SB @($e[0][0],$e[0][1],($z-110)) @($e[1][0],$e[1][1],($z-110)) 'UPN160' 'LANDING BEAM'; $fr += $bm
    $ox=($e[0][0]+$e[1][0])/2-($x1+$x2)/2; $oy=($e[0][1]+$e[1][1])/2-($y1+$y2)/2; $ol=[math]::Sqrt($ox*$ox+$oy*$oy); OrientC $bm @(($ox/$ol),($oy/$ol)) }
  $gr = SB @((($x1+$x2)/2),$y1,($z-15)) @((($x1+$x2)/2),$y2,($z-15)) "30*$([int]($x2-$x1))" 'LANDING GRATING'; foreach($bm in $fr){ [void](New-Weld $bm $gr 4) }
  if($zPost -lt $z - 300){ foreach($p in @(@(($x1+50),($y1+150)),@(($x2-50),($y1+150)),@(($x2-50),($y2-150)),@(($x1+50),($y2-150)))){ [void](SB @($p[0],$p[1],$zPost) @($p[0],$p[1],($z-190)) 'SHS100*4' 'STAIR POST') } } }

# --- 1. D6 stairs outside gable 1 (D / F / H): unloading apron +373.30 (TR-MP-801) -> door sill 373.95 (+2150), landing 1200 deep at the door
foreach($c in 20400.0,36400.0,52400.0){
  Landing -1800 -560 ($c-700) ($c+700) 2150 1500
  [void](Flight -1180 1000 ($c+700) 1 2150 1500 $false 1) }
# --- 2. dog-leg stairs at axis 11 (B-C and I-J): ground 371.80 -> bunker 363.80, 4 flights x 2000, landings at the walls
foreach($e in @(@(3800.0,1),@(67200.0,-1))){ $yw=$e[0]; $dr=$e[1]; $sxa=57400.0; $sxb=59400.0
  $nRun = 11*270.0; $yL1=$yw; $yL2=$yw+$dr*1000; $yF=$yL2; $yE=$yF+$dr*$nRun
  for($f=0;$f -lt 4;$f++){ $zt=-2000*$f; $zb=$zt-2000; $left = ($f % 2 -eq 0); $zp=[math]::Max(-8000,$zb-4000)
    $xc = if($left){$sxa+475}else{$sxb-475}
    if($left){ Flight $xc 850 $yF $dr $zt $zb $true 0 1 | Out-Null; Landing $sxa $sxb ([math]::Min($yE,$yE+$dr*1000)) ([math]::Max($yE,$yE+$dr*1000)) $zb $zp }
    else     { Flight $xc 850 $yE (-$dr) $zt $zb $true 0 -1 | Out-Null; Landing $sxa $sxb ([math]::Min($yL1,$yL2)) ([math]::Max($yL1,$yL2)) $zb $zp } }
  Landing $sxa $sxb ([math]::Min($yL1,$yL2)) ([math]::Max($yL1,$yL2)) 0 -4000 }
# --- 3. crane control room stairs (FFL 374.00 = +2200), along the A and K walls at axis 9
Landing 52600 53800 400 1600 2200 0; [void](Flight 53200 1000 1600 1 2200 0 $false)
Landing 52600 53800 69400 70600 2200 0; [void](Flight 53200 1000 69400 -1 2200 0 $false)
[void]$M.CommitChanges(); "stair parts: $NS  time $([math]::Round($sw.Elapsed.TotalSeconds))s"
