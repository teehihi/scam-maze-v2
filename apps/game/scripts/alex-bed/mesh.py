"""Build a dressed male rehearsal rig from two pinned CC0 data archives.

Read only the data files. The Blender add-on is neither run nor included.
Coordinates use glTF/Three conventions, in metres, with the actor facing +Z.
"""
import gzip
import hashlib
import io
import json
import posixpath
import re
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from zipfile import ZipFile

import numpy as np

ARCHIVES = {
    "mpfb": "bad10664dc3d62b3f3b83f1cc074ff5ac6f3e0a5b91e955009042af45bf33ed9",
    "makehuman_system_assets": "b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107",
}


def archive(folder, name):
    path = Path(folder) / (name + ".zip")
    with path.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != ARCHIVES[name]:
            raise ValueError(f"Unexpected source revision: {name}")
    return ZipFile(path)


def obj(data):
    points, uv, groups = [], [], defaultdict(list)
    group = ""
    for line in data.decode().splitlines():
        bits = line.split()
        if not bits:
            continue
        if bits[0] == "v":
            points.append([float(v) for v in bits[1:4]])
        elif bits[0] == "vt":
            uv.append([float(bits[1]), 1.0 - float(bits[2])])
        elif bits[0] == "g":
            group = bits[1]
        elif bits[0] == "f":
            groups[group].append(tuple(tuple(int(k)-1 for k in v.split("/")[:2]) for v in bits[1:]))
    return np.array(points), np.array(uv), groups


def displace(z, key, count):
    path = f"mpfb/data/targets/{key}.target.gz"
    offsets = np.zeros((count, 3))
    rows = np.loadtxt(io.BytesIO(gzip.decompress(z.read(path))), ndmin=2)
    offsets[rows[:, 0].astype(int)] = rows[:, 1:]
    return offsets


def mapped_skin(weights):
    """The same four-influence budget applies to clothing, limbs and fingers."""
    idx = np.argsort(-weights, axis=1, kind="stable")[:, :4]
    w = np.take_along_axis(weights, idx, axis=1).clip(min=0)
    if (w.sum(axis=1) < 1e-7).any():
        raise ValueError("Unbound mesh vertex")
    # Unused glTF joint slots must point at the root.
    idx[w == 0.] = 0
    return idx, w / w.sum(axis=1, keepdims=True)


@dataclass
class Part:
    name: str
    xyz: np.ndarray
    uv: np.ndarray
    faces: list
    weights: np.ndarray
    color: str
    normal: str = ""
    closure: np.ndarray | None = None
    outfit: str = "both"


class Actor:
    def __init__(self, folder):
        self.folder = folder
        self.assets = archive(folder, "makehuman_system_assets")
        with archive(folder, "mpfb") as z:
            xyz, uv, groups = obj(z.read("mpfb/data/3dobjs/base.obj"))
            self.groups = groups
            # Young adult target blend. Provisional appearance, not a claim of nationality.
            blend = {"caucasian": .65, "asian": .30, "african": .05}
            blink = np.zeros_like(xyz)
            mouth = np.zeros_like(xyz)
            for key, strength in blend.items():
                xyz += strength * displace(z, f"macrodetails/{key}-male-young", len(xyz))
                mouth += strength * displace(z, f"expression/units/{key}/mouth-open", len(xyz))
                for side in ("left", "right"):
                    blink += strength * displace(z, f"expression/units/{key}/eye-{side}-closure", len(xyz))
            for key, strength in {
                "macrodetails/universal-male-young-averagemuscle-minweight": .12,
                "macrodetails/universal-male-young-maxmuscle-averageweight": .09,
                "head/head-oval": .09, "chin/chin-width-decr": .10,
                "chin/chin-prominent-incr": .07, "nose/nose-width1-decr": .06,
            }.items():
                xyz += strength * displace(z, key, len(xyz))
            bones = json.loads(z.read("mpfb/data/rigs/standard/rig.game_engine.json"))
            influences = json.loads(z.read("mpfb/data/rigs/standard/weights.game_engine.json"))
            assert influences["license"] == "CC0"
        self.names = []
        self.parent = {}
        self.joints = {}
        self.raw = xyz
        self.base = xyz[:13380, 1].min()
        # Match the entrance shot's standing eye line. Hair is fitted afterwards.
        self.scale = 1.62 / (self.centre("joint-l-eye")[1] - self.base)
        self.verts = self.metres(xyz)
        self.blink = blink * self.scale
        # A conversational aperture is roughly half the source expression range.
        self.mouth = mouth * (.57 * self.scale)

        def add(name):
            if not name or name in self.names:
                return
            bone = bones[name]
            add(bone["parent"])
            self.names.append(name)
            self.parent[name] = bone["parent"]
            self.joints[name] = self.metres(self.centre(bone["head"]["cube_name"]))

        for name in bones:
            add(name)
        self.joints["Root"][:] = 0
        self.weights = np.zeros((len(xyz), len(self.names)))
        for j, name in enumerate(self.names):
            for i, strength in influences["weights"][name]:
                self.weights[i, j] = strength
        self.body = Part("Body", self.verts, uv, groups["body"], self.weights,
                         "skins/young_caucasian_male/young_lightskinned_male_diffuse.png",
                         closure=self.blink)
        self.parts = []

    def centre(self, group):
        indices = sorted({i for poly in self.groups[group] for i, _ in poly})
        assert indices, group
        return self.raw[indices].mean(axis=0)

    def metres(self, xyz):
        return (xyz - [0, self.base, 0]) * self.scale

    def fit(self, key, name, outfit="both", facial=False):
        q = self.assets
        folder = key.rsplit("/", 1)[0]
        raw = q.read(key + ".mhclo").decode()
        assert "CC0" in raw
        header, mapping = raw.split("verts 0", 1)
        params = {p[0]: p[1:] for l in header.splitlines() if (p := l.split()) and p[0] != "#"}
        table, _, hidden = mapping.partition("delete_verts")
        rows = np.loadtxt(io.StringIO(table), ndmin=2)
        if rows.shape[1] == 1:
            # Direct helper references, e.g. eyelash strips.
            rows = np.c_[np.repeat(rows, 3, axis=1), np.ones(len(rows)), np.zeros((len(rows), 5))]
        refs, ratios, offsets = rows[:, :3].astype(int), rows[:, 3:6], rows[:, 6:]
        for d, axis in enumerate("xyz"):
            a, b, divisor = params[axis + "_scale"]
            offsets[:, d] *= abs(self.raw[int(a), d] - self.raw[int(b), d]) / float(divisor)
        xyz = self.metres(np.einsum("ij,ijk->ik", ratios, self.raw[refs]) + offsets)
        points, uv, groups = obj(q.read(folder + "/" + params["obj_file"][0]))
        assert len(xyz) == len(points)
        faces = [face for group in groups.values() for face in group]
        if facial:
            weights = np.zeros((len(xyz), len(self.names)))
            weights[:, self.names.index("head")] = 1.
        else:
            # Clamp extrapolation only for bone influence, not for the fitting offset.
            weights = np.einsum("ij,ijk->ik", np.clip(ratios, 0, 1), self.weights[refs])
        mat = posixpath.normpath(folder + "/" + params["material"][0])
        maps = {p[0]: posixpath.dirname(mat) + "/" + p[1]
                for line in q.read(mat).decode().splitlines()
                if len(p := line.split()) >= 2 and p[0].endswith("Texture")}
        closure = None
        if name == "Lashes":
            closure = np.einsum("ij,ijk->ik", ratios, self.blink[refs])
        part = Part(name, xyz, uv, faces, weights, maps["diffuseTexture"],
                    maps.get("normalmapTexture", ""), closure, outfit)
        self.parts.append(part)
        mask = set()
        for start, end in re.findall(r"(\d+)(?:\s*-\s*(\d+))?", hidden):
            mask.update(range(int(start), int(end or start) + 1))
        return part, mask

    def dress(self):
        self.fit("eyes/high-poly/high-poly", "Eyes", facial=True)
        from portrait import groom, sculpt
        with archive(self.folder, "mpfb") as source:
            sculpt(self, source, displace)
        hair, _ = self.fit("hair/short01/short01", "Hair", facial=True)
        groom(hair)
        _, street = self.fit("clothes/male_casualsuit01/male_casualsuit01", "Campus", "campus")
        _, room = self.fit("clothes/male_casualsuit06/male_casualsuit06", "Home", "home")
        # Share all permanently visible skin. A small forearm layer follows the short sleeves.
        visible = defaultdict(list)
        for face in self.body.faces:
            ids = {v[0] for v in face}
            a = not ids.issubset(street)
            b = not ids.issubset(room)
            if a or b:
                visible["both" if a and b else ("campus" if a else "home")].append(face)
        for key, faces in visible.items():
            skin = self.body
            self.parts.append(Part("Body" if key == "both" else "Skin_" + key, skin.xyz,
                                   skin.uv, faces, skin.weights, skin.color,
                                   closure=skin.closure if key == "both" else None, outfit=key))
        return self


if __name__ == "__main__":
    import sys
    a = Actor(sys.argv[1]).dress()
    print("Scale", a.scale, "height", a.verts[:13380, 1].max(), "faces", len(a.body.faces))
    for k, v in a.joints.items():
        if not k.endswith("_r"):
            print(k, a.parent[k], v.round(5))
    for part in a.parts:
        indices = sorted({i for f in part.faces for i, _ in f})
        print(part.name, len(indices), len(part.faces), part.xyz[indices].min(axis=0).round(3),
              part.xyz[indices].max(axis=0).round(3),
              "unweighted", (part.weights[indices].sum(axis=1) < 1e-7).sum())
