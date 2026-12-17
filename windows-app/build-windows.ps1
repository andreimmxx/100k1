$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$outputDir = Join-Path $PSScriptRoot 'dist'
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

Push-Location $repoRoot
try {
  node --build-sea windows-app/sea-config.json
  if ($LASTEXITCODE -ne 0) {
    throw "Node.js SEA build failed with exit code $LASTEXITCODE"
  }
} finally {
  Pop-Location
}

Write-Host "Created $outputDir\100k1.exe"

