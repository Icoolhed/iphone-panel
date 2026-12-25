# Listens to what the computer plays and writes 24 levels, from bass to treble, about 30 times a second. Nothing is saved.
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
    int Skip(); int Default(int flow, int role, out IDevice device);
  }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDevice {
    int Activate(ref Guid id, int context, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o);
    int Store(int access, out IntPtr store); int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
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
    static string Id() { IDevice d; Ok(((IEnumerator)new Enumerator()).Default(0, 1, out d)); string id; Ok(d.GetId(out id)); return id; }
    public static void Run() {
      // Ends when the server closes the pipe.
      new Thread(() => { try { while (Console.In.Read() >= 0) { } } catch { } Environment.Exit(0); }) { IsBackground = true }.Start();
      var to = new StreamWriter(Console.OpenStandardOutput()) { AutoFlush = true };
      while (true) { try { Listen(to); } catch (IOException) { return; } catch (Exception e) { Console.Error.WriteLine("sound: " + e.Message); } Thread.Sleep(2000); }
    }
    static void Listen(StreamWriter to) {
      IDevice device; Ok(((IEnumerator)new Enumerator()).Default(0, 1, out device)); string id; Ok(device.GetId(out id));
      Guid c = typeof(IClient).GUID, k = typeof(ICapture).GUID; object o; Ok(device.Activate(ref c, 23, IntPtr.Zero, out o)); var client = (IClient)o;
      IntPtr f; Ok(client.MixFormat(out f));
      int channels = Marshal.ReadInt16(f, 2), rate = Marshal.ReadInt32(f, 4), bits = Marshal.ReadInt16(f, 14);
      if (bits != 32) throw new Exception("unknown sound format");
      Ok(client.Initialize(0, 0x20000, 2000000, 0, f, IntPtr.Zero)); Ok(client.Service(ref k, out o)); var capture = (ICapture)o; Ok(client.Start());
      var ring = new float[N]; int at = 0; var block = new float[0]; double[] re = new double[N], im = new double[N], level = new double[BANDS]; double top = .02; int turn = 0;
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
          if (++turn % 90 == 0 && Id() != id) return; // Other speakers have been chosen.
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
