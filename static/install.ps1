# Archipelag.io Island Installer for Windows
# Usage: irm https://archipelag.io/install.ps1 | iex
#
# Environment variables:
#   ARCHIPELAG_VERSION  - Version to install (default: latest)
#   ISLAND_DIR          - Install directory (default: ~/.island)
#   SKIP_WSL_CHECK      - Set to 1 to skip WSL recommendation

$ErrorActionPreference = "Stop"

$Repo = "archipelag-io/island"
$InstallDir = if ($env:ISLAND_DIR) { $env:ISLAND_DIR } else { "$env:USERPROFILE\.island" }
$BinDir = "$InstallDir\bin"
$BinaryName = "island.exe"

function Write-Info($msg)    { Write-Host "  > " -ForegroundColor Green -NoNewline; Write-Host $msg }
function Write-Warn($msg)    { Write-Host "  ! " -ForegroundColor Yellow -NoNewline; Write-Host $msg }
function Write-Err($msg)     { Write-Host "  x " -ForegroundColor Red -NoNewline; Write-Host $msg; exit 1 }

# Suggest WSL if available (better experience for Docker, systemd, etc.)
function Test-WSL {
    if ($env:SKIP_WSL_CHECK -eq "1") { return }

    try {
        $wslStatus = wsl --status 2>$null
        if ($LASTEXITCODE -eq 0) {
            Write-Host ""
            Write-Warn "WSL is installed on this system."
            Write-Warn "For the best experience (Docker, systemd services, GPU passthrough),"
            Write-Warn "consider running the Island inside WSL instead:"
            Write-Host ""
            Write-Host "    wsl -e sh -c 'curl -fsSL https://archipelag.io/install.sh | sh'" -ForegroundColor Cyan
            Write-Host ""
            Write-Warn "Continuing with native Windows install in 5 seconds... (Ctrl+C to cancel)"
            Start-Sleep -Seconds 5
        }
    } catch {
        # WSL not available, continue with native install
    }
}

function Get-LatestVersion {
    if ($env:ARCHIPELAG_VERSION) {
        return $env:ARCHIPELAG_VERSION
    }

    Write-Info "Checking latest version..."
    try {
        $release = Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/releases/latest" -UseBasicParsing
        $version = $release.tag_name -replace '^v', ''
        if (-not $version) { Write-Err "Could not determine latest version." }
        return $version
    } catch {
        Write-Err "Could not fetch latest version. Set `$env:ARCHIPELAG_VERSION manually."
    }
}

function Install-Binary($version) {
    $asset = "island-$version-windows-x86_64.exe"
    $base = "https://github.com/$Repo/releases/download/v$version"
    $url = "$base/$asset"

    Write-Info "Downloading island v$version for windows-x86_64..."

    New-Item -ItemType Directory -Path $BinDir -Force | Out-Null

    $tmpPath = Join-Path ([System.IO.Path]::GetTempPath()) "$asset.download"
    try {
        Invoke-WebRequest -Uri $url -OutFile $tmpPath -UseBasicParsing
    } catch {
        Write-Err "Download failed. Check that v$version has a Windows release at:`n  $url"
    }

    # Refuse anything that does not match the published checksum.
    try {
        $sums = (Invoke-WebRequest -Uri "$base/checksums-$version.sha256" -UseBasicParsing).Content
    } catch {
        Remove-Item $tmpPath -Force -ErrorAction SilentlyContinue
        Write-Err "No published checksums for v$version. Nothing was installed."
    }
    if ($sums -is [byte[]]) { $sums = [System.Text.Encoding]::UTF8.GetString($sums) }
    $expected = $null
    foreach ($line in ($sums -split "`n")) {
        $parts = $line.Trim() -split '\s+'
        if ($parts.Count -ge 2 -and $parts[1] -eq $asset) { $expected = $parts[0].ToLower() }
    }
    if (-not $expected) {
        Remove-Item $tmpPath -Force -ErrorAction SilentlyContinue
        Write-Err "No published checksum found for $asset. Nothing was installed."
    }
    $actual = (Get-FileHash -Path $tmpPath -Algorithm SHA256).Hash.ToLower()
    if ($actual -ne $expected) {
        Remove-Item $tmpPath -Force -ErrorAction SilentlyContinue
        Write-Err "Checksum mismatch for $asset. Nothing was installed."
    }
    Write-Info "Checksum verified for $asset"

    $outPath = "$BinDir\$BinaryName"
    Move-Item -Path $tmpPath -Destination $outPath -Force
    Write-Info "Installed to $outPath"
}

# Pick a region from the Windows time zone; leave it out when unsure.
function Get-GuessedRegion {
    try { $zone = (Get-TimeZone).Id } catch { return $null }
    switch ($zone) {
        { $_ -in "FLE Standard Time" } { return "eu-north" }
        { $_ -in "GMT Standard Time", "Romance Standard Time" } { return "eu-west" }
        { $_ -in "W. Europe Standard Time", "Central Europe Standard Time", "Central European Standard Time" } { return "eu-central" }
        { $_ -in "Eastern Standard Time" } { return "us-east" }
        { $_ -in "Central Standard Time" } { return "us-central" }
        { $_ -in "Pacific Standard Time" } { return "us-west" }
        { $_ -in "Tokyo Standard Time", "Korea Standard Time" } { return "ap-northeast" }
        { $_ -in "Singapore Standard Time", "AUS Eastern Standard Time" } { return "ap-southeast" }
    }
    return $null
}

function Test-Binary {
    try {
        $null = & "$BinDir\$BinaryName" --version 2>&1
        Write-Info "Binary verified OK"
    } catch {
        Write-Warn "Binary may be blocked by Windows Defender SmartScreen."
        Write-Warn "Right-click the file > Properties > Unblock, or run:"
        Write-Host "    Unblock-File `"$BinDir\$BinaryName`"" -ForegroundColor Cyan
    }
}

function New-Config($version) {
    $configFile = "$InstallDir\config.toml"

    if (Test-Path $configFile) {
        Write-Info "Config already exists at $configFile"
        return
    }

    $hostname = $env:COMPUTERNAME.ToLower()
    $region = Get-GuessedRegion
    if ($region) {
        Write-Info "Region from your time zone: $region (change it in the config if wrong)"
        $regionLine = "region = `"$region`""
    } else {
        Write-Warn "Could not tell your region from the time zone; set it in the config for better placement."
        $regionLine = "# region = `"eu-central`"  # eu-north, eu-west, eu-central, us-east, us-central, us-west, ap-northeast, ap-southeast"
    }

    Write-Info "Creating default config at $configFile"
    @"
# Archipelag.io Island Configuration
# Docs: https://docs.archipelag.io/getting-started/for-hosts/

[host]
name = "$hostname"
$regionLine

[coordinator]
nats_url = "tls://island:f925ab35cc3c46e51af6bb9fb900ed47e16c940e4e196bc4@sail.archipelag.io:4222"
api_url = "https://app.archipelag.io"

[workload]
llm_chat_image = "ghcr.io/archipelag-io/llm-chat:latest"
gpu_devices = []

[workload.resource_limits]
memory_mb = 4096
read_only_rootfs = true
tmpfs_size_mb = 256
network_disabled = true

[cache]
enable_preload = false
max_cached_images = 10

[model_cache]
max_cache_gb = 20

# Downloads starter models that fit this machine (several GB). Set to false to skip.
[preload]
enabled = true

[signing]
enabled = true
require_signature = false

[registry]
enabled = true
require_digest = false
"@ | Set-Content -Path $configFile -Encoding UTF8

    # The config holds a credential: readable by this user only.
    try {
        & icacls $configFile /inheritance:r /grant:r "$($env:USERNAME):(R,W)" | Out-Null
    } catch {
        Write-Warn "Could not restrict access to $configFile."
    }
}

function Set-UserPath {
    $currentPath = [Environment]::GetEnvironmentVariable("Path", "User")
    if ($currentPath -like "*$BinDir*") {
        return
    }

    Write-Info "Adding $BinDir to user PATH"
    [Environment]::SetEnvironmentVariable("Path", "$currentPath;$BinDir", "User")

    # Also update current session
    $env:Path = "$env:Path;$BinDir"
}

function Write-Success($version) {
    Write-Host ""
    Write-Host "  Archipelag.io Island v$version installed!" -ForegroundColor Green
    Write-Host ""
    Write-Host "    Binary:  $BinDir\$BinaryName"
    Write-Host "    Config:  $InstallDir\config.toml"
    Write-Host ""
    Write-Host "  To start the Island:" -ForegroundColor White
    Write-Host ""
    Write-Host "    island --agent --config `"$InstallDir\config.toml`"" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "  Note: open a new PowerShell window if 'island' is not recognized."
    Write-Host ""
    Write-Host "  Then:" -ForegroundColor White
    Write-Host ""
    Write-Host "    1. The Island prints a pairing code (valid for 10 minutes)."
    Write-Host "       Enter it at https://app.archipelag.io/pair"
    Write-Host "    2. The team approves new Islands by hand. Jobs arrive after that."
    Write-Host ""
    Write-Host "  Docs:    https://docs.archipelag.io/getting-started/for-hosts/"
    Write-Host "  Discord: https://discord.gg/vwUGXjXmsq"
    Write-Host ""
}

# Main
Write-Host ""
Write-Host "  Archipelag.io Island Installer" -ForegroundColor White
Write-Host ""

Test-WSL

$version = Get-LatestVersion
Install-Binary $version
Test-Binary
New-Config $version
Set-UserPath
Write-Success $version
