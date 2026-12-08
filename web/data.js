window.ALEX_DATA = {
  defaultSites: [
    {
      id: 'site-eokul',
      name: 'e-Okul VBS / Öğrenci',
      url: 'https://e-okul.meb.gov.tr/',
      note: 'Açıklanan notlar ve devamsızlık kontrolü (Güvenlik kodunu kendiniz girin)',
      lastChecked: null
    },
    {
      id: 'site-edevlet',
      name: 'e-Devlet Kapısı',
      url: 'https://www.turkiye.gov.tr/',
      note: 'Resmi belgeler ve öğrenci işlemleri',
      lastChecked: null
    },
    {
      id: 'site-meb',
      name: 'MEB Duyurular',
      url: 'https://www.meb.gov.tr/',
      note: 'Sınav ve okul duyuruları',
      lastChecked: null
    },
    {
      id: 'site-google',
      name: 'Google Arama',
      url: 'https://www.google.com/',
      note: 'Hızlı web araması',
      lastChecked: null
    }
  ],

  recipes: [
    {
      id: 'r1',
      category: 'Boğaz & Öksürük',
      title: 'Ballı Limonlu Zencefil Çayı',
      time: '10 dk',
      ingredients: '1 su bardağı sıcak su, 3-4 ince dilim taze zencefil (veya yarım çay kaşığı toz zencefil), yarım limon suyu, 1 tatlı kaşığı bal.',
      steps: 'Zencefili sıcak suda 6-7 dakika demleyin. Su ılındıktan sonra (kaynar değilken) limon ve balı ekleyip yudum yudum için. Boğazı yumuşatır.'
    },
    {
      id: 'r2',
      category: 'Boğaz & Öksürük',
      title: 'Ilık Tuzlu Su Gargarası',
      time: '3 dk',
      ingredients: '1 su bardağı ılık içme suyu, yarım çay kaşığı tuz.',
      steps: 'Tuzu ılık suda tamamen eritin. Günde 2-3 kez 30 saniye gargara yapıp tükürün (yutmayın). Boğazdaki tahrişi ve şişliği hafifletmeye yardımcı olur.'
    },
    {
      id: 'r3',
      category: 'Soğuk Algınlığı',
      title: 'Şifa Tavuk Suyu Çorbası',
      time: '30 dk',
      ingredients: '2 su bardağı tavuk suyu, 2 yemek kaşığı şehriye, 1 küçük havuç (rendelenmiş), 1 diş sarımsak, biraz limon ve karabiber.',
      steps: 'Tavuk suyunu kaynatıp havuç ve sarımsağı ekleyin. 10 dakika sonra şehriyeyi katıp yumuşayana dek pişirin. Sıcakken limon sıkıp için.'
    },
    {
      id: 'r4',
      category: 'Soğuk Algınlığı',
      title: 'Klasik Nane-Limon',
      time: '8 dk',
      ingredients: '1 tatlı kaşığı kuru nane, yarım limon (kabuğuyla dilimlenmiş), 1,5 su bardağı su.',
      steps: 'Su, limon ve naneyi küçük cezvede kaynama noktasına getirip altını kapatın. Kapağı kapalı halde 5 dakika demleyip süzün.'
    },
    {
      id: 'r5',
      category: 'Mide',
      title: 'Mide Yatıştırıcı Pirinç Lapası & Papatya Çayı',
      time: '15 dk',
      ingredients: '3 yemek kaşığı beyaz pirinç, 2 su bardağı su, bir tutam tuz; yanında 1 fincan papatya çayı.',
      steps: 'Pirinci yağsız suda iyice yumuşayana kadar haşlayın. Azar azar, ılık ve yavaş yiyin. Yanında şekersiz papatya çayı midenizi rahatlatır.'
    },
    {
      id: 'r6',
      category: 'Baş & Yorgunluk',
      title: 'Su + Mineral Desteği & Karanlık Oda Dinlenmesi',
      time: '20 dk',
      ingredients: '1 büyük bardak oda sıcaklığında su (isteğe bağlı birkaç damla limon), serin bir bez.',
      steps: 'Susuzluk baş ağrısının en yaygın nedenidir. Önce yavaşça bir bardak su için, ekran parlaklığını kapatıp loş bir odada alnınıza serin bez koyarak 20 dakika gözlerinizi dinlendirin.'
    }
  ],

  moods: [
    {
      id: 'stress',
      label: '😰 Stres & Kaygı',
      advice: 'Şu an zihninin çok hızlı çalıştığını biliyorum. Her şeyi aynı anda çözmek zorunda değilsin.\n\n1) Omuzlarını gevşet ve çeneni serbest bırak.\n2) Yukarıdaki 4-7-8 nefes egzersizini sadece 2 tur yap.\n3) Önündeki tek küçük adımı seç: Sadece 10 dakika ona odaklan, gerisini sonraya bırak.'
    },
    {
      id: 'school',
      label: '📚 Okul & Sınav Baskısı',
      advice: 'Bir not veya tek bir sınav senin tüm değerini ya da geleceğini belirlemez.\n\n• 25 dakikalık kısa bir odak zamanlayıcısı başlat (Görev/Alarm sekmesinde hazır!).\n• En zor değil, en kolay başlayabileceğin konudan 1 sayfa oku.\n• Yorulduğunda su içip kısa mola ver; düzenli küçük adımlar panikten çok daha güçlüdür.'
    },
    {
      id: 'sad',
      label: '🌧️ Üzgün & Yalnız',
      advice: 'Kötü hissetmek zayıflık değil, insan olmanın doğal bir parçası. Bugün kendinle bir arkadaşına konuşur gibi nazik konuş.\n\n• Sevdiğin bir şarkıyı aç veya ılık bir içecek hazırla.\n• Güvendiğin bir yakınına sadece "Nasılsın?" diye kısa bir mesaj at.\n• Bu duygu dalgası geçici; fırtına dinene kadar kendine yüklenme.'
    },
    {
      id: 'motivation',
      label: '🪫 Motivasyon Kaybı',
      advice: 'Motivasyon çoğu zaman başlamadan önce gelmez, başladıktan birkaç dakika sonra gelir.\n\n• "5 Dakika Kuralı"nı dene: Sadece 5 dakika yapacağını söyle; istemezsen bırakabilirsin.\n• Büyük işi 3 minik parçaya bölüp Görevler sekmesine ekle ve ilkini tamamlamanın tadını çıkar.'
    },
    {
      id: 'bad_day',
      label: '🌪️ Çok Kötü Bir Gün',
      advice: 'Bazı günler gerçekten ters gider ve bu senin suçun değildir. Bugünün tek hedefi "günü sağ salim kapatmak" olsun.\n\n• Telefonu 20 dakika kenara bırakıp yüzünü soğuk suyla yıka.\n• Bugün senden büyük kararlar almanı bekleme.\n• Aşağıdaki "Kendi Notum" kutusuna içindekileri döküp zihnini hafifletebilirsin.'
    }
  ],

  weatherCodes: {
    0: { label: 'Açık ve güneşli', icon: '☀️' },
    1: { label: 'Az bulutlu', icon: '🌤️' },
    2: { label: 'Parçalı bulutlu', icon: '⛅' },
    3: { label: 'Kapalı / Bulutlu', icon: '☁️' },
    45: { label: 'Sisli', icon: '🌫️' },
    48: { label: 'Kırağılı sis', icon: '🌫️' },
    51: { label: 'Hafif çiseleme', icon: '🌦️' },
    53: { label: 'Çiseleme', icon: '🌦️' },
    55: { label: 'Yoğun çiseleme', icon: '🌧️' },
    61: { label: 'Hafif yağmurlu', icon: '🌧️' },
    63: { label: 'Yağmurlu', icon: '🌧️' },
    65: { label: 'Kuvvetli yağmur', icon: '⛈️' },
    71: { label: 'Hafif karlı', icon: '🌨️' },
    73: { label: 'Kar yağışlı', icon: '❄️' },
    75: { label: 'Yoğun kar', icon: '❄️' },
    80: { label: 'Sağanak yağışlı', icon: '🌦️' },
    81: { label: 'Kuvvetli sağanak', icon: '⛈️' },
    95: { label: 'Gök gürültülü fırtına', icon: '⛈️' }
  }
};
