"""Bake Tuấn dialogue into compact pose targets. Python 3.10+, FFmpeg on PATH.

Run: python3 scripts/asset-build/tuan-visemes.py [--check]

Scene 10 lives in tuan_s10_anchors.py. Author by listening/viewing a
spectrogram, NOT spacing letters across a subtitle.
Each phrase records the two silence boundaries and syllable nucleus centres in ms.
Tokens are transcript:ms:visible-articulation. Capitals are vowel gestures, lowercase
letters mark lip closures (m), lip-to-teeth (v), and liquid (l), dental (t),
sibilant (s), or postalveolar (x) gestures. This is visual transcription, not IPA.
The bake refines centres against the decoded clip, weights local accents, anticipates
closures and coarticulates across syllables. New takes need new anchors; audio and
script fingerprints are pinned in the test suite to flag replacements.
"""
from array import array
from hashlib import sha256
from pathlib import Path
from statistics import quantiles
import json
import re
import runpy
import subprocess
import sys

GAME = Path(__file__).resolve().parents[2] / "apps/game"
OUTPUT = GAME / "src/features/testbus/openworld/simulation/landlordTracks.generated.ts"
SCRIPT = (GAME / "src/game/narrative/chapter1/mission03V6Lines.ts").read_text(encoding="utf-8")

# Preserve rounded ô/o/u vs unrounded ơ/ư; explicitly mark final m/p closures,
# weak glides and vowel transitions. Some pauses are not marked by punctuation.
TAKES = {
    "vi": [
        [(65, 985, "Ê:260:E A:548:A lex:700:lEs"),
         (1300, 2195, "Mới:1490:mƠI về:1630:vE hả:1840:A em:2010:Em")],
        [(95, 490, "Lại:220:lAI đây:310:tƠI"),
         (640, 1400, "anh:740:A hỏi:860:OI cái:1030:AI này:1140:tAI chút:1300:xUt"),
         (2420, 3425, "Cái:2520:AI phòng:2650:vO của:2900:UƠ em:3075:Em á:3230:A"),
         (3590, 4260, "tính:3680:tI sao:3920:sAU rồi:4100:OI"),
         (4630, 5060, "Ở:4760:Ơ tiếp:4950:tIEm"),
         (5160, 6200, "hay:5390:AI cuối:5640:UOI tháng:5810:tA dọn:5990:tO")],
        [(25, 490, "Ờ:260:Ơ"),
         (720, 2280, "tại:810:tAI có:970:O hai:1130:AI đứa:1360:tƯƠ nó:1560:tO hỏi:1670:OI phòng:1860:vO em:2100:Em"),
         (2690, 3820, "Sáng:2820:sA mai:3000:mAI tụi:3190:tUI nó:3300:tO qua:3420:UA coi:3650:OI"),
         (4180, 5810, "Anh:4290:A hỏi:4480:OI trước:4680:xƯƠ để:4950:tE còn:5070:O biết:5200:mIEt đường:5360:tƯƠ tính:5610:tI")],
        [(65, 975, "Thì:200:tI cứ:340:Ư kiếm:530:IEm đi:760:tI"),
         (1300, 3360, "Chừng:1410:xƯ nào:1580:tAU tính:1760:tI được:1870:tƯƠ thì:1990:tI báo:2250:mAU anh:2430:A sớm:2750:sƠm một:2910:mOt tiếng:3130:tIE")],
        [(45, 1060, "Vài:210:vAI bữa:490:mƯƠ thì:690:tI được:940:tƯƠ"),
         (1450, 2710, "Mà:1580:mA em:1690:Em báo:1840:mAU anh:1980:A sớm:2270:sƠm nha:2500:tA"),
         (2920, 4440, "để:3070:tE anh:3180:A còn:3320:O nói:3490:tOI lại:3650:lAI với:3780:vƠI người:4010:ƯƠI ta:4200:tA")],
        [(85, 510, "Ừ:350:Ư"), (580, 1210, "vậy:740:vƠI thôi:970:tOI"),
         (1540, 2400, "Lên:1670:lE nghỉ:1850:I đi:1980:tI em:2110:Em")],
    ],
    "en": [
        [(50, 1090, "Hey:220:EI A:520:A lex:710:lEs"),
         (1350, 2060, "Just:1440:xƠs got:1630:O back:1810:mA")],
        [(90, 950, "Come:210:Ơm here:370:I a:480:Ơ se:650:sE cond:810:Ơt"),
         (1560, 3330, "What:1670:UƠt are:1790:A you:1900:U plan:2010:mlA ning:2150:tI to:2280:tU do:2450:tU a:2560:Ơ bout:2690:mAUt your:2820:O room:3010:Um"),
         (3500, 5730, "Stay:3740:sEI ing:3850:I on:3960:O or:4110:O mo:4250:mU ving:4390:vI out:4510:AU at:4630:A the:4750:tƠ end:4950:Et of:5120:Ơv the:5290:tƠ month:5520:mƠt")],
        [(45, 425, "Right:190:AIt"),
         (700, 2460, "Two:870:tU peo:1070:mI ple:1240:mƠl have:1330:Av asked:1450:As a:1640:Ơ bout:1790:mAUt your:1990:O room:2180:Um"),
         (2670, 4250, "They're:2760:tE com:2920:Ơm ing:3030:I to:3160:tU see:3350:sI it:3450:It to:3590:tƠ mor:3700:mO row:3810:OU mor:3960:mO ning:4080:tI"),
         (4520, 6000, "Just:4640:xƠs wan:4790:UO ted:4920:tE to:5050:tU check:5230:xE with:5400:UIt you:5540:U first:5760:vƠs")],
        [(60, 940, "Keep:200:Im look:390:lU ing:540:I then:725:tE"),
         (1250, 3260, "Just:1360:xƠs let:1650:lEt me:1810:mI know:1920:tOU as:2020:As soon:2300:sU as:2410:As you've:2570:Uv de:2730:tI ci:2930:sAI ded:3090:tE")],
        [(60, 1460, "A:150:Ơ few:360:vU days:510:tEIs is:720:Is fine:960:vAI"),
         (1840, 4480, "Just:1990:xƠs let:2220:lEt me:2370:mI know:2480:tOU ear:2760:Ơ ly:2950:lI so:3210:sOU I:3320:AI can:3450:A tell:3630:tEl the:3780:tƠ o:3870:Ơ ther:3960:tƠ peo:4140:mI ple:4310:mƠl")],
        [(30, 910, "All:200:Ol right:405:AI then:680:tE"),
         (1210, 2770, "Go:1390:OU up:1580:Ơm stairs:1730:sEs and:1950:A get:2120:Et some:2320:sƠm rest:2470:Es")],
    ],
}


def decode(path):
    """10 ms short-time power, smoothed over three hops for robust peak tracking."""
    pcm = array("h", subprocess.check_output([
        "ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(path),
        "-ar", "16000", "-ac", "1", "-f", "s16le", "-",
    ]))
    if sys.byteorder != "little":
        pcm.byteswap()
    energy = [sum(s*s for s in pcm[i:i+160]) / 160 for i in range(0, len(pcm), 160)]
    return [sum(energy[max(0, i-1):i+2])**.5 for i in range(len(energy))], round(len(pcm)/16)


def bake(phrases, power, duration, text):
    """Snap vowel centres within 20 ms. Keep onset/coda movements inside the phrase."""
    reference = quantiles(power, n=10)[8]
    token_text, frames = "", []
    assert reference > 0
    for start, end, tokens in phrases:
        assert 0 < start < end < duration
        frames.append((start, "-", 0))
        centres, gestures = [], []
        for word in tokens.split():
            part, at, shape = word.split(":")
            token_text += part
            hop = int(at) // 10
            peak = max(range(hop-2, hop+3), key=lambda j: power[j])
            centres.append(peak*10 + 5)
            gestures.append(re.fullmatch("([mvltxs]*)([AEIOUƯƠ]+)([mvltxs]*)", shape).groups())
        for i, (onset, vowels, coda) in enumerate(gestures):
            at = centres[i]
            prev, following = centres[i-1] if i else start, centres[i+1] if i+1 < len(centres) else end
            # Share the transition between adjacent syllables, allowing e.g. "em báo"
            # to stay closed. Long vowels sustain rather than fading for the whole pause.
            lead = min(100, round((at-prev)*(.80 if not i else .36)))
            tail = min(135, round((following-at)*(.70 if following == end else .36)))
            weight = round(68 + 30*min(1, power[at//10]/reference))
            if not i and not onset and at-prev > 160:
                frames.append((prev+85, vowels[0], round(weight*.83)))
            for j, key in enumerate(onset):
                frames.append((at-lead+round(j*lead/len(onset)), key, 100 if key == 'm' else 85))
            frames.append((at, vowels[0], weight))
            for j, key in enumerate(vowels[1:]+coda):
                portion = (j+1)/(len(vowels)-1+len(coda))
                frames.append((at+round(tail*portion), key, 100 if key == 'm' else round(weight*.8)))
            if not coda and len(vowels) == 1 and following-at > 170:
                frames.append((at+tail, vowels[0], round(weight*.76)))
        frames.append((end, "-", 0))
    assert re.sub(r"\W+", "", token_text).lower() == re.sub(r"\W+", "", text).lower(), (token_text, text)
    assert all(a[0] < b[0] for a, b in zip(frames, frames[1:])), frames
    return frames


def check_homecoming(key, phrases, power):
    """Flag drift if the delivery changes without the transcript changing.

    A syllable anchor must have a voiced neighbourhood, and actual phrase
    gaps must stay quiet. These conservative thresholds are for the supplied
    V6 recordings only; they do not assign phonemes by amplitude.
    """
    reference = quantiles(power, n=10)[8]
    for _, _, tokens in phrases:
        for token in tokens.split():
            i = int(token.split(":")[1]) // 10
            if max(power[i-2:i+3], default=0) < .08 * reference:
                raise ValueError(f"{key} silent nucleus: {token}. Review anchors.")
    for i, energy in enumerate(power):
        ms = i * 10 + 5
        if energy > .18 * reference and not any(start <= ms <= end for start, end, _ in phrases):
            raise ValueError(f"{key} uncovered audio at {ms} ms. Review phrase boundaries.")


def generate():
    lines = [
        "// Generated by scripts/asset-build/tuan-visemes.py; edit anchors there, not here.",
        'import type { VisemeTrack } from "./visemeSampler";',
        "",
        "export const landlordTracks: Readonly<Record<string, VisemeTrack>> = {",
    ]
    homecoming = runpy.run_path(str(Path(__file__).with_name("tuan_s10_anchors.py")))["TAKES"]
    scripts = {key: json.loads(line) for key, line in re.findall(
        r'"(m03\.s(?:03|10)\.landlord\.\d+)": (\{[^\n]+\}),', SCRIPT)}
    assert len(scripts) == 19 and len(homecoming["vi"]) == len(homecoming["en"]) == 13
    recordings = [(scene, locale, takes) for scene, by_locale in (("03", TAKES), ("10", homecoming))
                  for locale, takes in by_locale.items()]
    for scene, locale, takes in recordings:
        for number, phrases in enumerate(takes, 1):
            voice_id = f"m03.s{scene}.landlord.{number:02}"
            key = voice_id if locale == "vi" else "en:" + voice_id
            text = scripts[voice_id][locale]
            audio = GAME / f"public/audio/mission03/{locale}/lines/{voice_id}.mp3"
            digest = sha256(audio.read_bytes()+text.encode()).hexdigest()
            power, duration = decode(audio)
            if scene == "10":
                check_homecoming(key, phrases, power)
            frames = bake(phrases, power, duration, text)
            lines += [f'  "{key}": {{', f'    sha256: "{digest}",', f'    durationMs: {duration},', "    keys: ["]
            for i in range(0, len(frames), 5):
                lines.append("      " + " ".join(f'[{t}, "{shape}", {w}],' for t, shape, w in frames[i:i+5]))
            lines += ["    ],", "  },"]
    return "\n".join(lines + ["};", ""])


if __name__ == "__main__":
    baked = generate()
    if "--check" in sys.argv:
        if OUTPUT.read_text(encoding="utf-8") != baked:
            raise SystemExit("Tuấn lip-sync data is stale. Review anchors and re-bake.")
    else:
        OUTPUT.write_text(baked, encoding="utf-8")
