"""Import the approved bilingual Mission 03 DOCX and recording bundle.

Usage: python scripts/asset-build/import-mission03-voice.py screenplay.docx newVoice2.zip
Requires ffmpeg; preserves matching checked-in recordings exactly.
"""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from xml.etree import ElementTree as ET
import argparse
import hashlib
import json
import re
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
GAME = ROOT / "apps/game"
ASSETS = GAME / "public/audio"
VOICE = GAME / "src/features/chapter1/voice/mission03V6Voice.generated.ts"
LINES = GAME / "src/game/narrative/chapter1/mission03V6Lines.ts"
STEM = r"(?:m02|m03)\.s\d{2}\.[a-z_]+\.\d{2}"
TAG = re.compile(rf"({STEM})\.mp3")
ENTRY = re.compile(rf"[^/]+/(en|vi)/({STEM})\.mp3")
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'

def screenplay(path):
    with zipfile.ZipFile(path) as z:
        doc = ET.fromstring(z.read("word/document.xml"))
    language = "vi"
    out = {}
    for paragraph in doc.iter(W + "p"):
        line = "".join(n.text or "" for n in paragraph.iter(W + "t"))
        if "A PLACE TO CALL HOME" in line:
            language = "en"
        match = TAG.search(line)
        if not match:
            continue
        _, dash, spoken = line[:match.start()].partition(" — ")
        if not dash or not spoken.strip():
            raise ValueError(f"Missing spoken phrase for {match[1]} ({language})")
        translations = out.setdefault(match[1], {})
        if language in translations:
            raise ValueError(f"Duplicate voice ID for {match[1]} ({language})")
        translations[language] = spoken.strip()
    assert out and all(translated.keys() == {"vi", "en"} for translated in out.values())
    return out

def run(*args):
    return subprocess.run(args, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout

def decoded(path):
    pcm = run("ffmpeg","-v","error","-xerror","-i",str(path),"-map","0:a:0",
              "-ac","1","-ar","16000","-f","s16le","-")
    if len(pcm) < 800:
        raise ValueError(f"Short or empty clip: {path.name}")
    return hashlib.sha256(pcm).hexdigest(), round(len(pcm)/32000,3)

def strip_metadata(data):
    # Preserve the MPEG stream, including the Xing/LAME gapless information;
    # remuxing can change the sample count at the beginning/end of a take.
    while data.startswith(b"ID3"):
        flags = data[5]
        length = 0
        for octet in data[6:10]:
            if octet & 128:
                raise ValueError("Invalid ID3 length")
            length = (length << 7) | octet
        data = data[10 + length + (10 if flags & 16 else 0):]
    if len(data) >= 128 and data[-128:-125] == b"TAG":
        data = data[:-128]
    if data[-32:-24] == b"APETAGEX":
        length = int.from_bytes(data[-20:-16], "little")
        data = data[:-length]
        if data[-32:-24] == b"APETAGEX":
            data = data[:-32]
    return data

def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("screenplay"); cli.add_argument("bundle")
    args = cli.parse_args()
    source = screenplay(args.screenplay)
    durations = {id_: {} for id_ in source}
    originals = {}
    with zipfile.ZipFile(args.bundle) as z:
        for n in z.namelist():
            if not (m := ENTRY.fullmatch(n)):
                continue
            locale, id_ = m.groups()
            if id_ not in source or (locale,id_) in originals:
                raise ValueError(f"Unexpected/duplicated recording: {n}")
            originals[locale,id_] = z.read(n)
    checksums = defaultdict(list)
    changed = []
    with tempfile.TemporaryDirectory(prefix="m03-import-") as dir_:
        scratch = Path(dir_)
        def check(item):
            (locale,id_), data=item
            raw = scratch / f"{locale}-{id_}.mp3"
            clean = scratch / f"{locale}-{id_}.stripped.mp3"
            dest = ASSETS / ("mission03" if id_.startswith("m03.") else "mission02") / locale / "lines" / f"{id_}.mp3"
            raw.write_bytes(data)
            pcm, seconds = decoded(raw)
            if dest.exists() and decoded(dest)[0] == pcm:
                return locale,id_,pcm,seconds,dest,None
            clean.write_bytes(strip_metadata(data))
            after, seconds2 = decoded(clean)
            if after != pcm or seconds2 != seconds:
                raise ValueError(f"Metadata cleanup changed decoded audio for {locale}/{id_}")
            return locale,id_,pcm,seconds,dest,clean
        with ThreadPoolExecutor(max_workers=4) as pool:
            verified=list(pool.map(check, sorted(originals.items())))
        for locale,id_,pcm,seconds,dest,clean in verified:
            checksums[locale,pcm].append(id_)
            durations[id_][locale] = seconds
            if clean:
                changed.append((dest,clean))
        duplicate = [ids for ids in checksums.values() if len(ids)>1]
        if duplicate:
            raise ValueError(f"Same decoded audio mapped to distinct lines: {duplicate}")
        for dest,clean in changed:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(clean.read_bytes())

    rows = ["/** Exact bilingual spoken text transcribed from the approved V6 screenplay. */",
            "export const mission03V6Lines = {"]
    for id_,t in source.items():
        row=json.dumps({"en":t["en"],"vi":t["vi"]},ensure_ascii=False)
        rows.append(f"  {json.dumps(id_)}: {row},")
    LINES.write_text("\n".join(rows+["} as const;", "",
        "export type Mission03V6LineId = keyof typeof mission03V6Lines;", ""]), encoding="utf8")
    rows = ["// Generated from the V6 screenplay and decoded recordings by import-mission03-voice.py.",
            'import type { GameLocale } from "@scammaze/shared-types";',
            "export const mission03V6Voice: Readonly<Record<string, Partial<Record<GameLocale, number>>>> = {"]
    for id_,t in durations.items():
        rows.append(f"  {json.dumps(id_)}: {json.dumps(t)},")
    VOICE.write_text("\n".join(rows+["};",""]), encoding="utf8")
    print(f"{len(source)} bilingual IDs; {len(originals)} decoded clips; {len(changed)} files changed")
    for locale in ("vi","en"):
        missing=[id_ for id_,t in durations.items() if locale not in t]
        print(locale, len(missing), "missing", *missing)

if __name__ == "__main__":
    main()
