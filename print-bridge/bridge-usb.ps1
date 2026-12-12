# Yau Oi Cafe print bridge (USB version, Windows, no install needed)
# Asks our CloudPRNT server for slips exactly like the printer would,
# then sends each slip straight to the USB printer through Windows.
param([string]$Printer = "", [string]$Ip = "", [string]$Key = "", [int]$PollMs = 2000)
# -Ip 192.168.x.x  = send to the printer over the network (port 9100), no driver needed

$Server = "https://europe-west1-yauoicafequeue.cloudfunctions.net/cloudprnt"
$Mac    = "00:11:62:37:10:DD"
$Type   = "application/vnd.star.starprnt"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

Add-Type -TypeDefinition @"
using System; using System.Runtime.InteropServices;
public static class RawPrint {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
  public class DOCINFO { public string pDocName; public string pOutputFile; public string pDataType; }
  [DllImport("winspool.drv", CharSet=CharSet.Unicode, SetLastError=true)] static extern bool OpenPrinter(string n, out IntPtr h, IntPtr d);
  [DllImport("winspool.drv", SetLastError=true)] static extern bool ClosePrinter(IntPtr h);
  [DllImport("winspool.drv", CharSet=CharSet.Unicode, SetLastError=true)] static extern int StartDocPrinter(IntPtr h, int l, DOCINFO di);
  [DllImport("winspool.drv", SetLastError=true)] static extern bool EndDocPrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError=true)] static extern bool StartPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError=true)] static extern bool EndPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError=true)] static extern bool WritePrinter(IntPtr h, byte[] b, int n, out int w);
  public static void Send(string printer, byte[] data) {
    IntPtr h; if (!OpenPrinter(printer, out h, IntPtr.Zero)) throw new Exception("cannot open printer " + printer);
    try {
      var di = new DOCINFO { pDocName = "Yau Oi slip", pDataType = "RAW" };
      if (StartDocPrinter(h, 1, di) == 0) throw new Exception("StartDoc failed " + Marshal.GetLastWin32Error());
      StartPagePrinter(h); int w; bool ok = WritePrinter(h, data, data.Length, out w); EndPagePrinter(h); EndDocPrinter(h);
      if (!ok || w != data.Length) throw new Exception("write failed " + Marshal.GetLastWin32Error());
    } finally { ClosePrinter(h); }
  }
}
"@

function SendTcp($ip, [byte[]]$data) {
  # The printer refuses new connections while it is still busy with the last slip: wait and retry (up to ~60s).
  for ($i = 1; $i -le 30; $i++) {
    $c = New-Object Net.Sockets.TcpClient
    try {
      $c.SendTimeout = 30000; $c.Connect($ip, 9100)
      $st = $c.GetStream(); $st.Write($data, 0, $data.Length); $st.Flush()
      Start-Sleep -Milliseconds 500; $c.Close(); return
    } catch { $c.Close(); if ($i -eq 30) { throw }; Start-Sleep -Seconds 2 }
  }
}
if ($Printer -match "^\d+\.\d+\.\d+\.\d+$") { $Ip = $Printer; $Printer = "" }
if (-not $Printer -and -not $Ip) {
  $p = Get-Printer | Where-Object { $_.Name -match 'Star|mC-Print|MCP3' } | Select-Object -First 1
  if (-not $p) {
    Write-Host "Cannot find the Star printer in Windows. Printers found:" -ForegroundColor Red
    Get-Printer | ForEach-Object { Write-Host "  - $($_.Name)" }
    Write-Host "Install the Star mC-Print3 driver, or run: start-bridge-usb.bat ""<printer name>"""
    Read-Host "Press Enter to close"; exit 1
  }
  $Printer = $p.Name
}

function U($q) {
  if ($Key) { $q["k"] = $Key }
  $s = ($q.GetEnumerator() | ForEach-Object { [uri]::EscapeDataString($_.Key) + "=" + [uri]::EscapeDataString([string]$_.Value) }) -join "&"
  if ($s) { "$Server`?$s" } else { $Server }
}
function T { (Get-Date).ToString("HH:mm:ss") }

$target = if ($Ip) { "$Ip`:9100 (network)" } else { "'$Printer' (USB)" }
Write-Host "$(T) Yau Oi print bridge running -> printer $target. Keep this window open." -ForegroundColor Green
$lastErr = ""
while ($true) {
  try {
    $body = @{ printerMAC = $Mac; statusCode = "200 OK (usb bridge)"; printingInProgress = $false } | ConvertTo-Json
    $j = Invoke-RestMethod -Uri (U @{}) -Method Post -ContentType "application/json" -Body $body -TimeoutSec 30
    if ($lastErr) { Write-Host "$(T) server reachable again"; $lastErr = "" }
    if ($j.jobReady) {
      $token = $j.jobToken
      $tmp = [IO.Path]::GetTempFileName()
      Invoke-WebRequest -Uri (U @{ mac = $Mac; type = $Type; token = $token }) -OutFile $tmp -UseBasicParsing -TimeoutSec 30
      $bytes = [IO.File]::ReadAllBytes($tmp); Remove-Item $tmp -ErrorAction SilentlyContinue
      $code = "200 OK"
      try { if ($Ip) { SendTcp $Ip $bytes } else { [RawPrint]::Send($Printer, $bytes) }; Write-Host "$(T) printed $token ($($bytes.Length) bytes)" }
      catch { $code = "520 Printer unreachable"; Write-Host "$(T) PRINT FAILED $token : $($_.Exception.Message)" -ForegroundColor Red }
      Invoke-WebRequest -Uri (U @{ mac = $Mac; token = $token; code = $code }) -Method Delete -UseBasicParsing -TimeoutSec 30 | Out-Null
      continue
    }
  } catch {
    $m = $_.Exception.Message
    if ($m -ne $lastErr) { Write-Host "$(T) server error: $m" -ForegroundColor Yellow; $lastErr = $m }
  }
  Start-Sleep -Milliseconds $PollMs
}
