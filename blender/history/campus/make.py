"""Rebuild the first campus model in Blender 4.5 LTS, in background mode."""
from argparse import ArgumentParser
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
import json
import sys
import bpy

HERE = Path(__file__).resolve().parent
STAGES = ('base', 'buildings', 'site', 'trees', 'details', 'canopy', 'imports', 'look', 'enhance')


def read_maps(path):
    """Read only the four map layers, without extracting the distribution."""
    names = ('campus', 'context', 'far', 'far_seams')
    with ZipFile(path) as package:
        if 'campus.json' in package.namelist():
            return [json.loads(package.read(k + '.json')) for k in names]
        layer_zip = package.read('地图/ECNU-Map-ODbL.zip')
    with ZipFile(BytesIO(layer_zip)) as inner:
        return [json.loads(inner.read(k + '.json')) for k in names]


def packed_sky(source):
    """Append only the CC0 environment light, never the old scene."""
    with bpy.data.libraries.load(str(source), link=False) as (available, selected):
        if 'sky.exr' not in available.images:
            raise ValueError('需要含有 sky.exr 的第 01 版校园工程')
        selected.images = ['sky.exr']
    image = selected.images[0]
    if not image or not image.packed_file:
        raise ValueError('环境图未打包，请使用归档的第 01 版校园工程')
    # Appending tracks a weak reference to the source Blend. A local copy
    # keeps the packed pixels without recording that machine-specific path.
    original = image
    image = original.copy()
    bpy.data.images.remove(original)
    for library in list(bpy.data.libraries):
        bpy.data.libraries.remove(library)
    image.name = 'sky.exr'
    assert image.packed_file and image.library_weak_reference is None
    image.filepath_raw = '//Textures/sky.exr'
    for packed in image.packed_files:
        packed.filepath = image.filepath_raw
    return image


def build():
    if not bpy.app.background:
        raise RuntimeError('请使用 Blender 后台模式运行，避免影响已打开的工程')
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--map', type=Path, default=Path('ECNU-Map-ODbL.zip'))
    parser.add_argument('--sky-from', type=Path, default=Path('ecnu-01-campus.blend'))
    parser.add_argument('--libs', type=Path, default=HERE / 'libs')
    parser.add_argument('--font', type=Path, help='Optional local Chinese font for three plaques')
    parser.add_argument('--output', type=Path, default=Path('campus-rebuilt.blend'))
    options = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    dest = options.output.resolve()
    if dest.suffix.lower() != '.blend' or dest.exists():
        raise ValueError('请指定尚不存在的 .blend 输出文件')
    source = options.sky_from.resolve(strict=True)
    font = options.font.resolve() if options.font else None
    if font and not font.is_file():
        print('未找到指定字体，略过三块匾额的文字。')
        font = None
    data = read_maps(options.map)
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(HERE))
    sys.path.append(str(options.libs.resolve()))
    scope = {
        '__name__': '__main__',
        'campus_maps': data,
        'campus_font': font,
        'load_packed_sky': lambda: packed_sky(source),
    }
    for stage in STAGES:
        path = HERE / (stage + '.py')
        print('Building', stage, flush=True)
        exec(compile(path.read_bytes(), str(path), 'exec'), scope)
    scene = bpy.context.scene
    assert len(scene.timeline_markers) == 12 and scene.camera
    assert not bpy.data.libraries
    assert not any(im.source == 'FILE' and not im.packed_file for im in bpy.data.images)
    dest.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    result = bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True, relative_remap=False)
    if 'FINISHED' not in result:
        raise RuntimeError('工程未能保存')
    print('Built', len(scene.objects), 'objects in', dest.name)


if __name__ == '__main__':
    build()
