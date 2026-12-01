Import("env")
import os

def merge_bin(source, target, env):
    build_dir = env.subst("$BUILD_DIR")
    progname = env.subst("$PROGNAME")
    flash_images = env.get("FLASH_EXTRA_IMAGES", [])

    board_config = env.BoardConfig()
    mcu = board_config.get("build.mcu", "esp32")
    flash_mode = board_config.get("build.flash_mode", "dio")
    flash_size = board_config.get("upload.flash_size", "4MB")

    f_flash_raw = str(board_config.get("build.f_flash", "40000000L")).rstrip("Ll")
    try:
        flash_freq = f"{int(f_flash_raw) // 1000000}m"
    except ValueError:
        flash_freq = "40m"

    images = []
    for offset, path in flash_images:
        images.extend([str(offset), f'"{env.subst(path)}"'])

    app_offset = env.subst("$ESP32_APP_OFFSET")
    app_bin = os.path.join(build_dir, f"{progname}.bin")
    images.extend([app_offset, f'"{app_bin}"'])

    out_file = os.path.join(build_dir, "firmware-merged.bin")

    cmd = [
        f'"{env.subst("$PYTHONEXE")}"',
        f'"{env.subst("$PROJECT_PACKAGES_DIR/tool-esptoolpy/esptool.py")}"',
        "--chip", mcu,
        "merge_bin",
        "-o", f'"{out_file}"',
        "--flash_mode", flash_mode,
        "--flash_freq", flash_freq,
        "--flash_size", flash_size,
    ] + images

    print(f"[merge-bin] Generating merged image for chip={mcu}, flash={flash_size} ({flash_mode} @ {flash_freq})")
    env.Execute(" ".join(cmd))

env.AddPostAction("$BUILD_DIR/${PROGNAME}.bin", merge_bin)
