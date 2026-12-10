"""Build the coastal set and shoreline map with Blender's background Python."""
import argparse
import math
from pathlib import Path
import struct
import sys
import zlib

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np


args = argparse.ArgumentParser()
args.add_argument('cliff', type=Path)
args.add_argument('destination', type=Path)
options = args.parse_args(sys.argv[sys.argv.index('--') + 1:])
options.destination.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(options.cliff.resolve()))
cliff = next(obj for obj in bpy.context.selected_objects if obj.type == 'MESH')
cliff.name = 'Coastal_Cliff'
bpy.context.view_layer.objects.active = cliff
cliff.scale = (0.77, 1.8, 0.84)
cliff.location.z = -2.1
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
decimate = cliff.modifiers.new('Web triangle budget', 'DECIMATE')
decimate.ratio = 0.028
bpy.ops.object.modifier_apply(modifier=decimate.name)
for polygon in cliff.data.polygons:
    polygon.use_smooth = True


def shoreline():
    # The PNG spans world X -22..22 and world Z -12..12 (Blender -Y).
    width, height = 224, 122
    tree = BVHTree.FromObject(cliff, bpy.context.evaluated_depsgraph_get())
    exposed = np.zeros((height, width), dtype=bool)
    for row in range(height):
        z = -12 + (row + 0.5) * 24 / height
        for col in range(width):
            x = -22 + (col + 0.5) * 44 / width
            hit, *_ = tree.ray_cast((x, -z, 25), (0, 0, -1))
            exposed[row, col] = hit is not None and hit.z > 0.07
    distance = np.where(exposed, 0.0, 40.0).astype(np.float32)
    step = 44 / width
    for _ in range(34):
        padded = np.pad(distance, 1, constant_values=40)
        for dy, dx in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)):
            distance = np.minimum(distance, padded[1+dy:1+dy+height,1+dx:1+dx+width] + math.hypot(dx, dy) * step)
    pixels = (np.minimum(distance, 5) * 51).round().astype(np.uint8)
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    scanlines = b''.join(b'\0' + row.tobytes() for row in pixels[::-1])
    image = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>2I5B', width, height, 8, 0, 0, 0, 0))
    image += chunk(b'IDAT', zlib.compress(scanlines, 9)) + chunk(b'IEND', b'')
    (options.destination / 'shore.png').write_bytes(image)
    center, *_ = tree.ray_cast((0, 0, 25), (0, 0, -1))
    print(f'Cliff triangles: {len(cliff.data.polygons):,}; tower ground: {center.z:.2f}')


shoreline()


def material(name, rgb, roughness=.76, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = mat.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metallic
    return mat


stone = material('Ivory limewashed masonry', (.56, .51, .42))
base = material('Granite foundation', (.14, .155, .16))
trim = material('Weathered pale coping', (.66, .59, .48))
metal = material('Painted iron', (.064, .083, .091), .42, .3)
copper = material('Dark copper roof', (.143, .098, .066), .49, .25)
window = material('Blue-black apertures', (.015, .027, .032), .28, .15)
glass = material('Lantern panes', (.135, .105, .067), .21, .12)
door = material('Oil-painted door', (.165, .104, .075))
parts = []


def finish(name, mat, round_shape=False):
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    if round_shape:
        for face in obj.data.polygons:
            face.use_smooth = abs(face.normal.z) < 0.97
    parts.append(obj)
    return obj


def cone(name, z, lower, upper, depth, mat, sides=40, xy=(0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=lower, radius2=upper, depth=depth, location=(*xy, z))
    return finish(name, mat, sides > 12)


def box(name, at, dimensions, mat, angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    obj = finish(name, mat)
    obj.dimensions = dimensions
    obj.rotation_euler.z = angle
    return obj


cone('Footing', 4.18, 1.58, 1.4, .63, base)
cone('Footing coping', 4.53, 1.43, 1.37, .16, trim)
cone('Tapered shaft', 7.21, 1.3, .85, 5.34, stone)
for z, radius, depth in [(4.71, 1.34, .19), (9.48, .95, .16), (9.84, 1.06, .25), (10.03, 1.40, .22)]:
    cone('Stone course', z, radius, radius * .97, depth, trim)
cone('Gallery deck', 10.19, 1.44, 1.44, .14, metal)
cone('Lantern sill', 10.35, 1.0, .97, .2, copper, 12)
cone('Glazed enclosure', 10.95, .89, .84, 1.02, glass, 12)
cone('Lantern cornice', 11.50, 1.02, .97, .15, metal, 12)
cone('Copper roof', 11.89, 1.13, .27, .69, copper, 12)
cone('Finial', 12.27, .13, .04, .29, metal, 12)
for i in range(12):
    angle = i * math.tau / 12
    unit = (math.cos(angle), math.sin(angle))
    cone('Glazing mullion', 10.95, .044, .04, 1.17, metal, 8, tuple(.87 * u for u in unit))
    cone('Gallery baluster', 10.46, .032, .032, .48, metal, 8, tuple(1.36 * u for u in unit))
for z in [10.48, 10.69]:
    bpy.ops.mesh.primitive_torus_add(major_segments=48, minor_segments=6, location=(0, 0, z), major_radius=1.36, minor_radius=.028)
    finish('Gallery railing', metal, True)
for z, angle, radius in [(6.38, -1.35, 1.16), (8.05, -.86, 1.02), (8.91, -2.43, .94)]:
    x, y = radius * math.cos(angle), radius * math.sin(angle)
    turn = angle + math.pi / 2
    box('Window surround', (x, y, z), (.42, .13, .71), trim, turn)
    box('Recessed glazing', (x * 1.066, y * 1.066, z), (.25, .043, .48), window, turn)
    box('Projecting sill', (x * 1.06, y * 1.06, z - .34), (.46, .21, .09), trim, turn)
box('Door lintel', (.17, -1.25, 5.46), (.79, .2, 1.56), trim)
box('Door', (.17, -1.375, 5.4), (.58, .09, 1.35), door)
for i in range(3):
    box('Entry stair', (.17, -1.43 - i*.18, 4.48 - i*.13), (.86, .48, .25), base)

bpy.ops.object.select_all(action='DESELECT')
for part in parts:
    part.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
bpy.context.object.name = 'Lighthouse'
for image in bpy.data.images:
    if image.name.startswith('coastal_cliff_02') and max(image.size) > 768:
        scale = 768 / max(image.size)
        image.scale(*(round(axis * scale) for axis in image.size))
bpy.ops.export_scene.gltf(
    filepath=str((options.destination / 'headland.glb').resolve()),
    export_format='GLB', export_image_format='JPEG', export_jpeg_quality=83,
)
