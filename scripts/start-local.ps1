#requires -Version 5.1
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot

Push-Location $repoRoot
try {
    docker compose up --build --wait --wait-timeout 120
    if ($LASTEXITCODE -ne 0) { throw 'Docker Compose startup failed' }
} finally {
    Pop-Location
}
