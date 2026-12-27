plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val syncWebAssets by tasks.registering(Copy::class) {
    description = "Copies single-source web assets from ../../app into Android assets/www"
    from(rootProject.file("../app"))
    into(layout.projectDirectory.dir("src/main/assets/www"))
    includeEmptyDirs = false
}

tasks.named("preBuild") {
    dependsOn(syncWebAssets)
}

android {
    namespace = "com.nganmoe.moerun"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.nganmoe.moerun"
        minSdk = 26
        targetSdk = 34
        versionCode = 40
        versionName = "40.0"
    }

    val ksPath = System.getenv("MOE_KEYSTORE_PATH")
    val ksPass = System.getenv("MOE_KEYSTORE_PASS")
    val kAlias = System.getenv("MOE_KEY_ALIAS")
    val kPass = System.getenv("MOE_KEY_PASS")
    val hasCustomKeystore = !ksPath.isNullOrBlank() && file(ksPath).exists() &&
        !ksPass.isNullOrBlank() && !kAlias.isNullOrBlank() && !kPass.isNullOrBlank()

    signingConfigs {
        if (hasCustomKeystore) {
            create("release") {
                storeFile = file(ksPath!!)
                storePassword = ksPass
                keyAlias = kAlias
                keyPassword = kPass
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            isShrinkResources = false
            signingConfig = if (hasCustomKeystore) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
        }
        debug {
            applicationIdSuffix = ""
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
