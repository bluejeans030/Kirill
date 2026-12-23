"""
Procedural Blender script to construct the animated 3D Berlin scene for Kirill's daedalOS portfolio.

Scene layout (Blender coordinates: Z-up; camera at -Y looking toward +Y):
  - Center (0, 0, 0): Heavy wooden desk on a cobblestone Berlin square (Berliner Platz)
  - On desk: Modern dark-blue metallic laptop with named `LaptopScreen` mesh + camera empties
  - Left (-X): Humboldt-Universität zu Berlin (Hauptgebäude)
  - Right (+X): Museumsinsel (Altes Museum colonnade + patina copper dome)
  - Ahead (+Y): Krumme Lanke (lake, shoreline, wooden pier, rowboat, Grunewald trees)
  - In front of desk (Y ≈ -2.0..-1.45): 6 animated Roblox-style 1990s Berlin Nachwendezeit pedestrians

Run headless:
  blender --background --python blender/build_berlin_scene.py -- --blend blender/berlin_scene.blend --glb public/models/berlin_scene.glb

Or open inside Blender with Blender MCP enabled to inspect and tweak live!
"""

import math
import os
import random
import sys

import bpy
from mathutils import Vector

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    blend_path = "blender/berlin_scene.blend"
    glb_path = "public/models/berlin_scene.glb"
    i = 0
    while i < len(argv):
        if argv[i] == "--blend" and i + 1 < len(argv):
            blend_path = argv[i + 1]
            i += 2
        elif argv[i] == "--glb" and i + 1 < len(argv):
            glb_path = argv[i + 1]
            i += 2
        else:
            i += 1
    return os.path.abspath(blend_path), os.path.abspath(glb_path)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def get_or_create_collection(name, parent=None):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def make_mat(name, color, roughness=0.65, metallic=0.0, emission=None, emission_strength=0.0, alpha=1.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
    if alpha < 1.0 and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    return mat


def add_box(name, location, scale, mat, col, rot=(0, 0, 0), bevel=0.0, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if mat is not None:
        obj.data.materials.append(mat)
    link_obj(obj, col)
    if parent is not None:
        obj.parent = parent
    return obj


def add_cylinder(name, location, radius, depth, mat, col, vertices=16, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if mat is not None:
        obj.data.materials.append(mat)
    link_obj(obj, col)
    if parent is not None:
        obj.parent = parent
    return obj


def add_sphere(name, location, radius, mat, col, segments=16, rings=10, scale=(1, 1, 1), parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat is not None:
        obj.data.materials.append(mat)
    link_obj(obj, col)
    if parent is not None:
        obj.parent = parent
    return obj


def add_empty(name, location, rot=(0, 0, 0), col=None, parent=None):
    emp = bpy.data.objects.new(name, None)
    emp.location = location
    emp.rotation_euler = rot
    if col is not None:
        col.objects.link(emp)
    else:
        bpy.context.scene.collection.objects.link(emp)
    if parent is not None:
        emp.parent = parent
    return emp


def set_flat_or_smooth(obj, smooth=True):
    if obj.type != "MESH":
        return
    for p in obj.data.polygons:
        p.use_smooth = smooth


# ---------------------------------------------------------------------------
# Materials Palette
# ---------------------------------------------------------------------------

def build_materials():
    return {
        # Ground / Square
        "cobble_a": make_mat("Cobble_A", (0.43, 0.42, 0.40), roughness=0.88),
        "cobble_b": make_mat("Cobble_B", (0.36, 0.35, 0.34), roughness=0.90),
        "cobble_border": make_mat("Cobble_Border", (0.55, 0.53, 0.49), roughness=0.82),
        "grass": make_mat("Grass_Berlin", (0.24, 0.42, 0.19), roughness=0.92),
        "sand": make_mat("Sand_Shore", (0.76, 0.68, 0.52), roughness=0.95),
        "water": make_mat("Krumme_Lanke_Water", (0.09, 0.34, 0.46), roughness=0.12, metallic=0.18),
        "wood_pier": make_mat("Wood_Pier", (0.36, 0.25, 0.16), roughness=0.85),
        # Desk
        "walnut_dark": make_mat("Walnut_Dark", (0.13, 0.065, 0.03), roughness=0.38),
        "walnut_mid": make_mat("Walnut_Mid", (0.20, 0.10, 0.05), roughness=0.42),
        "brass": make_mat("Brass", (0.82, 0.64, 0.28), roughness=0.28, metallic=0.92),
        "ceramic_white": make_mat("Ceramic_White", (0.94, 0.92, 0.88), roughness=0.22),
        "coffee": make_mat("Coffee", (0.14, 0.08, 0.04), roughness=0.18),
        "paper": make_mat("Paper", (0.96, 0.95, 0.90), roughness=0.82),
        "notebook_red": make_mat("Notebook_Red", (0.62, 0.14, 0.16), roughness=0.65),
        "lamp_glow": make_mat("Lamp_Glow", (1.0, 0.90, 0.68), roughness=0.3, emission=(1.0, 0.84, 0.52), emission_strength=3.2),
        "plant_green": make_mat("Plant_Green", (0.18, 0.48, 0.22), roughness=0.68),
        "terracotta": make_mat("Terracotta", (0.68, 0.34, 0.22), roughness=0.78),
        "ampel_green": make_mat("Ampel_Green", (0.15, 0.85, 0.35), roughness=0.35, emission=(0.15, 0.85, 0.35), emission_strength=0.6),
        # Laptop (modern dark-blue metallic)
        "laptop_blue": make_mat("Laptop_DarkBlue_Metallic", (0.02, 0.07, 0.24), roughness=0.20, metallic=0.94),
        "laptop_edge": make_mat("Laptop_Edge_Metallic", (0.08, 0.22, 0.48), roughness=0.16, metallic=0.96),
        "laptop_key": make_mat("Laptop_Key", (0.06, 0.07, 0.10), roughness=0.52, metallic=0.15),
        "laptop_trackpad": make_mat("Laptop_Trackpad", (0.06, 0.14, 0.30), roughness=0.16, metallic=0.82),
        "laptop_bezel": make_mat("Laptop_Bezel", (0.02, 0.02, 0.04), roughness=0.32, metallic=0.3),
        "laptop_screen": make_mat("Laptop_Screen_Mat", (0.10, 0.22, 0.48), roughness=0.12, emission=(0.18, 0.42, 0.78), emission_strength=1.4),
        # Architecture
        "hu_ochre": make_mat("HU_Ochre", (0.85, 0.74, 0.50), roughness=0.78),
        "hu_trim": make_mat("HU_Trim", (0.93, 0.89, 0.78), roughness=0.72),
        "hu_roof": make_mat("HU_Slate_Roof", (0.24, 0.28, 0.34), roughness=0.72),
        "hu_window": make_mat("HU_Window", (0.16, 0.25, 0.34), roughness=0.18, metallic=0.45),
        "iron_dark": make_mat("Iron_Dark", (0.11, 0.13, 0.12), roughness=0.45, metallic=0.78),
        "museum_stone": make_mat("Museum_Stone", (0.84, 0.79, 0.70), roughness=0.78),
        "museum_step": make_mat("Museum_Step", (0.64, 0.61, 0.56), roughness=0.84),
        "patina_copper": make_mat("Patina_Copper", (0.27, 0.54, 0.47), roughness=0.44, metallic=0.55),
        "gold_finial": make_mat("Gold_Finial", (0.92, 0.74, 0.24), roughness=0.22, metallic=0.95),
        # Nature
        "pine_bark": make_mat("Pine_Bark", (0.34, 0.22, 0.14), roughness=0.92),
        "birch_bark": make_mat("Birch_Bark", (0.88, 0.85, 0.80), roughness=0.84),
        "pine_leaf": make_mat("Pine_Leaf", (0.13, 0.32, 0.17), roughness=0.85),
        "oak_leaf": make_mat("Oak_Leaf", (0.22, 0.44, 0.18), roughness=0.82),
        "birch_leaf": make_mat("Birch_Leaf", (0.42, 0.56, 0.20), roughness=0.80),
        "boat_red": make_mat("Boat_Red", (0.65, 0.22, 0.18), roughness=0.55),
        # Skin & Hair
        "skin_light": make_mat("Skin_Light", (0.93, 0.76, 0.62), roughness=0.62),
        "skin_mid": make_mat("Skin_Mid", (0.82, 0.62, 0.47), roughness=0.62),
        "skin_deep": make_mat("Skin_Deep", (0.48, 0.33, 0.24), roughness=0.62),
        "black_eye": make_mat("Black_Eye", (0.04, 0.04, 0.05), roughness=0.3),
        "white_shoe": make_mat("White_Shoe", (0.90, 0.90, 0.88), roughness=0.6),
    }


# ---------------------------------------------------------------------------
# 1. Berliner Platz (Square, Cobblestones, Lamps, Benches)
# ---------------------------------------------------------------------------

def build_berlin_square(mats, col):
    # Main plaza slab
    add_box("Plaza_Base", (0, -0.5, -0.10), (32.0, 17.5, 0.20), mats["cobble_a"], col)

    # Decorative granite plaza inlay around the desk
    add_box("Plaza_Inlay_Outer", (0, 0.0, 0.004), (6.2, 4.6, 0.012), mats["cobble_border"], col)
    add_box("Plaza_Inlay_Inner", (0, 0.0, 0.008), (5.5, 3.9, 0.012), mats["cobble_b"], col)

    # Promenade walkway bands in front of the desk (where 90s pedestrians walk)
    add_box("Promenade_Band_Front", (0, -2.15, 0.006), (28.0, 1.5, 0.012), mats["cobble_b"], col)
    add_box("Promenade_Curb_A", (0, -1.36, 0.012), (28.0, 0.14, 0.025), mats["cobble_border"], col)
    add_box("Promenade_Curb_B", (0, -2.94, 0.012), (28.0, 0.14, 0.025), mats["cobble_border"], col)

    # Classic Berlin streetlamps (Schinkel-Leuchte inspired)
    lamp_positions = [(-4.8, -3.5), (4.8, -3.5), (-5.8, 3.8), (5.8, 3.8), (-10.5, 3.8), (10.5, 3.8)]
    for idx, (lx, ly) in enumerate(lamp_positions):
        root = add_empty(f"BerlinLamp_{idx}", (lx, ly, 0), col=col)
        add_cylinder(f"LampBase_{idx}", (0, 0, 0.22), 0.18, 0.44, mats["iron_dark"], col, vertices=10, parent=root)
        add_cylinder(f"LampPole_{idx}", (0, 0, 1.95), 0.06, 3.2, mats["iron_dark"], col, vertices=10, parent=root)
        add_cylinder(f"LampCap_{idx}", (0, 0, 3.82), 0.26, 0.12, mats["iron_dark"], col, vertices=6, parent=root)
        add_cylinder(f"LampLantern_{idx}", (0, 0, 3.60), 0.17, 0.34, mats["lamp_glow"], col, vertices=6, parent=root)

    # Simple wooden park benches flanking the square
    bench_positions = [(-5.4, 0.8, math.pi * 0.12), (5.4, 0.8, -math.pi * 0.12)]
    for idx, (bx, by, brot) in enumerate(bench_positions):
        broot = add_empty(f"Bench_{idx}", (bx, by, 0), rot=(0, 0, brot), col=col)
        add_box(f"BenchSeat_{idx}", (0, 0, 0.44), (1.7, 0.52, 0.06), mats["wood_pier"], col, bevel=0.01, parent=broot)
        add_box(f"BenchBack_{idx}", (0, 0.22, 0.78), (1.7, 0.06, 0.42), mats["wood_pier"], col, rot=(0.18, 0, 0), bevel=0.01, parent=broot)
        for lx in (-0.7, 0.7):
            add_box(f"BenchLeg_{idx}_{lx:.1f}", (lx, 0, 0.22), (0.07, 0.46, 0.44), mats["iron_dark"], col, parent=broot)


# ---------------------------------------------------------------------------
# 2. Heavy Wooden Desk & Props
# ---------------------------------------------------------------------------

def build_heavy_desk(mats, col):
    desk = add_empty("Heavy_Wooden_Desk", (0, 0, 0), col=col)

    # Thick chamfered walnut tabletop (top surface at z = 0.78)
    add_box("Desk_Top", (0, 0, 0.745), (1.92, 0.98, 0.07), mats["walnut_dark"], col, bevel=0.012, parent=desk)
    add_box("Desk_Trim_Band", (0, 0, 0.695), (1.84, 0.90, 0.03), mats["walnut_mid"], col, bevel=0.006, parent=desk)

    # Left and right heavy drawer pedestals
    for side, sx in (("Left", -0.66), ("Right", 0.66)):
        add_box(f"Desk_Pedestal_{side}", (sx, 0, 0.365), (0.48, 0.80, 0.65), mats["walnut_dark"], col, bevel=0.008, parent=desk)
        # Plinth base
        add_box(f"Desk_Plinth_{side}", (sx, 0, 0.045), (0.52, 0.84, 0.09), mats["walnut_mid"], col, bevel=0.006, parent=desk)
        # Three carved drawer fronts + brass handles on front (-Y)
        for di, dz in enumerate((0.55, 0.37, 0.19)):
            add_box(f"Drawer_{side}_{di}", (sx, -0.405, dz), (0.39, 0.025, 0.145), mats["walnut_mid"], col, bevel=0.005, parent=desk)
            add_box(f"DrawerHandle_{side}_{di}", (sx, -0.425, dz), (0.11, 0.022, 0.022), mats["brass"], col, bevel=0.004, parent=desk)

    # Center modesty panel and kneehole rail
    add_box("Desk_Modesty", (0, 0.24, 0.42), (0.86, 0.05, 0.56), mats["walnut_mid"], col, parent=desk)
    add_box("Desk_CenterDrawer", (0, -0.405, 0.61), (0.76, 0.025, 0.095), mats["walnut_mid"], col, bevel=0.004, parent=desk)
    add_box("Desk_CenterHandle", (0, -0.425, 0.61), (0.13, 0.022, 0.02), mats["brass"], col, bevel=0.004, parent=desk)

    # Desk props (arranged cleanly around the laptop so they frame it)
    # 1. Brass banker's desk lamp (left side)
    lamp = add_empty("Desk_Lamp", (-0.70, 0.12, 0.78), col=col, parent=desk)
    add_cylinder("DeskLamp_Base", (0, 0, 0.018), 0.095, 0.036, mats["brass"], col, vertices=18, parent=lamp)
    add_cylinder("DeskLamp_Stem", (0, 0, 0.21), 0.014, 0.36, mats["brass"], col, vertices=12, parent=lamp)
    add_box("DeskLamp_Arm", (0.08, -0.02, 0.38), (0.18, 0.022, 0.022), mats["brass"], col, rot=(0, -0.18, 0), parent=lamp)
    add_cylinder("DeskLamp_Shade", (0.16, -0.03, 0.35), 0.09, 0.13, mats["patina_copper"], col, vertices=16, rot=(0, 0.28, 0), parent=lamp)
    add_sphere("DeskLamp_Bulb", (0.16, -0.03, 0.31), 0.035, mats["lamp_glow"], col, segments=10, rings=8, parent=lamp)

    # 2. Coffee mug + Ampelmännchen green coaster (right side)
    add_cylinder("Coaster_Ampel", (0.58, -0.14, 0.784), 0.062, 0.008, mats["ampel_green"], col, vertices=18, parent=desk)
    add_cylinder("Coffee_Mug", (0.58, -0.14, 0.84), 0.048, 0.105, mats["ceramic_white"], col, vertices=18, parent=desk)
    add_cylinder("Coffee_Liquid", (0.58, -0.14, 0.888), 0.042, 0.012, mats["coffee"], col, vertices=16, parent=desk)

    # 3. Red Berlin notebook + brass pen
    add_box("Notebook", (0.64, 0.18, 0.793), (0.21, 0.28, 0.026), mats["notebook_red"], col, rot=(0, 0, 0.22), bevel=0.004, parent=desk)
    add_box("Notebook_Pages", (0.642, 0.178, 0.792), (0.20, 0.268, 0.020), mats["paper"], col, rot=(0, 0, 0.22), parent=desk)
    add_cylinder("Desk_Pen", (0.52, 0.20, 0.80), 0.006, 0.16, mats["brass"], col, vertices=10, rot=(math.pi / 2, 0, -0.35), parent=desk)

    # 4. Potted mini desk plant (far left rear)
    add_cylinder("Plant_Pot", (-0.64, 0.31, 0.835), 0.062, 0.11, mats["terracotta"], col, vertices=14, parent=desk)
    for pi, (ox, oy, oz, r) in enumerate([
        (0.0, 0.0, 0.92, 0.065),
        (-0.045, 0.02, 0.94, 0.048),
        (0.045, -0.02, 0.93, 0.052),
        (0.01, 0.04, 0.96, 0.044),
    ]):
        add_sphere(f"Plant_Leaf_{pi}", (-0.64 + ox, 0.31 + oy, oz), r, mats["plant_green"], col, segments=10, rings=8, scale=(1, 1, 0.85), parent=desk)

    return desk


# ---------------------------------------------------------------------------
# 3. Modern Dark-Blue Metallic Laptop (with LaptopScreen mesh + camera markers)
# ---------------------------------------------------------------------------

def build_laptop(mats, col):
    laptop = add_empty("DarkBlue_Laptop", (0, -0.02, 0.78), col=col)

    # Base chassis (anodized dark blue metallic)
    base_w, base_d, base_h = 0.56, 0.39, 0.022
    add_box("Laptop_Base", (0, 0, base_h / 2), (base_w, base_d, base_h), mats["laptop_blue"], col, bevel=0.006, parent=laptop)
    # Bright metallic chamfer accent ring
    add_box("Laptop_EdgeAccent", (0, 0, base_h - 0.003), (base_w + 0.004, base_d + 0.004, 0.004), mats["laptop_edge"], col, parent=laptop)

    # Trackpad
    add_box("Laptop_Trackpad", (0, -0.115, base_h + 0.001), (0.17, 0.11, 0.003), mats["laptop_trackpad"], col, bevel=0.001, parent=laptop)

    # Low-poly crisp keyboard rows
    rows = 5
    cols_per_row = 12
    for r in range(rows):
        ky = 0.125 - r * 0.036
        for c in range(cols_per_row):
            kx = -0.215 + c * 0.039
            kw = 0.032
            if r == 4 and c in (3, 4, 5, 6, 7):
                if c != 5:
                    continue
                kw = 0.185
            add_box(f"Key_{r}_{c}", (kx, ky, base_h + 0.003), (kw, 0.028, 0.005), mats["laptop_key"], col, parent=laptop)

    # Hinge pivot at the back edge of the base (+Y edge)
    hinge = add_empty("Laptop_Hinge", (0, base_d / 2 - 0.012, base_h), rot=(math.radians(-16), 0, 0), col=col, parent=laptop)
    add_cylinder("Laptop_HingeBar", (0, 0, 0), 0.011, 0.44, mats["laptop_edge"], col, vertices=14, rot=(0, math.pi / 2, 0), parent=hinge)

    # Lid shell (stands almost vertical, angled back 16 degrees -> facing viewer at -Y)
    lid_w, lid_h, lid_t = 0.56, 0.365, 0.013
    add_box("Laptop_Lid", (0, 0.008, lid_h / 2), (lid_w, lid_t, lid_h), mats["laptop_blue"], col, bevel=0.005, parent=hinge)
    # Screen bezel on front face (-Y side of lid)
    add_box("Laptop_Bezel", (0, 0.0, lid_h / 2), (lid_w - 0.018, 0.004, lid_h - 0.018), mats["laptop_bezel"], col, parent=hinge)

    # Named plane mesh for Three.js live canvas / click-to-zoom target
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, -0.004, lid_h / 2 + 0.006), rotation=(math.pi / 2, 0, 0))
    screen = bpy.context.active_object
    screen.name = "LaptopScreen"
    screen.scale = (lid_w - 0.044, lid_h - 0.052, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    screen.data.materials.append(mats["laptop_screen"])
    link_obj(screen, col)
    screen.parent = hinge

    # Tiny webcam dot
    add_sphere("Laptop_Webcam", (0, -0.003, lid_h - 0.016), 0.004, mats["laptop_edge"], col, segments=8, rings=6, parent=hinge)

    # Marker empties so Three.js knows exact zoom target and hero camera position
    add_empty("CameraTarget_Laptop", (0, 0.16, 0.99), col=col)
    add_empty("CameraPos_Laptop", (0, -0.56, 1.08), col=col)
    add_empty("CameraPos_Overview", (0.0, -10.8, 3.35), col=col)
    add_empty("CameraTarget_Overview", (0.0, 3.8, 2.15), col=col)

    return laptop


# ---------------------------------------------------------------------------
# 4. Left (-X): Humboldt-Universität zu Berlin (Hauptgebäude)
# ---------------------------------------------------------------------------

def build_hu_berlin(mats, col):
    hu = add_empty("HU_Berlin_Hauptgebaeude", (-13.2, 8.6, 0), rot=(0, 0, math.radians(48)), col=col)

    # Grand central block
    add_box("HU_MainBlock", (0, 0, 3.3), (11.6, 4.2, 6.6), mats["hu_ochre"], col, bevel=0.05, parent=hu)
    add_box("HU_Plinth", (0, 0, 0.55), (11.9, 4.5, 1.1), mats["museum_step"], col, parent=hu)
    add_box("HU_Cornice", (0, 0, 6.55), (12.1, 4.7, 0.35), mats["hu_trim"], col, parent=hu)
    # Central slate hipped roof
    add_box("HU_RoofMain", (0, 0, 7.35), (11.2, 3.6, 1.25), mats["hu_roof"], col, bevel=0.25, parent=hu)

    # Iconic protruding central portico + triangular pediment
    add_box("HU_PorticoBack", (0, -2.35, 3.3), (4.6, 0.8, 6.6), mats["hu_ochre"], col, parent=hu)
    for cx in (-1.9, -0.95, 0.0, 0.95, 1.9):
        add_cylinder(f"HU_Column_{cx:.2f}", (cx, -2.9, 3.65), 0.22, 5.1, mats["hu_trim"], col, vertices=14, parent=hu)
    add_box("HU_Entablature", (0, -2.85, 6.35), (4.9, 1.1, 0.48), mats["hu_trim"], col, parent=hu)
    # Pediment approximation (layered triangular prism)
    add_box("HU_Pediment_Base", (0, -2.85, 6.75), (4.8, 1.0, 0.34), mats["hu_trim"], col, parent=hu)
    add_box("HU_Pediment_Mid", (0, -2.85, 7.12), (3.1, 0.95, 0.38), mats["hu_trim"], col, parent=hu)
    add_box("HU_Pediment_Top", (0, -2.85, 7.45), (1.3, 0.90, 0.32), mats["hu_trim"], col, parent=hu)

    # Left & Right forward wings (U-shaped Ehrenhof)
    for side, wx in (("L", -4.45), ("R", 4.45)):
        add_box(f"HU_Wing_{side}", (wx, -3.4, 3.0), (2.7, 3.6, 6.0), mats["hu_ochre"], col, bevel=0.04, parent=hu)
        add_box(f"HU_WingRoof_{side}", (wx, -3.4, 6.55), (2.5, 3.3, 1.05), mats["hu_roof"], col, bevel=0.22, parent=hu)

    # Windows across main facade (two tall floors)
    for floor_z in (2.3, 4.75):
        for wx in (-4.8, -3.6, -2.4, 2.4, 3.6, 4.8):
            add_box(f"HU_Win_{wx:.1f}_{floor_z:.1f}", (wx, -2.14, floor_z), (0.72, 0.12, 1.42), mats["hu_window"], col, parent=hu)
            add_box(f"HU_WinFrame_{wx:.1f}_{floor_z:.1f}", (wx, -2.10, floor_z + 0.78), (0.86, 0.16, 0.14), mats["hu_trim"], col, parent=hu)

    # Famous Humboldt brother statues (plinths + stylized silhouettes at courtyard entrance)
    for name, sx in (("Alexander", -1.9), ("Wilhelm", 1.9)):
        add_box(f"HU_StatuePlinth_{name}", (sx, -4.9, 0.65), (0.85, 0.85, 1.3), mats["museum_step"], col, parent=hu)
        add_cylinder(f"HU_Statue_{name}", (sx, -4.9, 1.75), 0.24, 0.95, mats["patina_copper"], col, vertices=10, parent=hu)
        add_sphere(f"HU_StatueHead_{name}", (sx, -4.9, 2.38), 0.16, mats["patina_copper"], col, segments=10, rings=8, parent=hu)

    return hu


# ---------------------------------------------------------------------------
# 5. Right (+X): Museumsinsel (Colonnade + Patina Copper Dome)
# ---------------------------------------------------------------------------

def build_museumsinsel(mats, col):
    mi = add_empty("Museumsinsel", (13.2, 8.6, 0), rot=(0, 0, math.radians(-48)), col=col)

    # Stepped granite podium
    add_box("MI_Steps_Low", (0, 0, 0.30), (11.8, 6.2, 0.60), mats["museum_step"], col, parent=mi)
    add_box("MI_Steps_High", (0, 0.2, 0.82), (11.0, 5.4, 0.45), mats["museum_step"], col, parent=mi)

    # Main sandstone hall
    add_box("MI_Hall", (0, 0.85, 3.35), (10.4, 3.9, 4.6), mats["museum_stone"], col, bevel=0.05, parent=mi)
    add_box("MI_Entablature", (0, -0.05, 5.95), (10.9, 5.1, 0.72), mats["hu_trim"], col, parent=mi)
    add_box("MI_Attic", (0, 0.4, 6.65), (10.4, 4.0, 0.72), mats["museum_stone"], col, parent=mi)

    # Grand Altes Museum colonnade (10 columns across the front)
    for i in range(10):
        cx = -4.5 + i * 1.0
        add_cylinder(f"MI_Col_{i}", (cx, -2.0, 3.32), 0.23, 4.55, mats["hu_trim"], col, vertices=14, parent=mi)
        add_box(f"MI_ColCap_{i}", (cx, -2.0, 5.62), (0.54, 0.54, 0.16), mats["hu_trim"], col, parent=mi)

    # Iconic Berliner Dom / Bode-Museum oxidized copper dome
    add_cylinder("MI_Drum", (0, 0.55, 7.95), 2.35, 1.95, mats["museum_stone"], col, vertices=24, parent=mi)
    for i in range(8):
        ang = i * (math.pi / 4)
        wx = math.cos(ang) * 2.32
        wy = 0.55 + math.sin(ang) * 2.32
        add_box(f"MI_DrumWin_{i}", (wx, wy, 7.95), (0.52, 0.18, 1.15), mats["hu_window"], col, rot=(0, 0, ang + math.pi / 2), parent=mi)
    # Copper dome
    dome = add_sphere("MI_CopperDome", (0, 0.55, 8.95), 2.28, mats["patina_copper"], col, segments=24, rings=14, scale=(1, 1, 0.92), parent=mi)
    set_flat_or_smooth(dome, True)
    # Lantern & golden finial cross/orb
    add_cylinder("MI_Lantern", (0, 0.55, 11.25), 0.45, 0.85, mats["hu_trim"], col, vertices=14, parent=mi)
    add_sphere("MI_LanternCap", (0, 0.55, 11.82), 0.42, mats["patina_copper"], col, segments=14, rings=10, parent=mi)
    add_sphere("MI_GoldFinial", (0, 0.55, 12.38), 0.16, mats["gold_finial"], col, segments=12, rings=8, parent=mi)

    # Two smaller side cupolas (Bode/Dom silhouette)
    for sx in (-3.6, 3.6):
        add_cylinder(f"MI_SideDrum_{sx:.1f}", (sx, 0.55, 7.35), 0.95, 0.9, mats["museum_stone"], col, vertices=16, parent=mi)
        add_sphere(f"MI_SideDome_{sx:.1f}", (sx, 0.55, 7.85), 0.92, mats["patina_copper"], col, segments=16, rings=10, scale=(1, 1, 0.88), parent=mi)

    return mi


# ---------------------------------------------------------------------------
# 6. Ahead (+Y): Krumme Lanke (Lake, Shoreline, Pier, Rowboat, Grunewald Trees)
# ---------------------------------------------------------------------------

def build_krumme_lanke(mats, col):
    lake_root = add_empty("Krumme_Lanke_Environment", (0, 22.0, -0.15), col=col)

    # Rolling grassy Grunewald meadow wrapping around the lake
    add_box("Grunewald_Ground", (0, 2.0, -0.25), (68.0, 42.0, 0.40), mats["grass"], col, parent=lake_root)

    # Sandy shoreline bank oval
    add_cylinder("Lake_ShoreSand", (0, 0, -0.02), 13.8, 0.16, mats["sand"], col, vertices=32, parent=lake_root)
    bpy.data.objects["Lake_ShoreSand"].scale = (1.55, 0.72, 1.0)

    # Shimmering Krumme Lanke water surface
    add_cylinder("Lake_Water", (0, 0, 0.03), 12.4, 0.12, mats["water"], col, vertices=36, parent=lake_root)
    bpy.data.objects["Lake_Water"].scale = (1.52, 0.68, 1.0)

    # Small wooden swimming pier (Steg) extending into the lake from the south shore
    pier = add_empty("Lake_Pier", (-0.6, -8.8, 0.16), col=col, parent=lake_root)
    add_box("Pier_Deck", (0, 1.9, 0.10), (1.7, 4.4, 0.12), mats["wood_pier"], col, bevel=0.015, parent=pier)
    for py in (0.4, 2.0, 3.6):
        for px in (-0.72, 0.72):
            add_cylinder(f"Pier_Post_{px:.1f}_{py:.1f}", (px, py, 0.05), 0.10, 0.95, mats["pine_bark"], col, vertices=10, parent=pier)

    # Animated little wooden rowboat gently bobbing near the pier
    boat = add_empty("Krumme_Lanke_Rowboat", (3.6, -4.0, 0.18), rot=(0, 0, 0.4), col=col, parent=lake_root)
    add_box("Boat_Hull", (0, 0, 0.12), (1.15, 2.5, 0.34), mats["boat_red"], col, bevel=0.09, parent=boat)
    add_box("Boat_Inside", (0, 0, 0.25), (0.90, 2.05, 0.14), mats["wood_pier"], col, parent=boat)
    add_box("Boat_Bench", (0, 0, 0.29), (0.96, 0.26, 0.06), mats["walnut_mid"], col, parent=boat)

    # Animate gentle bobbing across 160 frames
    for frame, dz, rx, ry in [(1, 0.18, 0.02, -0.02), (40, 0.23, -0.03, 0.02), (80, 0.17, 0.02, 0.03), (120, 0.22, -0.02, -0.02), (160, 0.18, 0.02, -0.02)]:
        boat.location.z = dz
        boat.rotation_euler = (rx, ry, 0.4)
        boat.keyframe_insert(data_path="location", frame=frame)
        boat.keyframe_insert(data_path="rotation_euler", frame=frame)

    # Grunewald pine, oak, and birch trees ringing the lake shore
    rng = random.Random(30)
    tree_spots = []
    # Back forest arc behind the lake
    for i in range(28):
        ang = math.radians(15 + i * 5.6)
        dist_x = 18.5 + rng.uniform(1.5, 6.5)
        dist_y = 9.8 + rng.uniform(1.0, 5.2)
        tx = math.cos(ang) * dist_x
        ty = math.sin(ang) * dist_y
        tree_spots.append((tx, ty, rng.uniform(0.85, 1.45), rng.choice(("pine", "oak", "birch"))))
    # Framing trees on left and right near shore
    for tx, ty in [(-14.5, -5.2), (-16.2, -2.5), (-18.0, 1.0), (14.5, -5.2), (16.5, -2.0), (18.2, 1.5), (-8.5, -9.8), (9.0, -9.6)]:
        tree_spots.append((tx, ty, rng.uniform(0.85, 1.25), rng.choice(("pine", "birch"))))

    for idx, (tx, ty, s, kind) in enumerate(tree_spots):
        t = add_empty(f"Grunewald_Tree_{idx}", (tx, ty, 0.0), col=col, parent=lake_root)
        if kind == "pine":
            add_cylinder(f"Trunk_{idx}", (0, 0, 1.8 * s), 0.22 * s, 3.6 * s, mats["pine_bark"], col, vertices=8, parent=t)
            add_sphere(f"CrownA_{idx}", (0, 0, 3.9 * s), 1.45 * s, mats["pine_leaf"], col, segments=9, rings=7, scale=(1, 1, 0.72), parent=t)
            add_sphere(f"CrownB_{idx}", (0.3 * s, -0.2 * s, 4.7 * s), 1.05 * s, mats["pine_leaf"], col, segments=9, rings=7, scale=(1, 1, 0.68), parent=t)
        elif kind == "birch":
            add_cylinder(f"Trunk_{idx}", (0, 0, 2.0 * s), 0.16 * s, 4.0 * s, mats["birch_bark"], col, vertices=8, parent=t)
            add_sphere(f"Crown_{idx}", (0, 0, 4.1 * s), 1.35 * s, mats["birch_leaf"], col, segments=9, rings=7, scale=(0.95, 0.95, 1.2), parent=t)
        else:
            add_cylinder(f"Trunk_{idx}", (0, 0, 1.5 * s), 0.25 * s, 3.0 * s, mats["pine_bark"], col, vertices=8, parent=t)
            add_sphere(f"Crown_{idx}", (0, 0, 3.5 * s), 1.7 * s, mats["oak_leaf"], col, segments=10, rings=7, scale=(1.1, 1.0, 0.92), parent=t)

    return lake_root


# ---------------------------------------------------------------------------
# 7. Roblox-style 1990s Berlin Nachwendezeit Pedestrians (Animated!)
# ---------------------------------------------------------------------------

def build_roblox_character(spec, mats, col):
    """Builds a Roblox-like blocky 1990s Berlin pedestrian with keyframed walk cycle."""
    name = spec["name"]
    root = add_empty(f"Pedestrian_{name}", (spec["start_x"], spec["lane_y"], 0), rot=(0, 0, spec["yaw"]), col=col)

    skin = mats[spec["skin"]]
    top_mat = make_mat(f"{name}_Top", spec["top"], roughness=0.68)
    pants_mat = make_mat(f"{name}_Pants", spec["pants"], roughness=0.78)
    hair_mat = make_mat(f"{name}_Hair", spec["hair"], roughness=0.72)
    accent_mat = make_mat(f"{name}_Accent", spec["accent"], roughness=0.58)

    # Legs pivoted at hip height (z = 0.72)
    for side, lx in (("L", -0.11), ("R", 0.11)):
        hip = add_empty(f"{name}_Hip_{side}", (lx, 0, 0.72), col=col, parent=root)
        add_box(f"{name}_Leg_{side}", (0, 0, -0.31), (0.19, 0.21, 0.62), pants_mat, col, bevel=0.018, parent=hip)
        # Chunky 90s sneakers / platform boots
        shoe_h = 0.14 if spec.get("platforms") else 0.10
        shoe_mat = mats["iron_dark"] if spec.get("platforms") else mats["white_shoe"]
        add_box(f"{name}_Shoe_{side}", (0, -0.04, -0.66), (0.21, 0.30, shoe_h), shoe_mat, col, bevel=0.015, parent=hip)
        spec[f"hip_{side}"] = hip

    # Torso (blocky Roblox silhouette)
    add_box(f"{name}_Torso", (0, 0, 1.03), (0.46, 0.26, 0.60), top_mat, col, bevel=0.025, parent=root)
    # 90s diagonal windbreaker / tracksuit stripe or leather jacket lapel
    add_box(f"{name}_Stripe", (0, -0.135, 1.04), (0.47, 0.02, 0.13), accent_mat, col, rot=(0, spec.get("stripe_tilt", 0.25), 0), parent=root)

    # Arms pivoted at shoulder height (z = 1.28)
    for side, ax in (("L", -0.32), ("R", 0.32)):
        sh = add_empty(f"{name}_Shoulder_{side}", (ax, 0, 1.28), col=col, parent=root)
        add_box(f"{name}_Arm_{side}", (0, 0, -0.24), (0.17, 0.19, 0.50), top_mat, col, bevel=0.018, parent=sh)
        add_box(f"{name}_Hand_{side}", (0, 0, -0.52), (0.15, 0.16, 0.13), skin, col, bevel=0.016, parent=sh)
        spec[f"sh_{side}"] = sh

    # Optional 90s prop: canvas tote bag or skateboard
    if spec.get("skateboard"):
        add_box(f"{name}_Deck", (0, -0.08, -0.32), (0.18, 0.04, 0.68), accent_mat, col, bevel=0.01, parent=spec["sh_R"])
    if spec.get("bag"):
        add_box(f"{name}_Bag", (-0.28, 0.02, 0.88), (0.12, 0.30, 0.30), accent_mat, col, bevel=0.015, parent=root)

    # Boxy Roblox Head
    add_box(f"{name}_Head", (0, 0, 1.54), (0.36, 0.34, 0.36), skin, col, bevel=0.04, parent=root)
    # Minimalist eyes (facing -Y by default in local space)
    add_box(f"{name}_EyeL", (-0.08, -0.175, 1.57), (0.045, 0.02, 0.065), mats["black_eye"], col, parent=root)
    add_box(f"{name}_EyeR", (0.08, -0.175, 1.57), (0.045, 0.02, 0.065), mats["black_eye"], col, parent=root)
    add_box(f"{name}_Smile", (0, -0.175, 1.46), (0.11, 0.02, 0.024), mats["black_eye"], col, parent=root)

    # Iconic 1990s Berlin Nachwendezeit Hairstyles
    style = spec["hairstyle"]
    if style == "mohawk":
        add_box(f"{name}_HairMohawk", (0, 0, 1.82), (0.09, 0.36, 0.24), hair_mat, col, bevel=0.02, parent=root)
        add_box(f"{name}_HairMohawkTip", (0, 0.02, 1.96), (0.07, 0.26, 0.14), accent_mat, col, bevel=0.015, parent=root)
    elif style == "mullet":
        # Vokuhila! Short front, long flowing back
        add_box(f"{name}_HairTop", (0, 0.01, 1.73), (0.39, 0.37, 0.12), hair_mat, col, bevel=0.02, parent=root)
        add_box(f"{name}_HairBackLong", (0, 0.18, 1.46), (0.38, 0.14, 0.48), hair_mat, col, bevel=0.02, parent=root)
    elif style == "spiky_raver":
        add_box(f"{name}_HairBase", (0, 0, 1.72), (0.40, 0.38, 0.11), hair_mat, col, bevel=0.02, parent=root)
        for sx in (-0.11, 0.0, 0.11):
            add_box(f"{name}_Spike_{sx:.2f}", (sx, -0.02, 1.83), (0.09, 0.14, 0.15), hair_mat, col, rot=(0.25, 0, 0), bevel=0.015, parent=root)
        # Neon visor
        add_box(f"{name}_Visor", (0, -0.22, 1.66), (0.36, 0.16, 0.03), accent_mat, col, bevel=0.008, parent=root)
    elif style == "mittelscheitel":
        # 90s curtained middle-part hair
        add_box(f"{name}_HairLeft", (-0.12, 0.01, 1.69), (0.20, 0.39, 0.19), hair_mat, col, rot=(0, -0.22, 0), bevel=0.02, parent=root)
        add_box(f"{name}_HairRight", (0.12, 0.01, 1.69), (0.20, 0.39, 0.19), hair_mat, col, rot=(0, 0.22, 0), bevel=0.02, parent=root)
    elif style == "bob_beanie":
        add_box(f"{name}_HairBob", (0, 0.05, 1.54), (0.43, 0.34, 0.32), hair_mat, col, bevel=0.025, parent=root)
        add_box(f"{name}_Beanie", (0, 0.02, 1.76), (0.41, 0.39, 0.16), accent_mat, col, bevel=0.04, parent=root)
    elif style == "backwards_cap":
        add_box(f"{name}_CapCrown", (0, 0, 1.74), (0.39, 0.38, 0.15), accent_mat, col, bevel=0.03, parent=root)
        add_box(f"{name}_CapBrim", (0, 0.24, 1.69), (0.34, 0.19, 0.035), accent_mat, col, bevel=0.008, parent=root)

    # Animate walking across the promenade (160 frames @ 30fps ≈ 5.3s smooth loop)
    total_frames = 160
    start_x = spec["start_x"]
    end_x = spec["end_x"]
    lane_y = spec["lane_y"]
    phase = spec.get("phase", 0.0)

    # Keyframe position + limb swing every 10 frames for super smooth web export
    for f in range(1, total_frames + 1, 10):
        t = (f - 1) / total_frames
        # Gentle back-and-forth or linear traverse
        px = start_x + (end_x - start_x) * t
        bob = abs(math.sin((t * 8.0 * math.pi) + phase)) * 0.045
        root.location = (px, lane_y, bob)
        root.keyframe_insert(data_path="location", frame=f)

        swing = math.sin((t * 8.0 * math.pi) + phase) * 0.58
        spec["hip_L"].rotation_euler = (swing, 0, 0)
        spec["hip_R"].rotation_euler = (-swing, 0, 0)
        spec["sh_L"].rotation_euler = (-swing * 0.72, 0, 0)
        spec["sh_R"].rotation_euler = (swing * 0.72, 0, 0)
        spec["hip_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        spec["hip_R"].keyframe_insert(data_path="rotation_euler", frame=f)
        spec["sh_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        spec["sh_R"].keyframe_insert(data_path="rotation_euler", frame=f)

    # Close the loop cleanly at frame 161 -> matches 160
    root.location = (end_x, lane_y, 0.0)
    root.scale = (0.78, 0.78, 0.78)
    root.keyframe_insert(data_path="location", frame=total_frames)
    return root


def build_pedestrians(mats, col):
    specs = [
        {
            "name": "Loveparade_Raver",
            "skin": "skin_light",
            "top": (0.06, 0.78, 0.85),       # Neon cyan windbreaker
            "pants": (0.14, 0.16, 0.24),     # Baggy dark cargo
            "hair": (0.95, 0.88, 0.45),      # Bleached blonde spikes
            "accent": (0.95, 0.18, 0.62),    # Neon magenta stripe + visor
            "hairstyle": "spiky_raver",
            "platforms": True,
            "start_x": -5.8, "end_x": 5.8, "lane_y": -1.78, "yaw": math.pi / 2,
            "phase": 0.0,
        },
        {
            "name": "Kreuzberg_Punk",
            "skin": "skin_mid",
            "top": (0.09, 0.09, 0.10),       # Leather jacket
            "pants": (0.58, 0.12, 0.15),     # Tartan/red pants
            "hair": (0.88, 0.14, 0.20),      # Crimson mohawk
            "accent": (0.80, 0.82, 0.86),    # Silver zipper/stud stripe
            "hairstyle": "mohawk",
            "platforms": True,
            "start_x": 5.4, "end_x": -5.4, "lane_y": -2.35, "yaw": -math.pi / 2,
            "phase": 1.2,
        },
        {
            "name": "Ballonseide_90s",
            "skin": "skin_deep",
            "top": (0.34, 0.18, 0.62),       # Retro purple tracksuit
            "pants": (0.12, 0.56, 0.58),     # Teal Ballonseide bottoms
            "hair": (0.12, 0.09, 0.07),      # Dark curtained hair
            "accent": (0.92, 0.94, 0.96),    # Crisp white retro stripe
            "hairstyle": "mittelscheitel",
            "start_x": -3.2, "end_x": 6.4, "lane_y": -2.05, "yaw": math.pi / 2,
            "phase": 2.4,
        },
        {
            "name": "PrenzlauerBerg_Vokuhila",
            "skin": "skin_light",
            "top": (0.68, 0.52, 0.16),       # Mustard corduroy jacket
            "pants": (0.18, 0.28, 0.48),     # Wide-leg denim
            "hair": (0.36, 0.21, 0.10),      # Chestnut mullet
            "accent": (0.85, 0.36, 0.22),    # Canvas shoulder bag
            "hairstyle": "mullet",
            "bag": True,
            "start_x": 3.5, "end_x": -6.2, "lane_y": -1.62, "yaw": -math.pi / 2,
            "phase": 3.1,
        },
        {
            "name": "Kunst_Studentin",
            "skin": "skin_mid",
            "top": (0.48, 0.12, 0.22),       # Burgundy turtleneck
            "pants": (0.20, 0.30, 0.46),     # Denim jeans
            "hair": (0.14, 0.10, 0.09),      # Bob haircut
            "accent": (0.90, 0.72, 0.18),    # Yellow knit beanie
            "hairstyle": "bob_beanie",
            "start_x": -6.6, "end_x": 3.6, "lane_y": -2.62, "yaw": math.pi / 2,
            "phase": 4.2,
        },
        {
            "name": "Skater_90s",
            "skin": "skin_light",
            "top": (0.92, 0.74, 0.16),       # Yellow flannel
            "pants": (0.24, 0.38, 0.58),     # Baggy blue jeans
            "hair": (0.48, 0.30, 0.14),
            "accent": (0.14, 0.52, 0.34),    # Green backwards cap & skateboard
            "hairstyle": "backwards_cap",
            "skateboard": True,
            "start_x": 6.4, "end_x": -3.2, "lane_y": -1.92, "yaw": -math.pi / 2,
            "phase": 5.0,
        },
    ]
    for s in specs:
        build_roblox_character(s, mats, col)


# ---------------------------------------------------------------------------
# 8. Lighting & Scene Setup
# ---------------------------------------------------------------------------

def setup_lighting_and_camera(col):
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = 160
    scene.render.fps = 30

    # Warm golden Berlin afternoon sky
    world = bpy.data.worlds.new("Berlin_Afternoon_World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.48, 0.68, 0.92, 1.0)
    bg.inputs["Strength"].default_value = 0.85

    # Key sunlight
    sun_data = bpy.data.lights.new("Berlin_Sun", type="SUN")
    sun_data.energy = 3.2
    sun_data.color = (1.0, 0.93, 0.80)
    sun_obj = bpy.data.objects.new("Berlin_Sun", sun_data)
    sun_obj.rotation_euler = (math.radians(52), math.radians(-16), math.radians(-38))
    col.objects.link(sun_obj)

    # Warm fill near desk lamp
    pt_data = bpy.data.lights.new("DeskLamp_Light", type="POINT")
    pt_data.energy = 28.0
    pt_data.color = (1.0, 0.84, 0.58)
    pt_obj = bpy.data.objects.new("DeskLamp_Light", pt_data)
    pt_obj.location = (-0.54, 0.08, 1.06)
    col.objects.link(pt_obj)

    # Default hero camera for Blender previews
    cam_data = bpy.data.cameras.new("Hero_Camera")
    cam_data.lens = 22
    cam_obj = bpy.data.objects.new("Hero_Camera", cam_data)
    cam_obj.location = (0.0, -10.8, 3.35)
    direction = Vector((0.0, 3.8, 2.15)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    col.objects.link(cam_obj)
    scene.camera = cam_obj


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    blend_path, glb_path = parse_args()
    os.makedirs(os.path.dirname(blend_path), exist_ok=True)
    os.makedirs(os.path.dirname(glb_path), exist_ok=True)

    clear_scene()
    mats = build_materials()

    col_square = get_or_create_collection("01_Berliner_Platz")
    col_desk = get_or_create_collection("02_Desk_And_Laptop")
    col_hu = get_or_create_collection("03_HU_Berlin")
    col_mi = get_or_create_collection("04_Museumsinsel")
    col_lake = get_or_create_collection("05_Krumme_Lanke")
    col_people = get_or_create_collection("06_Nachwende_Pedestrians")
    col_lights = get_or_create_collection("07_Lighting_Camera")

    build_berlin_square(mats, col_square)
    build_heavy_desk(mats, col_desk)
    build_laptop(mats, col_desk)
    build_hu_berlin(mats, col_hu)
    build_museumsinsel(mats, col_mi)
    build_krumme_lanke(mats, col_lake)
    build_pedestrians(mats, col_people)
    setup_lighting_and_camera(col_lights)

    # Save editable .blend for Blender MCP live workflows
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[SUCCESS] Saved Blender scene: {blend_path}")

    # Export .glb for Three.js / daedalOS / GitHub Pages
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=True,
        export_cameras=False,
        export_lights=False,
    )
    size_kb = os.path.getsize(glb_path) / 1024
    print(f"[SUCCESS] Exported GLB ({size_kb:.1f} KB): {glb_path}")


if __name__ == "__main__":
    main()
