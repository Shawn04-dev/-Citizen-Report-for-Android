# Citizen Report for Android

This folder contains the Citizen Report web app and its Apache Cordova Android project.

## Open in Android Studio

1. Install Android command-line tools/SDK and a Java 17 JDK. Android Studio is optional.
2. From the project root, run `npm.cmd ci` and `.\node_modules\.bin\cordova.cmd platform add android`.
3. Open the generated `platforms/android` folder in Android Studio and allow Gradle sync to finish.
4. Select an emulator or connected Android device and run the `app` configuration.

You can also build from the project root:

```powershell
npm.cmd ci
npx.cmd cordova platform add android
npm.cmd run android:build
```

The debug APK is written to `platforms/android/app/build/outputs/apk/debug/app-debug.apk`.
This project currently uses `cordova-android` 15.1.x, Gradle 8.14.2, and Android SDK 36.

## Android launcher icon

The Android launcher icon is derived from `www/img/logo.png`. Density-specific legacy icons and adaptive foreground/background layers are stored under `res/icon/android/`; `citizen-report-square.png` is the 512x512 preview. The adaptive background uses the app's `#0B0D0F` brand color, and the foreground is padded for Android's launcher masks. The Android `<icon>` mappings in `config.xml` copy these assets into the generated `mipmap-*` resource folders during `cordova prepare android`.

## Backend

Authentication, incidents, and image storage use the configured Supabase project. A working Supabase deployment and its required database/storage policies are needed for live sign-in and reporting.

## Web deployment on Vercel

`web-deploy/` is the browser-only build. It contains the active pages and their local assets, does not load `cordova.js`, and displays general emergency guidance without hotline numbers. The Cordova app under `www/` retains its mobile emergency-number page.

### GitHub integration

1. Push this repository to GitHub using the Git commands below.
2. In Vercel, import the repository and set **Root Directory** to `web-deploy`.
3. Use the **Other** framework preset. Leave the build and install commands empty; use `.` as the output directory.
4. Deploy. Add the resulting production origin to the Supabase project's allowed site/redirect URLs if required by its Auth settings.

### Vercel CLI

From PowerShell at the repository root:

```powershell
Set-Location .\web-deploy
npx.cmd vercel --prod
```

The CLI will prompt for Vercel authentication and project linking. The static pages keep their `.html` paths, so the existing links continue to work. The page Content Security Policy permits the Supabase HTTPS/WebSocket endpoints and the current Tailwind, Supabase SDK, and font CDNs.

### Web release verification

- Check the production site's landing page, login/signup tabs, feed, My Reports, and Safety Guidance page.
- Verify in browser DevTools that `index.html`, `feed.html`, `myreports.html`, `emergency.html`, JS, CSS, and image requests succeed.
- Sign in with a real Supabase account, submit an incident, verify it appears in the feed and My Reports, then check the empty states using an account/category with no records.
- Search the deployed source for `tel:`, `112`, `199`, `122`, `767`, `Forgot password`, and `cordova.js`. These must return no matches in `web-deploy/`. GPS coordinates are retained and are not contact numbers.
- Verify emergency help text directs users to local verified services without listing or dialing a number.

## GitHub push

Run these commands from the repository root after reviewing `git status`. Replace the remote URL with your own GitHub repository URL:

```powershell
git init
git branch -M main
git branch --show-current
git add .gitignore README.md config.xml package.json package-lock.json www web-deploy
git diff --cached --check
git diff --cached --stat
git status --short
git commit -m "Prepare Citizen Report release"
git remote add origin https://github.com/<YOUR_USER>/citizen-report.git
git remote -v
git push -u origin main
```

The Supabase key in `www/js/supabaseClient.js` is the browser-publishable key, not a service-role secret. Never add a service-role key, `.env`, keystore, or signing properties file to Git. If `origin` is already configured, inspect it with `git remote -v` and update it with `git remote set-url origin <YOUR_GITHUB_URL>` rather than adding a second remote.

## Android release APK and signing (Windows CMD, JDK 17)

The release key belongs to you and must remain outside the repository. Back it up securely; losing it prevents signing future updates with the same app identity. `.gitignore` excludes `*.keystore`, `*.jks`, and `build.json`. Never commit or send the keystore or its passwords.

Open Command Prompt. These environment paths match the current Windows setup:

```bat
set "JAVA_HOME=C:\Users\shawn\AppData\Local\Programs\Eclipse Adoptium\jdk-17.0.21.10002-hotspot"
set "ANDROID_HOME=C:\Users\shawn\OneDrive\Desktop\AndroidSdk"
set "PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\build-tools\36.0.0;%PATH%"
java -version
```

Generate the keystore once in `%USERPROFILE%\Desktop\Keys`, outside the Git repository. `keytool` prompts for passwords and certificate details; do not put passwords directly in the command:

```bat
if not exist "%USERPROFILE%\Desktop\Keys" mkdir "%USERPROFILE%\Desktop\Keys"
"%JAVA_HOME%\bin\keytool.exe" -genkeypair -v -keystore "%USERPROFILE%\Desktop\Keys\citizen-report-release.keystore" -alias citizen-report -keyalg RSA -keysize 2048 -validity 10000
"%JAVA_HOME%\bin\keytool.exe" -list -v -keystore "%USERPROFILE%\Desktop\Keys\citizen-report-release.keystore" -alias citizen-report
```

Close heavy apps first on a 4 GB machine. From the repository root, prepare the Android project and build an APK (Cordova Android otherwise defaults to an AAB on this setup). The Gradle worker limit reduces concurrent work:

```bat
cd /d "C:\Users\shawn\OneDrive\Desktop\Citizen  App\citizen-report"
call .\node_modules\.bin\cordova.cmd prepare android
if errorlevel 1 exit /b %errorlevel%
call .\node_modules\.bin\cordova.cmd build android --release -- --packageType=apk --gradleArg="--max-workers=1 --no-daemon"
if errorlevel 1 exit /b %errorlevel%
```

Align, sign, and verify with Android SDK Build Tools 36.0.0. `apksigner` prompts for passwords when they are omitted from its command line:

```bat
set "RELEASE_DIR=platforms\android\app\build\outputs\apk\release"
set "UNSIGNED=%RELEASE_DIR%\app-release-unsigned.apk"
set "ALIGNED=%RELEASE_DIR%\citizen-report-v1.0.0-release-aligned.apk"
set "SIGNED=%CD%\citizen-report-v1.0.0-release.apk"
"%ANDROID_HOME%\build-tools\36.0.0\zipalign.exe" -f -p 4 "%UNSIGNED%" "%ALIGNED%"
if errorlevel 1 exit /b %errorlevel%
call "%ANDROID_HOME%\build-tools\36.0.0\apksigner.bat" sign --ks "%USERPROFILE%\Desktop\Keys\citizen-report-release.keystore" --ks-key-alias citizen-report --out "%SIGNED%" "%ALIGNED%"
if errorlevel 1 exit /b %errorlevel%
call "%ANDROID_HOME%\build-tools\36.0.0\apksigner.bat" verify --verbose --print-certs "%SIGNED%"
if errorlevel 1 exit /b %errorlevel%
"%ANDROID_HOME%\build-tools\36.0.0\zipalign.exe" -c -v 4 "%SIGNED%"
if errorlevel 1 exit /b %errorlevel%
```

Connect a physical device with USB debugging enabled and verify the signed build:

```bat
adb devices
adb install -r "%SIGNED%"
adb shell monkey -p com.shawn.citizenreport 1
```

On the device, confirm the launcher logo is not clipped and the APK installs without corruption warnings. Then test real Supabase sign-in, incident submission with and without a photo, GPS permission/location capture, feed refresh, My Reports, logout, and the Cordova emergency-call links.
