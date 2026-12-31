package eamu.ceed.yaepe;

import android.app.Activity;
import android.content.ComponentName;
import android.content.pm.PackageManager;
import android.nfc.NfcAdapter;
import android.nfc.cardemulation.NfcFCardEmulation;
import android.util.Log;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.LifecycleEventListener;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;

import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

public class HcefModule extends ReactContextBaseJavaModule implements LifecycleEventListener {
    private static final String TAG = "HcefModule";
    private static final String SERVICE_CLASS = "eamu.ceed.yaepe.YaepeService";
    private static final String SYSTEM_CODE = "4000";
    private static final Pattern NFCID2_PATTERN = Pattern.compile("^[0-9A-Fa-f]{16}$");

    private final ReactApplicationContext reactContext;
    private boolean isHceFSupport;
    private boolean isHceFEnabled = false;
    private boolean nowUsing = false;
    private NfcAdapter nfcAdapter;
    private NfcFCardEmulation nfcFCardEmulation;
    private ComponentName componentName;

    HcefModule(ReactApplicationContext context) {
        super(context);
        this.reactContext = context;
        this.reactContext.addLifecycleEventListener(this);
        refreshStatus();
    }

    /**
     * (Re)detects the NFC adapter and registers the system code. Called from
     * the constructor and again lazily before every service call, so enabling
     * NFC while the app is running does not require a restart.
     */
    private void refreshStatus() {
        PackageManager manager = reactContext.getPackageManager();
        this.isHceFSupport =
                manager.hasSystemFeature(PackageManager.FEATURE_NFC_HOST_CARD_EMULATION_NFCF);
        if (!this.isHceFSupport) {
            return;
        }

        this.nfcAdapter = NfcAdapter.getDefaultAdapter(reactContext);
        if (nfcAdapter == null || !nfcAdapter.isEnabled()) {
            nfcFCardEmulation = null;
            componentName = null;
            isHceFEnabled = false;
            return;
        }

        nfcFCardEmulation = NfcFCardEmulation.getInstance(nfcAdapter);
        componentName = new ComponentName(reactContext.getPackageName(), SERVICE_CLASS);
        if (nfcFCardEmulation != null) {
            isHceFEnabled =
                    nfcFCardEmulation.registerSystemCodeForService(componentName, SYSTEM_CODE);
        }
    }

    @Override
    public String getName() {
        return "Hcef";
    }

    @Override
    public Map<String, Object> getConstants() {
        final Map<String, Object> constants = new HashMap<>();
        constants.put("support", isHceFSupport);
        constants.put("enabled", isHceFEnabled);
        return constants;
    }

    /** Live status for the JS side; the constants above are captured at load time. */
    @ReactMethod
    void getStatus(Promise promise) {
        WritableMap map = Arguments.createMap();
        map.putBoolean("support", isHceFSupport);
        map.putBoolean("enabled", isHceFEnabled && nfcFCardEmulation != null);
        promise.resolve(map);
    }

    @ReactMethod
    void enableService(String sid, String notificationTitle, String notificationMessage, Promise promise) {
        if (nfcFCardEmulation == null || componentName == null) {
            // NFC may have been enabled after the app started; try again.
            refreshStatus();
        }
        if (nfcFCardEmulation == null || componentName == null) {
            promise.reject("NULL_ERROR", "nfcFCardEmulation or componentName is null");
            return;
        }

        Activity activity = getCurrentActivity();
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Current activity is not available");
            return;
        }

        if (sid == null || !NFCID2_PATTERN.matcher(sid).matches()) {
            promise.reject("SID_FORMAT_ERROR", "NFCID2 must be a 16-character hex string.");
            return;
        }

        try {
            if (!nfcFCardEmulation.setNfcid2ForService(componentName, sid)) {
                promise.reject("SET_NFCID2_FAIL", "setNfcid2ForService returned false");
                return;
            }

            if (!nfcFCardEmulation.enableService(activity, componentName)) {
                promise.reject("ENABLE_FAIL", "enableService returned false");
                return;
            }

            nowUsing = true;
            TagNotifier.arm(notificationTitle, notificationMessage);
            promise.resolve(true);
        } catch (Exception e) {
            Log.e(TAG, "enableService failed", e);
            promise.reject("ENABLE_ERROR", e);
        }
    }

    @ReactMethod
    void disableService(Promise promise) {
        if (nfcFCardEmulation == null || componentName == null) {
            refreshStatus();
        }
        if (nfcFCardEmulation == null || componentName == null) {
            promise.reject("NULL_ERROR", "nfcFCardEmulation or componentName is null");
            return;
        }

        Activity activity = getCurrentActivity();
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Current activity is not available");
            return;
        }

        // Disabling the service deactivates the target, which must not be
        // reported as "the card was tagged".
        TagNotifier.suspend();

        try {
            if (!nfcFCardEmulation.disableService(activity)) {
                // The service may still be running; keep notifying about it.
                TagNotifier.resume();
                promise.reject("DISABLE_FAIL", "disableService returned false");
                return;
            }

            nowUsing = false;
            promise.resolve(true);
        } catch (Exception e) {
            Log.e(TAG, "disableService failed", e);
            TagNotifier.resume();
            promise.reject("DISABLE_ERROR", e);
        }
    }

    @Override
    public void onHostResume() {
        Activity activity = getCurrentActivity();
        if (nfcFCardEmulation != null && componentName != null && nowUsing && activity != null) {
            nfcFCardEmulation.enableService(activity, componentName);
            TagNotifier.resume();
        }
    }

    @Override
    public void onHostPause() {
        Activity activity = getCurrentActivity();
        if (nfcFCardEmulation != null && componentName != null && nowUsing && activity != null) {
            TagNotifier.suspend();
            nfcFCardEmulation.disableService(activity);
        }
    }

    @Override
    public void onHostDestroy() {
    }

    @Override
    public void invalidate() {
        reactContext.removeLifecycleEventListener(this);
        super.invalidate();
    }
}