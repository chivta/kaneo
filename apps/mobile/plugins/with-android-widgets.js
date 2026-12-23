/**
 * The Kaneo widget is Android-only. The expo-widgets plugin always adds an iOS widget extension and
 * App Group once the app has a bundle identifier, which would change iOS signing, so only its
 * Android half runs here.
 */
module.exports =
  require("expo-widgets/plugin/build/android/withAndroidWidgets").default;
