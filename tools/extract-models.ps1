# Достаёт из клиента Evolve RP модели (DFF + TXD) скинов и машин для 3D на сайте выпуска.
# Запуск: правый клик по файлу -> "Выполнить с помощью PowerShell".
# Ничего в игре не меняет: только читает архивы и копирует нужные файлы в папку на рабочем столе.

$ErrorActionPreference = 'Stop'

# Скины фигурантов и машины фракций (ID из игровой вики)
$SkinIds = @(13983, 13943, 13930, 13915, 13931, 13923, 13920)
$CarIds  = @(12529, 12592, 12588, 12645, 12533, 12530, 12638, 12675)
# Стандартные машины GTA SA лежат в models\gta3.img под своими именами
$StdCars = @{ 601 = 'swatvan'; 598 = 'copcarvg'; 427 = 'enforcer'; 433 = 'barracks'; 470 = 'patriot'; 416 = 'ambulan'; 490 = 'fbiranch' }

function Find-Root {
    $guess = @('D:\EvolveRolePlay\packs\LowPC', 'C:\EvolveRolePlay\packs\LowPC', 'E:\EvolveRolePlay\packs\LowPC')
    foreach ($g in $guess) { if (Test-Path (Join-Path $g 'evolve\skin.img')) { return $g } }
    while ($true) {
        $p = Read-Host 'Укажите путь к папке клиента (где лежат папки evolve и models), например D:\EvolveRolePlay\packs\LowPC'
        $p = $p.Trim('"', ' ')
        if (Test-Path (Join-Path $p 'evolve\skin.img')) { return $p }
        Write-Host 'Не нашёл там evolve\skin.img, попробуйте ещё раз.' -ForegroundColor Yellow
    }
}

# Читает .ide: возвращает словарь ID -> @(модель, txd)
function Read-Ide($path) {
    $map = @{}
    if (-not (Test-Path $path)) { return $map }
    foreach ($line in Get-Content -LiteralPath $path) {
        $t = $line.Trim()
        if ($t -eq '' -or $t.StartsWith('#')) { continue }
        $parts = $t.Split(',') | ForEach-Object { $_.Trim() }
        if ($parts.Count -lt 3) { continue }
        $id = 0
        if ([int]::TryParse($parts[0], [ref]$id)) { $map[$id] = @($parts[1], $parts[2]) }
    }
    return $map
}

# Открывает IMG-архив версии 2 и возвращает каталог: имя (нижний регистр) -> @(смещение, длина) в байтах
function Open-Img($path) {
    $fs = [System.IO.File]::Open($path, 'Open', 'Read', 'ReadWrite')
    $br = New-Object System.IO.BinaryReader($fs)
    $magic = [System.Text.Encoding]::ASCII.GetString($br.ReadBytes(4))
    if ($magic -ne 'VER2') { $br.Close(); throw "Архив $path не в стандартном формате (заголовок '$magic')." }
    $count = $br.ReadUInt32()
    $dir = @{}
    for ($i = 0; $i -lt $count; $i++) {
        $offset = $br.ReadUInt32()
        $streaming = $br.ReadUInt16()
        $archived = $br.ReadUInt16()
        $nameBytes = $br.ReadBytes(24)
        $zero = [Array]::IndexOf($nameBytes, [byte]0)
        if ($zero -lt 0) { $zero = 24 }
        $name = [System.Text.Encoding]::ASCII.GetString($nameBytes, 0, $zero).ToLower()
        $sectors = if ($archived -gt 0) { $archived } else { $streaming }
        $dir[$name] = @([int64]$offset * 2048, [int64]$sectors * 2048)
    }
    return @{ Reader = $br; Dir = $dir; Path = $path }
}

function Save-Entry($img, $name, $dest) {
    $key = $name.ToLower()
    if (-not $img.Dir.ContainsKey($key)) { return $false }
    $off, $len = $img.Dir[$key]
    $img.Reader.BaseStream.Seek($off, 'Begin') | Out-Null
    [System.IO.File]::WriteAllBytes($dest, $img.Reader.ReadBytes([int]$len))
    return $true
}

try {
    $root = Find-Root
    $out = Join-Path ([Environment]::GetFolderPath('Desktop')) 'evolve-models'
    New-Item -ItemType Directory -Force -Path (Join-Path $out 'skins'), (Join-Path $out 'cars'), (Join-Path $out 'previews') | Out-Null
    $log = New-Object System.Collections.Generic.List[string]

    $skinIde = Read-Ide (Join-Path $root 'evolve\skin.ide')
    $carIde  = Read-Ide (Join-Path $root 'evolve\vehicle.ide')
    Copy-Item (Join-Path $root 'evolve\skin.ide'), (Join-Path $root 'evolve\vehicle.ide') -Destination $out -ErrorAction SilentlyContinue

    $skinImg = Open-Img (Join-Path $root 'evolve\skin.img')
    foreach ($id in $SkinIds) {
        if (-not $skinIde.ContainsKey($id)) { $log.Add("скин ${id}: нет в skin.ide"); continue }
        $model, $txd = $skinIde[$id]
        $a = Save-Entry $skinImg "$model.dff" (Join-Path $out "skins\${id}_$model.dff")
        $b = Save-Entry $skinImg "$txd.txd" (Join-Path $out "skins\${id}_$txd.txd")
        $log.Add("скин $id ($model): dff=$a txd=$b")
    }
    $skinImg.Reader.Close()

    $carImg = Open-Img (Join-Path $root 'evolve\vehicle.img')
    foreach ($id in $CarIds) {
        if (-not $carIde.ContainsKey($id)) { $log.Add("машина ${id}: нет в vehicle.ide"); continue }
        $model, $txd = $carIde[$id]
        $a = Save-Entry $carImg "$model.dff" (Join-Path $out "cars\${id}_$model.dff")
        $b = Save-Entry $carImg "$txd.txd" (Join-Path $out "cars\${id}_$txd.txd")
        $log.Add("машина $id ($model): dff=$a txd=$b")
    }
    $carImg.Reader.Close()

    $gta3 = Join-Path $root 'models\gta3.img'
    if (Test-Path $gta3) {
        $std = Open-Img $gta3
        foreach ($id in $StdCars.Keys) {
            $m = $StdCars[$id]
            $a = Save-Entry $std "$m.dff" (Join-Path $out "cars\${id}_$m.dff")
            $b = Save-Entry $std "$m.txd" (Join-Path $out "cars\${id}_$m.txd")
            $log.Add("машина $id ($m, стандартная): dff=$a txd=$b")
        }
        $std.Reader.Close()
    }

    foreach ($id in $SkinIds) {
        $png = Join-Path $root "evolve\mmenu\auc\auc_skin$id.png"
        if (Test-Path $png) { Copy-Item $png (Join-Path $out "previews\skin$id.png") }
    }

    $log | Set-Content -Encoding UTF8 (Join-Path $out 'log.txt')
    $zip = "$out.zip"
    if (Test-Path $zip) { Remove-Item $zip }
    Compress-Archive -Path (Join-Path $out '*') -DestinationPath $zip
    $mb = [math]::Round((Get-Item $zip).Length / 1MB, 1)

    Write-Host ''
    $log | ForEach-Object { Write-Host $_ }
    Write-Host ''
    Write-Host "Готово: $zip ($mb МБ)" -ForegroundColor Green
    Write-Host 'Загрузите этот архив в репозиторий (папка raw) или пришлите его в чат.'
}
catch {
    Write-Host ''
    Write-Host "Ошибка: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host 'Скопируйте этот текст и пришлите в чат.'
}
Read-Host 'Нажмите Enter, чтобы закрыть окно'
