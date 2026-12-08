$repoRoot = Split-Path -Parent $PSScriptRoot
foreach ($f in @('index.html','discord.html','admin.html')) {
  $p = Join-Path $repoRoot $f
  Write-Host ("=== " + $f + " ===")
  Get-Content -Path $p -TotalCount 40
}