# Starts the panel hidden when you sign in to Windows. Run with -Remove to undo.
param([switch]$Remove)
$link = Join-Path ([Environment]::GetFolderPath('Startup')) 'iphone-panel.lnk'
if ($Remove) {
  if (Test-Path $link) { Remove-Item $link }
  Write-Host 'Autostart removed.'
  return
}
$node = (Get-Command node -ErrorAction Stop).Source
$s = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
$s.TargetPath = "$env:SystemRoot\System32\conhost.exe"
$s.Arguments = "--headless `"$node`" `"$PSScriptRoot\server.mjs`""
$s.WorkingDirectory = $PSScriptRoot
$s.Description = 'iPhone panel server'
$s.Save()
Write-Host "Autostart added: $link"
