. "$PSScriptRoot\lib.ps1"
$global:CSTAT = @{ok=0;warn=0;err=0}
function global:Get-Kids($c){ $r=@(); $k=$c.GetChildren(); while($k.MoveNext()){ $r += $k.Current }; return ,$r }
# PEB built-up member. Line = top-of-web (flange 1 sits on the line side). Depth measured along the member.
function global:New-PEB($p1,$p2,$depths,$dists,[double]$t1,[double]$b1,[double]$t2,[double]$b2,[double]$tw,[string]$name,[string]$ap,$wp=$null){
  $c = New-Object Tekla.Structures.Model.Component; $c.Name='PEBMember'; $c.Number=-100000; [void]$c.LoadAttributesFromFile('standard')
  $q1 = PA $p1; $q2 = PA $p2
  if($wp){ $tp = New-Object Tekla.Structures.Model.TransformationPlane((PA $wp.o),(ToVec $wp.x),(ToVec $wp.y)); [void]$WPH.SetCurrentTransformationPlane($tp)
           $mx = $tp.TransformationMatrixToLocal; $q1 = $mx.Transform($q1); $q2 = $mx.Transform($q2) }
  $ci = New-Object Tekla.Structures.Model.ComponentInput; [void]$ci.AddTwoInputPositions($q1,$q2); $c.SetComponentInput($ci)
  $c.SetAttribute('TopFlgQty',1); $c.SetAttribute('WebQty',1); $c.SetAttribute('BotFlgQty',1); $c.SetAttribute('DepthQty',$depths.Count)
  for($i=0;$i -lt $depths.Count;$i++){ $c.SetAttribute("Depth$($i+1)",[double]$depths[$i]); $c.SetAttribute("DepthDistance$($i+1)",[double]$dists[$i]) }
  $c.SetAttribute('TopFlg1Thk',$t1); $c.SetAttribute('TopFlg1Wid',$b1); $c.SetAttribute('BotFlg1Thk',$t2); $c.SetAttribute('BotFlg1Wid',$b2); $c.SetAttribute('Web1Thk',$tw)
  $cb = switch -Wildcard ($name){ 'COLUMN*'{3} 'RAFTER*'{4} 'CRANE*'{5} 'WALKWAY*'{6} default{7} }
  foreach($k in 'TopFlg1','BotFlg1'){ $c.SetAttribute("${k}Material",$MAT); $c.SetAttribute("${k}Name","$name-FLANGE"); $c.SetAttribute("${k}Class","${cb}1"); $c.SetAttribute("${k}Prefix",'f') }
  $c.SetAttribute('Web1Material',$MAT); $c.SetAttribute('Web1Name',"$name-WEB"); $c.SetAttribute('Web1Class',"${cb}2"); $c.SetAttribute('Web1Prefix','w')
  $c.SetAttribute('MainAsmbName',$name); $c.SetAttribute('MainAsmbPrefix',$ap)
  $ok = $c.Insert()
  if($wp){ [void]$WPH.SetCurrentTransformationPlane($GTP) }
  if(-not $ok){ $STAT.fail++; Write-Warning "PEB fail $name"; return $null }
  $STAT.parts++
  $r = @{c=$c}; $fl=@()
  foreach($o in (Get-Kids $c)){ if($o -is [Tekla.Structures.Model.Part]){ if($o.Name -like '*-WEB'){ $r.web=$o } else { $fl += $o } } }
  $r.ft = $fl[0]; $r.fb = $fl[-1]
  return $r }
function global:Count-Status($o){ $s = "$($o.Status)"; if($s -eq 'STATUS_OK'){ $CSTAT.ok++ } elseif($s -like '*WARNING*'){ $CSTAT.warn++ } else { $CSTAT.err++ } }
function global:New-Conn([int]$num,[string]$name,$prim,$secs,$up){
  $c = New-Object Tekla.Structures.Model.Connection; $c.Number=$num; $c.Name=$name; [void]$c.LoadAttributesFromFile('standard')
  if($up){ $c.UpVector = ToVec $up }
  [void]$c.SetPrimaryObject($prim)
  if($secs.Count -eq 1){ [void]$c.SetSecondaryObject($secs[0]) } else { $al=New-Object System.Collections.ArrayList; foreach($s in $secs){ [void]$al.Add($s) }; [void]$c.SetSecondaryObjects($al) }
  if($c.Insert()){ Count-Status $c } else { $CSTAT.err++ }
  return $c }
function global:New-BaseDetail($prim,$pt,$up){
  $d = New-Object Tekla.Structures.Model.Detail; $d.Number=1004; $d.Name='Base plate'; [void]$d.LoadAttributesFromFile('standard')
  [void]$d.SetPrimaryObject($prim); [void]$d.SetReferencePoint((PA $pt)); $d.UpVector = ToVec $up
  if($d.Insert()){ Count-Status $d } else { $CSTAT.err++ }
  return $d }
function global:Wipe-All {
  foreach($en in 'CONNECTION','DETAIL','COMPONENT','SEAM'){ $q=$M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::$en); $l=@(); while($q.MoveNext()){ $l+=$q.Current }; foreach($o in $l){ try{[void]$o.Delete()}catch{} } }
  [void]$M.CommitChanges()
  foreach($ty in 'BEAM','CONTOURPLATE','POLYBEAM'){ $q=$M.GetModelObjectSelector().GetAllObjectsWithType([Tekla.Structures.Model.ModelObject+ModelObjectEnum]::$ty); $l=@(); while($q.MoveNext()){ $l+=$q.Current }; foreach($o in $l){ try{[void]$o.Delete()}catch{} } }
  [void]$M.CommitChanges() }
$global:HH = @{A=160.0;B=310.0;C=150.0;D=210.0;E=150.0;F=210.0;G=150.0;H=210.0;I=150.0;J=310.0;K=160.0}
$global:CL = @('A','B','D','F','H','J','K')
$global:RSP = @(); for($i=0;$i -lt 6;$i++){ $a=$CL[$i]; $b=$CL[$i+1]; $global:RSP += ,@(($Yv[$a]+$HH[$a]+20),($Yv[$b]-$HH[$b]-20)) }
function global:HW([int]$k,[double]$y){ $y0=$RSP[$k][0]; $y1=$RSP[$k][1]
  if($k -eq 0){ return 300 + 300*($y-$y0)/($y1-$y0) }
  if($k -eq 5){ return 600 - 300*($y-$y0)/($y1-$y0) }
  if($y -le $y0+2040){ return 600 - 300*($y-$y0)/2040 } elseif($y -ge $y1-2040){ return 300 + 300*($y-($y1-2040))/2040 } else { return 300 } }
function global:LineZ([int]$k,[double]$y){ $y0=$RSP[$k][0]; $y1=$RSP[$k][1]; $g=((ZR $y1)-(ZR $y0))/($y1-$y0); (ZR $y0)+$g*($y-$y0) }

function global:SpanIdx([double]$y){ for($i=0;$i -lt 6;$i++){ if($y -ge $RSP[$i][0]-30 -and $y -le $RSP[$i][1]+30){ return $i } }; return -1 }
function global:ColTopZ([string]$L){ $y=$Yv[$L]; if($L -in 'C','E','G','I'){ (ZR $y) - 20 - 300*$KV - $SLP*125 - 22 } else { (ZR $y) - 20 - (HD $y)*$KV - 23 } }




