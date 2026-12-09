param([Parameter(Mandatory)][string] $Executable)

$ErrorActionPreference = 'Stop'
Add-Type @'
using System;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class JayessSceneInputProbe {
    private delegate bool EnumWindow(IntPtr window, IntPtr context);
    [StructLayout(LayoutKind.Sequential)] private struct Point { public int X, Y; }
    [StructLayout(LayoutKind.Sequential)] private struct Rect { public int Left, Top, Right, Bottom; }

    [DllImport("user32.dll")] private static extern bool EnumWindows(EnumWindow callback, IntPtr context);
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out int process);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(IntPtr window, StringBuilder title, int size);
    [DllImport("user32.dll")] private static extern bool GetClientRect(IntPtr window, out Rect rect);
    [DllImport("user32.dll")] private static extern bool ClientToScreen(IntPtr window, ref Point point);
    [DllImport("user32.dll", SetLastError = true)] private static extern bool PostMessage(IntPtr window, uint message, UIntPtr wparam, IntPtr lparam);
    [DllImport("user32.dll")] private static extern uint MapVirtualKey(uint code, uint mode);

    public static IntPtr FindWindow(int process) {
        IntPtr found = IntPtr.Zero;
        EnumWindows(delegate(IntPtr window, IntPtr context) {
            int owner;
            GetWindowThreadProcessId(window, out owner);
            if (owner != process) return true;
            var title = new StringBuilder(64);
            GetWindowText(window, title, title.Capacity);
            if (title.ToString() != "Jayess text input") return true;
            found = window;
            return false;
        }, IntPtr.Zero);
        return found;
    }

    public static void Exercise(IntPtr window) {
        Rect client;
        if (!GetClientRect(window, out client)) throw new Exception("Cannot measure the probe window.");
        var point = new Point { X = client.Right * 31 / 450, Y = client.Bottom * 90 / 220 };
        uint location = Pack(point);
        Send(window, 0x0200, 0, location);
        Send(window, 0x0201, 1, location);
        Send(window, 0x0202, 0, location);
        Key(window, 0x41, 0);
        Key(window, 0x28, 0x01000000);
        if (!ClientToScreen(window, ref point)) throw new Exception("Cannot locate the probe window.");
        Send(window, 0x020A, 0xFF880000, Pack(point));
    }

    private static uint Pack(Point point) {
        return ((uint)point.Y & 0xffff) << 16 | ((uint)point.X & 0xffff);
    }

    private static void Key(IntPtr window, uint code, uint flags) {
        uint scan = MapVirtualKey(code, 0);
        uint param = flags | scan << 16 | 1;
        Send(window, 0x0100, code, param);
        Thread.Sleep(100);
        Send(window, 0x0101, code, param | 0xC0000000);
    }

    private static void Send(IntPtr window, uint message, uint wparam, uint lparam) {
        if (!PostMessage(window, message, new UIntPtr(wparam), new IntPtr((int)lparam))) {
            throw new System.ComponentModel.Win32Exception();
        }
    }
}
'@

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$scratch = Join-Path $root 'temp'
New-Item -ItemType Directory -Path $scratch -Force | Out-Null
$stdout = Join-Path $scratch 'scene-host-stdout.log'
$stderr = Join-Path $scratch 'scene-host-stderr.log'
$options = @{
    FilePath = (Resolve-Path -LiteralPath $Executable).Path
    ArgumentList = '--host-smoke'
    WindowStyle = 'Hidden'
    RedirectStandardOutput = $stdout
    RedirectStandardError = $stderr
    PassThru = $true
}
$probe = Start-Process @options
try {
    $handle = [IntPtr]::Zero
    for ($attempt = 0; $attempt -lt 80 -and $handle -eq [IntPtr]::Zero -and !$probe.HasExited; $attempt++) {
        $handle = [JayessSceneInputProbe]::FindWindow($probe.Id)
        if ($handle -eq [IntPtr]::Zero) { Start-Sleep -Milliseconds 50 }
    }
    if ($handle -eq [IntPtr]::Zero) { throw 'The probe window did not open.' }
    [JayessSceneInputProbe]::Exercise($handle)
    if (!$probe.WaitForExit(12000) -or $probe.ExitCode -ne 42) {
        Get-Content -LiteralPath $stdout, $stderr
        throw 'The probe did not observe native text, caret movement, scrolling, and presentation.'
    }
    Get-Content -LiteralPath $stdout
} finally {
    if (!$probe.HasExited) { $probe.Kill() }
    $probe.Dispose()
}
