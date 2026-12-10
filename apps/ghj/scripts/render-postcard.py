"""Render the postcard plate from the same exported coast and lighthouse."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

folder = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
bpy.ops.import_scene.gltf(filepath=str(folder / 'headland.glb'))
scene = bpy.context.scene

bpy.ops.object.camera_add(location=(8, -46, 7.1))
camera = bpy.context.object
camera.rotation_euler = (Vector((0, 0, 12.6)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.sensor_fit = 'VERTICAL'
camera.data.lens = 12 / math.tan(math.radians(44) / 2)
camera.data.shift_x = -0.105
scene.camera = camera

world = scene.world
world.use_nodes = True
nodes = world.node_tree.nodes
links = world.node_tree.links
normal = nodes.new('ShaderNodeTexCoord')
axes = nodes.new('ShaderNodeSeparateXYZ')
altitude = nodes.new('ShaderNodeMath')
altitude.operation = 'ABSOLUTE'
sky = nodes.new('ShaderNodeValToRGB')
horizon, zenith = sky.color_ramp.elements
horizon.position = .015
horizon.color = (.34, .43, .49, 1)
zenith.position = .54
zenith.color = (.055, .104, .179, 1)
clouds = nodes.new('ShaderNodeTexNoise')
clouds.inputs['Scale'].default_value = 19
clouds.inputs['Detail'].default_value = 3
cloud_grade = nodes.new('ShaderNodeValToRGB')
cloud_grade.color_ramp.elements[0].color = (.63, .69, .77, 1)
cloud_grade.color_ramp.elements[1].color = (1, 1, 1, 1)
cloud_light = nodes.new('ShaderNodeMixRGB')
cloud_light.blend_type = 'MULTIPLY'
cloud_light.inputs[0].default_value = .7
links.new(normal.outputs['Normal'], clouds.inputs['Vector'])
links.new(clouds.outputs['Fac'], cloud_grade.inputs[0])
links.new(normal.outputs['Normal'], axes.inputs[0])
links.new(axes.outputs['Z'], altitude.inputs[0])
links.new(altitude.outputs[0], sky.inputs[0])
links.new(sky.outputs[0], cloud_light.inputs[1])
links.new(cloud_grade.outputs[0], cloud_light.inputs[2])
links.new(cloud_light.outputs[0], nodes.get('Background').inputs[0])

bpy.ops.mesh.primitive_plane_add(size=1400)
ocean = bpy.context.object
water = bpy.data.materials.new('Wind on night water')
water.use_nodes = True
ocean.data.materials.append(water)
nodes = water.node_tree.nodes
links = water.node_tree.links
surface = nodes.get('Principled BSDF')
surface.inputs['Base Color'].default_value = (.029, .096, .137, 1)
surface.inputs['Roughness'].default_value = .29
coords = nodes.new('ShaderNodeTexCoord')
wind = nodes.new('ShaderNodeVectorMath')
wind.operation = 'MULTIPLY'
wind.inputs[1].default_value = (.39, 1.7, .8)
ripples = nodes.new('ShaderNodeTexNoise')
ripples.inputs['Scale'].default_value = 3.4
ripples.inputs['Detail'].default_value = 4
bump = nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = .51
bump.inputs['Distance'].default_value = .43
links.new(coords.outputs['Object'], wind.inputs[0])
links.new(wind.outputs[0], ripples.inputs['Vector'])
links.new(ripples.outputs['Fac'], bump.inputs['Height'])
links.new(bump.outputs['Normal'], surface.inputs['Normal'])

bpy.ops.object.light_add(type='SUN', location=(-22, -17, 28))
moon = bpy.context.object
moon.rotation_euler = (-moon.location).to_track_quat('-Z', 'Y').to_euler()
moon.data.energy = 1.6
moon.data.color = (.78, .86, 1)

bpy.ops.object.light_add(type='POINT', location=(0, -1.2, 10.95))
bpy.context.object.data.energy = 1100
bpy.context.object.data.shadow_soft_size = .67
bpy.context.object.data.color = (1, .52, .19)
panes = bpy.data.materials.get('Lantern panes').node_tree.nodes.get('Principled BSDF')
panes.inputs['Emission Color'].default_value = (1, .57, .22, 1)
panes.inputs['Emission Strength'].default_value = 9.0

# Keep the lantern bloom in the rendered asset so preview and export share it.
compositor = bpy.data.node_groups.new('Postcard lantern bloom', 'CompositorNodeTree')
scene.compositing_node_group = compositor
compositor.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
render = compositor.nodes.new('CompositorNodeRLayers')
glare = compositor.nodes.new('CompositorNodeGlare')
glare.inputs['Type'].default_value = 'Fog Glow'
glare.inputs['Threshold'].default_value = 2.2
glare.inputs['Strength'].default_value = .78
glare.inputs['Size'].default_value = .46
output = compositor.nodes.new('NodeGroupOutput')
compositor.links.new(render.outputs['Image'], glare.inputs['Image'])
compositor.links.new(glare.outputs['Image'], output.inputs['Image'])

scene.render.engine = 'CYCLES'
scene.cycles.samples = 20
scene.cycles.use_denoising = True
scene.render.resolution_x = 1440
scene.render.resolution_y = 2160
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 88
scene.render.filepath = str(folder / 'postcard.jpg')
bpy.ops.render.render(write_still=True)
