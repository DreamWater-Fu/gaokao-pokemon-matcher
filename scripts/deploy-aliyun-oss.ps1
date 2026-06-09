param(
  [Parameter(Mandatory = $true)]
  [string]$Bucket,

  [Parameter(Mandatory = $true)]
  [string]$Endpoint,

  [string]$Region = "",

  [string]$Prefix = "",

  [switch]$DeleteRemote
)

$ErrorActionPreference = "Stop"

$localOssutil = Join-Path (Get-Location) ".tools/ossutil-2.2.1-windows-amd64/ossutil.exe"
$ossutilCommand = Get-Command ossutil -ErrorAction SilentlyContinue

if (Test-Path $localOssutil) {
  $ossutilPath = $localOssutil
} elseif ($ossutilCommand) {
  $ossutilPath = $ossutilCommand.Source
} else {
  throw "ossutil is not installed or not available in PATH. Install ossutil 2.0 and run 'ossutil config' first."
}

npm run build

$localPath = "dist/"
$remotePath = "oss://$Bucket/"

if ($Prefix.Trim()) {
  $cleanPrefix = $Prefix.Trim().Trim("/")
  $remotePath = "oss://$Bucket/$cleanPrefix/"
}

$args = @("sync", $localPath, $remotePath, "--endpoint", $Endpoint, "--force")

if ($Region.Trim()) {
  $args += @("--region", $Region.Trim())
}

if ($DeleteRemote) {
  $args += "--delete"
}

& $ossutilPath @args

if ($LASTEXITCODE -ne 0) {
  throw "ossutil sync failed with exit code $LASTEXITCODE."
}

Write-Host "Aliyun OSS mirror uploaded to $remotePath"
