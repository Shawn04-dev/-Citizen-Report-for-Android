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

## Signed Android release APK (PowerShell, JDK 17)

The commands below generate a release key under your Windows profile, not in this repository. Back it up securely; losing it prevents signing future updates with the same app identity. Never commit or send the keystore or its passwords.

Verify Java and Android SDK paths first:

```powershell
java -version
keytool -version
$env:ANDROID_HOME
```

Generate and inspect the release keystore. `keytool` prompts for passwords and certificate details; do not put passwords directly in the command:

```powershell
$keytool = (Get-Command keytool -ErrorAction Stop).Source
& $keytool -genkeypair -v -keystore "$env:USERPROFILE\citizen-report-release.keystore" -alias citizen-report -keyalg RSA -keysize 2048 -validity 10000
& $keytool -list -v -keystore "$env:USERPROFILE\citizen-report-release.keystore" -alias citizen-report
```

Prepare the Android project first, then limit Gradle memory and workers on a 4 GB machine. Run Gradle directly after changing its generated properties; a later Cordova build/prepare can regenerate those properties:

```powershell
.\node_modules\.bin\cordova.cmd prepare android
$gradleProps = 'platforms\android\gradle.properties'
$lines = @(Get-Content $gradleProps | Where-Object { $_ -notmatch '^org\.gradle\.jvmargs=|^org\.gradle\.workers\.max=|^org\.gradle\.parallel=|^org\.gradle\.daemon=' })
$lines += 'org.gradle.jvmargs=-Xmx1536m -XX:MaxMetaspaceSize=512m -Dfile.encoding=UTF-8'
$lines += 'org.gradle.workers.max=1'
$lines += 'org.gradle.parallel=false'
$lines += 'org.gradle.daemon=false'
Set-Content -Path $gradleProps -Value $lines
Push-Location .\platforms\android
try {
    .\gradlew.bat assembleRelease --no-daemon --max-workers=1
    if ($LASTEXITCODE -ne 0) { throw 'Gradle release build failed.' }
} finally {
    Pop-Location
}
```

Align and sign the APK without putting passwords on the command line:

```powershell
$buildTools = Get-ChildItem "$env:ANDROID_HOME\build-tools" -Directory | Sort-Object Name -Descending | Select-Object -First 1
$zipalign = Join-Path $buildTools.FullName 'zipalign.exe'
$apksigner = Join-Path $buildTools.FullName 'apksigner.bat'
$unsigned = (Resolve-Path 'platforms\android\app\build\outputs\apk\release\app-release-unsigned.apk').Path
$aligned = Join-Path $env:TEMP 'citizen-report-release-aligned.apk'
$signed = Join-Path $PWD 'CitizenReport-release.apk'
& $zipalign -f -p 4 $unsigned $aligned
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed.' }
& $apksigner sign --ks "$env:USERPROFILE\citizen-report-release.keystore" --ks-key-alias citizen-report --out $signed $aligned
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed.' }
& $apksigner verify --verbose --print-certs $signed
if ($LASTEXITCODE -ne 0) { throw 'APK signature verification failed.' }
& $zipalign -c -v 4 $signed
if ($LASTEXITCODE -ne 0) { throw 'APK alignment verification failed.' }
```

Connect a physical device with USB debugging enabled and verify the signed build:

```powershell
adb devices
adb install -r .\CitizenReport-release.apk
adb shell monkey -p com.shawn.citizenreport 1
```

Test real Supabase sign-in, incident submission with and without a photo, GPS permission/location capture, feed refresh, My Reports, logout, and the Cordova emergency-call links. The signed release APK above is for direct installation; creating a Play Store AAB requires a Gradle bundle build configured with the same signing key.
