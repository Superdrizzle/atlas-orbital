import java.util.Properties

plugins { id("com.android.application") }

val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

fun releaseSetting(envName: String, propName: String): String? =
    System.getenv(envName)?.takeIf { it.isNotBlank() }
        ?: keystoreProps.getProperty(propName)?.takeIf { it.isNotBlank() }

val releaseStorePath = releaseSetting("ANDROID_KEYSTORE_PATH", "storeFile")
val releaseStoreFile = releaseStorePath?.let { rootProject.file(it) }
val hasReleaseSigning = releaseStoreFile?.exists() == true

// Release workflows can override these with -PversionName=... -PversionCode=...
val appVersionName = providers.gradleProperty("versionName")
    .orElse(System.getenv("VERSION_NAME") ?: "1.5.0")
    .get()
val appVersionCode = providers.gradleProperty("versionCode")
    .orElse(System.getenv("VERSION_CODE") ?: "10500")
    .get()
    .toInt()

android {
    namespace = "com.atlasorbital.all"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.atlasorbital.all"
        minSdk = 26
        targetSdk = 35
        versionCode = appVersionCode
        versionName = appVersionName
    }

    signingConfigs {
        create("release") {
            if (hasReleaseSigning) {
                storeFile = releaseStoreFile
                storePassword = releaseSetting("ANDROID_KEYSTORE_PASSWORD", "storePassword")
                keyAlias = releaseSetting("ANDROID_KEY_ALIAS", "keyAlias")
                keyPassword = releaseSetting("ANDROID_KEY_PASSWORD", "keyPassword")
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        release {
            isMinifyEnabled = false
            isShrinkResources = false
            // Only sign release builds when a stable release keystore is configured.
            // Debug-signed release APKs cannot upgrade each other (signature mismatch).
            if (hasReleaseSigning) signingConfig = signingConfigs.getByName("release")
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    androidResources {
        // Map tiles, photos and audio are already compressed; storing them avoids slow,
        // memory-heavy APK deflate passes and keeps their packaged bytes identical.
        // Media must stay uncompressed (stored) so WebView can seek inside bundled clips.
        noCompress += listOf(
            "webp", "jpg", "jpeg", "png", "gif",
            "mp3", "ogg", "wav", "m4a",
            "woff", "woff2", "ttf"
        )
    }
}
