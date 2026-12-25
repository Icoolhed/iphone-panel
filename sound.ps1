# Listens to what the computer plays and writes 24 levels, from bass to treble, about 30 times a second. Nothing is saved.
# Programs like SteelSeries Sonar have a device for each kind of sound. The music comes first: the device Spotify plays on, and otherwise the one that plays.
# A line on stdin chooses another: Aux, Media, Gaming, Chat or default.
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
namespace Panel {
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Enumerator { }
  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IEnumerator {
    int All(int flow, int states, out ICollection all); int Default(int flow, int role, out IDevice device); int Get([MarshalAs(UnmanagedType.LPWStr)] string id, out IDevice device);
  }
  [Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ICollection { int Count(out int n); int Item(int i, out IDevice device); }
  [StructLayout(LayoutKind.Sequential)] struct PropertyKey { public Guid Id; public int Number; }
  [StructLayout(LayoutKind.Sequential)] struct Variant { public short Type, A, B, C; public IntPtr Value, More; }
  [Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IStore { int A(); int B(); [PreserveSig] int GetValue(ref PropertyKey key, out Variant value); }
  [Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ISessions { int A(); int B(); [PreserveSig] int List(out ISessionList list); }
  [Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ISessionList { int Count(out int n); [PreserveSig] int Get(int i, [MarshalAs(UnmanagedType.IUnknown)] out object session); }
  [Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ISession {
    [PreserveSig] int State(out int state); int A(); int B(); int C(); int D(); int E(); int F(); int G(); int H(); int I(); int J(); [PreserveSig] int Process(out int id);
  }
  [Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMeter { [PreserveSig] int Peak(out float peak); }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDevice {
    int Activate(ref Guid id, int context, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o);
    int Store(int access, out IStore store); int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
  }
  [Guid("1CB9AD4C-DBFA-4C32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IClient {
    int Initialize(int mode, int flags, long length, long period, IntPtr format, IntPtr session);
    int BufferSize(out uint n); int Latency(out long n); int Padding(out uint n); int Supported(int mode, IntPtr f, out IntPtr closest);
    int MixFormat(out IntPtr format); int Period(out long a, out long b); int Start(); int Stop(); int Reset(); int SetEvent(IntPtr h);
    int Service(ref Guid id, [MarshalAs(UnmanagedType.IUnknown)] out object o);
  }
  [Guid("C8ADBD64-E71E-48A0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ICapture {
    int GetBuffer(out IntPtr data, out uint frames, out uint flags, out ulong at, out ulong time); int Release(uint frames); int Next(out uint frames);
  }
  public static class Ear {
    const int N = 2048, BANDS = 24;
    static void Ok(int hr) { if (hr < 0) Marshal.ThrowExceptionForHR(hr); }
    public static string Music = "Spotify";
    static volatile string want = "", target = "";
    static readonly ManualResetEvent ready = new ManualResetEvent(false);
    static object Open(IDevice d, Type t) { Guid g = t.GUID; object o; Ok(d.Activate(ref g, 23, IntPtr.Zero, out o)); return o; }
    static string Name(IDevice d) {
      IStore store; Variant v; var key = new PropertyKey { Id = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), Number = 14 };
      if (d.Store(0, out store) != 0) return ""; string name = store.GetValue(ref key, out v) == 0 && v.Type == 31 ? Marshal.PtrToStringUni(v.Value) : ""; if (v.Type == 31) Marshal.FreeCoTaskMem(v.Value); Marshal.ReleaseComObject(store); return name;
    }
    static bool Plays(ISessions sessions) {
      ISessionList list; int n; if (sessions.List(out list) != 0) return false; list.Count(out n); bool found = false;
      for (int i = 0; i < n; i++) {
        object o; int state, id; if (list.Get(i, out o) != 0) continue; var s = (ISession)o;
        if (!found && s.State(out state) == 0 && state == 1 && s.Process(out id) >= 0 && id > 0) try { using (var p = System.Diagnostics.Process.GetProcessById(id)) found = p.ProcessName == Music; } catch (ArgumentException) {}
        Marshal.ReleaseComObject(o);
      }
      Marshal.ReleaseComObject(list); return found;
    }
    // Which device to listen to, looked up once a second beside the listening.
    static void Choose() {
      var all = (IEnumerator)new Enumerator(); string[] ids = new string[0], names = ids; ISessions[] sessions = null; IMeter[] meters = null; DateTime found = DateTime.MinValue, loud = DateTime.MinValue;
      while (true) {
        try {
          if ((DateTime.Now - found).TotalSeconds > 15) {
            ICollection c; int n; Ok(all.All(0, 1, out c)); c.Count(out n); ids = new string[n]; names = new string[n]; sessions = new ISessions[n]; meters = new IMeter[n];
            for (int i = 0; i < n; i++) { IDevice d; Ok(c.Item(i, out d)); Ok(d.GetId(out ids[i])); names[i] = Name(d); try { sessions[i] = (ISessions)Open(d, typeof(ISessions)); meters[i] = (IMeter)Open(d, typeof(IMeter)); } catch (COMException) {} }
            found = DateTime.Now;
          }
          IDevice first; string usual; Ok(all.Default(0, 1, out first)); Ok(first.GetId(out usual));
          Func<string, int> sonar = x => Array.FindIndex(names, name => name.StartsWith("SteelSeries Sonar - " + x));
          Func<int, bool> hears = i => { float p; return i >= 0 && meters[i] != null && meters[i].Peak(out p) == 0 && p > .0005; };
          string now = null; int aux = sonar("Aux"), media = sonar("Media"), was = Array.IndexOf(ids, target);
          if (want == "default") now = usual;
          else if (want != "") now = sonar(want) >= 0 ? ids[sonar(want)] : usual;
          else {
            int music = -1; for (int i = 0; i < ids.Length && music < 0; i++) if (sessions[i] != null && Plays(sessions[i])) music = i;
            if (hears(was)) loud = DateTime.Now;
            if (music >= 0) now = ids[music];
            else if (was >= 0 && (DateTime.Now - loud).TotalSeconds < 4) now = target; // A short silence is not the end.
            else foreach (int i in new[] { aux, media, Array.IndexOf(ids, usual) }) if (now == null && hears(i)) now = ids[i];
            if (now == null) now = was >= 0 ? target : aux >= 0 ? ids[aux] : usual;
          }
          target = now; ready.Set();
        } catch (Exception e) { Console.Error.WriteLine("sound: " + e.Message); found = DateTime.MinValue; }
        Thread.Sleep(800);
      }
    }
    public static void Run() {
      // Ends when the server closes the pipe.
      new Thread(() => { try { string s; while ((s = Console.In.ReadLine()) != null) want = s.Trim(); } catch { } Environment.Exit(0); }) { IsBackground = true }.Start();
      new Thread(Choose) { IsBackground = true }.Start(); ready.WaitOne();
      var to = new StreamWriter(Console.OpenStandardOutput()) { AutoFlush = true };
      while (true) { try { Listen(to); continue; } catch (IOException) { return; } catch (Exception e) { Console.Error.WriteLine("sound: " + e.Message); } Thread.Sleep(2000); }
    }
    static void Listen(StreamWriter to) {
      string id = target; IDevice device; Ok(((IEnumerator)new Enumerator()).Get(id, out device));
      Guid c = typeof(IClient).GUID, k = typeof(ICapture).GUID; object o; Ok(device.Activate(ref c, 23, IntPtr.Zero, out o)); var client = (IClient)o;
      IntPtr f; Ok(client.MixFormat(out f));
      int channels = Marshal.ReadInt16(f, 2), rate = Marshal.ReadInt32(f, 4), bits = Marshal.ReadInt16(f, 14);
      if (bits != 32) throw new Exception("unknown sound format");
      Ok(client.Initialize(0, 0x20000, 2000000, 0, f, IntPtr.Zero)); Ok(client.Service(ref k, out o)); var capture = (ICapture)o; Ok(client.Start());
      var ring = new float[N]; int at = 0; var block = new float[0]; double[] re = new double[N], im = new double[N], level = new double[BANDS]; double top = .02;
      try {
        while (true) {
          Thread.Sleep(33);
          uint next; Ok(capture.Next(out next)); int heard = 0;
          while (next > 0) {
            IntPtr data; uint frames, flags; ulong a, b; Ok(capture.GetBuffer(out data, out frames, out flags, out a, out b));
            int n = (int)frames * channels; if (block.Length < n) block = new float[n];
            if ((flags & 2) == 0) Marshal.Copy(data, block, 0, n); else Array.Clear(block, 0, n);
            for (int i = 0; i < frames; i++) { float s = 0; for (int q = 0; q < channels; q++) s += block[i * channels + q]; ring[at] = s / channels; at = (at + 1) % N; }
            heard += (int)frames; Ok(capture.Release(frames)); Ok(capture.Next(out next));
          }
          // Nothing arrives at all when nothing plays.
          if (heard == 0) Array.Clear(ring, 0, N);
          for (int i = 0; i < N; i++) { re[i] = ring[(at + i) % N] * (.5 - .5 * Math.Cos(2 * Math.PI * i / (N - 1))); im[i] = 0; }
          Fft(re, im);
          double most = 0;
          for (int i = 0; i < BANDS; i++) {
            double low = 40 * Math.Pow(14000 / 40.0, i / (double)BANDS), high = 40 * Math.Pow(14000 / 40.0, (i + 1) / (double)BANDS); int from = Math.Max(1, (int)(low * N / rate)), until = Math.Max(from + 1, (int)Math.Ceiling(high * N / rate));
            double m = 0; for (int j = from; j < until && j < N / 2; j++) m = Math.Max(m, Math.Sqrt(re[j] * re[j] + im[j] * im[j])); level[i] = m / N * 4 * Math.Pow(1.1, i); most = Math.Max(most, level[i]);
          }
          // Quiet music fills the screen too, but slowly.
          top = Math.Max(.004, Math.Max(most, top * .99));
          var line = new StringBuilder(BANDS * 2);
          for (int i = 0; i < BANDS; i++) line.Append(((int)(255 * Math.Pow(Math.Min(1, level[i] / top), .6) * (most < .0005 ? 0 : 1))).ToString("x2"));
          to.WriteLine(line);
          if (target != id) return; // Something else plays now.
        }
      } finally { client.Stop(); Marshal.ReleaseComObject(capture); Marshal.ReleaseComObject(client); Marshal.FreeCoTaskMem(f); }
    }
    static void Fft(double[] re, double[] im) {
      int n = re.Length;
      for (int i = 1, j = 0; i < n; i++) { int bit = n >> 1; for (; (j & bit) != 0; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { double t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (int len = 2; len <= n; len <<= 1) {
        double g = -2 * Math.PI / len;
        for (int i = 0; i < n; i += len) for (int j = 0; j < len / 2; j++) {
          double cr = Math.Cos(g * j), ci = Math.Sin(g * j); int u = i + j, v = u + len / 2; double r = re[v] * cr - im[v] * ci, m = re[v] * ci + im[v] * cr;
          re[v] = re[u] - r; im[v] = im[u] - m; re[u] += r; im[u] += m;
        }
      }
    }
  }
}
'@
[Panel.Ear]::Run()
