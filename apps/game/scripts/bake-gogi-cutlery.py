"""Bake GoGi stainless maps in Blender 4.3+.

Run from repository root: blender -b --python apps/game/scripts/bake-gogi-cutlery.py
The production surface PNG is linear: R=roughness, G=base tint detail,
B=polished tool-mark mask. The other PNG is an OpenGL tangent normal map.
The brushed grain travels along UV V on both the planar bowl and wrapped stems.
"""
from pathlib import Path

import bpy
import numpy as np

size = 512
rng = np.random.default_rng(63054)
out = Path(__file__).resolve().parents[1] / "src/features/citymap/saigonCentre/art"
u = np.fft.rfftfreq(size)[None, :] * size
v = np.fft.fftfreq(size)[:, None] * size


def brush(width, length, floor=0):
    """Periodic, narrow cuts across U with long irregular runs along V."""
    power = np.exp(-0.5 * ((u / width) ** 2 + (v / length) ** 2))
    if floor:
        power *= 1 - np.exp(-0.5 * (u / floor) ** 2)
    d = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((size, size))) * power,
                      s=(size, size), axes=(0, 1))
    return (np.clip(d / d.std(), -2.7, 2.7) / 2.7).astype(np.float32)


coarse = brush(25, 2.6, 5)
streak = brush(97, 4.4, 13)
fine = brush(195, 27, 40)
mat = brush(13, 10)
# Irregular polishing strokes at three scales. These are variations in
# microscopic slope and roughness, not embossed grooves in the model.
groove = .49 * coarse + .42 * streak + .12 * fine
h = .91 * coarse + .65 * streak + .115 * fine
du = (np.roll(h, 1, axis=1) - np.roll(h, -1, axis=1)) * 1.45
dv = (np.roll(h, 1, axis=0) - np.roll(h, -1, axis=0)) * .81
length = np.sqrt(du ** 2 + dv ** 2 + 1)
normal = (du / length / 2 + .5, dv / length / 2 + .5, .5 + .5 / length)
surface = (np.clip(.32 + .103 * groove + .048 * mat, .198, .466),
           .5 + .195 * groove + .045 * fine,
           np.clip(.27 - .223 * groove + .102 * coarse, .035, .72))


def save(name, channels):
    image = bpy.data.images.new(name, width=size, height=size, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    rgba = np.ones((size, size, 4), dtype=np.float32)
    for n, ch in enumerate(channels):
        rgba[..., n] = ch
    image.pixels.foreach_set(rgba.ravel())
    image.filepath_raw = str(out / (name + ".png"))
    image.file_format = "PNG"
    image.save()
    print(f"Baked {image.filepath_raw} in Blender {bpy.app.version_string}")


save("gogi-cutlery-normal", normal)
save("gogi-cutlery-surface", surface)
