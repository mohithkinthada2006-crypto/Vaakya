# datasets/run_stage_a_acquisition.ps1
# Stage A Dataset Acquisition: Google FLEURS Telugu and Hindi

param (
    [string]$Split = 'train',
    [int]$MaxSamples = 5
)

$ErrorActionPreference = 'Stop'

Write-Host '========================================================================' -ForegroundColor Cyan
Write-Host '  VAAKYA ASR - STAGE A DATASET ACQUISITION (GOOGLE FLEURS)' -ForegroundColor Cyan
Write-Host "  Target Split: $Split | Target Sample Limit: $MaxSamples" -ForegroundColor Cyan
Write-Host '========================================================================' -ForegroundColor Cyan

$PythonExe = '.\venv-py313-backup\Scripts\python.exe'

# Verify Python executable exists
if (-not (Test-Path $PythonExe)) {
    Write-Host "Error: Python executable not found at $PythonExe" -ForegroundColor Red
    exit 1
}
Write-Host "Using verified Python: $PythonExe" -ForegroundColor Green

# Native C: drive disk space check - FAIL CLOSED
Write-Host ''
Write-Host 'Checking C: drive free space and safety reserve...' -ForegroundColor Yellow

$freeBytes = $null
$driveC = Get-PSDrive -Name C -ErrorAction SilentlyContinue
if ($driveC -and $driveC.Free) {
    $freeBytes = $driveC.Free
} else {
    # Fallback inspection via CIM logical disk query
    $cimDisk = Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DeviceID='C:'" -ErrorAction SilentlyContinue
    if ($cimDisk -and $cimDisk.FreeSpace) {
        $freeBytes = $cimDisk.FreeSpace
    }
}

# Fail closed if C: drive metrics could not be retrieved
if ($null -eq $freeBytes) {
    Write-Host 'Error: Unable to verify C: drive space. Disk space check failed closed.' -ForegroundColor Red
    exit 1
}

$freeGB = [math]::Round($freeBytes / 1GB, 2)

# Conservative peak storage model from dataset storage audit (13.3 GB total peak):
# - 4.5 GB: Raw compressed archives / Hugging Face download cache
# - 5.8 GB: Decoded and resampled 16 kHz 16-bit Mono WAV audio files
# - 3.0 GB: Temporary decompression and PyTorch memory buffers
$CompressedDownloadsGB   = 4.5
$DecodedWavAudioGB       = 5.8
$TempProcessingBufferGB  = 3.0
$EstimatedRequiredGB     = [math]::Round($CompressedDownloadsGB + $DecodedWavAudioGB + $TempProcessingBufferGB, 1)

# Mandatory post-acquisition safety reserve
$MinReserveGB       = 10.0
$RequiredTotalGB    = [math]::Round($MinReserveGB + $EstimatedRequiredGB, 1)
$projectedFreeGB    = [math]::Round($freeGB - $EstimatedRequiredGB, 2)

Write-Host "Available free space on C: drive: $freeGB GB" -ForegroundColor Green
Write-Host "Peak storage budget breakdown ($EstimatedRequiredGB GB total):" -ForegroundColor Cyan
Write-Host "  - Raw compressed downloads / cache: $CompressedDownloadsGB GB" -ForegroundColor Cyan
Write-Host "  - Decoded 16 kHz 16-bit Mono WAVs:  $DecodedWavAudioGB GB" -ForegroundColor Cyan
Write-Host "  - Temp extraction / buffer cache:   $TempProcessingBufferGB GB" -ForegroundColor Cyan
Write-Host "Mandatory post-acquisition reserve:   $MinReserveGB GB" -ForegroundColor Cyan
Write-Host "Minimum free space required to start: $RequiredTotalGB GB" -ForegroundColor Cyan
Write-Host "Projected free space after peak work: $projectedFreeGB GB" -ForegroundColor Green

# Enforce mandatory reserve AFTER accounting for peak download and temp processing buffer
if ($projectedFreeGB -lt $MinReserveGB) {
    Write-Host "Error: Projected free space ($projectedFreeGB GB) falls below the mandatory $MinReserveGB GB reserve." -ForegroundColor Red
    Write-Host 'Aborting Stage A acquisition.' -ForegroundColor Red
    exit 1
}

# Step 1: Preflight Dependency Check
Write-Host ''
Write-Host 'Step 1: Running Python dependency preflight check...' -ForegroundColor Yellow
& $PythonExe datasets/download_and_prepare.py --preflight
if ($LASTEXITCODE -ne 0) {
    Write-Host ''
    Write-Host '========================================================================' -ForegroundColor Red
    Write-Host '  STAGE A PREFLIGHT FAILED: MISSING REQUIRED PYTHON PACKAGES' -ForegroundColor Red
    Write-Host '========================================================================' -ForegroundColor Red
    Write-Host 'One or more required packages are missing from the virtual environment.' -ForegroundColor Red
    Write-Host 'Telugu and Hindi acquisitions were NOT started.' -ForegroundColor Red
    Write-Host 'Install the required packages before proceeding:' -ForegroundColor Yellow
    Write-Host '  .\venv-py313-backup\Scripts\pip.exe install datasets soundfile' -ForegroundColor Cyan
    Write-Host '========================================================================' -ForegroundColor Red
    exit $LASTEXITCODE
}

# Step 2: Run Python disk guard check
Write-Host ''
Write-Host 'Step 2: Running Python disk guard check...' -ForegroundColor Yellow
& $PythonExe datasets/download_and_prepare.py --check-disk
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Python disk check failed with exit code $LASTEXITCODE" -ForegroundColor Red
    exit $LASTEXITCODE
}

# Step 3: Download and process Google FLEURS Telugu (te_in)
Write-Host ''
Write-Host "Step 3: Ingesting Google FLEURS Telugu (te_in) - Split: $Split (Max: $MaxSamples)..." -ForegroundColor Yellow
& $PythonExe datasets/download_and_prepare.py --language telugu --dataset fleurs --split $Split --max-samples $MaxSamples
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Telugu acquisition failed with exit code $LASTEXITCODE" -ForegroundColor Red
    exit $LASTEXITCODE
}

# Step 4: Download and process Google FLEURS Hindi (hi_in)
Write-Host ''
Write-Host "Step 4: Ingesting Google FLEURS Hindi (hi_in) - Split: $Split (Max: $MaxSamples)..." -ForegroundColor Yellow
& $PythonExe datasets/download_and_prepare.py --language hindi --dataset fleurs --split $Split --max-samples $MaxSamples
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Hindi acquisition failed with exit code $LASTEXITCODE" -ForegroundColor Red
    exit $LASTEXITCODE
}

# Step 5: Verify that genuine output manifests and physical audio files exist
Write-Host ''
Write-Host 'Step 5: Verifying acquired partition manifests and physical audio files...' -ForegroundColor Yellow
$activeSplitKey = if ($Split -eq 'validation') { 'val' } else { $Split }
$teManifest = "datasets/telugu/metadata/${activeSplitKey}_fleurs.jsonl"
$hiManifest = "datasets/hindi/metadata/${activeSplitKey}_fleurs.jsonl"
$teAudioDir = "datasets/telugu/processed/fleurs/$activeSplitKey"
$hiAudioDir = "datasets/hindi/processed/fleurs/$activeSplitKey"

$teManifestValid = (Test-Path $teManifest) -and ((Get-Item $teManifest).Length -gt 0)
$hiManifestValid = (Test-Path $hiManifest) -and ((Get-Item $hiManifest).Length -gt 0)

$teAudioCount = 0
if (Test-Path $teAudioDir) {
    $teAudioCount = (Get-ChildItem -Path $teAudioDir -Filter *.wav -File -ErrorAction SilentlyContinue | Measure-Object).Count
}

$hiAudioCount = 0
if (Test-Path $hiAudioDir) {
    $hiAudioCount = (Get-ChildItem -Path $hiAudioDir -Filter *.wav -File -ErrorAction SilentlyContinue | Measure-Object).Count
}

if (-not $teManifestValid -or -not $hiManifestValid -or ($teAudioCount -eq 0) -or ($hiAudioCount -eq 0)) {
    Write-Host 'Error: Physical dataset verification failed.' -ForegroundColor Red
    Write-Host "  Telugu Manifest ($teManifest): $(if ($teManifestValid) { 'FOUND' } else { 'MISSING/EMPTY' })" -ForegroundColor Red
    Write-Host "  Telugu Physical WAV Files: $teAudioCount" -ForegroundColor Red
    Write-Host "  Hindi Manifest ($hiManifest):  $(if ($hiManifestValid) { 'FOUND' } else { 'MISSING/EMPTY' })" -ForegroundColor Red
    Write-Host "  Hindi Physical WAV Files:  $hiAudioCount" -ForegroundColor Red
    Write-Host 'Acquisition validation failed.' -ForegroundColor Red
    exit 1
}

Write-Host "  [PASS] Telugu manifest verified ($teManifest) and $teAudioCount physical WAVs confirmed" -ForegroundColor Green
Write-Host "  [PASS] Hindi manifest verified  ($hiManifest) and $hiAudioCount physical WAVs confirmed" -ForegroundColor Green

Write-Host ''
Write-Host '========================================================================' -ForegroundColor Green
Write-Host '  STAGE A ACQUISITION COMPLETED SUCCESSFULLY' -ForegroundColor Green
Write-Host '========================================================================' -ForegroundColor Green
exit 0
