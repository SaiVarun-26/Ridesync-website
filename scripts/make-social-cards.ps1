# Generates the 1200x630 social preview cards used by Open Graph and X.
# Run from the project root: powershell -File scripts/make-social-cards.ps1
# Uses the same official mark as the rest of the site; no artwork is recoloured.

Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$public = Join-Path $root "public"
$markPath = Join-Path $public "icon-512.png"
$mark = [System.Drawing.Image]::FromFile($markPath)

$cards = @(
  @{
    Out = "og-image.png"
    Title = @("Ride Together.", "Stay Connected.")
    Body = "Real-time rider tracking for solo rides and riding groups. Open source, Android."
  },
  @{
    Out = "og-features.png"
    Title = @("Motorcycle Group", "Ride Features")
    Body = "Live rider tracking, group navigation, fuel stations, ride replay and more. Free for Android."
  },
  @{
    Out = "og-guide.png"
    Title = @("How to Plan a", "Group Ride")
    Body = "Group size, lead and sweep riders, staggered formation, passing and fuel stops."
  },
  @{
    Out = "og-faq.png"
    Title = @("Frequently Asked", "Questions")
    Body = "What RideSync is, which platforms it supports, how ride data works, and how to contribute."
  },
  @{
    Out = "og-privacy.png"
    Title = @("Privacy Policy")
    Body = "What the website and the app store, who can see your live location, and how to delete your rides."
  },
  @{
    Out = "og-terms.png"
    Title = @("Terms of Service")
    Body = "The terms that apply to the RideSync website and the open-source RideSync application."
  }
)

function Draw-WrappedText {
  param(
    [System.Drawing.Graphics]$Graphics,
    [string]$Text,
    [System.Drawing.Font]$Font,
    [System.Drawing.Brush]$Brush,
    [single]$X,
    [single]$Y,
    [single]$MaxWidth,
    [single]$LineHeight
  )
  $words = $Text.Split(" ")
  $line = ""
  foreach ($word in $words) {
    $candidate = if ($line) { "$line $word" } else { $word }
    if ($Graphics.MeasureString($candidate, $Font).Width -gt $MaxWidth -and $line) {
      $Graphics.DrawString($line, $Font, $Brush, $X, $Y)
      $Y += $LineHeight
      $line = $word
    } else {
      $line = $candidate
    }
  }
  if ($line) { $Graphics.DrawString($line, $Font, $Brush, $X, $Y) }
}

foreach ($card in $cards) {
  $bmp = New-Object System.Drawing.Bitmap 1200, 630, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  $rect = New-Object System.Drawing.Rectangle 0, 0, 1200, 630
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, ([System.Drawing.Color]::FromArgb(255, 9, 6, 18)), ([System.Drawing.Color]::FromArgb(255, 0, 0, 0)), 30
  $g.FillRectangle($bg, $rect)
  $bg.Dispose()

  # Soft purple glow behind the mark.
  $glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $glowPath.AddEllipse(720, -80, 720, 720)
  $glow = New-Object System.Drawing.Drawing2D.PathGradientBrush $glowPath
  $glow.CenterColor = [System.Drawing.Color]::FromArgb(115, 124, 77, 255)
  $glow.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 124, 77, 255))
  $g.FillPath($glow, $glowPath)
  $glow.Dispose()
  $glowPath.Dispose()

  # Faint route lines, matching the site's backdrop.
  $routePen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(26, 255, 255, 255)), 2
  $route = New-Object System.Drawing.Drawing2D.GraphicsPath
  $route.AddBezier(560, 560, 700, 500, 850, 620, 1200, 520)
  $g.DrawPath($routePen, $route)
  $route.Dispose()
  $routePen.Dispose()

  $eyebrowFont = New-Object System.Drawing.Font "Segoe UI", 14, ([System.Drawing.FontStyle]::Bold)
  $eyebrowBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 176, 124, 255))
  $g.DrawString("RIDESYNC", $eyebrowFont, $eyebrowBrush, 88, 104)

  $titleFont = New-Object System.Drawing.Font "Segoe UI", 50, ([System.Drawing.FontStyle]::Bold)
  $titleBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
  $y = 148
  foreach ($line in $card.Title) {
    $g.DrawString($line, $titleFont, $titleBrush, 88, $y)
    $y += 62
  }

  $bodyFont = New-Object System.Drawing.Font "Segoe UI", 20, ([System.Drawing.FontStyle]::Regular)
  $bodyBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 181, 181, 194))
  Draw-WrappedText -Graphics $g -Text $card.Body -Font $bodyFont -Brush $bodyBrush -X 88 -Y 352 -MaxWidth 700 -LineHeight 30

  $dotBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 124, 77, 255))
  $g.FillEllipse($dotBrush, 90, 540, 8, 8)
  $urlFont = New-Object System.Drawing.Font "Segoe UI", 14, ([System.Drawing.FontStyle]::Regular)
  $urlBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 138, 138, 152))
  $g.DrawString("ridesync-live.vercel.app", $urlFont, $urlBrush, 110, 532)

  # Official mark, untouched.
  $g.DrawImage($mark, 838, 175, 290, 290)

  $g.Dispose()
  $outPath = Join-Path $public $card.Out
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host ("{0,-20} {1,4} KB" -f $card.Out, [int]((Get-Item $outPath).Length / 1KB))

  $eyebrowFont.Dispose()
  $eyebrowBrush.Dispose()
  $titleFont.Dispose()
  $titleBrush.Dispose()
  $bodyFont.Dispose()
  $bodyBrush.Dispose()
  $dotBrush.Dispose()
  $urlFont.Dispose()
  $urlBrush.Dispose()
}

$mark.Dispose()
