Add-Type -AssemblyName System.Drawing
function Remove-Bg($path) {
    if (Test-Path $path) {
        $img = [System.Drawing.Bitmap]::FromFile($path)
        $bgPixel = $img.GetPixel(0,0)
        $img.MakeTransparent($bgPixel)
        $newPath = $path -replace '\.png', '_trans.png'
        $img.Save($newPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $img.Dispose()
        Move-Item -Path $newPath -Destination $path -Force
    }
}
Remove-Bg "assets\img\gold.png"
Remove-Bg "assets\img\silver.png"
Remove-Bg "assets\img\bronze.png"
Remove-Bg "assets\img\rank4.png"
Remove-Bg "assets\img\rank5.png"
