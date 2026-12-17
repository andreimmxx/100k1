$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot

Push-Location $repoRoot
try {
  npm ci
  if ($LASTEXITCODE -ne 0) {
    throw "npm ci failed with exit code $LASTEXITCODE"
  }

  npm run dist:win
  if ($LASTEXITCODE -ne 0) {
    throw "Windows app build failed with exit code $LASTEXITCODE"
  }
} finally {
  Pop-Location
}

Write-Host "Created $PSScriptRoot\dist\100k1.exe"

