# Reads the current track and carries out media commands from stdin. One JSON line per answer.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -Name Keys -Namespace Panel -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, System.UIntPtr extra);'
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-Op($op, [type]$type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  if (-not $task.Wait(3000)) { throw 'timeout' }
  $task.Result
}
$mgrType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$propType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
$mgr = Wait-Op ($mgrType::RequestAsync()) $mgrType
$keys = @{ volup = 0xAF; voldown = 0xAE; mute = 0xAD; play = 0xB3; next = 0xB0; prev = 0xB1 }
while ($null -ne ($line = [Console]::In.ReadLine())) {
  $out = @{ title = ''; artist = ''; playing = $false }
  try {
    if ($keys.ContainsKey($line)) {
      $out.command = $true
      [Panel.Keys]::keybd_event($keys[$line], 0, 1, [UIntPtr]::Zero)
      [Panel.Keys]::keybd_event($keys[$line], 0, 3, [UIntPtr]::Zero)
    } else {
      $s = $mgr.GetCurrentSession()
      if ($s) {
        $p = Wait-Op ($s.TryGetMediaPropertiesAsync()) $propType
        $out.title = [string]$p.Title; $out.artist = [string]$p.Artist
        $out.playing = ([string]$s.GetPlaybackInfo().PlaybackStatus) -eq 'Playing'
      }
    }
  } catch { $out.error = $_.Exception.Message }
  [Console]::Out.WriteLine(($out | ConvertTo-Json -Compress))
}
