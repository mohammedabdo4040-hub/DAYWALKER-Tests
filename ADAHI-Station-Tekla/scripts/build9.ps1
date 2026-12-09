. "$PSScriptRoot\peblib.ps1"
# ================= GRATING = ONE PART PER PANEL (environment grating.prt: profile GRATING<w>*30-2, material Grating, prefix gr/GR) + Open-Mesh surface treatment (Grating.srf) =================
$sw = [Diagnostics.Stopwatch]::StartNew()
$GN = 'WALKWAY GRATING','STAIR TREAD GRATING','LANDING GRATING'
# remove earlier bar-type gratings (bars named '... BAR'), keep the plain placeholders to convert
$src=@(); $old=@(); $s=$M.GetModelObjectSelector().GetAllObjectsWithType([Type[]]@([Tekla.Structures.Model.Beam]))
while($s.MoveNext()){ $o=$s.Current; if($o.Name -like '*GRATING*BAR'){ $old += $o } elseif($o.Name -in $GN -and $o.Profile.ProfileString -notlike 'GRATING*'){ $src += $o } }
foreach($o in $old){ [void]$o.Delete() }; [void]$M.CommitChanges()
"old bars removed: $($old.Count)  plain grating parts to convert: $($src.Count)"
$global:NPN=0; $global:NST=0
function GPanel([double]$x1,[double]$x2,[double]$y1,[double]$y2,[double]$zt,[string]$ax,[string]$cls,[string]$name){
  # bearing bars run along $ax; the part axis follows them, the profile width spans across
  if($ax -eq 'Y'){ $a=@((($x1+$x2)/2),$y1,($zt-15)); $b=@((($x1+$x2)/2),$y2,($zt-15)); $w=$x2-$x1 } else { $a=@($x1,(($y1+$y2)/2),($zt-15)); $b=@($x2,(($y1+$y2)/2),($zt-15)); $w=$y2-$y1 }
  $o = New-Object Tekla.Structures.Model.Beam; $o.StartPoint=PA $a; $o.EndPoint=PA $b; $o.Profile.ProfileString="GRATING$([int][math]::Round($w))*30-2"; $o.Material.MaterialString='Grating'
  $o.Name=$name; $o.Class=$cls; $o.PartNumber.Prefix='gr'; $o.AssemblyNumber.Prefix='GR'; $o.Finish='HDG'; $o.Position.Plane='MIDDLE'; $o.Position.Rotation='BACK'; $o.Position.Depth='MIDDLE'
  if(-not $o.Insert()){ Write-Warning "grating fail $name"; return }; $global:NPN++
  # open-mesh surface treatment on the top face
  try { $st = New-Object Tekla.Structures.Model.SurfaceTreatment; $st.Father=$o; $st.Name='SURFACE-GRATING'; $st.Type=[Tekla.Structures.Model.SurfaceTreatment+SurfaceTypeEnum]::STEEL_FINISH; $st.TypeName='TS8 - Open-Mesh'
    $st.Material.MaterialString='Zero_Density'; $st.Thickness=1.0; $st.CutByFatherBooleans=$true
    $st.StartPoint = P $x1 $y1 $zt; $st.EndPoint = P $x2 $y1 $zt
    $c = New-Object Tekla.Structures.Model.Contour; foreach($q in @((P $x1 $y1 $zt),(P $x2 $y1 $zt),(P $x2 $y2 $zt),(P $x1 $y2 $zt))){ $c.AddContourPoint((New-Object Tekla.Structures.Model.ContourPoint($q,$null))) }; $st.Polygon=$c
    if($st.Insert()){ $global:NST++ } } catch { } }
foreach($o in $src){ $bb=$o.GetSolid(); $mn=$bb.MinimumPoint; $mx=$bb.MaximumPoint; $zt=$mx.Z; $cls=$o.Class; $nm=$o.Name
  $wx=$mx.X-$mn.X; $wy=$mx.Y-$mn.Y; [void]$o.Delete()
  if($nm -eq 'WALKWAY GRATING'){ # 3 panels across the walkway, bearing bars along Y (span between the walkway beams), 5 mm joints
    $w3=($wx-10)/3; for($k=0;$k -lt 3;$k++){ $xp=$mn.X+$k*($w3+5); GPanel $xp ($xp+$w3) ($mn.Y+2.5) ($mx.Y-2.5) $zt 'Y' $cls $nm } }
  elseif($nm -eq 'STAIR TREAD GRATING'){ GPanel $mn.X $mx.X $mn.Y $mx.Y $zt 'X' $cls $nm }
  else { $axl = if($wx -le $wy){'X'}else{'Y'}; GPanel $mn.X $mx.X $mn.Y $mx.Y $zt $axl $cls $nm } }
[void]$M.CommitChanges()
"grating panels (one part each): $NPN  surface treatments: $NST  time $([math]::Round($sw.Elapsed.TotalSeconds))s"
