package com.disneymkt.nexoraarena;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import androidx.annotation.NonNull;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.FormError;
import com.google.android.ump.UserMessagingPlatform;

@CapacitorPlugin(name = "SecondChanceAds")
public class SecondChanceAdsPlugin extends Plugin {
    private static final String TEST_AD_UNIT = "ca-app-pub-3940256099942544/5224354917";
    private static final String LIVE_AD_UNIT = "ca-app-pub-5016396775817197/9206280755";

    private boolean busy;
    private boolean consentUpdated;
    private boolean adsInitialized;

    @PluginMethod
    public void show(PluginCall call) {
        Activity activity = getActivity();
        activity.runOnUiThread(() -> {
            if (busy) {
                call.reject("Another ad operation is in progress.");
                return;
            }
            busy = true;
            boolean isDebug = (activity.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
            if (isDebug) {
                initializeAndLoad(activity, TEST_AD_UNIT, call);
                return;
            }

            ConsentInformation consent = UserMessagingPlatform.getConsentInformation(activity);
            if (consentUpdated) {
                loadWithConsent(activity, consent, call);
                return;
            }
            consent.requestConsentInfoUpdate(
                activity,
                new ConsentRequestParameters.Builder().build(),
                () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, error -> {
                    consentUpdated = error == null;
                    loadWithConsent(activity, consent, call);
                }),
                error -> loadWithConsent(activity, consent, call)
            );
        });
    }

    @PluginMethod
    public void privacyStatus(PluginCall call) {
        Activity activity = getActivity();
        activity.runOnUiThread(() -> {
            ConsentInformation consent = UserMessagingPlatform.getConsentInformation(activity);
            boolean required =
                consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
            call.resolve(new JSObject().put("required", required));
        });
    }

    @PluginMethod
    public void showPrivacyOptions(PluginCall call) {
        Activity activity = getActivity();
        activity.runOnUiThread(() -> {
            if (busy) {
                call.reject("Another ad operation is in progress.");
                return;
            }
            busy = true;
            UserMessagingPlatform.showPrivacyOptionsForm(activity, (FormError error) -> {
                busy = false;
                if (error == null) {
                    call.resolve();
                } else {
                    call.reject(error.getMessage());
                }
            });
        });
    }

    private void loadWithConsent(Activity activity, ConsentInformation consent, PluginCall call) {
        if (!consent.canRequestAds()) {
            rejectShow(call, "Ads are unavailable under the current privacy settings.");
            return;
        }
        initializeAndLoad(activity, LIVE_AD_UNIT, call);
    }

    private void initializeAndLoad(Activity activity, String adUnit, PluginCall call) {
        if (adsInitialized) {
            loadAndShow(activity, adUnit, call);
            return;
        }
        MobileAds.initialize(activity, status -> activity.runOnUiThread(() -> {
            adsInitialized = true;
            loadAndShow(activity, adUnit, call);
        }));
    }

    private void loadAndShow(Activity activity, String adUnit, PluginCall call) {
        RewardedAd.load(activity, adUnit, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
            @Override
            public void onAdLoaded(@NonNull RewardedAd ad) {
                if (activity.isFinishing() || activity.isDestroyed()) {
                    rejectShow(call, "Activity is no longer available.");
                    return;
                }
                class RewardCallbacks extends FullScreenContentCallback {
                    private boolean earned;

                    @Override
                    public void onAdDismissedFullScreenContent() {
                        busy = false;
                        call.resolve(new JSObject().put("earned", earned));
                    }

                    @Override
                    public void onAdFailedToShowFullScreenContent(@NonNull AdError error) {
                        rejectShow(call, error.getMessage());
                    }

                    void onRewardEarned() {
                        earned = true;
                    }
                }
                RewardCallbacks callbacks = new RewardCallbacks();
                ad.setFullScreenContentCallback(callbacks);
                ad.show(activity, reward -> callbacks.onRewardEarned());
            }

            @Override
            public void onAdFailedToLoad(@NonNull LoadAdError error) {
                rejectShow(call, error.getMessage());
            }
        });
    }

    private void rejectShow(PluginCall call, String message) {
        busy = false;
        call.reject(message);
    }
}
