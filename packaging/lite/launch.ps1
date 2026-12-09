$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
foreach ($cmd in @("$HOME\.linguaflow\env\Scripts\python.exe", '.\.venv\Scripts\python.exe', '.\runtime\python.exe', 'py', 'python')) {
    $candidate = Get-Command $cmd -ErrorAction SilentlyContinue
    if (!$candidate -or $candidate.Source -like '*\Microsoft\WindowsApps\python.exe') { continue }
    $prefix = @()
    if ($cmd -eq 'py') { $prefix = @('-3') }
    & $cmd @prefix -c 'import sys, venv; assert (3,10) <= sys.version_info[:2] <= (3,13)'
    if ($LASTEXITCODE -eq 0) {
        & $cmd @prefix lite.py
        exit $LASTEXITCODE
    }
}
$uv = "$HOME\.linguaflow\tools\uv.exe"
if (Get-Command uv -ErrorAction SilentlyContinue) { $uv = 'uv' }
elseif (!(Test-Path $uv)) {
    $installer = [IO.Path]::GetTempFileName() + '.ps1'
    try {
        Invoke-WebRequest -UseBasicParsing 'https://astral.sh/uv/0.11.28/install.ps1' -OutFile $installer
        $env:UV_UNMANAGED_INSTALL = "$HOME\.linguaflow\tools"
        & $installer
    } finally { Remove-Item $installer -ErrorAction SilentlyContinue }
}
& $uv run --no-project --python 3.12 -- python lite.py
exit $LASTEXITCODE
