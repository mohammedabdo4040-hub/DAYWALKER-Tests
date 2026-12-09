. "$PSScriptRoot\init.ps1"
# ===== SITE GROUND SURFACE (one part) + R.C. TRUCK RAMP along grid 1 (one part) - TR-MP-801 grading + AR-B01-201 elevation 01
# terrain.json: 't' ground triangles, 'r' ramp triangles (Delaunay of proposed contours / grading points / existing spot levels)
$sw = [Diagnostics.Stopwatch]::StartNew()
$s=$M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::CONTOURPLATE); $l=@()
while($s.MoveNext()){ if($s.Current.Class -eq '22' -or $s.Current.Name -eq 'RC TRUCK RAMP'){ $l+=$s.Current } }; foreach($o in $l){ [void]$o.Delete() }; [void]$M.CommitChanges()
$J = Get-Content "$PSScriptRoot\terrain.json" -Raw | ConvertFrom-Json
$OPC=[Tekla.Structures.Model.BooleanPart]::BooleanOperativeClassName
function Tri($t,[string]$cls,[double]$th,[string]$name,[string]$mat,[string]$pre){ $c = New-Object Tekla.Structures.Model.ContourPlate
  foreach($i in $t){ $q=$J.p[$i]; [void]$c.AddContourPoint((New-Object Tekla.Structures.Model.ContourPoint((P $q[0] $q[1] ($q[2]-$th/2)),$null))) }
  $c.Profile.ProfileString="$th"; $c.Material.MaterialString=$mat; $c.Name=$name; $c.Class=$cls; $c.PartNumber.Prefix=$pre; $c.AssemblyNumber.Prefix=$pre; $c.Position.Depth='MIDDLE'
  if($c.Insert()){ $c } else { $null } }
function OnePart($tris,[string]$cls,[double]$th,[string]$name,[string]$mat,[string]$pre){
  $main = Tri $tris[0] $cls $th $name $mat $pre; $na=1; $fg=0
  for($k=1;$k -lt $tris.Count;$k++){ $o = Tri $tris[$k] $OPC $th $name $mat $pre; if(-not $o){ $fg++; continue }
    $bp = New-Object Tekla.Structures.Model.BooleanPart; $bp.Father=$main; [void]$bp.SetOperativePart($o); $bp.Type=[Tekla.Structures.Model.BooleanPart+BooleanTypeEnum]::BOOLEAN_ADD
    if($bp.Insert()){ $na++ } else { $fg++ }; [void]$o.Delete() }
  "{0}: 1 part, {1} triangles, fail={2}" -f $name,$na,$fg }
OnePart $J.t '22' 50 'GROUND SURFACE' 'Misc_Undefined' 'GND'
OnePart $J.r '20' 250 'RC TRUCK RAMP' 'C30/37' 'CO'
[void]$M.CommitChanges(); "time $([math]::Round($sw.Elapsed.TotalSeconds))s"