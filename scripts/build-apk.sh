#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="/opt/android-sdk"
BT="$SDK/build-tools/35.0.0"
PLATFORM="$SDK/platforms/android-35/android.jar"
ANDROID="$ROOT/android"
BUILD="$ANDROID/build"
OUT_APK="/home/antigravity/downloads/SheruBhai-RoyalSamrat.apk"

rm -rf "$BUILD"
mkdir -p "$BUILD/gen" "$BUILD/obj" "$BUILD/dex" "$BUILD/assets" "$ROOT/android/res" "/home/antigravity/downloads"

# 1. Generate rounded launcher icons across mipmap densities (matching user's Sheru Bhai photo!)
ICON_SRC="/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/5fc8628d-eabe-4173-a4e0-193da7b4e3ab/sheru_real_icon_1798309454070.jpg"
python3 - "$ICON_SRC" "$ANDROID/res" <<'PY'
import os, sys
from PIL import Image, ImageDraw

src, res_dir = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGBA")
sizes = {"mipmap-mdpi": 48, "mipmap-hdpi": 72, "mipmap-xhdpi": 96, "mipmap-xxhdpi": 144, "mipmap-xxxhdpi": 192}
for folder, sz in sizes.items():
    out_dir = os.path.join(res_dir, folder)
    os.makedirs(out_dir, exist_ok=True)
    resized = im.resize((sz, sz), Image.LANCZOS)
    mask = Image.new("L", (sz, sz), 0)
    draw = ImageDraw.Draw(mask)
    r = int(sz * 0.2)
    draw.rounded_rectangle([0, 0, sz - 1, sz - 1], radius=r, fill=255)
    out = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    out.paste(resized, (0, 0), mask)
    out.save(os.path.join(out_dir, "ic_launcher.png"))
print("Generated launcher icons across 5 densities.")
PY

# 2. Copy single-file offline HTML bundle into assets
cp "$ROOT/dist/index.html" "$BUILD/assets/index.html"

# 3. Compile resources with aapt2
"$BT/aapt2" compile --dir "$ANDROID/res" -o "$BUILD/res.zip"
"$BT/aapt2" link \
  -o "$BUILD/unsigned.apk" \
  -I "$PLATFORM" \
  --manifest "$ANDROID/AndroidManifest.xml" \
  --java "$BUILD/gen" \
  -A "$BUILD/assets" \
  "$BUILD/res.zip"

# 4. Compile Java sources against android-35
javac --release 11 -cp "$PLATFORM" -d "$BUILD/obj" \
  "$BUILD/gen/com/royalsamrat/sherubhai/R.java" \
  "$ANDROID/src/com/royalsamrat/sherubhai/MainActivity.java"

# 5. Convert bytecode to DEX via d8
"$BT/d8" --lib "$PLATFORM" --output "$BUILD/dex" $(find "$BUILD/obj" -name '*.class')

# 6. Add classes.dex to APK cleanly
(cd "$BUILD/dex" && python3 -c "
import zipfile
with zipfile.ZipFile('$BUILD/unsigned.apk', 'a', compression=zipfile.ZIP_DEFLATED) as z:
    z.write('classes.dex', 'classes.dex')
")

# 7. Align APK
"$BT/zipalign" -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"

# 8. Create local debug keystore if missing and sign APK (v1+v2+v3)
KS="$ANDROID/debug.keystore"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -v \
    -keystore "$KS" \
    -storepass android \
    -alias sherubhai \
    -keypass android \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=SheruBhai,O=RoyalSamrat,C=IN" >/dev/null 2>&1
fi

"$BT/apksigner" sign \
  --ks "$KS" \
  --ks-pass pass:android \
  --key-pass pass:android \
  --out "$OUT_APK" \
  "$BUILD/aligned.apk"

"$BT/apksigner" verify --verbose "$OUT_APK" | head -n 8
ls -lh "$OUT_APK"
