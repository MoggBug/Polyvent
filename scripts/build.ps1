#requires -Version 5.1
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot

Push-Location (Join-Path $repoRoot 'frontend')
try {
    $npm = if ($env:OS -eq 'Windows_NT') { 'npm.cmd' } else { 'npm' }
    & $npm ci
    if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
    & $npm run build
    if ($LASTEXITCODE -ne 0) { throw 'npm run build failed' }
} finally {
    Pop-Location
}

Push-Location (Join-Path $repoRoot 'backend')
try {
    $maven = if ($env:OS -eq 'Windows_NT') { '.\mvnw.cmd' } else { './mvnw' }
    & $maven -B -ntp clean package
    if ($LASTEXITCODE -ne 0) { throw 'Maven build failed' }
} finally {
    Pop-Location
}
