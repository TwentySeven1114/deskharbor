param([string]$SdkZip = "")
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$version = "1.0.3537.50"
$hash = "5EA526BBD728ADDA0DA4D31219267E96460494A427E4894C4E09D9F320F4B9AA"
$build = Join-Path $root "artifacts"
$dist = Join-Path $build "DeskHarbor"
$sdk = Join-Path $build "sdk-$version"
New-Item -ItemType Directory -Path $dist -Force | Out-Null
if (-not $SdkZip) { $SdkZip = Join-Path $build "sdk-$version.zip" }
if (-not (Test-Path -LiteralPath $SdkZip)) {
  Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $SdkZip
}
if ((Get-FileHash -LiteralPath $SdkZip -Algorithm SHA256).Hash -ne $hash) { throw "WebView2 SDK checksum mismatch" }
Expand-Archive -LiteralPath $SdkZip -DestinationPath $sdk -Force
$lib = Join-Path $sdk "lib/net462"
$core = Join-Path $lib "Microsoft.Web.WebView2.Core.dll"
$forms = Join-Path $lib "Microsoft.Web.WebView2.WinForms.dll"
Copy-Item -LiteralPath $core,$forms,(Join-Path $sdk "runtimes/win-x64/native/WebView2Loader.dll") -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $sdk "LICENSE.txt") -Destination "$dist/WebView2-LICENSE.txt" -Force
Copy-Item -LiteralPath (Join-Path $sdk "NOTICE.txt") -Destination "$dist/WebView2-NOTICE.txt" -Force
Copy-Item -LiteralPath "LICENSE","artifacts/gifenc-LICENSE.txt","windows/READ-ME.txt" -Destination $dist -Force
$csc = Join-Path $env:WINDIR "Microsoft.NET/Framework64/v4.0.30319/csc.exe"
& $csc /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ /win32icon:artifacts\icon.ico /resource:docs\index.html,harbor.html /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.Web.Extensions.dll "/reference:$core" "/reference:$forms" "/out:$dist\DeskHarbor.exe" windows\DeskHarbor.cs
if ($LASTEXITCODE -ne 0) { throw "Build failed" }
Compress-Archive -LiteralPath $dist -DestinationPath "$build/DeskHarbor-Windows-x64.zip" -Force
Get-FileHash "$build/DeskHarbor-Windows-x64.zip"
