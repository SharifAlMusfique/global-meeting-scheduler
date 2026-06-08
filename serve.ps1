$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 4173)
$listener.Start()

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$contentTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".js" = "application/javascript; charset=utf-8"
  ".css" = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".png" = "image/png"
  ".jpg" = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".svg" = "image/svg+xml"
}

function Get-ResponseBytes([string]$status, [string]$contentType, [byte[]]$body) {
  $headerText = "HTTP/1.1 $status`r`nContent-Type: $contentType`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headerText)
  return $headerBytes + $body
}

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()

      if (-not $requestLine) {
        continue
      }

      while ($reader.ReadLine()) { }

      $parts = $requestLine.Split(" ")
      $path = if ($parts.Length -ge 2) { $parts[1] } else { "/" }
      $path = $path.Split("?")[0].TrimStart("/")
      if ([string]::IsNullOrWhiteSpace($path)) {
        $path = "index.html"
      }

      $safePath = $path.Replace("/", "\")
      $fullPath = Join-Path $root $safePath

      if ((Test-Path $fullPath) -and -not (Get-Item $fullPath).PSIsContainer) {
        $extension = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $contentType = $contentTypes[$extension]
        if (-not $contentType) {
          $contentType = "application/octet-stream"
        }

        $body = [System.IO.File]::ReadAllBytes($fullPath)
        $response = Get-ResponseBytes "200 OK" $contentType $body
      } else {
        $body = [System.Text.Encoding]::UTF8.GetBytes("Not found")
        $response = Get-ResponseBytes "404 Not Found" "text/plain; charset=utf-8" $body
      }

      $stream.Write($response, 0, $response.Length)
      $stream.Flush()
    } finally {
      if ($reader) { $reader.Dispose() }
      if ($stream) { $stream.Dispose() }
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
