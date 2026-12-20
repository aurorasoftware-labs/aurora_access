$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
$target = Join-Path $workspace 'public\downloads'
New-Item -ItemType Directory -Path $target -Force | Out-Null
Compress-Archive -Path (Join-Path $workspace 'apps\browser-extension\*') -DestinationPath (Join-Path $target 'aurora-browser-extension.zip') -Force
Write-Output 'Browser extension packaged from repository sources.'
