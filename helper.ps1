# Reads the current track and carries out media commands from stdin. One JSON line per answer.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -Name Keys -Namespace Panel -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, System.UIntPtr extra);'
Add-Type -Namespace Panel -Name Pc -MemberDefinition '[DllImport("user32.dll")] public static extern bool LockWorkStation(); [DllImport("user32.dll")] public static extern bool AllowSetForegroundWindow(int process);
[StructLayout(LayoutKind.Sequential)] struct Last { public uint size; public uint time; } [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref Last l);
// Seconds since the mouse or the keyboard was last used.
public static int Idle() { Last l = new Last(); l.size = 8; GetLastInputInfo(ref l); return (int)(unchecked((uint)System.Environment.TickCount - l.time) / 1000); }'
# Brings the window that a button opened to the front. Windows otherwise leaves it behind the others.
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
namespace Panel {
  public static class Front {
    delegate bool Each(IntPtr w, IntPtr x);
    [DllImport("user32.dll")] static extern bool EnumWindows(Each f, IntPtr x);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr w);
    [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr w);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr w);
    [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr w);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr w, IntPtr p);
    [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool on);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr w, int what, out int value, int size);
    [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
    static HashSet<IntPtr> before; static DateTime until;
    static HashSet<IntPtr> Now() { var all = new HashSet<IntPtr>(); EnumWindows((w, x) => { if (IsWindowVisible(w) && GetWindowTextLength(w) > 0) all.Add(w); return true; }, IntPtr.Zero); return all; }
    public static void Remember() { before = Now(); until = DateTime.Now.AddSeconds(8); }
    // Called a few times after a button has opened something.
    public static bool Raise() {
      if (before == null) return false;
      if (DateTime.Now > until) { before = null; return false; }
      var front = GetForegroundWindow();
      foreach (var w in Now()) {
        int hidden = 0; DwmGetWindowAttribute(w, 14, out hidden, 4); // Store apps make a hidden window first.
        if (hidden != 0 || before.Contains(w)) continue;
        uint a = GetCurrentThreadId(), b = GetWindowThreadProcessId(front, IntPtr.Zero);
        if (front != w) { AttachThreadInput(a, b, true); try { BringWindowToTop(w); SetForegroundWindow(w); } finally { AttachThreadInput(a, b, false); } }
        if (GetForegroundWindow() == w) { before = null; return true; }
      }
      return false;
    }
  }
}
'@
# Mute state of the default speakers (flow 0) and microphone (flow 1).
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
namespace Panel {
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Enumerator {}
  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IEnumerator { [PreserveSig] int EnumAudioEndpoints(int flow, int states, out ICollection all); [PreserveSig] int GetDefault(int flow, int role, out IDevice device); }
  [Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface ICollection { [PreserveSig] int GetCount(out int count); [PreserveSig] int Item(int i, out IDevice device); }
  [StructLayout(LayoutKind.Sequential)] struct PropertyKey { public Guid Id; public int Number; }
  [StructLayout(LayoutKind.Sequential)] struct Variant { public short Type, A, B, C; public IntPtr Value, Rest; }
  [Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IStore { int A(); int B(); [PreserveSig] int GetValue(ref PropertyKey key, out Variant value); }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IDevice { [PreserveSig] int Activate(ref Guid id, int context, IntPtr args, [MarshalAs(UnmanagedType.IUnknown)] out object result);
    [PreserveSig] int OpenPropertyStore(int access, out IStore store); [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id); }
  [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IVolume { int A(); int B(); int C(); int D(); [PreserveSig] int SetLevel(float level, IntPtr context); int F();
    [PreserveSig] int GetLevel(out float level); int H(); int I(); int J(); int K();
    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, IntPtr context);
    [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute); }
  public static class Audio {
    static IVolume Volume(IDevice device) { object result; Guid id = typeof(IVolume).GUID; Marshal.ThrowExceptionForHR(device.Activate(ref id, 23, IntPtr.Zero, out result)); return (IVolume)result; }
    [DllImport("ole32.dll")] static extern int PropVariantClear(ref Variant value);
    static string Name(IDevice device) {
      IStore store; Variant v; var key = new PropertyKey { Id = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), Number = 14 };
      if (device.OpenPropertyStore(0, out store) != 0 || store.GetValue(ref key, out v) != 0) return "";
      string name = v.Type == 31 ? Marshal.PtrToStringUni(v.Value) : ""; PropVariantClear(ref v); return name;
    }
    // Programs like SteelSeries Sonar send each kind of sound to a device of its own, so muting the default one leaves the rest playing.
    // Everything that plays is muted. The devices that carry a microphone's sound to other programs are left alone.
    static System.Collections.Generic.Dictionary<string, IVolume> Speakers() {
      var found = new System.Collections.Generic.Dictionary<string, IVolume>(); ICollection all; int n;
      Marshal.ThrowExceptionForHR(((IEnumerator)new Enumerator()).EnumAudioEndpoints(0, 1, out all)); all.GetCount(out n);
      for (int i = 0; i < n; i++) try {
        IDevice d; string id; if (all.Item(i, out d) != 0 || d.GetId(out id) != 0) continue;
        if (Name(d).IndexOf("microphone", StringComparison.OrdinalIgnoreCase) < 0) found[id] = Volume(d);
      } catch (COMException) {}
      return found;
    }
    static bool Is(IVolume v) { bool m; return v.GetMute(out m) == 0 && m; }
    static System.Collections.Generic.List<string> held = new System.Collections.Generic.List<string>();
    static void Release(System.Collections.Generic.Dictionary<string, IVolume> all) {
      // After a restart it is not known which ones were muted here, so all of them get their sound back.
      foreach (var s in all) if (held.Count == 0 || held.Contains(s.Key)) s.Value.SetMute(false, IntPtr.Zero);
      held.Clear(); Volume(0, 1).SetMute(false, IntPtr.Zero);
    }
    public static bool AllMuted() {
      if (!Muted(0)) { if (held.Count > 0) Release(Speakers()); return false; } // The sound was turned on again from the keyboard.
      if (held.Count > 0) return true;
      foreach (var s in Speakers().Values) if (!Is(s)) return false;
      return true;
    }
    public static void ToggleAll() {
      bool muted = AllMuted(); var all = Speakers();
      if (muted) { Release(all); return; }
      Volume(0, 1).SetMute(true, IntPtr.Zero);
      IDevice main; string id = ""; if (((IEnumerator)new Enumerator()).GetDefault(0, 1, out main) == 0) main.GetId(out id);
      foreach (var s in all) if (s.Key == id || !Is(s.Value)) { held.Add(s.Key); s.Value.SetMute(true, IntPtr.Zero); }
    }
    static IVolume Volume(int flow, int role) {
      IDevice device; object result; Guid id = typeof(IVolume).GUID;
      Marshal.ThrowExceptionForHR(((IEnumerator)new Enumerator()).GetDefault(flow, role, out device));
      Marshal.ThrowExceptionForHR(device.Activate(ref id, 23, IntPtr.Zero, out result));
      return (IVolume)result;
    }
    public static bool Muted(int flow) { bool m; Marshal.ThrowExceptionForHR(Volume(flow, 1).GetMute(out m)); return m; }
    public static int Level() { float v; Marshal.ThrowExceptionForHR(Volume(0, 1).GetLevel(out v)); return (int)Math.Round(v * 100); }
    public static void SetLevel(int percent) { Marshal.ThrowExceptionForHR(Volume(0, 1).SetLevel(Math.Max(0, Math.Min(100, percent)) / 100f, IntPtr.Zero)); }
    // Both the normal and the call microphone, which can be different devices.
    public static void ToggleMic() { bool m = !Muted(1); Volume(1, 1).SetMute(m, IntPtr.Zero); Volume(1, 2).SetMute(m, IntPtr.Zero); }
  }
}
'@
# Real pixels, also when Windows makes everything larger.
Add-Type -Namespace Panel -Name Screen -ReferencedAssemblies System.Drawing -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); [DllImport("user32.dll")] static extern bool GetCursorPos(out System.Drawing.Point p); public static System.Drawing.Point Mouse() { System.Drawing.Point p; GetCursorPos(out p); return p; }'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
[void][Panel.Screen]::SetProcessDPIAware()
function Get-Picture($x, $y, $w, $h) { $b = New-Object Drawing.Bitmap $w, $h; $g = [Drawing.Graphics]::FromImage($b); try { $g.CopyFromScreen($x, $y, 0, 0, $b.Size) } finally { $g.Dispose() }; $b }
function Get-Text($base64) { [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($base64)) }
function Send-Key($vk, $flags) { [Panel.Keys]::keybd_event($vk, 0, $flags, [UIntPtr]::Zero) }
# "win+shift+s" to key codes.
function Get-KeyCode($name) {
  $known = @{ win = 0x5B; shift = 0x10; ctrl = 0x11; alt = 0x12; enter = 0x0D; esc = 0x1B; space = 0x20; tab = 0x09; period = 0xBE; plus = 0xBB; delete = 0x2E; home = 0x24; end = 0x23; left = 0x25; up = 0x26; right = 0x27; down = 0x28; printscreen = 0x2C }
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
$artTrack = ''; $artTries = 0; $net = $null
function Read-Art($thumbnail) {
  if (-not $thumbnail) { return '' }
  $s = $asStream.Invoke($null, @((Wait-Op ($thumbnail.OpenReadAsync()) $streamType)))
  $m = New-Object IO.MemoryStream
  try { $s.CopyTo($m); [Convert]::ToBase64String($m.ToArray()) } finally { $s.Dispose() }
}
$keys = @{ volup = 0xAF; voldown = 0xAE; play = 0xB3; next = 0xB0; prev = 0xB1 }
# Which player to show and steer: '' is a music program, 'browser' is the others, and 'last' the one that plays, or else the one that stopped last.
$player = ''; $began = @{}; $heard = @{}; $on = @{}
$music = 'spotify|tidal|apple.?music|itunes|zunemusic|deezer|foobar|musicbee|winamp|aimp|amazon.?music|qobuz'
function Test-Playing($s) { ([string]$s.GetPlaybackInfo().PlaybackStatus) -eq 'Playing' }
function Get-Player {
  $all = @($mgr.GetSessions())
  foreach ($s in $all) { $id = $s.SourceAppUserModelId; $now = Test-Playing $s; if ($now -and -not $on[$id]) { $began[$id] = [DateTime]::Now }; if ($now) { $heard[$id] = [DateTime]::Now }; $on[$id] = $now }
  if ($player -eq 'browser') { $all = @($all | Where-Object { $_.SourceAppUserModelId -notmatch $music }) }
  elseif ($player -ne 'last') { $all = @($all | Where-Object { $_.SourceAppUserModelId -match $music }) }
  elseif (-not $began.Count) { return $mgr.GetCurrentSession() }
  # Several can play at once: then it is the one that started last.
  $all | Sort-Object { [int][bool]$on[$_.SourceAppUserModelId] }, { $id = $_.SourceAppUserModelId; $when = if ($on[$id]) { $began[$id] } else { $heard[$id] }; if ($when) { $when } else { [DateTime]::MinValue } } -Descending | Select-Object -First 1
}
while ($null -ne ($line = [Console]::In.ReadLine())) {
  $out = @{ title = ''; artist = ''; playing = $false }
  try {
    if ($line -match '^(play|next|prev)(?: (.+))?$') {
      # The buttons steer the player that is shown, not the one Windows would choose.
      $out.command = $true; $do = $Matches[1]; $id = $Matches[2]
      $s = $mgr.GetSessions() | Where-Object { $_.SourceAppUserModelId -eq $id } | Select-Object -First 1
      if (-not $s) { $s = Get-Player }
      if ($s) { [void](Wait-Op $(switch ($do) { play { $s.TryTogglePlayPauseAsync() } next { $s.TrySkipNextAsync() } prev { $s.TrySkipPreviousAsync() } }) ([bool])) }
      elseif ($do -eq 'play' -and $player -ne 'browser') { Start-Process 'spotify:'; $out.starting = $true }
    } elseif ($line -match '^ask (\d+) (\w+) ?(\S*)$') {
      $out.command = $true; $out.id = [int]$Matches[1]; $with = $Matches[3]; $out.said = ''
      switch ($Matches[2]) {
        text { $t = Get-Text $with; if ($t) { [Windows.Forms.Clipboard]::SetDataObject($t, $true, 10, 60) } }
        read { $out.said = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes([Windows.Forms.Clipboard]::GetText())) }
        image { $b = [Drawing.Image]::FromFile((Get-Text $with)); try { [Windows.Forms.Clipboard]::SetDataObject($b, $true, 10, 60) } finally { $b.Dispose() } }
        screen { $s = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = Get-Picture $s.X $s.Y $s.Width $s.Height; try { [Windows.Forms.Clipboard]::SetDataObject($b, $true, 10, 60) } finally { $b.Dispose() } }
        color { $p = [Panel.Screen]::Mouse(); $b = Get-Picture $p.X $p.Y 1 1; try { $c = $b.GetPixel(0, 0) } finally { $b.Dispose() }; $out.said = '#{0:X2}{1:X2}{2:X2}' -f $c.R, $c.G, $c.B; [Windows.Forms.Clipboard]::SetDataObject($out.said, $true, 10, 60) }
      }
    } elseif ($line -eq 'begin') { $out.command = $true; $s = Get-Player
      if ($s -and -not (Test-Playing $s)) { [void](Wait-Op ($s.TryPlayAsync()) ([bool])) }
    } elseif ($line -match '^player ?(\w*)$') { $out.command = $true; $player = $Matches[1]
    } elseif ($keys.ContainsKey($line)) {
      $out.command = $true
      [Panel.Keys]::keybd_event($keys[$line], 0, 1, [UIntPtr]::Zero)
      [Panel.Keys]::keybd_event($keys[$line], 0, 3, [UIntPtr]::Zero)
    } elseif ($line -eq 'mute') { $out.command = $true; [Panel.Audio]::ToggleAll()
    } elseif ($line -eq 'mic') { $out.command = $true; [Panel.Audio]::ToggleMic()
    } elseif ($line -eq 'lock') { $out.command = $true; [void][Panel.Pc]::LockWorkStation()
    } elseif ($line.StartsWith('level ')) { $out.command = $true; [Panel.Audio]::SetLevel([int]$line.Substring(6))
    } elseif ($line.StartsWith('open ')) { $out.command = $true
      # Windows only lets a program that has just had a key pressed come to the front. 0xE8 is a key that means nothing.
      Send-Key 0xE8 0; Send-Key 0xE8 2; [void][Panel.Pc]::AllowSetForegroundWindow(-1)
      $what = $line.Substring(5); [Panel.Front]::Remember()
      if ($what.StartsWith('shell:')) { Start-Process explorer.exe $what } else { Start-Process $what }
    } elseif ($line.StartsWith('key ')) {
      $out.command = $true
      $codes = @($line.Substring(4).Split('+') | ForEach-Object { Get-KeyCode $_.Trim().ToLower() })
      foreach ($c in $codes) { Send-Key $c 0 }
      [array]::Reverse($codes)
      foreach ($c in $codes) { Send-Key $c 2 }
    } elseif ($line -eq 'front') { $out.command = $true; [void][Panel.Front]::Raise()
    } else {
      $out.idle = [Panel.Pc]::Idle()
      # The game Steam says is running, or 0.
      try { $out.game = [string][Microsoft.Win32.Registry]::GetValue('HKEY_CURRENT_USER\Software\Valve\Steam', 'RunningAppID', 0) } catch {}
      try { $out.muted = [Panel.Audio]::AllMuted(); $out.volume = [Panel.Audio]::Level(); $out.micMuted = [Panel.Audio]::Muted(1) } catch {}
      # What has come and gone since the computer started, on the connection that leads out.
      try {
        if (-not $net -or $net.OperationalStatus -ne 'Up') { $net = [Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() | Where-Object { $_.OperationalStatus -eq 'Up' -and ($_.GetIPProperties().GatewayAddresses | Where-Object { $_.Address.ToString() -ne '0.0.0.0' }) } | Select-Object -First 1 }
        if ($net) { $n = $net.GetIPv4Statistics(); $out.bytesIn = $n.BytesReceived; $out.bytesOut = $n.BytesSent; $out.gateway = [string]($net.GetIPProperties().GatewayAddresses | Where-Object { $_.Address.AddressFamily -eq 'InterNetwork' } | Select-Object -First 1).Address }
      } catch { $net = $null }
      $s = Get-Player
      if ($s) {
        $p = Wait-Op ($s.TryGetMediaPropertiesAsync()) $propType
        $out.source = $s.SourceAppUserModelId; $out.title = [string]$p.Title; $out.artist = [string]$p.Artist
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
