# Starts the panel hidden when you sign in to Windows. Run with -Remove to undo.
# A task starts at once. The Startup folder comes last, after every other program that starts with Windows, which can take minutes.
param([switch]$Remove)
$name = 'iPhone panel'
$link = Join-Path ([Environment]::GetFolderPath('Startup')) 'iphone-panel.lnk'
if ($Remove) {
  if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) { Unregister-ScheduledTask -TaskName $name -Confirm:$false }
  if (Test-Path $link) { Remove-Item $link }
  Write-Host 'Autostart removed.'
  return
}
$node = (Get-Command node -ErrorAction Stop).Source
$run = "$env:SystemRoot\System32\conhost.exe"
$with = "--headless `"$node`" `"$PSScriptRoot\server.mjs`""
$me = "$env:USERDOMAIN\$env:USERNAME"
try {
  $task = @{
    Action = New-ScheduledTaskAction -Execute $run -Argument $with -WorkingDirectory $PSScriptRoot
    Trigger = New-ScheduledTaskTrigger -AtLogOn -User $me
    Principal = New-ScheduledTaskPrincipal -UserId $me -LogonType Interactive -RunLevel Limited
    Settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit 0 -MultipleInstances IgnoreNew -Priority 5
  }
  Register-ScheduledTask -TaskName $name -Description 'iPhone panel server' @task -Force -ErrorAction Stop | Out-Null
  if (Test-Path $link) { Remove-Item $link }
  Write-Host "Autostart added: the task '$name'"
} catch {
  # Some computers only let an administrator add tasks. Then the Startup folder has to do.
  Write-Host "No task: $($_.Exception.Message.Trim())"
  $s = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
  $s.TargetPath = $run; $s.Arguments = $with; $s.WorkingDirectory = $PSScriptRoot
  $s.Description = 'iPhone panel server'
  $s.Save()
  Write-Host "Autostart added: $link"
}
