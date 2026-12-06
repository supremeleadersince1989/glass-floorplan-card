"""Builds dist/glass-floorplan-card.js from src/*.js (in file-name order) and checks the syntax, and packs the Claude
skill in skills/floorplan-setup into dist/floorplan-setup-skill.zip (the file linked from the README).

Usage:  python3 tools/build.py [version]      e.g. python3 tools/build.py 0.1.0
The version defaults to the one in VERSION (or "dev"). No Node needed: the syntax check runs the bundle through
JavaScriptCore via osascript on macOS (skipped elsewhere).
"""
import pathlib, re, subprocess, sys, shutil, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "src", ROOT / "dist" / "glass-floorplan-card.js"
SKILL, SKILL_ZIP = ROOT / "skills" / "floorplan-setup", ROOT / "dist" / "floorplan-setup-skill.zip"


def build(version):
    files = sorted(SRC.glob("*.js"), key=lambda f: f.name)
    body = "\n".join(f.read_text(encoding="utf-8") for f in files)
    body = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{version}';", body, count=1)
    # keep the licence banner on top, wrap the rest so nothing leaks into the page
    banner, _, rest = body.partition("*/")
    code = f"{banner}*/\n(() => {{\n{rest.lstrip()}\n}})();\n"
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(code, encoding="utf-8")
    print(f"built {OUT.relative_to(ROOT)} ({len(code) / 1024:.0f} KB) from {len(files)} files, version {version}")
    return code


def pack_skill():
    # fixed dates and order, stored without compression: the zip only changes when the skill does (same bytes on every machine)
    files = sorted(f for f in SKILL.rglob("*") if f.is_file() and "__pycache__" not in f.parts)
    with zipfile.ZipFile(SKILL_ZIP, "w", zipfile.ZIP_STORED) as z:
        for f in files:
            info = zipfile.ZipInfo(str(f.relative_to(SKILL.parent)), date_time=(2026, 1, 1, 0, 0, 0))
            info.external_attr = 0o644 << 16
            z.writestr(info, f.read_bytes())
    print(f"packed {SKILL_ZIP.relative_to(ROOT)} ({len(files)} files)")


def check(path):
    if not shutil.which("osascript"):
        print("syntax check skipped (no osascript)")
        return True
    js = ("ObjC.import('Foundation');"
          f"var s = $.NSString.stringWithContentsOfFileEncodingError('{path}', $.NSUTF8StringEncoding, null).js;"
          "try { new Function(s); 'ok' } catch (e) { 'SyntaxError: ' + e.message + ' line ' + e.line }")
    r = subprocess.run(["osascript", "-l", "JavaScript", "-e", js], capture_output=True, text=True)
    out = (r.stdout or r.stderr).strip()
    print("syntax:", out)
    return out == "ok"


if __name__ == "__main__":
    ver_file = ROOT / "VERSION"
    version = sys.argv[1] if len(sys.argv) > 1 else (ver_file.read_text().strip() if ver_file.exists() else "dev")
    build(version)
    pack_skill()
    sys.exit(0 if check(OUT) else 1)
