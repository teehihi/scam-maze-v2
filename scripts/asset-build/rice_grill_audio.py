"""Prepare the local CC0 recording. See docs/assets/scene06-kitchen.md for source."""
from hashlib import sha256
from math import cos, pi, sin
from pathlib import Path
import array
import subprocess
import sys

source = Path(sys.argv[1]).read_bytes()
digest = '6af7c3f7e0bec7ff839c276d6c9ce8bd65f1f4149036158df9aa6cda70162118'
if sha256(source).hexdigest() != digest:
    raise ValueError('Not the approved CC0 Freesound #325366 HQ preview.')
target = Path(__file__).resolve().parents[2] / 'apps/game/public/audio/chapter1/rice/grill.mp3'
target.parent.mkdir(parents=True, exist_ok=True)
cmd = ['ffmpeg', '-loglevel', 'error', '-nostdin', '-threads', '1']
rate = 32000
# Isolate meat crackle, omitting the later impact and metal whisk.
mono = subprocess.check_output(cmd + ['-i', 'pipe:0', '-ac', '1', '-ar', str(rate),
    '-af', 'highpass=f=130,lowpass=f=11200', '-f', 'f32le', 'pipe:1'], input=source)
samples = array.array('f', mono)[int(.20*rate):int(4.30*rate)]
overlap = rate // 4
body = samples[overlap:-overlap]
for i in range(overlap):
    theta = (pi/2) * i / (overlap-1)
    body.append(cos(theta)*samples[-overlap+i] + sin(theta)*samples[i])
assert len(body) == int(3.85*rate)
subprocess.run(cmd + ['-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', 'pipe:0',
    '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a', '80k', '-y', str(target)],
    input=body.tobytes(), check=True)
