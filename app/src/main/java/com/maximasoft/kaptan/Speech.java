package com.maximasoft.kaptan;

import android.content.Context;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;

import java.util.ArrayList;
import java.util.Locale;
import java.util.Set;

/**
 * Turkish voice lines with the phone's text-to-speech engine (the WebView has no speechSynthesis).
 * who: 0 driver (deep), 1 teyze (high, fast), 2 passenger, 3 announcer.
 */
public final class Speech {
    private static final float[] PITCH = {0.62f, 1.55f, 1.0f, 0.92f};
    private static final float[] RATE = {0.95f, 1.22f, 1.05f, 0.98f};
    private static final Locale TR = new Locale("tr", "TR");

    private static TextToSpeech tts;
    private static volatile boolean ready;
    private static Voice male, female;
    private static int counter;

    public static void init(Context c) {
        if (tts != null) return;
        try {
            tts = new TextToSpeech(c.getApplicationContext(), status -> {
                if (status != TextToSpeech.SUCCESS || tts == null) return;
                int r = tts.setLanguage(TR);
                if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) return;
                pickVoices();
                ready = true;
            });
        } catch (Exception e) {
            tts = null;
        }
    }

    public static void speak(String text, int who) {
        if (!ready || tts == null || text == null || text.isEmpty()) return;
        try {
            int w = Math.max(0, Math.min(3, who));
            Voice v = (w == 1) ? female : male;
            if (v != null) tts.setVoice(v);
            tts.setPitch(PITCH[w]);
            tts.setSpeechRate(RATE[w]);
            Bundle b = new Bundle();
            b.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1f);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, b, "l" + (++counter));
        } catch (Exception ignored) { }
    }

    public static void stop() {
        if (tts != null) try { tts.stop(); } catch (Exception ignored) { }
    }

    public static void shutdown() {
        if (tts != null) try { tts.shutdown(); } catch (Exception ignored) { }
        tts = null;
        ready = false;
    }

    /** Installed Turkish voices; a male-sounding one for the driver, a female one for teyze when available. */
    private static void pickVoices() {
        male = female = null;
        ArrayList<Voice> list = new ArrayList<>();
        try {
            Set<Voice> all = tts.getVoices();
            if (all != null) for (Voice v : all) {
                Locale l = v.getLocale();
                if (l == null || !"tr".equals(l.getLanguage())) continue;
                Set<String> f = v.getFeatures();
                if (f != null && f.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                if (v.isNetworkConnectionRequired()) continue;
                list.add(v);
            }
        } catch (Exception ignored) { }
        for (Voice v : list) {
            String n = v.getName().toLowerCase(Locale.ROOT);
            if (male == null && (n.contains("male") && !n.contains("female") || n.contains("-trd-") || n.contains("tr-tr-x-ama"))) male = v;
            if (female == null && (n.contains("female") || n.contains("-tre-") || n.contains("tr-tr-x-cfs") || n.contains("tr-tr-x-efs"))) female = v;
        }
        if (!list.isEmpty()) {
            if (male == null) male = list.get(0);
            if (female == null) female = list.get(list.size() > 1 ? 1 : 0);
        }
    }

    private Speech() {}
}
