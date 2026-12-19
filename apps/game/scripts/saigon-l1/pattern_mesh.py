"""Offline L1 pattern tooling. Blender 4.3, metric sizes, no add-ons.

Build in a fresh session with --factory-startup --disable-autoexec. Only original
procedural geometry is exported. No scene, font or texture dependencies.
"""
import base64
import json
import math
from pathlib import Path
import struct

import bpy
import bmesh

ROOT = Path(__file__).resolve().parent
OUTPUT = (ROOT / "../../src/features/citymap/saigonCentre/l1").resolve()


def three(p):
    return p[0], p[2], -p[1]


def blender(p):
    return p[0], -p[2], p[1]


def pack(mesh, name):
    """One seam per UV chart. Retain per-corner normals after Blender evaluation."""
    mesh.calc_loop_triangles()
    vertices, ids, links = bytearray(), bytearray(), {}
    coords = mesh.uv_layers.active.data
    area = 0.
    for tri in mesh.loop_triangles:
        if tri.area < 1.e-12:
            continue
        area += tri.area
        for k in tri.loops:
            point = three(mesh.vertices[mesh.loops[k].vertex_index].co)
            normal = three(mesh.corner_normals[k].vector)
            uv = coords[k].uv
            assert all(math.isfinite(v) for v in (*point, *normal, *uv))
            assert abs(sum(t*t for t in normal) - 1.) < 1.e-3
            row = struct.pack('<hhhbbbHH', *(round(v*40000) for v in point),
                              *(round(v*127) for v in normal),
                              *(round(max(0, min(1, v))*65535) for v in uv))
            if row not in links:
                links[row] = len(links)
                vertices.extend(row)
            ids.extend(struct.pack('<H', links[row]))
    assert 0 < len(links) < 65536 and len(ids) % 6 == 0
    print(f'{name}: {len(links)} split vertices, {len(ids)//6} facets, {area:.5f} m^2')
    return dict(points=base64.b64encode(vertices).decode(), faces=base64.b64encode(ids).decode())


def skin(name, rings, subdivide=0, closed=True):
    """Closed circumference loft with a longitudinal seam and metric UVs."""
    count = len(rings[0])
    assert all(len(ring) == count for ring in rings)
    points = [blender(co) for row in rings for co in row]
    faces, uv = [], []
    for j in range(len(rings)-1):
        v, t = j/(len(rings)-1), (j+1)/(len(rings)-1)
        for k in range(count):
            left = j*count+k
            right = j*count+(k+1)%count
            faces.append([left, left+count, right+count, right])
            u, s = k/count, (k+1)/count
            uv += [(u, v), (u, t), (s, t), (s, v)]
    if closed:
        for j in [0, len(rings)-1]:
            a = list(range(count))
            if j:
                a.reverse()
            faces.append([j*count+i for i in a])
            uv += [(.5+.48*math.cos(i*math.tau/count), .5+.48*math.sin(i*math.tau/count)) for i in a]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    assert not mesh.validate(), name
    tex = mesh.uv_layers.new(name='cut')
    assert len(tex.data) == len(uv)
    for i, p in enumerate(uv):
        tex.data[i].uv = p
    for face in mesh.polygons:
        face.use_smooth = len(face.vertices) == 4
    mesh.update()
    check = bmesh.new()
    check.from_mesh(mesh)
    if closed:
        assert all(edge.is_manifold and edge.is_contiguous for edge in check.edges)
        assert check.calc_volume(signed=True) > 1.e-8
    check.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if subdivide:
        sub = obj.modifiers.new('Rolled edge', 'SUBSURF')
        sub.subdivision_type = 'CATMULL_CLARK'
        sub.levels = sub.render_levels = subdivide
        sub.uv_smooth = 'PRESERVE_BOUNDARIES'
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    result = pack(evaluated.data, name)
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.meshes.remove(mesh)
    return result


def save(name, parts):
    OUTPUT.mkdir(exist_ok=True, parents=True)
    out = OUTPUT / (name + '.json')
    out.write_text(json.dumps(parts, separators=(',', ':'), sort_keys=True)+'\n')
    print(out, out.stat().st_size)
