$ErrorActionPreference='Stop'
$workspace=Split-Path -Parent $PSScriptRoot
$outDir=Join-Path $workspace '.deploy\companion'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$framework=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$speech=Get-ChildItem -LiteralPath (Join-Path $env:WINDIR 'Microsoft.NET\assembly\GAC_MSIL\System.Speech') -Recurse -Filter 'System.Speech.dll' | Select-Object -First 1 -ExpandProperty FullName
& (Join-Path $framework 'csc.exe') /nologo /target:winexe "/out:$(Join-Path $outDir 'AuroraAccess.Companion.exe')" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/reference:$speech" "/reference:$(Join-Path $framework 'WPF\UIAutomationClient.dll')" "/reference:$(Join-Path $framework 'WPF\UIAutomationTypes.dll')" "/reference:$(Join-Path $framework 'WPF\WindowsBase.dll')" (Join-Path $workspace 'apps\windows-companion\Program.cs')
if($LASTEXITCODE -ne 0){throw 'Companion compilation failed.'}
Write-Output (Join-Path $outDir 'AuroraAccess.Companion.exe')

