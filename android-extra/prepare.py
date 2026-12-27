# Adjusts the generated Android project: app icon, dark background, version number.
import re, shutil, sys
from pathlib import Path

res = Path('android/app/src/main/res')
shutil.copytree('android-extra/res', res, dirs_exist_ok=True)

# the area behind the status bar uses the editor's dark color
styles = res / 'values/styles.xml'
text, count = re.subn(r'(<style name="AppTheme\.NoActionBar"[^>]*>)',
                      r'\1\n        <item name="android:windowBackground">#1a1a2e</item>', styles.read_text())
if not count:
    print('::warning::AppTheme.NoActionBar not found, background color not changed')
styles.write_text(text)

gradle = Path('android/app/build.gradle')
gradle.write_text(re.sub(r'versionCode \d+', 'versionCode ' + sys.argv[1], gradle.read_text()))
