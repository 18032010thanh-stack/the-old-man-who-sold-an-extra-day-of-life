param([string]$Output = (Join-Path $PSScriptRoot 'voice'))
$ErrorActionPreference = 'Stop'
$source = Join-Path $PSScriptRoot '../../inputs/script.txt'
$lines = [IO.File]::ReadAllText($source) -split '\r?\n', 2
$paragraphs = ($lines[1].Trim() -split '(?:\r?\n)[ \t]*(?:\r?\n)+')
[IO.Directory]::CreateDirectory($Output) | Out-Null
$voice = New-Object -ComObject SAPI.SpVoice
$selected = $voice.GetVoices('Language=409')
if ($selected.Count -gt 0) { $voice.Voice = $selected.Item(0) }
$voice.Rate = 2
for ($i = 0; $i -lt $paragraphs.Count; $i++) {
    $path = Join-Path $Output ('{0:00}.wav' -f $i)
    $stream = New-Object -ComObject SAPI.SpFileStream
    $format = New-Object -ComObject SAPI.SpAudioFormat
    $format.Type = 22
    $stream.Format = $format
    try {
        $stream.Open($path, 3, $false)
        $voice.AudioOutputStream = $stream
        $voice.Speak($paragraphs[$i], 16) | Out-Null
    } finally {
        $stream.Close()
    }
}
$voice.Voice.GetDescription()
