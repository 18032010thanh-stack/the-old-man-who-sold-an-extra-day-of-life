# Giọng đọc

Piper 1.9.0 tổng hợp 8 đoạn từ phần lời trong `inputs/script.txt`. Mixer ráp các đoạn thành 60 giây theo mốc đoạn trong timeline.

Giọng `en_US-hifi_tts_92-medium` dựa trên bản thu của Cori Samuel, reader 92 trong bộ Hi-Fi Multi-Speaker English TTS của NVIDIA, theo giấy phép CC BY 4.0. [Model card của Piper](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/hifi_tts_92/medium/MODEL_CARD) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Chạy từ thư mục gốc bằng PowerShell và Python 3.12. Model và thư viện nằm trong `.tmp`.

```powershell
$voiceDir = '.tmp/piper'
New-Item -ItemType Directory -Force -Path $voiceDir | Out-Null
$url = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/hifi_tts_92/medium'
$model = 'en_US-hifi_tts_92-medium.onnx'
curl.exe --fail --location --output "$voiceDir/$model" "$url/$model"
curl.exe --fail --location --output "$voiceDir/$model.json" "$url/$model.json"
uv pip install --cache-dir "$voiceDir/cache" --target "$voiceDir/deps" --python 3.12 'piper-tts==1.9.0'
$env:PYTHONPATH = (Resolve-Path "$voiceDir/deps").Path
py -3.12 code/audio/voice-piper.py "$voiceDir/$model" code/audio/voice
```
