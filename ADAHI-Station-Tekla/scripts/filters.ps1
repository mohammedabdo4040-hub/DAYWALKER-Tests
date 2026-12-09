$A = 'D:\New model 4\attributes'
function Row([string]$cat,[string]$prop,[string]$lbl,[string]$op,[string]$val,[string]$conn){
  $opl = switch($op){ '==' {'albl_Equals'} '!=' {'albl_DoesNotEqual'} '*CONTAINS*' {'albl_Contains'} }
  @"
    SECTION_OBJECT_GROUP
    {
        0
        1
        $cat
        $prop
        $lbl
        $op
        $opl
        $val
        0
        $conn
        }
"@ }
function Write-Grp([string]$file,$rows){
  $body = "TITLE_OBJECT_GROUP `r`n{`r`n    Version= 1.05 `r`n    Count= $($rows.Count) `r`n" + ($rows -join "`r`n") + "`r`n    }`r`n"
  $body = (($body -split "`r?`n") | % { $x=$_.TrimEnd(); if($x.Trim() -in '{','}','' -or $x.Trim() -eq '}'){ $x } else { "$x " } }) -join "`r`n"
  [IO.File]::WriteAllText($file, $body, (New-Object Text.UTF8Encoding($false))) }
function ClassRows([string[]]$cls,[string]$op){ $r=@(); $c = if($op -eq '!='){'&&'}else{'||'}
  for($i=0;$i -lt $cls.Count;$i++){ $r += Row 'co_part' 'proCLASS' 'albl_Class' $op $cls[$i] $(if($i -eq $cls.Count-1){'Empty'}else{$c}) }; return ,$r }
$G = [ordered]@{
  CLADDING=@('80','81'); BLOCK=@('82','24'); CONCRETE=@('20','21'); COLUMNS=@('31','32','33'); RAFTERS=@('41','42','43')
  CRANE=@('51','52','53'); WALKWAY=@('61','62','63','64'); ROOMS=@('71','72','73'); PURLINS=@('11','14'); GIRTS=@('12'); BRACING=@('5','2'); DOORS=@('87','88','25'); STAIRS=@('89','26'); TANKS=@('90'); STORAGE=@('21','24','25','26'); GROUND=@('22') }
# view filters: "hide X" = class != ...
$V = [ordered]@{
  '01 HIDE CLADDING'            = $G.CLADDING
  '02 HIDE CLADDING + BLOCK'    = $G.CLADDING + $G.BLOCK
  '03 HIDE CONCRETE'            = $G.CONCRETE
  '04 STEEL ONLY'               = $G.CLADDING + $G.BLOCK + $G.CONCRETE + $G.DOORS + $G.TANKS
  '05 HIDE RAFTERS'             = $G.RAFTERS
  '06 HIDE PURLINS + SAG RODS'  = $G.PURLINS
  '07 HIDE GIRTS'               = $G.GIRTS
  '08 HIDE BRACING + STRUTS'    = $G.BRACING
  '09 HIDE COLUMNS'             = $G.COLUMNS
  '10 HIDE CRANE GIRDERS'       = $G.CRANE
  '11 HIDE WALKWAY + ROOMS'     = $G.WALKWAY + $G.ROOMS
  '12 STEEL - NO SECONDARY'     = $G.CLADDING + $G.BLOCK + $G.CONCRETE + $G.PURLINS + $G.GIRTS + $G.DOORS + $G.STAIRS + $G.TANKS
  '13 HIDE DOORS'               = $G.DOORS
  '14 HIDE STAIRS'              = $G.STAIRS
  '15 HIDE TANKS'               = $G.TANKS
  '16 HIDE STORAGE BUILDING'    = $G.STORAGE
  '17 HIDE GROUND'               = $G.GROUND }
Get-ChildItem $A -Filter *.VObjGrp | ? { $_.Name -match '^\d\d (HIDE|ONLY|STEEL)' -or $_.Name -match '^\d - ' } | Remove-Item
foreach($k in $V.Keys){ Write-Grp "$A\V$k.VObjGrp" (ClassRows $V[$k] '!=') }
# "show only" filters (bolts kept)
$S = [ordered]@{ '20 ONLY MAIN FRAMES' = $G.COLUMNS + $G.RAFTERS; '21 ONLY CRANE GIRDERS' = $G.CRANE; '22 ONLY CONCRETE' = $G.CONCRETE; '23 ONLY CLADDING' = $G.CLADDING + $G.BLOCK + $G.DOORS; '24 ONLY STAIRS' = $G.STAIRS; '25 ONLY TANKS' = $G.TANKS; '26 ONLY STORAGE BUILDING' = $G.STORAGE; '27 ONLY GROUND' = $G.GROUND }
foreach($k in $S.Keys){ $r = ClassRows $S[$k] '=='; $r[-1] = $r[-1].Replace('Empty','||'); $r += Row 'co_object' 'proOBJECT_TYPE' 'albl_ObjectType' '==' 'albl_BoltGroup' 'Empty'; Write-Grp "$A\V$k.VObjGrp" $r }

# ===== PRESENTATION SEQUENCE 1..9 : start with the whole project, peel off ground -> concrete -> storage -> cladding -> doors, then step down through the steel
$H1 = @('-999')
$H2 = $G.CLADDING
$H3 = $H2 + $G.BLOCK + $G.DOORS
$H4 = $H3 + $G.GROUND
$H5 = $H4 + $G.STORAGE
$H6 = $H5 + $G.CONCRETE + $G.TANKS
$H7 = $H6 + $G.PURLINS + $G.GIRTS
$H8 = $H7 + $G.WALKWAY + $G.ROOMS + $G.STAIRS
$H9 = $H8 + $G.BRACING + $G.CRANE
$PRES = [ordered]@{
  '1 - ALL PROJECT'                                      = $H1
  '2 - HIDE WALL + ROOF CLADDING'                        = $H2
  '3 - HIDE BLOCK WALLS + DOORS'                         = $H3
  '4 - STEEL ON CONCRETE (HIDE GROUND)'                  = $H4
  '5 - STEEL ON CONCRETE - TREATMENT PLANT ONLY'         = $H5
  '6 - ALL STEEL (HIDE CONCRETE)'                        = $H6
  '7 - STEEL WITHOUT PURLINS + GIRTS'                    = $H7
  '8 - MAIN STEEL - FRAMES + BRACING + CRANE'            = $H8
  '9 - MAIN FRAMES ONLY - COLUMNS + RAFTERS'             = $H9 }
foreach($k in $PRES.Keys){ Write-Grp "$A\$k.VObjGrp" (ClassRows ($PRES[$k] | Select-Object -Unique) '!=') }
# representation filters (.PObjGrp) used by the colour file
Write-Grp "$A\zz_WEB.PObjGrp" @(Row 'co_part' 'proNAME' 'albl_Name' '*CONTAINS*' '-WEB' 'Empty')
Write-Grp "$A\zz_FLANGE.PObjGrp" @(Row 'co_part' 'proNAME' 'albl_Name' '*CONTAINS*' '-FLANGE' 'Empty')
foreach($k in 'CLADDING','BLOCK','CONCRETE','DOORS','TANKS','STAIRS','GROUND'){ Write-Grp "$A\zz_$k.PObjGrp" (ClassRows $G[$k] '==') }
# colour file: web orange, flanges green, concrete grey 50 %, cladding light blue 70 % transparent, block brick, rest by class
function RepRow([string]$f,[int]$col,[int]$tr,$rgb){ $s = "    SECTION_UTILITY_LIMITS `r`n    {`r`n        0.5 `r`n        0.9 `r`n        1 `r`n        1.2 `r`n        }`r`n    SECTION_OBJECT_REP `r`n    {`r`n        $f `r`n        $col `r`n        $tr `r`n        }`r`n    SECTION_OBJECT_REP_BY_ATTRIBUTE `r`n    {`r`n        (SETTINGNOTDEFINED) `r`n        }`r`n    SECTION_OBJECT_REP_RGB_VALUE `r`n    {`r`n        $($rgb[0]) `r`n        $($rgb[1]) `r`n        $($rgb[2]) `r`n        }`r`n"; $s }
$rows = @( (RepRow 'zz_WEB' 16711780 10 @(255,170,0)), (RepRow 'zz_FLANGE' 16711780 10 @(60,140,60)), (RepRow 'zz_CONCRETE' 16711780 5 @(170,170,170)),
           (RepRow 'zz_CLADDING' 16711780 3 @(150,200,235)), (RepRow 'zz_BLOCK' 16711780 5 @(190,120,90)), (RepRow 'zz_DOORS' 16711780 5 @(120,120,200)), (RepRow 'zz_TANKS' 16711780 5 @(200,200,210)), (RepRow 'zz_STAIRS' 16711780 10 @(230,200,40)), (RepRow 'zz_GROUND' 16711780 5 @(196,170,120)), (RepRow 'All' -2 10 @(-1,-1,-1)) )
$hdr = "REPRESENTATIONS `r`n{`r`n    Version= 1.04 `r`n    Count= $($rows.Count) `r`n"
[IO.File]::WriteAllText("$A\PRESENTATION WEB-FLANGE.rep", $hdr + ($rows -join '') + "    }`r`n", (New-Object Text.UTF8Encoding($false)))
Get-ChildItem $A -Include *.VObjGrp,*.PObjGrp,*.rep -Recurse | Select-Object -ExpandProperty Name


