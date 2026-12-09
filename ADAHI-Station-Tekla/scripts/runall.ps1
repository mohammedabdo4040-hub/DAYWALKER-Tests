$rd=$PSScriptRoot
foreach($f in 'build2','build3','build4','build5','build6','build7','build8','build9','build10','build11','filters','phases'){ "=== $f"; try { . "$rd\$f.ps1" } catch { "ERROR in ${f}: $_ $($_.InvocationInfo.PositionMessage)" ; break } }
