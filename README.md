# Kaptan Arkayı Dörtleyelim!

Türkiye'ye özel mizahlı bir "otobüste ayakta kalma" oyunu (Android + tarayıcı). İETT otobüsü ve metrobüste askıya tutunup dengede kal: ani fren, keskin viraj, kasis, pazar arabalı teyze, "arkaya dörtleyelim" dalgası, telefonda konuşan kaptan ve kopan askılar. 12 hat + Sonsuz Sefer.

- Oyun tek bir HTML5 dosyası (Canvas 2D çizim, Web Audio sesler). Kaynaklar `src/` içinde; `python tools/build.py` onları `dist/index.html` (PC/tarayıcı: ← → denge, Boşluk sıkı tutun, ↑ otur, fareyle sürükle) ve `app/src/main/assets/index.html` olarak birleştirir.
- Android uygulaması (`app/`) oyunu WebView'da açar; AdMob (menülerde banner, sefer sonlarında sınırlı geçiş reklamı, düşünce "kalk devam et" ödüllü reklamı, UMP onayı), titreşim ve Türkçe seslendirme (Android TextToSpeech) köprüsü ekler.
- Derleme: `./gradlew bundleRelease`. `keystore.properties` ve `upload.jks` gerekir; repoda yoktur.
- `python tools/make_icon.py` uygulama ikonunu üretir.

Gizlilik politikası: `docs/privacy.html`
