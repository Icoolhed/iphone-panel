# Reads the current track and carries out media commands from stdin. One JSON line per answer.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -Name Keys -Namespace Panel -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, System.UIntPtr extra);'
Add-Type -Namespace Panel -Name Pc -MemberDefinition '[DllImport("user32.dll")] public static extern bool LockWorkStation();'
# Mute state of the default speakers (flow 0) and microphone (flow 1).
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
namespace Panel {
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Enumerator {}
  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IEnumerator { int Skip(); [PreserveSig] int GetDefault(int flow, int role, out IDevice device); }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IDevice { [PreserveSig] int Activate(ref Guid id, int context, IntPtr args, [MarshalAs(UnmanagedType.IUnknown)] out object result); }
  [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IVolume { int A(); int B(); int C(); int D(); int E(); int F();
    [PreserveSig] int GetLevel(out float level); int H(); int I(); int J(); int K();
    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, IntPtr context);
    [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute); }
  public static class Audio {
    static IVolume Volume(int flow, int role) {
      IDevice device; object result; Guid id = typeof(IVolume).GUID;
      Marshal.ThrowExceptionForHR(((IEnumerator)new Enumerator()).GetDefault(flow, role, out device));
      Marshal.ThrowExceptionForHR(device.Activate(ref id, 23, IntPtr.Zero, out result));
      return (IVolume)result;
    }
    public static bool Muted(int flow) { bool m; Marshal.ThrowExceptionForHR(Volume(flow, 1).GetMute(out m)); return m; }
    public static int Level() { float v; Marshal.ThrowExceptionForHR(Volume(0, 1).GetLevel(out v)); return (int)Math.Round(v * 100); }
    // Both the normal and the call microphone, which can be different devices.
    public static void ToggleMic() { bool m = !Muted(1); Volume(1, 1).SetMute(m, IntPtr.Zero); Volume(1, 2).SetMute(m, IntPtr.Zero); }
  }
}
'@
function Send-Key($vk, $flags) { [Panel.Keys]::keybd_event($vk, 0, $flags, [UIntPtr]::Zero) }
# "win+shift+s" to key codes.
function Get-KeyCode($name) {
  $known = @{ win = 0x5B; shift = 0x10; ctrl = 0x11; alt = 0x12; enter = 0x0D; esc = 0x1B; space = 0x20; tab = 0x09; period = 0xBE; delete = 0x2E; home = 0x24; end = 0x23; left = 0x25; up = 0x26; right = 0x27; down = 0x28; printscreen = 0x2C }
  if ($known.ContainsKey($name)) { return $known[$name] }
  if ($name -match '^f(\d+)$') { return 0x6F + [int]$Matches[1] }
  if ($name -match '^[a-z0-9]$') { return [int][char]$name.ToUpper() }
  throw "unknown key: $name"
}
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
$streamType = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asStream = [System.IO.WindowsRuntimeStreamExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsStreamForRead' -and $_.GetParameters().Count -eq 1 } | Select-Object -First 1
$artTrack = ''; $artTries = 0
function Read-Art($thumbnail) {
  if (-not $thumbnail) { return '' }
  $s = $asStream.Invoke($null, @((Wait-Op ($thumbnail.OpenReadAsync()) $streamType)))
  $m = New-Object IO.MemoryStream
  try { $s.CopyTo($m); [Convert]::ToBase64String($m.ToArray()) } finally { $s.Dispose() }
}
$keys = @{ volup = 0xAF; voldown = 0xAE; mute = 0xAD; play = 0xB3; next = 0xB0; prev = 0xB1 }
while ($null -ne ($line = [Console]::In.ReadLine())) {
  $out = @{ title = ''; artist = ''; playing = $false }
  try {
    if ($keys.ContainsKey($line)) {
      $out.command = $true
      [Panel.Keys]::keybd_event($keys[$line], 0, 1, [UIntPtr]::Zero)
      [Panel.Keys]::keybd_event($keys[$line], 0, 3, [UIntPtr]::Zero)
    } elseif ($line -eq 'mic') { $out.command = $true; [Panel.Audio]::ToggleMic()
    } elseif ($line -eq 'lock') { $out.command = $true; [void][Panel.Pc]::LockWorkStation()
    } elseif ($line.StartsWith('open ')) { $out.command = $true; Start-Process $line.Substring(5)
    } elseif ($line.StartsWith('key ')) {
      $out.command = $true
      $codes = @($line.Substring(4).Split('+') | ForEach-Object { Get-KeyCode $_.Trim().ToLower() })
      foreach ($c in $codes) { Send-Key $c 0 }
      [array]::Reverse($codes)
      foreach ($c in $codes) { Send-Key $c 2 }
    } else {
      try { $out.muted = [Panel.Audio]::Muted(0); $out.volume = [Panel.Audio]::Level(); $out.micMuted = [Panel.Audio]::Muted(1) } catch {}
      $s = $mgr.GetCurrentSession()
      if ($s) {
        $p = Wait-Op ($s.TryGetMediaPropertiesAsync()) $propType
        $out.title = [string]$p.Title; $out.artist = [string]$p.Artist
        # The first cover after a track change can still be the old one, so it is read a few times.
        $track = $out.title + '|' + $out.artist
        if ($track -ne $artTrack) { $artTrack = $track; $artTries = 0 }
        if ($artTries -lt 5) { $artTries++; try { $out.art = Read-Art $p.Thumbnail } catch { $out.art = '' } }
        $out.playing = ([string]$s.GetPlaybackInfo().PlaybackStatus) -eq 'Playing'
        # Players report the position now and then, so the time since the last report is added.
        $t = $s.GetTimelineProperties()
        $out.length = [math]::Round(($t.EndTime - $t.StartTime).TotalSeconds)
        $at = ($t.Position - $t.StartTime).TotalSeconds
        if ($out.playing) { $at += ([DateTimeOffset]::Now - $t.LastUpdatedTime).TotalSeconds }
        $out.position = [math]::Round([math]::Max(0, [math]::Min($at, $out.length)))
      }
    }
  } catch { $out.error = $_.Exception.Message }
  [Console]::Out.WriteLine(($out | ConvertTo-Json -Compress))
}
