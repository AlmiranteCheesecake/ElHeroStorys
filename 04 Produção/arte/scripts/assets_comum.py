"""Funções comuns dos scripts que baixam assets grátis (CC0 / OFL) do Capítulo 1.

Uso: os scripts baixar_*.py importam este módulo. Os downloads brutos vão para
uma pasta temporária (fora do repositório); só os arquivos finais vão para
jogo/public/assets/. Cada arquivo final é registrado em licencas_assets.json,
e gerar_licencas.py monta jogo/public/assets/LICENCAS.md a partir dele.

Dependências: pip install pillow numpy imageio-ffmpeg
"""
from __future__ import annotations

import datetime as _dt
import json
import os
import shutil
import subprocess
import tempfile
import urllib.request
import zipfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[2]                       # raiz do repositório
ASSETS = RAIZ / "jogo" / "public" / "assets"
REGISTRO = AQUI / "licencas_assets.json"
FALTAS = AQUI / "assets_nao_encontrados.json"
CACHE = Path(os.environ.get("ELHERO_CACHE", Path(tempfile.gettempdir()) / "elhero_assets_cache"))

UA = "ElHeroStorys-asset-fetcher/1.0 (+uso pessoal, assets CC0)"
HOJE = _dt.date.today().isoformat()


def ffmpeg_exe() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    import imageio_ffmpeg  # pip install imageio-ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def baixar(url: str, destino: Path, headers: dict | None = None) -> Path:
    """Baixa url para destino (pula se já existe no cache)."""
    destino = Path(destino)
    if destino.exists() and destino.stat().st_size > 0:
        return destino
    destino.parent.mkdir(parents=True, exist_ok=True)
    h = {"User-Agent": UA}
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h)
    tmp = destino.with_suffix(destino.suffix + ".part")
    with urllib.request.urlopen(req, timeout=120) as r, open(tmp, "wb") as f:
        shutil.copyfileobj(r, f)
    tmp.replace(destino)
    return destino


def ler_url(url: str, headers: dict | None = None) -> bytes:
    h = {"User-Agent": UA}
    if headers:
        h.update(headers)
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=60) as r:
        return r.read()


def extrair_zip(zip_path: Path, pasta: Path) -> Path:
    """Extrai sem permitir caminhos fora da pasta."""
    pasta = Path(pasta)
    if pasta.exists():
        return pasta
    pasta.mkdir(parents=True)
    base = pasta.resolve()
    with zipfile.ZipFile(zip_path) as z:
        for m in z.infolist():
            alvo = (pasta / m.filename).resolve()
            if not str(alvo).startswith(str(base)):
                continue
            if m.is_dir():
                alvo.mkdir(parents=True, exist_ok=True)
            else:
                alvo.parent.mkdir(parents=True, exist_ok=True)
                with z.open(m) as src, open(alvo, "wb") as dst:
                    shutil.copyfileobj(src, dst)
    return pasta


def para_ogg(origem: Path, destino: Path, *, inicio: float | None = None,
             duracao: float | None = None, fade_out: float = 0.0,
             fade_in: float = 0.0, normalizar: bool = False,
             qualidade: int = 4) -> Path:
    """Converte para .ogg Vorbis 44,1 kHz mono."""
    destino.parent.mkdir(parents=True, exist_ok=True)
    cmd = [ffmpeg_exe(), "-y", "-loglevel", "error"]
    if inicio is not None:
        cmd += ["-ss", f"{inicio:.3f}"]
    cmd += ["-i", str(origem)]
    if duracao is not None:
        cmd += ["-t", f"{duracao:.3f}"]
    filtros = []
    if normalizar:
        filtros.append("loudnorm=I=-18:TP=-1.5:LRA=11")
    if fade_in > 0:
        filtros.append(f"afade=t=in:st=0:d={fade_in}")
    if fade_out > 0 and duracao:
        filtros.append(f"afade=t=out:st={max(0.0, duracao - fade_out):.3f}:d={fade_out}")
    if filtros:
        cmd += ["-af", ",".join(filtros)]
    cmd += ["-vn", "-map_metadata", "-1", "-ac", "1", "-ar", "44100",
            "-c:a", "libvorbis", "-q:a", str(qualidade), str(destino)]
    subprocess.run(cmd, check=True)
    return destino


def duracao_audio(arquivo: Path) -> float:
    p = subprocess.run([ffmpeg_exe(), "-i", str(arquivo)], capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    for linha in p.stderr.splitlines():
        linha = linha.strip()
        if linha.startswith("Duration:"):
            h, m, s = linha.split(",")[0].split()[1].split(":")
            return int(h) * 3600 + int(m) * 60 + float(s)
    return 0.0


def oga(arquivo: str) -> Path:
    """Arquivo do OpenGameArt (sites/default/files/...) no cache."""
    import urllib.parse
    destino = CACHE / "oga" / urllib.parse.unquote(arquivo)
    return baixar("https://opengameart.org/sites/default/files/" + urllib.parse.quote(
        urllib.parse.unquote(arquivo)), destino, {"User-Agent": "Mozilla/5.0"})


def extrair_com_tar(arquivo: Path, pasta: Path, *membros: str) -> Path:
    """Extrai .7z/.zip com o tar.exe do Windows (libarchive)."""
    pasta.mkdir(parents=True, exist_ok=True)
    tar = shutil.which("tar") if os.name != "nt" else r"C:\Windows\System32\tar.exe"
    subprocess.run([tar, "-xf", str(arquivo), "-C", str(pasta), *membros], check=True)
    return pasta


def ler_mono(arquivo: Path, sr: int = 44100):
    import numpy as np
    b = subprocess.run([ffmpeg_exe(), "-loglevel", "error", "-i", str(arquivo), "-ac", "1",
                        "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(b, dtype=np.float32).copy()


def gravar_ogg(amostras, destino: Path, sr: int = 44100, qualidade: int = 4) -> Path:
    destino.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([ffmpeg_exe(), "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(sr),
                    "-ac", "1", "-i", "-", "-c:a", "libvorbis", "-q:a", str(qualidade),
                    str(destino)], input=amostras.astype("float32").tobytes(), check=True)
    return destino


def recortar(arquivo: Path, destino: Path, inicio: float, duracao: float, *,
             fade_out: float = 0.3, pico_db: float = -1.0, sr: int = 44100) -> Path:
    """Recorta, normaliza o pico e aplica fade de saída; grava .ogg mono 44,1 kHz."""
    import numpy as np
    x = ler_mono(arquivo, sr)
    a = max(0, int(inicio * sr))
    y = x[a:a + int(duracao * sr)].copy()
    n = min(len(y), int(fade_out * sr))
    if n:
        y[-n:] *= np.linspace(1, 0, n) ** 2
    y[: int(0.003 * sr)] *= np.linspace(0, 1, int(0.003 * sr))
    pico = np.abs(y).max() or 1.0
    y *= (10 ** (pico_db / 20)) / pico
    return gravar_ogg(y, destino, sr)


def loop_ambiente(arquivo: Path, destino: Path, inicio: float, duracao: float, *,
                  xfade: float = 2.0, pico_db: float = -3.0, passa_baixa: float | None = None,
                  sr: int = 44100) -> Path:
    """Loop sem emenda de `duracao` s: o trecho seguinte entra em crossfade no começo."""
    import numpy as np
    x = ler_mono(arquivo, sr)
    if passa_baixa:
        x = ler_mono_filtrado(arquivo, f"lowpass=f={passa_baixa},lowpass=f={passa_baixa}", sr)
    a, n, xf = int(inicio * sr), int(duracao * sr), int(xfade * sr)
    if a + n + xf > len(x):
        a = max(0, len(x) - n - xf)
        n = min(n, len(x) - xf - a)
    seg = x[a:a + n + xf].copy()
    t = np.linspace(0, np.pi / 2, xf)
    out = seg[:n].copy()
    out[:xf] = seg[:xf] * np.sin(t) + seg[n:n + xf] * np.cos(t)
    pico = np.abs(out).max() or 1.0
    out *= (10 ** (pico_db / 20)) / pico
    return gravar_ogg(out, destino, sr)


def ler_mono_filtrado(arquivo: Path, filtro: str, sr: int = 44100):
    import numpy as np
    b = subprocess.run([ffmpeg_exe(), "-loglevel", "error", "-i", str(arquivo), "-af", filtro,
                        "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                       capture_output=True, check=True).stdout
    return np.frombuffer(b, dtype=np.float32).copy()


# --- registro de licenças -------------------------------------------------

def _ler(p: Path) -> list:
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else []


def registrar(arquivo: Path | str, *, original: str, autor: str, licenca: str,
              link: str, grupo: str, obs: str = "") -> None:
    rel = Path(arquivo).resolve().relative_to(ASSETS.resolve()).as_posix() \
        if Path(arquivo).is_absolute() else str(arquivo)
    dados = [d for d in _ler(REGISTRO) if d["arquivo"] != rel]
    dados.append({"arquivo": rel, "original": original, "autor": autor,
                  "licenca": licenca, "link": link, "grupo": grupo,
                  "obs": obs, "data": HOJE})
    dados.sort(key=lambda d: (d["grupo"], d["arquivo"]))
    REGISTRO.write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
    # se foi achado, sai da lista de faltas
    faltas = [f for f in _ler(FALTAS) if f["arquivo"] != rel]
    FALTAS.write_text(json.dumps(faltas, ensure_ascii=False, indent=2), encoding="utf-8")


def faltou(arquivo: str, motivo: str, grupo: str) -> None:
    faltas = [f for f in _ler(FALTAS) if f["arquivo"] != arquivo]
    faltas.append({"arquivo": arquivo, "motivo": motivo, "grupo": grupo, "data": HOJE})
    FALTAS.write_text(json.dumps(faltas, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"  [FALTOU] {arquivo}: {motivo}")
