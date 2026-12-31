package eamu.ceed.yaepe;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

import java.util.regex.Pattern;

public class CardConvModule extends ReactContextBaseJavaModule {
    private static final Pattern SID_PATTERN = Pattern.compile("^[0-9A-Fa-f]{16}$");

    private final A converter = new A();

    CardConvModule(ReactApplicationContext context) {
        super(context);
    }

    @Override
    public String getName() {
        return "CardConv";
    }

    @ReactMethod
    void convertSID(String sid, Promise promise) {
        // Reject anything that is not a 16-character hex string up front; the
        // converter below would otherwise silently map invalid characters to
        // zero and produce a wrong KONAMI ID instead of an error.
        if (sid == null || !SID_PATTERN.matcher(sid).matches()) {
            promise.reject("SID_FORMAT_ERROR", "SID must be a 16-character hex string.");
            return;
        }

        try {
            promise.resolve(converter.toKonamiID(sid));
        } catch (Exception e) {
            promise.reject("CONVERSION_ERROR", e);
        }
    }
}
