"""Export the self-contained, development-only rehearsal GLB without a DCC plug-in."""
import argparse
import io
import json
import struct
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation

from mesh import Actor, mapped_skin
from portrait import brown_iris, cornea_normals, hair_atlas, hair_normals, skin_tint


def tangent_seams(points, normals, uv, triangles):
    corners = triangles.ravel()
    data = b"".join(np.ascontiguousarray(block[corners], dtype="<f4").tobytes()
                    for block in (points, normals, uv))
    process = subprocess.run(
        ["node", str(Path(__file__).with_name("tangents.mjs"))],
        input=data, stdout=subprocess.PIPE, check=True,
    )
    frame = np.frombuffer(process.stdout, dtype="<f4").reshape(-1, 4)
    # A mirrored UV island can require a second tangent at the same position.
    # Keep precisely those splits without expanding the entire garment.
    keys, lookup = np.unique(np.column_stack([corners, frame]), axis=0, return_inverse=True)
    assert len(keys) < 65536
    return keys[:, 0].astype(int), keys[:, 1:], lookup.reshape(-1, 3)


def smooth_normals(pts, faces, vi, vertex_count):
    a, b, c = pts[faces].transpose(1, 0, 2)
    cross = np.cross(b-a, c-a)
    normals = np.zeros((vertex_count, 3))
    for i in range(3):
        np.add.at(normals, vi[faces[:, i]], cross)
    normals = normals[vi]
    length = np.linalg.norm(normals, axis=1, keepdims=True)
    normals[length[:, 0] < 1e-12] = [0., 1., 0.]
    return normals / np.linalg.norm(normals, axis=1, keepdims=True)


class GLB:
    def __init__(self):
        self.bytes = bytearray()
        self.json = {key: [] for key in (
            "nodes", "accessors", "bufferViews", "meshes", "materials", "textures", "images",
        )}
        self.json.update(
            asset={"version": "2.0", "generator": "SCAMMAZE / Chapter 1 rehearsal",
                   "copyright": "MakeHuman CC0 geometry, weights and textures. Unapproved timing proxy."},
            scenes=[{"name": "Rehearsal", "nodes": [], "extras": {"proxy": True}}],
            scene=0,
        )
        self.cache = {}

    def add(self, key, **data):
        table = self.json[key]
        table.append(data)
        return len(table) - 1

    def view(self, data, target=None):
        self.bytes.extend(b"\x00" * (-len(self.bytes) % 4))
        extra = {"target": target} if target else {}
        result = self.add("bufferViews", buffer=0, byteLength=len(data),
                          byteOffset=len(self.bytes), **extra)
        self.bytes.extend(data)
        return result

    def attribute(self, values, dtype="<f4", bounds=False, target=None):
        a = np.ascontiguousarray(values, dtype=dtype)
        assert np.isfinite(a).all() and len(a) > 0
        components = 1 if a.ndim == 1 else a.shape[1]
        sizes = {1: "SCALAR", 2: "VEC2", 3: "VEC3", 4: "VEC4", 16: "MAT4"}
        extra = {}
        if bounds:
            data = a.reshape(-1, components)
            extra.update(min=data.min(axis=0).tolist(), max=data.max(axis=0).tolist())
        return self.add("accessors", bufferView=self.view(a.tobytes(), target),
                        componentType={"<f4": 5126, "<u2": 5123, "u1": 5121}[dtype],
                        type=sizes[components], count=len(a), **extra)

    def rig(self, actor):
        nodes = self.json["nodes"]
        inv = []
        for name in actor.names:
            parent = actor.parent[name]
            offset = actor.joints[name] - (actor.joints[parent] if parent else 0.)
            idx = self.add("nodes", name=name, translation=offset.tolist())
            if parent:
                nodes[actor.names.index(parent)].setdefault("children", []).append(idx)
            else:
                self.json["scenes"][0]["nodes"].append(idx)
            mat = np.eye(4)
            mat[:3, 3] = -actor.joints[name]
            inv.append(mat.T.flatten())
        self.json["skins"] = [{
            "name": "SharedRig", "skeleton": actor.names.index("Root"),
            "joints": list(range(len(actor.names))),
            "inverseBindMatrices": self.attribute(inv),
        }]

    def texture(self, archive, filename, size, masked=False):
        if filename not in self.cache:
            data = io.BytesIO()
            img = (Image.fromarray(brown_iris(size)) if filename == "alex_iris.png"
                   else Image.open(io.BytesIO(archive.read(filename))))
            img.thumbnail((size, size), Image.Resampling.LANCZOS)
            if filename == "hair/short01/short01_diffuse.png":
                img = Image.fromarray(hair_atlas(np.asarray(img.convert("RGBA"))))
            if masked:
                mime = "image/png"
                img.convert("RGBA").save(data, "PNG", compress_level=6)
            else:
                mime = "image/jpeg"
                img.convert("RGB").save(data, "JPEG", quality=91, subsampling=0)
            index = self.add("images", name=Path(filename).stem,
                             mimeType=mime, bufferView=self.view(data.getvalue()))
            self.cache[filename] = self.add("textures", source=index)
        return {"index": self.cache[filename]}

    def face_roughness(self, part):
        """Pack a UV roughness mask, retaining the original response below the jaw."""
        from PIL import ImageDraw
        # Metallic factor stays at zero. The green channel is roughness.
        img = Image.new("RGB", (512, 512), (255, round(255*.62), 0))
        paint = ImageDraw.Draw(img)
        xy = np.rint(511*part.uv).astype(int)
        for face in part.faces:
            x, y, z = part.xyz[[i for i, _ in face]].mean(axis=0)
            if y <= 1.497 or z <= .043:
                continue
            mask = min(1., (y-1.497)/.025, (z-.043)/.056)
            nose = np.exp(-((abs(x)/.019)**2 + ((y-1.584)/.026)**2))
            lips = np.exp(-((abs(x)/.028)**2 + ((y-1.556)/.008)**2))
            cheek = np.exp(-(((abs(x)-.041)/.021)**2 + ((y-1.595)/.022)**2))
            variation = np.cos(x*263.-y*117.)*np.sin(y*332.+z*76.)
            level = .62 + mask*(.274 - .075*nose - .122*lips - .034*cheek + .021*variation)
            paint.polygon([tuple(xy[j]) for _, j in face], (255, round(255*level), 0))
        packed = io.BytesIO()
        img.save(packed, "PNG")
        image = self.add("images", name="portrait_roughness", mimeType="image/png",
                         bufferView=self.view(packed.getvalue()))
        return {"index": self.add("textures", source=image)}

    def material(self, actor, part):
        name = part.name
        masked = name in ("Eyes", "Brows", "Lashes", "Hair")
        detail = {"Hair": 1024, "Brows": 512, "Eyes": 512, "Lashes": 256}.get(name, 2048)
        roughness = {"Eyes": .195, "Body": 1., "Hair": .56, "Home": .88, "Campus": .77}.get(name, .64)
        color = self.texture(actor.assets, "alex_iris.png" if name == "Eyes" else part.color, detail, masked)
        # In a generic viewer the short-sleeve set is visible. The rehearsal controller
        # instantiates the alternate materials only on this particular actor.
        alternate = part.outfit == "campus"
        base = {"metallicFactor": 0., "roughnessFactor": roughness,
                "baseColorTexture": color, "baseColorFactor": [1., 1., 1., 0. if alternate else 1.]}
        if name == "Body":
            base["metallicRoughnessTexture"] = self.face_roughness(part)
        settings = {}
        if masked or alternate:
            settings.update(alphaMode="MASK", alphaCutoff=.36 if name == "Hair" else .44)
        if name in ("Brows", "Lashes"):
            settings = {"alphaMode": "BLEND"}
        if name == "Eyes":
            self.json["extensionsUsed"] = ["KHR_materials_clearcoat"]
            settings["extensions"] = {"KHR_materials_clearcoat": {"clearcoatFactor": .84,
                                                                "clearcoatRoughnessFactor": .136}}
        if name == "Brows":
            base["baseColorFactor"] = [.49, .52, .56, .91]
        if name == "Lashes":
            base["baseColorFactor"][3] = .72
        if part.normal:
            settings["normalTexture"] = {**self.texture(actor.assets, part.normal, 1024), "scale": .72}
            settings["occlusionTexture"] = {
                **self.texture(actor.assets, part.normal.replace("_normal.png", "_ao.png"), 1024),
                "strength": .7,
            }
        return self.add("materials", name=name, pbrMetallicRoughness=base,
                        doubleSided=(masked and name != "Eyes") or bool(part.normal), **settings)

    def mesh(self, actor, part):
        # Split only UV seams. Compute smooth normals on the original vertex domain.
        lut, faces = {}, []
        for face in part.faces:
            ids = [lut.setdefault(pair, len(lut)) for pair in face]
            faces.extend((ids[0], ids[k], ids[k + 1]) for k in range(1, len(ids)-1))
        vi, ti = np.array(list(lut)).T
        tris = np.array(faces)
        pts = part.xyz[vi]
        normals = smooth_normals(pts, tris, vi, len(part.xyz))
        if part.name == "Eyes":
            normals = cornea_normals(pts, normals)
        if part.name == "Hair":
            normals = hair_normals(pts, normals)
        frames = None
        if part.normal:
            keep, frames, tris = tangent_seams(pts, normals, part.uv[ti], tris)
            vi, ti = vi[keep], ti[keep]
            pts, normals = pts[keep], normals[keep]
        joints, weights = mapped_skin(part.weights[vi])
        attrs = dict(
            POSITION=self.attribute(pts, bounds=True, target=34962),
            NORMAL=self.attribute(normals, target=34962),
            TEXCOORD_0=self.attribute(part.uv[ti], target=34962),
            JOINTS_0=self.attribute(joints, "u1", target=34962),
            WEIGHTS_0=self.attribute(weights, target=34962),
        )
        if part.name == "Body":
            attrs["COLOR_0"] = self.attribute(skin_tint(pts), target=34962)
        if frames is not None:
            attrs["TANGENT"] = self.attribute(frames, target=34962)
        primitive = dict(attributes=attrs, indices=self.attribute(tris.ravel(), "<u2", target=34963),
                         material=self.material(actor, part))
        extra = {}
        if part.closure is not None:
            shapes = {"EyesClosed": part.closure}
            if part.name == "Body":
                shapes["MouthOpen"] = actor.mouth
            primitive["targets"] = []
            for delta in shapes.values():
                shaped = smooth_normals(pts+delta[vi], tris, vi, len(part.xyz))
                primitive["targets"].append({
                    "POSITION": self.attribute(delta[vi], bounds=True, target=34962),
                    "NORMAL": self.attribute(shaped-normals, target=34962),
                })
            extra.update(weights=[0.]*len(shapes), extras={"targetNames": list(shapes)})
        mi = self.add("meshes", name=part.name, primitives=[primitive], **extra)
        ni = self.add("nodes", name=part.name, mesh=mi, skin=0, extras={"outfit": part.outfit})
        self.json["scenes"][0]["nodes"].append(ni)

    def animate(self, actor):
        from motion import DURATION, pose
        times = np.linspace(0, DURATION, round(DURATION * 30) + 1)
        frames = [pose(actor, t) for t in times]
        inputs = self.attribute(times, bounds=True)
        channels, samplers = [], []

        def track(node, path, values):
            channels.append(dict(sampler=len(samplers), target=dict(node=node, path=path)))
            samplers.append(dict(input=inputs, output=self.attribute(values), interpolation="LINEAR"))

        track(actor.names.index("pelvis"), "translation", [f.hip for f in frames])
        for idx, name in enumerate(actor.names):
            parents = actor.parent[name]
            if not parents:
                continue
            local = [f.rot[parents].T @ f.rot[name] for f in frames]
            if np.allclose(local, np.eye(3), atol=1e-5):
                continue
            quat = Rotation.from_matrix(np.array(local)).as_quat()
            for i in range(1, len(quat)):
                if np.dot(quat[i-1], quat[i]) < 0:
                    quat[i] *= -1
            track(idx, "rotation", quat)
        for idx, node in enumerate(self.json["nodes"]):
            if "mesh" in node and "weights" in self.json["meshes"][node["mesh"]]:
                # glTF uses one interleaved SCALAR stream for every morph on a node.
                names = self.json["meshes"][node["mesh"]]["extras"]["targetNames"]
                track(idx, "weights", [f.blink if key == "EyesClosed" else 0. for f in frames for key in names])
        self.json["animations"] = [dict(name="AlexBed", channels=channels, samplers=samplers)]

    def write(self, path):
        self.bytes.extend(b"\x00" * (-len(self.bytes) % 4))
        self.json["buffers"] = [{"byteLength": len(self.bytes)}]
        text = json.dumps(self.json, allow_nan=False, separators=(",", ":")).encode()
        text += b" " * (-len(text) % 4)
        with open(path, "wb") as f:
            f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(self.bytes)))
            for kind, data in [(b"JSON", text), (b"BIN\x00", self.bytes)]:
                f.write(struct.pack("<I4s", len(data), kind))
                f.write(data)
        print(f"{path} • {Path(path).stat().st_size:,} bytes • {len(self.json['meshes'])} skinned meshes")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("sources", type=Path)
    p.add_argument("output", type=Path)
    args = p.parse_args()
    actor = Actor(args.sources).dress()
    file = GLB()
    file.rig(actor)
    for part in actor.parts:
        file.mesh(actor, part)
    file.animate(actor)
    file.write(args.output)


if __name__ == "__main__":
    main()
