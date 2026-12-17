// ===================== routes (levels), death reports and voice lines =====================
// ag: driver aggression 0..1, crowd: standing passengers at start, ev: event pool, tod: time of day
const ROUTES = [
  { code: '11', name: 'Çaylak Seferi', from: 'Üsküdar', to: 'Kadıköy', stops: 3, ag: 0.0, crowd: 1, tod: 'morning', ev: ['brake', 'turn'],
    desc: 'Kaptan bugün keyifli. Isınma turu.', tips: ['◀ ▶ ile ağırlığını kaydır, dengede kal.', 'Uyarı bandındaki ok seni savuracağı yönü gösterir: <b>ters yöne eğil!</b>', 'Zorlanınca <b>SIKI TUTUN</b> ama kol gücün biter.'] },
  { code: '500T', name: 'Sabah Mesaisi', from: 'Tuzla', to: 'Cevizlibağ', stops: 4, ag: 0.12, crowd: 2, tod: 'morning', ev: ['brake', 'turn', 'bump'],
    desc: 'Herkes işe geç kalmış. Kaptan da.', tips: ['<b>KASİS</b> gelirken sıkı tutun, yoksa elin askıdan kayar!'] },
  { code: '25E', name: 'Pazar Dönüşü', from: 'Kabataş', to: 'Sarıyer', stops: 4, ag: 0.2, crowd: 2, tod: 'noon', ev: ['brake', 'turn', 'teyze', 'seat'],
    desc: 'Pazar arabaları sefere çıktı.', tips: ['<b>Teyze</b> seni iter: geldiği yöne doğru eğil.', 'Bir koltuk boşalırsa üstüne <b>dokun</b>, otur, kolunu dinlendir!'] },
  { code: '14M', name: 'Kasisli Mahalle', from: 'Kadıköy', to: 'Yenisahra', stops: 5, ag: 0.3, crowd: 3, tod: 'noon', ev: ['brake', 'bump', 'bump', 'turn', 'seat'],
    desc: 'Belediye kasis kampanyası yapmış.', tips: ['Kasis ardı ardına gelebilir: çukur dediğin ikili gelir.'] },
  { code: '34', veh: 'metrobus', name: 'Metrobüs Akşamı', from: 'Söğütlüçeşme', to: 'Beylikdüzü', stops: 5, ag: 0.38, crowd: 4, tod: 'sunset', ev: ['brake', 'turn', 'surge', 'teyze', 'seat'],
    desc: 'Kapı açılınca içerisi sıkışıyor.', tips: ['<b>"Arkaya dörtleyelim!"</b> dalgası seni geriye doğru iter.'] },
  { code: '202', name: 'Kordon Boyu', from: 'Konak', to: 'Karşıyaka', stops: 5, ag: 0.45, crowd: 3, tod: 'sunset', city: 'izmir', ev: ['turn', 'turn', 'brake', 'bump', 'teyze', 'seat'],
    desc: 'İzmir rüzgarı ve bitmeyen virajlar.', tips: ['Virajlar uzun sürer: eğilmeyi erken bırakma.'] },
  { code: '413', name: 'Kızılay Trafiği', from: 'Ulus', to: 'Bahçelievler', stops: 6, ag: 0.52, crowd: 4, tod: 'noon', city: 'ankara', ev: ['brake', 'brake', 'turn', 'surge', 'bump', 'seat'],
    desc: 'Dur-kalk trafik. Kaptan sabırsız.', tips: ['Fren bittiğinde otobüs geri yaylanır, sonra gaza basar: ikinci darbeye hazır ol.'] },
  { code: '15F', name: 'Kaptan Telefonda', from: 'Beykoz', to: 'Kadıköy', stops: 6, ag: 0.58, crowd: 4, tod: 'sunset', ev: ['phone', 'brake', 'turn', 'teyze', 'bump', 'seat'],
    desc: '"Alo abi, hah, söyle..." Direksiyon tek elde.', tips: ['<b>Telefon</b> sırasında otobüs zikzak çizer. Kısa kısa düzelt.'] },
  { code: 'N1', name: 'Gece Otobüsü', from: 'Taksim', to: 'Esenyurt', stops: 6, ag: 0.64, crowd: 3, tod: 'night', ev: ['brake', 'turn', 'bump', 'strap', 'phone', 'seat'],
    desc: 'Yollar boş, kaptan pistte sanıyor.', tips: ['<b>Askı çatırdıyor</b> uyarısı gelince sağlamca dur: askı kopabilir!'] },
  { code: '34AS', veh: 'metrobus', name: 'Maç Çıkışı', from: 'Söğütlüçeşme', to: 'Zincirlikuyu', stops: 7, ag: 0.72, crowd: 6, tod: 'night', ev: ['surge', 'surge', 'brake', 'turn', 'teyze', 'bump', 'seat'],
    desc: 'Tribün otobüse taşındı. Zıplayan zıplayana.', tips: ['Kalabalık arttıkça itiş kakış da artar.'] },
  { code: '76D', name: 'Askı Çürük Hattı', from: 'Taksim', to: 'Kocasinan', stops: 7, ag: 0.8, crowd: 5, tod: 'morning', ev: ['strap', 'strap', 'brake', 'turn', 'bump', 'teyze', 'phone', 'seat'],
    desc: 'Bu hattın askıları 1998 model.', tips: ['Askısız anlarda sadece eğilerek dengede kalabilirsin.'] },
  { code: '500T', name: 'SON DURAK', from: 'Tuzla', to: 'SON DURAK', stops: 8, ag: 0.84, crowd: 6, tod: 'night', ev: ['brake', 'turn', 'bump', 'teyze', 'surge', 'phone', 'strap', 'seat'],
    desc: 'Efsane sefer. Hepsi bir arada.', tips: ['Buraya kadar geldiysen sen artık kaptandan bile ustasın.'] }
];
const ENDLESS = { code: '∞', veh: 'metrobus', name: 'Sonsuz Sefer', from: 'Garaj', to: 'Garaj', stops: 9999, ag: 0.1, crowd: 2, tod: 'cycle', ev: ['brake', 'turn', 'bump', 'teyze', 'surge', 'phone', 'strap', 'seat'], desc: 'Son durak yok. Kaç durak dayanacaksın?', tips: ['Her durakta kaptan biraz daha hırslanır.'] };

const STOP_NAMES = {
  istanbul: ['Altunizade', 'Zincirlikuyu', 'Mecidiyeköy', 'Şirinevler', 'Avcılar', 'Beşiktaş', 'Kadıköy Rıhtım', 'Bostancı', 'Bağcılar Meydan', 'Topkapı', 'Eminönü', 'Ayrılık Çeşmesi', 'Fikirtepe', 'Acıbadem', 'Bakkal Önü', 'Muhtarlık', 'Eski Garaj', 'Simitçi Köşesi', 'Kaptanın Annesinin Evi', 'Pazar Yeri', 'Hastane Kavşağı', 'Sahil Yolu', 'Çay Bahçesi', 'Üniversite'],
  izmir: ['Konak', 'Alsancak', 'Montrö', 'Kültürpark', 'Bayraklı', 'Karşıyaka Çarşı', 'Bostanlı', 'Boyoz Fırını'],
  ankara: ['Kızılay', 'Sıhhiye', 'Ulus', 'Tunalı', 'Bahçelievler 7. Cadde', 'AŞTİ', 'Dikmen', 'Simit Sarayı Önü']
};

// what made you fall -> funny report lines
const DEATHS = {
  brake: ['Kaptan frene öyle bastı ki ön cama yapıştın.', 'Kırmızı ışıkta otobüs durdu, sen durmadın.', 'Ön camdaki yüz izin müzeye kaldırıldı.'],
  accel: ['Yeşil yandı, kaptan gaza bastı, sen arka camın çıkartması oldun.', 'Kalkışta geride kaldın. Otobüs gitti, sen yerdesin.'],
  turn: ['Viraja otobüsten önce sen girdin.', 'Kaptan virajı F1 pisti sandı, sen de bariyeri.', 'Savrulup cam kenarındaki amcanın kucağına düştün.'],
  bump: ['Kasiste uçtun. NASA seni arıyor.', 'Elin askıdan kaydı, kasis kazandı.', 'Çukura girdik, sen de yere girdin.'],
  teyze: ['Teyzenin pazar arabası ayağını ezdi!', 'Teyze "evladım" dedi, sen yerde buldun kendini.', 'Pazar arabası 1, sen 0. Domatesler sağlam.'],
  surge: ['Sırt çantanı çıkarmadığın için kalabalığın gazabına uğradın.', 'Arkaya dörtleyen kalabalık seni beşledi.', 'Kalabalık dalgası seni sörf tahtası yaptı.'],
  strap: ['Askı koptu, geçmiş olsun.', 'Askıyla birlikte düştün. Askı sana daha çok yakıştı.'],
  phone: ['Kaptan "alo abi" derken sen "alo yer" dedin.', 'Kaptanın telefon görüşmesi senin kısa uçuşunla bitti.'],
  stop: ['Durakta frene hazırlıksız yakalandın. Herkes gördü.', 'İnecek yolcudan önce sen indin. Yüzüstü.'],
  crowd: ['Sırt çantanı çıkarmadığın için kalabalığın gazabına uğradın.', 'Kalabalıkta biri dirsek attı, sen dengeni attın.'],
  none: ['Sebepsiz yere düştün. Otobüs bile şaşırdı.', 'Ayakkabı bağcığın çözülmüştü, değil mi?']
};
const QUIPS = ['İstanbulkart bakiyen değil, onurun eksildi.', 'Kaptan dikiz aynasından gülümsedi.', 'Bir teyze "gençler hiç tutunmuyor" dedi.', 'Yanındaki abi telefonuyla çekti bile.', 'Neyse ki kimse görmedi. Herkes gördü.', 'Yere düşen yolcu yerde kalmaz. Kalk hadi!', 'Şoför: "Bende suç yok abi, yol böyle."', 'Simitçi sana bedava simit uzattı.'];

const LINES = {
  start: 'Beyler bayanlar, arkaya doğru ilerleyelim!',
  brake: ['Yavaş kaptan, patates mi taşıyorsun!', 'Kaptan, yumurta var burada!', 'Ağır ol kaptan, ağır!'],
  teyze: ['Evladım müsade eder misin, ineceğim!', 'Çekil yavrum, ineceğim ben!', 'Bir geçeyim evladım!'],
  stop: ['Binek var mı binek? İnecek varsa arkadan!', 'Arkadan inelim, önden binelim!', 'Kartını bas, arkaya ilerle!'],
  fall: ['Aman dikkat, tutun kardeşim!', 'Eyvah! Yolcu düştü!', 'Kalk kardeşim, bir şey olmadı!'],
  surge: ['Arkaya dörtleyelim beyler, arkada yer var!', 'İlerleyelim arkaya, kapıda kalmayalım!'],
  turn: ['Kaptan nereye böyle, rallide miyiz!', 'Yavaş, viraj bu viraj!'],
  phone: ['Alo abi, söyle abi, direksiyondayım!', 'Hah abi, tamam abi, geliyorum!'],
  bump: ['Hoppala!', 'Kasise bak kasise!'],
  strap: ['Bu askı da hiç sağlam değil!'],
  seat: ['Kalk evladım, büyüğün var!', 'Gençler hiç yer vermiyor!'],
  perfect: ['Maşallah, sörfçü gibi duruyor!', 'Aferin evladım!'],
  done: ['Son durak! Herkes insin, otobüs garaja!']
};
