# Keep WebView JavascriptInterface methods
-keepclassmembers class com.alex.assistant.MainActivity$AlexBridge {
    @android.webkit.JavascriptInterface <methods>;
}
