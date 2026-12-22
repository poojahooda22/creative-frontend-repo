"""Encodes a folder of film frames to an H.264 MP4 with x264, through the FFmpeg inside Blender, so no
ffmpeg install is needed. Run headless:

  blender -b --factory-startup --python-exit-code 1 --python bake/encode_film.py -- <frames dir> <out.mp4> [crf=16] [fps=60]

Every .png/.jpg in the folder, in name order, is one frame; all must have the first frame's even size
(H.264 is 4:2:0). The frames pass through the sequencer unchanged: sRGB in, the Standard view, sRGB out,
no dither. The encode is constant quality (CRF) at the slowest preset, with two B-frames and a keyframe
every two seconds. Chrome's own software H.264 (measured on the Plumb on Rock film) was about 38 dB at its
default 12 Mbps and lost the screen's faint dot grid; at 40 Mbps its first frame still sat near 38.5 dB.
This held 46 to 48 dB on every frame, the first included.
"""

import sys
from pathlib import Path

import bpy


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(argv) < 2:
        raise SystemExit("usage: blender -b --python bake/encode_film.py -- <frames dir> <out.mp4> [crf=16] [fps=60]")
    frames_dir, out = Path(argv[0]).resolve(), Path(argv[1]).resolve()
    crf = int(argv[2]) if len(argv) > 2 else 16
    fps = int(argv[3]) if len(argv) > 3 else 60
    if not 0 <= crf <= 51:
        raise ValueError(f"x264's CRF runs from 0 to 51; got {crf}")
    if fps <= 0:
        raise ValueError(f"fps must be positive; got {fps}")
    if out.suffix.lower() != ".mp4":
        raise ValueError(f"the film is written as MP4; {out.name} does not end in .mp4")
    names = sorted(p.name for p in frames_dir.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg"))
    if not names:
        raise FileNotFoundError(f"no .png or .jpg frames in {frames_dir}")
    first = bpy.data.images.load(str(frames_dir / names[0]))
    width, height = first.size
    bpy.data.images.remove(first)
    if width % 2 or height % 2:
        raise ValueError(f"H.264 4:2:0 needs even sides; the frames are {width}x{height}")

    scene = bpy.context.scene
    render = scene.render
    render.resolution_x, render.resolution_y, render.resolution_percentage = width, height, 100
    render.pixel_aspect_x = render.pixel_aspect_y = 1.0
    render.fps, render.fps_base = fps, 1.0
    render.dither_intensity = 0.0  # Blender adds dither noise on the way to 8 bits by default
    scene.frame_start, scene.frame_end = 1, len(names)
    scene.display_settings.display_device = "sRGB"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure, scene.view_settings.gamma = 0.0, 1.0
    scene.sequencer_colorspace_settings.name = "sRGB"

    strip = scene.sequence_editor_create().strips.new_image(
        name="film", filepath=str(frames_dir / names[0]), channel=1, frame_start=1, fit_method="ORIGINAL")
    for name in names[1:]:
        strip.elements.append(name)
    strip.colorspace_settings.name = "sRGB"
    if strip.duration != len(names):
        raise RuntimeError(f"the strip is {strip.duration} frames long, not {len(names)}")

    render.use_sequencer, render.use_compositing = True, False
    render.image_settings.media_type = "VIDEO"  # Blender 5 offers FFMPEG only for the video media type
    render.image_settings.file_format = "FFMPEG"
    ffmpeg = render.ffmpeg
    ffmpeg.format, ffmpeg.codec = "MPEG4", "H264"
    ffmpeg.constant_rate_factor, ffmpeg.custom_constant_rate_factor = "CUSTOM", crf
    ffmpeg.ffmpeg_preset = "BEST"
    ffmpeg.gopsize = 2 * fps
    ffmpeg.use_max_b_frames, ffmpeg.max_b_frames = True, 2
    ffmpeg.audio_codec = "NONE"
    render.use_file_extension = True
    render.filepath = str(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        out.unlink()  # so a file left from an earlier run cannot pass for this one
    bpy.ops.render.render(animation=True)
    if not out.exists():
        written = sorted(p.name for p in out.parent.iterdir() if p.suffix.lower() == ".mp4")
        raise FileNotFoundError(f"Blender wrote no {out.name}; MP4 files beside it: {written}")
    print(f"{out}  {width}x{height}  {len(names)} frames at {fps} fps  x264 crf {crf}  {out.stat().st_size / 1e6:.2f} MB")


main()
