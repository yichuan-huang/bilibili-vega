"""Verify the unpacked release against the checkout and SDK digest table."""
import hashlib
import json
import os
import pathlib
import sys

root, target, version, number = sys.argv[1:]
root = pathlib.Path(root)
def require(condition, message):
    if not condition:
        raise SystemExit(message)

def read(name):
    return (root / name).read_bytes()

def load(name):
    return json.loads(read(name))

info = load("meta-info/build-info.json")["data"]
require(info["version"] == version and info["build-number"] == int(number), "Wrong build")
manifest = pathlib.Path("manifest.toml").read_bytes()
# The SDK moves declared modules into a generated needs section and adds
# its own OS and interactive runtime dependencies.
def sections(data):
    groups = {}
    for section in data.decode().split("[["):
        lines = [line for line in section.splitlines() if line and line != "[needs]"]
        if not lines:
            continue
        groups.setdefault(lines[0], []).append(tuple(lines[1:]))
    return groups

expected = sections(manifest)
observed = sections(read("manifest.toml"))
for extra in ('id = "/com.amazon.vega.os@IVega_2_0"',
              'id = "/com.amazon.kepler.runtime.react_native_kepler_4@IReactNativeKepler_0"'):
    observed["needs.module]]"].remove((extra,))
require({k:sorted(v) for k,v in expected.items()} == {k:sorted(v) for k,v in observed.items()}, "Manifest mismatch")
app = load("bundle/assets/app.json")
require(app == json.loads(pathlib.Path("app.json").read_bytes()), "Wrong app")
require(('id = "' + app["name"] + '"').encode() in manifest, "Wrong component")
require(('version = "' + version + '"').encode() in manifest, "Wrong package version")
config = load("assets/raw/keplerscript-app-config.json")
require(config["mainBundle"] == "index.hermes.bundle" and not config["developmentEnabled"], "Wrong entry")
require(len(list(root.rglob("*.hermes.bundle"))) == 1, "Expected a single Hermes entry")
require(read("bundle/index.hermes.bundle").startswith(bytes.fromhex("c61fbc03c103191f")), "Bad bytecode")
elf_class, machine = {"armv7": (1, 40), "aarch64": (2, 183)}[target]
lib_dir = root / "lib" / target

def check_modules(filename, expected):
    library = lib_dir / filename
    require(library.is_file() and not library.is_symlink(), "Missing library " + filename)
    with library.open("rb") as stream:
        header = stream.read(20)
    require(header[:6] == b"\x7fELF" + bytes([elf_class, 1]) and
            int.from_bytes(header[18:20], "little") == machine, "Wrong ELF target " + filename)
    modules = {name for entry in config["appLibraries"]
               if entry.get("libraryName") == filename
               for name in entry.get("turbomodules", [])}
    for module in expected:
        require(module in modules, "Missing " + module)

viewer = os.environ.get("VEGA_PROFILE", "full") == "viewer"
bundle = read("bundle/index.hermes.bundle")
for marker in (b"releaseFreePages", b"/x/player/wbi/playurl", b"getRoomPlayInfo", b"[xmldom"):
    require(marker in bundle, "Missing playback or memory code")
for marker in (b"getDanmuInfo", b"/x/v2/dm/web/seg.so", b"Cast receiver failed",
               b"urn:schemas-upnp-org:device:MediaRenderer", b"mp4box", b"inflateRaw",
               b"@amazon-devices/react-native-svg"):
    require((marker in bundle) != viewer, "Unexpected profile for " + marker.decode())
if viewer:
    check_modules("libbilimemory.so", ("BiliMemory",))
    require(not (lib_dir / "libbilicast.so").exists(), "Unexpected cast library")
    require(not any(mod == "Cast" or mod.startswith("RNSVG")
                    for entry in config["appLibraries"]
                    for mod in entry.get("turbomodules", [])), "Unexpected viewer module")
    require(b".svg_" not in read("manifest.toml"), "Unexpected SVG requirement")
else:
    check_modules("libbilicast.so", ("Cast", "BiliMemory"))
image_lib = "libkeplerscript-stable-fast-image-app-lib-8.so"
image_view = "com.amazon.kepler.uitoolkit.react.fastimageapp"
check_modules(image_lib, ("FastImageAppTurboModule",))
alias = lib_dir / (image_view + ".so")
require(alias.is_symlink() and alias.readlink() == pathlib.Path(image_lib), "Wrong image view alias")
require(any(entry.get("uiComponentName") == "/" + image_view and
            "NativeFastImageAppView" in entry.get("components", [])
            for entry in config["appLibraries"]), "Missing FastImage view")
for name in ("BiliTV-LICENSE", "Shaka-LICENSE", "MP4Box-LICENSE", "Dependency-notices.txt"):
    path = "assets/raw/" + name
    require(read(path) and read(path) == pathlib.Path(path).read_bytes(), "Invalid notice " + name)
notices = read("assets/raw/Dependency-notices.txt")
require(pathlib.Path("LICENSE").read_bytes() in notices, "Missing MIT notice")
image_name = "@amazon-devices/react-native-fast-image"
image_version = json.loads(pathlib.Path("package.json").read_bytes())["dependencies"][image_name]
require((image_name + " " + image_version).encode() in notices, "Missing FastImage notice")
table = load("meta-info/signature/digest.json")["data"]
require(table["algorithm"] == "sha384", "Unexpected algorithm")
entries = table["entries"]
files = {str(p.relative_to(root)) for p in root.rglob("*") if p.is_file() and "signature" not in p.parts}
require(files == set(entries), "Digest entries do not cover the package")
for name, entry in entries.items():
    require(hashlib.sha384(read(name)).hexdigest() == entry["digest"], "Digest mismatch " + name)
print("Verified", len(entries), "entries and", target, "release", version, number)
