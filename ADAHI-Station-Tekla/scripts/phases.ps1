. "$PSScriptRoot\init.ps1"
# ===== construction / erection phases (Phase Manager) + stage filters =====
$PH = @{
 1='FOUNDATIONS - RAFT, DOWNSTANDS, FILLETS, PADS'; 2='RC WALLS, COLUMNS, CORBELS, SLABS'; 3='BUNKER STAINLESS LINING 316L'
 4='STEEL COLUMNS + BASE PLATES'; 5='RAFTERS + END PLATES'; 6='ROOF STRUTS + BRACING'; 7='CRANE GIRDERS'
 8='PURLINS + SAG RODS'; 9='WALL GIRTS'; 10='WALKWAY + GRATING + ROOMS'; 11='STAIRS'; 12='ROOF SANDWICH PANELS'
 13='WALL SANDWICH PANELS + BLOCK'; 14='DOORS + GATES'; 15='STORAGE BLDG - FOOTINGS, GROUND BEAMS, SOG'; 16='STORAGE BLDG - RC COLUMNS, ROOF BEAMS + SLAB'; 17='STORAGE BLDG - BLOCK WALLS, OPENINGS, LADDER' }
$FND = 'BUNKER RAFT','RAFT DOWNSTAND','FLOOR FILLET','PAD FOOTING','PEDESTAL'
function PhaseOf($p){ $c="$($p.Class)"
  switch -Regex ($c){ '^20$' { if($p.Name -in $FND){1}else{2}; break } '^90$'{3;break} '^3[123]$'{4;break} '^4[123]$'{5;break} '^(2|5)$'{6;break} '^5[123]$'{7;break}
    '^(11|14)$'{8;break} '^12$'{9;break} '^(6[1-4]|7[123])$'{10;break} '^89$'{11;break} '^80$'{12;break} '^(81|82)$'{13;break} '^(87|88)$'{14;break} '^21$' { if($p.Name -match 'FOOTING|NECK|GROUND BEAM|ON GRADE|STEP'){15}else{16}; break } '^(24|25|26)$'{17;break} '^22$'{1;break} default{ $null } } }
# create / rename phases
$have=@{}; foreach($p in $M.GetPhases()){ $have[$p.PhaseNumber]=$p }
foreach($k in 1..17){ if($have.ContainsKey($k)){ $p=$have[$k]; $p.PhaseName=$PH[$k]; [void]$p.Modify() } else { $p=New-Object Tekla.Structures.Model.Phase($k,$PH[$k],'erection sequence',0); [void]$p.Insert() } }
$PO=@{}; foreach($p in $M.GetPhases()){ $PO[$p.PhaseNumber]=$p }
$n=@{}; $byId=@{}
$s=$M.GetModelObjectSelector().GetAllObjectsWithType([Type[]]@([Tekla.Structures.Model.Beam],[Tekla.Structures.Model.ContourPlate],[Tekla.Structures.Model.PolyBeam]))
while($s.MoveNext()){ $o=$s.Current; $k=PhaseOf $o; if($k){ [void]$o.SetPhase($PO[$k]); $byId[$o.Identifier.ID]=$k; $n[$k]=1+$n[$k] } }
foreach($t in [Tekla.Structures.Model.BoltArray],[Tekla.Structures.Model.Weld]){ $s=$M.GetModelObjectSelector().GetAllObjectsWithType([Type[]]@($t))
  while($s.MoveNext()){ $o=$s.Current; $ref = if($o -is [Tekla.Structures.Model.BoltGroup]){ $o.PartToBeBolted } else { $o.SecondaryObject }
    if($ref -and $byId.ContainsKey($ref.Identifier.ID)){ [void]$o.SetPhase($PO[$byId[$ref.Identifier.ID]]) } } }
[void]$M.CommitChanges(); $n.GetEnumerator() | sort Name | % { "phase $($_.Name): $($_.Value) parts" }
# filters: 'P01..P14 UP TO ...' (cumulative, erection sequence) and 'Q01..Q14 ONLY ...'
$A='D:\New model 4\attributes'
function Grp([string]$file,[string]$op,[string]$lbl,[int]$v){
  $b = "TITLE_OBJECT_GROUP `r`n{`r`n    Version= 1.05 `r`n    Count= 1 `r`n    SECTION_OBJECT_GROUP `r`n    {`r`n        0 `r`n        0 `r`n        co_object `r`n        proPHASE `r`n        albl_Phase `r`n        $op `r`n        $lbl `r`n        $v `r`n        0 `r`n        Empty `r`n        }`r`n    }`r`n"
  [IO.File]::WriteAllText($file,$b,(New-Object Text.UTF8Encoding($false))) }
foreach($k in 1..17){ $nm = ($PH[$k] -replace '[\\/:*?"<>|]','-')
  Grp ("$A\P{0:D2} UP TO - {1}.VObjGrp" -f $k,$nm) '<=' 'albl_LessOrEqual' $k
  Grp ("$A\Q{0:D2} ONLY - {1}.VObjGrp" -f $k,$nm) '==' 'albl_Equals' $k }
"stage filters written: $($PH.Count * 2)"
