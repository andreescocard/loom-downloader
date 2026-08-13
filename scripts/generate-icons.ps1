Add-Type -AssemblyName System.Drawing

$iconDirectory = Join-Path $PSScriptRoot '..\icons'
[System.IO.Directory]::CreateDirectory($iconDirectory) | Out-Null

foreach ($size in 16, 48, 128) {
    $bitmap = New-Object System.Drawing.Bitmap($size, $size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

    $background = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(98, 82, 217))
    $graphics.FillEllipse($background, 0, 0, $size - 1, $size - 1)

    $lineWidth = [Math]::Max(2, [Math]::Round($size * 0.09))
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, $lineWidth)
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

    $center = $size / 2
    $graphics.DrawLine($pen, $center, $size * 0.22, $center, $size * 0.63)
    $graphics.DrawLine($pen, $size * 0.32, $size * 0.48, $center, $size * 0.66)
    $graphics.DrawLine($pen, $center, $size * 0.66, $size * 0.68, $size * 0.48)
    $graphics.DrawLine($pen, $size * 0.25, $size * 0.78, $size * 0.75, $size * 0.78)

    $outputPath = Join-Path $iconDirectory "icon$size.png"
    $bitmap.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output "Generated icon$size.png ($size x $size)"

    $pen.Dispose()
    $background.Dispose()
    $graphics.Dispose()
    $bitmap.Dispose()
}
