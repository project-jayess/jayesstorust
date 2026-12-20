param([Parameter(Mandatory)][int]$BrowserPid)
$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;

public static class RendererIntegrity {
    [DllImport("kernel32.dll", SetLastError = true)] private static extern IntPtr OpenProcess(uint access, bool inherit, int id);
    [DllImport("kernel32.dll")] private static extern bool CloseHandle(IntPtr handle);
    [DllImport("advapi32.dll", SetLastError = true)] private static extern bool OpenProcessToken(IntPtr process, uint access, out IntPtr token);
    [DllImport("advapi32.dll", SetLastError = true)] private static extern bool GetTokenInformation(IntPtr token, int type, IntPtr buffer, int size, out int needed);
    [DllImport("advapi32.dll")] private static extern IntPtr GetSidSubAuthorityCount(IntPtr sid);
    [DllImport("advapi32.dll")] private static extern IntPtr GetSidSubAuthority(IntPtr sid, uint position);

    public static int Read(int processId) {
        IntPtr process = OpenProcess(0x1000, false, processId);
        if (process == IntPtr.Zero) throw new Win32Exception();
        try {
            IntPtr token;
            if (!OpenProcessToken(process, 0x0008, out token)) throw new Win32Exception();
            try {
                int size;
                GetTokenInformation(token, 25, IntPtr.Zero, 0, out size);
                if (size <= 0) throw new Win32Exception();
                IntPtr data = Marshal.AllocHGlobal(size);
                try {
                    if (!GetTokenInformation(token, 25, data, size, out size)) throw new Win32Exception();
                    IntPtr sid = Marshal.ReadIntPtr(data);
                    int authority = Marshal.ReadByte(GetSidSubAuthorityCount(sid)) - 1;
                    return Marshal.ReadInt32(GetSidSubAuthority(sid, (uint)authority));
                } finally { Marshal.FreeHGlobal(data); }
            } finally { CloseHandle(token); }
        } finally { CloseHandle(process); }
    }
}
'@

$renderers = @(Get-CimInstance Win32_Process -Filter "ParentProcessId = $BrowserPid" | Where-Object { $_.CommandLine -match '--type=renderer\b' })
if ($renderers.Count -eq 0) { throw 'CEF renderer process was not found' }
foreach ($renderer in $renderers) {
    $integrity = [RendererIntegrity]::Read($renderer.ProcessId)
    if ($integrity -gt 4096) { throw "Unexpected renderer integrity level $integrity" }
    Write-Output "Renderer $($renderer.ProcessId) integrity $integrity"
}
