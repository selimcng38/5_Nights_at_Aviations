/* =====================================================================
   PARALEL — hikâye dosyası. Yazarların düzenlemesi gereken TEK dosya budur.
   =====================================================================

   SENARYO NASIL YAZILIR (en alttaki ters tırnakların içine)

   == sahne_adi                      yeni bir sahne başlat
   bg sinif                          arka planı değiştir (isimler aşağıda "bgs" içinde)
   show vecihi mutlu / hide vecihi / clear     karakter göster / kaldır / herkesi kaldır
   vecihi mutlu "Metin"              karakter konuşur (ve ifadesi değişir)
   me "Metin"                        MC konuşur        "Metin"   anlatım
   {name}                            oyuncunun adı

   İfadeler: notr, mutlu, uzgun, kizgin, saskin, gergin, dusunceli

   choice "Soru?"                    normal seçim       choice key "Soru?"   KRİTİK seçim
     * "Seçenek" birlik vecihi+2 flag:korudu -> sonraki_sahne
       etkiler: birlik / bencil, isim+N / isim-N, flag:bir_sey, -> sahne

   ?koşul <satır>                    satır yalnızca koşul doğruysa çalışır
        flag:x  !flag:x  vecihi>=2  birlik>=6  bencil>=5  aware>=1  timelines>=2
        Birden fazla koşul: & ile birleştir →  ?bencil>=2&!flag:uyari1

   news "2. Gün" "Bugün"             gazete (manşetler aşağıdaki "headlines"tan gelir)
   headline "Metin"                  sonraki gazeteye manşet ekle
   phone mehmet "Metin"              telefona mesaj gelir
   stare ataturk                     siyah ekran, karakter sessizce bakar
   cutscene ad "Açıklama"            cutscenes/ad.webm (yoksa bilgi kartı)
   poem / name / set flag / jump sahne / call sahne + return
   ending                            birlik/bencil sayısına göre sonu seçer
   end good / end neutral / end bad  son kartı

   Metnin içinde asla çift tırnak " kullanmayın. Yerine tek tırnak ' kullanın.
   ===================================================================== */
const P_ = 'art/chars/';
const all7 = f => ({notr:f, mutlu:f, uzgun:f, kizgin:f, saskin:f, gergin:f, dusunceli:f});
/* Öğrenciler: mutlu / üzgün / düz çizimleri */
const ST = n => { const d=P_+n+'_duz.webp', m=P_+n+'_mutlu.webp', u=P_+n+'_uzgun.webp';
  return {notr:d, mutlu:m, saskin:d, uzgun:u, gergin:u, dusunceli:d, kizgin:d}; };
/* Efsaneler: ciddi / kararlı / düşünceli çizimleri. excited=true → mutlu satırlarda "kararlı" duruş */
const HI = (n, excited) => { const c=P_+n+'_ciddi.webp', k=P_+n+'_kararli.webp', t=P_+n+'_dusunceli.webp';
  return {notr:c, mutlu:excited?k:c, saskin:c, kararli:k, kizgin:k, uzgun:t, gergin:t, dusunceli:t}; };
window.GAME = {
  title: 'Pır Pır Havacılık Kulübü',
  subtitle: 'Havacılık efsanelerinin sınıf arkadaşın olduğu bir zaman çizelgesi.',
  subtitleBad: 'Her şeye sahipsin. Yanında kimse yok.',
  titleArt: { sunset: 'art/building_sunset.png', night: 'art/building_night.png' },
  defaultName: 'Arda',
  paperName: 'Paralel Gazete',
  paperTag: '9-B baskısı',
  quietHeadline: 'Okulda sakin bir gün. Bazılarına göre fazla sakin.',

  /* 10 kritik seçim: 7+ birlik = iyi, 7+ bencil = kötü, arası = nötr */
  endings: { goodMin: 7, badMin: 7 },
  endingTitles: {
    good:    { title: 'Açık Gökyüzü', text: 'Herkesi bir arada tuttun. Zirveye birlikte çıktınız.' },
    neutral: { title: 'Yan Rüzgâr',   text: 'Başardın, ama tam olarak birlikte değil. Zaman çizelgesini aç ve bir kararı değiştir.' },
    bad:     { title: 'Asansör',      text: 'Zirveye yalnız çıktın. Orada kimse seni beklemiyordu.' }
  },

  player: { color: '#f2c230', voice: 330 },
  /* voice = konuşma sesi perdesi (düşük = kalın), wave = square / triangle / sawtooth / sine
     Fotoğraflar hazır olunca:  photo: 'photos/musa_{expr}.png'  (musa_mutlu.png ...)
     Ya da her ifade için ayrı:  images: { mutlu: 'dosya.png', ... } */
  chars: {
    musa: { name: 'Musa', color: '#4a8fe0', voice: 380, images: ST('musa') },
    mehmet: { name: 'Mehmet', color: '#6b7a8f', voice: 240, wave: 'sine', images: ST('mehmet') },
    selim: { name: 'Selim', color: '#c47a2c', voice: 300, wave: 'triangle', images: ST('selim') },
    abdullah: { name: 'Abdullah', color: '#2e7d5b', voice: 210, wave: 'triangle', images: ST('abdullah') },
    agah: { name: 'Agah', color: '#d4a017', voice: 470, images: ST('agah') },
    vecihi:   { name: 'Vecihi Hürkuş', color: '#e8772e', voice: 270, images: HI('vecihi', true) },
    nuri:     { name: 'Nuri Demirağ',  color: '#16897a', voice: 190, wave: 'sawtooth', images: HI('nuri', true) },
    ali:      { name: 'Ali Çelikten',  color: '#7a4fb3', voice: 230, wave: 'triangle', images: HI('ali', false) },
    ataturk:  { name: 'Atatürk',       color: '#2f3640', voice: 170, wave: 'triangle', images: HI('ataturk', false) },
    mudur:    { name: 'Müdür', color: '#5b6577', voice: 200, wave: 'triangle', images: HI('mudur', false) }
  },
  phoneSender: { mehmet: 'Bilinmeyen numara' },
  maxOnScreen: 4,

  /* Arka planlar. Fotoğraf: img: 'art/dosya.jpg'   Karartma vb.: filter: 'brightness(.4)' */
  bgs: {
    koridor:   { label: 'Okul koridoru', img: 'art/koridor.jpg' },
    koridor_los: { label: 'Loş koridor',  img: 'art/koridor_aksam.jpg' },
    sinif_sabah: { label: 'Sabah, boş sınıf', img: 'art/sinif.png', filter: 'brightness(.86) saturate(.8) hue-rotate(-6deg) contrast(1.04)' },
    sinif:     { label: '9-B sınıfı',    img: 'art/sinif.png' },
    giris:     { label: 'Okul girişi',   img: 'art/giris.jpg' },
    aksam_sinif: { label: 'Akşam, boş sınıf', img: 'art/sinif.png', filter: 'brightness(.55) sepia(.35) saturate(.9) contrast(1.08)' },
    bahce:     { label: 'Okul bahçesi',  img: 'art/bahce.jpg' },
    konferans: { label: 'Konferans salonu', img: 'art/konferans.jpg' },
    atolye:    { label: 'Atölye (eski fizik sınıfı)', img: 'art/sinif.png', filter: 'sepia(.3) saturate(1.15) brightness(.9) hue-rotate(-8deg) contrast(1.05)' },
    yarisma:   { label: 'Yarışma salonu', img: 'art/konferans.jpg', filter: 'brightness(1.08) saturate(1.1)' },
    sokak:     { label: 'Kilim Sosyal Bilimler Lisesi, gece', img: 'art/sokak.jpg' },
    bos_sinif: { label: 'Boş sınıf',     img: 'art/sinif.png', filter: 'brightness(.32) saturate(.25) contrast(1.1)' }
  },

  /* Müzik. Senaryoda:  music okul / music huzun / music off  */
  music: {
    baslik: 'art/muzik/menu.mp3', menu: 'art/muzik/menu.mp3', baslik_gece: 'art/muzik/baslik.mp3',
    okul: 'art/muzik/okul.mp3', huzun: 'art/muzik/huzun.mp3', gizem: 'art/muzik/gizem.mp3',
    yarisma: 'art/muzik/yarisma.mp3', iyi: 'art/muzik/iyi.mp3', kotu: 'art/muzik/kotu.mp3', agah: 'art/muzik/agah.mp3'
    /* gergin: 'art/muzik/gergin.mp3'   (bulununca ekleyin; şimdilik gergin sahneler sessiz) */
  },

  /* Ara sahne videoları (çekilince):  bahce_ucusu: 'cutscenes/bahce_ucusu.webm' */
  cutscenes: {},

  /* Bir sonraki sabahın gazetesine düşen manşetler */
  headlines: {
    vecihi_korudu:   'İki öğrenci, maket uçak kazasından sonra müdürün camını onardı',
    vecihi_ihbar:    'Vecihi Hürkuş izinsiz uçuş nedeniyle cezalandırıldı; onu bir sınıf arkadaşı ihbar etti',
    ali_destek:      'Bahçedeki alay olayı: {name}, Ali Çelikten\'in yanında durdu',
    ali_guldu:       'Bahçede alay olayı: Kimse araya girmedi',
    agah_tamir:      'Agah\'ın tek kişilik takımı, son saniyede tamir edilen modelle yarıştı',
    agah_bozuk:      'Agah\'ın takımı yarışmadan çekildi',
    tasarim_vecihi:  'Ön elemenin yıldızı: Vecihi Hürkuş\'un tasarımı',
    tasarim_calindi: '{name} ön elemede birincilik ödülü aldı',
    reform_destek:   'Abdullah\'ın eşit eğitim konuşması salonu ayağa kaldırdı',
    reform_karsi:    'Eşit eğitim önerisi meclisten geçemedi',
    kaptan_vecihi:   'Kaptanlık oylamasında sürpriz: Vecihi Hürkuş bir oy farkla kaybetti',
    kaptan_mc:       'Büyük yarışmanın kaptanı {name}',
    nuri_savundu:    'Nuri Demirağ hakkındaki dedikodular asılsız çıktı',
    nuri_karsi:      'Nuri Demirağ\'ın fabrika planları tartışma konusu'
  },

  /* Mini oyun: her kelime bir karaktere yakındır */
  poem: {
    title: 'Havacılık kulübü başvurusu',
    prompt: 'Her sayfada bir kelime seç. Başvurun 10 kelimeden oluşacak. Kulüptekiler farklı kelimelerden hoşlanır.',
    rounds: 10,
    stickers: { vecihi: 'Vecihi', nuri: 'Nuri', ali: 'Ali' },
    stickerFocus: { vecihi: 51, nuri: 47, ali: 43 },
    words: [
      {w:'motor',who:'vecihi'},{w:'perçin',who:'vecihi'},{w:'pervane',who:'vecihi'},{w:'prototip',who:'vecihi'},{w:'İngiliz anahtarı',who:'vecihi'},
      {w:'karbüratör',who:'vecihi'},{w:'hurda',who:'vecihi'},{w:'kaynak',who:'vecihi'},{w:'vida',who:'vecihi'},{w:'tezgâh',who:'vecihi'},
      {w:'cıvata',who:'vecihi'},{w:'yağ',who:'vecihi'},{w:'kanat profili',who:'vecihi'},{w:'deneme',who:'vecihi'},{w:'tamir',who:'vecihi'},
      {w:'silindir',who:'vecihi'},{w:'model',who:'vecihi'},{w:'kıvılcım',who:'vecihi'},{w:'lehim',who:'vecihi'},{w:'icat',who:'vecihi'},
      {w:'fabrika',who:'nuri'},{w:'yatırım',who:'nuri'},{w:'gelecek',who:'nuri'},{w:'sanayi',who:'nuri'},{w:'proje',who:'nuri'},
      {w:'sermaye',who:'nuri'},{w:'üretim',who:'nuri'},{w:'plan',who:'nuri'},{w:'büyüme',who:'nuri'},{w:'ihracat',who:'nuri'},
      {w:'ortaklık',who:'nuri'},{w:'hedef',who:'nuri'},{w:'vizyon',who:'nuri'},{w:'kalkınma',who:'nuri'},{w:'şirket',who:'nuri'},
      {w:'hangar',who:'nuri'},{w:'seri üretim',who:'nuri'},{w:'pazar',who:'nuri'},{w:'marka',who:'nuri'},{w:'güç',who:'nuri'},
      {w:'gökyüzü',who:'ali'},{w:'cesaret',who:'ali'},{w:'ufuk',who:'ali'},{w:'irtifa',who:'ali'},{w:'saygı',who:'ali'},
      {w:'onur',who:'ali'},{w:'sabır',who:'ali'},{w:'disiplin',who:'ali'},{w:'bulut',who:'ali'},{w:'özgürlük',who:'ali'},
      {w:'kartal',who:'ali'},{w:'görev',who:'ali'},{w:'sükûnet',who:'ali'},{w:'rüzgâr',who:'ali'},{w:'güven',who:'ali'},
      {w:'yıldız',who:'ali'},{w:'şafak',who:'ali'},{w:'sadakat',who:'ali'},{w:'yol',who:'ali'},{w:'dürüstlük',who:'ali'}
    ]
  },


  /* ---------- Sabah: alarm + takvim ---------- */
  calendar: {
    month: 'Haziran · okulun son haftası',
    alarmText: 'Uyan. Okulun son haftası.',
    days: [
      { d: 21, w: 'Pzt', long: '21 Haziran, Pazartesi' },
      { d: 22, w: 'Sal', long: '22 Haziran, Salı' },
      { d: 23, w: 'Çar', long: '23 Haziran, Çarşamba' },
      { d: 24, w: 'Per', long: '24 Haziran, Perşembe' },
      { d: 25, w: 'Cum', long: '25 Haziran, Cuma', label: 'Son gün' }
    ],
    weekend: [ { d: 26, w: 'Cmt' }, { d: 27, w: 'Paz' } ]
  },

  /* ---------- Her sabahın gazetesi (manşet dünkü seçimlerden gelir) ---------- */
  papers: {
    1: {
      lead: 'Son haftada sürpriz: Bütün sınıf listeleri bir gecede değişti',
      body: [
        'Okulumuz, yılın son haftasına alışılmadık bir haberle başladı. Pazar gecesi, hiçbir duyuru yapılmadan bütün sınıf listeleri değiştirildi. Yönetim kararın nedenini açıklamadı.',
        'Yeni listelerde daha önce okulda hiç görülmemiş isimler de var. 9-B sınıfına gelen öğrencilerin adları, bazı öğretmenlere göre tuhaf biçimde tanıdık. Bir tarih öğretmenimiz, isimlerin bir kitaptan çıkmış gibi olduğunu söyledi ve gülümsedi.',
        'Bu hafta okulda yoğun bir program var: Kulüp başvuruları, bölge ön elemesi, öğrenci meclisi ve cuma günü büyük havacılık yarışması. Hafta, cuma akşamüstü son gün töreniyle kapanacak.'
      ],
      notices: ['Havacılık kulübü başvuruları bu akşam sona eriyor.', 'Kantinde peynirli poğaça yine tükendi.', 'Okul girişinin camı yeni değiştirildi. Lütfen dikkat.']
    },
    2: {
      body: [
        'Kulüplerin yaz dönemi üye listeleri bugün panoya asılıyor. Bu yıl başvuru sayısı rekor kırdı; özellikle havacılık ve model uçak kulüplerine ilgi büyük.',
        'Listelerde yeni gelen öğrencilerin adlarının üst sıralarda olacağı konuşuluyor. Bazı öğrenciler ise hiçbir kulübe alınmadıklarını şimdiden duydu. Kulübü olmayan öğrencilerin laboratuvar saatleri konusunda soru işaretleri sürüyor.',
        'Okul atölyesi bu hafta akşam yediye kadar açık. Atölye sorumlusu öğrenciler, kırılan aletlerin bildirilmesini rica ediyor. Bildirilmeyen kırıklar için ceza yok, ama vicdan azabı var.'
      ],
      notices: ['Kulüp listeleri öğle arasında koridor panosunda.', 'Atölye akşam 19.00\'a kadar açık.', 'Bahçede toplu halde alay etmek, okul kurallarına aykırıdır.']
    },
    3: {
      body: [
        'Bölge ön elemesi bugün spor salonunda yapılıyor. Salon sabahtan bir hangara çevrildi; her takım masasında kendi modelini jüriye sunacak.',
        'Jüri bu yıl özgünlüğe özellikle dikkat edeceğini açıkladı. Jüri başkanı, kopya ya da başkasına ait tasarımların sunulmasının ödülün geri alınmasına kadar varabileceğini hatırlattı. Ancak bunu kanıtlamanın kolay olmadığını da ekledi.',
        'Bu yıl ilk kez tek kişilik bir takım da yarışacak: Reddedilenler Takımı. Takımın tek üyesi, kaybetse bile tarih yazacağını söylüyor.'
      ],
      notices: ['Ön eleme saat 10.00\'da spor salonunda.', 'Modelinizi taşırken lütfen iki elinizi kullanın.', 'Seyirciler sessiz olmalıdır.']
    },
    4: {
      body: [
        'Öğrenci meclisi bugün konferans salonunda toplanıyor. Gündemde iki önemli madde var: Bir eşit eğitim önerisi ve büyük yarışmanın takım kaptanlığı.',
        'Öneriyi hazırlayan öğrencinin, kulübü olmayan öğrencilerin de laboratuvar ve öğretmen desteğinden eşit yararlanmasını istediği biliniyor. Bazı kulüp üyeleri ise bunun yarışma hazırlıklarını yavaşlatacağını savunuyor.',
        'Kulislerde bir de büyük bir sponsorun okula gelmek üzere olduğu konuşuluyor. Sponsorluk bütçesinin nasıl paylaşılacağı henüz açıklanmadı.'
      ],
      notices: ['Meclis toplantısı 3. dersten sonra konferans salonunda.', 'Söz almak isteyenler kürsü sırasına yazılmalıdır.', 'Salonda telefonla çekim yapmak yasaktır.']
    },
    5: {
      body: [
        'Okulun son günü geldi. Sabah büyük havacılık yarışması, akşamüstü son gün töreni yapılacak. Karneler törende dağıtılacak.',
        'Yarışmada okulumuzu tek bir takım temsil edecek. Kadronun son hali yarışmadan bir saat önce teslim edilecek. Kazanan takımın lideri kupayı sahnede alacak ve fotoğrafı yarın bütün gazetelerde olacak.',
        'Hafta boyunca okulda yaşanan tartışmalar, kulüp listeleri ve bütçe söylentileri hâlâ konuşuluyor. Ama bugün herkes aynı şeyi soruyor: Bu yıl gerçekten kim kazanacak?'
      ],
      notices: ['Yarışma saat 11.00\'de yarışma salonunda.', 'Son gün töreni 17.00\'de okul bahçesinde.', 'Herkese iyi tatiller. Eylülde görüşmek üzere.']
    }
  },

  /* ---------- Kelime eşleştirme havuzu (her gün 5 tanesi seçilir, tekrar etmez) ---------- */
  wordPool: [
    {w:'Kanat',d:'Uçağı havada tutan kaldırma kuvvetini üreten yüzey'},
    {w:'Pervane',d:'Dönerek uçağı ileri iten kanatçıklı parça'},
    {w:'Gövde',d:'Yolcuları, ekibi ve yükü taşıyan ana bölüm'},
    {w:'Kokpit',d:'Pilotların uçağı yönettiği bölüm'},
    {w:'Pist',d:'Uçakların kalkış ve iniş yaptığı uzun yol'},
    {w:'İrtifa',d:'Deniz seviyesine göre yükseklik'},
    {w:'Kaldırma kuvveti',d:'Kanadın üzerinden geçen havanın uçağı yukarı itmesi'},
    {w:'Sürükleme',d:'Havanın uçağın ilerleyişine karşı gösterdiği direnç'},
    {w:'İtki',d:'Motorun uçağı ileri iten kuvveti'},
    {w:'Dikey dümen',d:'Kuyruktaki, uçağın burnunu sağa sola çeviren yüzey'},
    {w:'İrtifa dümeni',d:'Kuyruktaki, burnu yukarı aşağı oynatan yüzey'},
    {w:'Kanatçık',d:'Kanat uçlarında, uçağı yana yatıran hareketli yüzey'},
    {w:'Flap',d:'Kalkış ve inişte kanadın kaldırmasını artıran yüzey'},
    {w:'İniş takımı',d:'Uçağın yerde tekerlekler üzerinde durmasını sağlayan sistem'},
    {w:'Kule',d:'Hava trafiğini yöneten kontrol binası'},
    {w:'Hangar',d:'Uçakların korunduğu ve bakım yapıldığı büyük bina'},
    {w:'Karbüratör',d:'Havayla yakıtı karıştırıp motora veren parça'},
    {w:'Jet motoru',d:'Havayı sıkıştırıp yakarak arkadan hızla püskürten motor'},
    {w:'Otopilot',d:'Uçağı belirli bir rotada otomatik olarak uçuran sistem'},
    {w:'Radar',d:'Radyo dalgalarıyla cisimlerin yerini bulan sistem'},
    {w:'Pusula',d:'Yönü manyetik kuzeye göre gösteren alet'},
    {w:'Altimetre',d:'Uçağın yüksekliğini gösteren gösterge'},
    {w:'Kara kutu',d:'Uçuş verilerini ve kokpit seslerini kaydeden cihaz'},
    {w:'Paraşüt',d:'Düşüşü yavaşlatarak güvenli iniş sağlayan kumaş'},
    {w:'Planör',d:'Motoru olmayan, havada süzülerek uçan hava aracı'},
    {w:'Helikopter',d:'Dönen palleriyle dikey kalkış yapabilen hava aracı'},
    {w:'Sıcak hava balonu',d:'İçindeki ısıtılmış havayla yükselen hava aracı'},
    {w:'Zeplin',d:'Gazla dolu, motorlu ve yönlendirilebilen hava gemisi'},
    {w:'Kalkış',d:'Uçağın yerden ayrılıp havalanması'},
    {w:'İniş',d:'Uçağın havadan yere güvenle dönmesi'},
    {w:'Türbülans',d:'Havadaki düzensiz hareketlerin uçağı sarsması'},
    {w:'Ses hızı',d:'Aşıldığında ses patlamasının duyulduğu hız'},
    {w:'Mach',d:'Bir cismin hızının ses hızına oranı'},
    {w:'Rota',d:'Uçağın izleyeceği yön ve yol'},
    {w:'Uçuş planı',d:'Uçuştan önce hazırlanan rota, süre ve yakıt bilgisi'},
    {w:'Apron',d:'Havalimanında uçakların park ettiği alan'},
    {w:'Hava sahası',d:'Bir ülkenin toprakları üzerindeki hava bölgesi'},
    {w:'Perdövites',d:'Kanadın yeterli kaldırma üretemeyip uçağın düşmeye başlaması'},
    {w:'Akrobasi',d:'Uçakla yapılan takla ve dönüş gibi gösteri hareketleri'},
    {w:'Tonoz',d:'Uçağın uzunlamasına ekseni etrafında tam bir dönüş yapması'},
    {w:'Rüzgâr tüneli',d:'Modellerin yapay hava akımında test edildiği tünel'},
    {w:'Aerodinamik',d:'Havanın cisimler etrafındaki hareketini inceleyen bilim'},
    {w:'Model uçak',d:'Gerçek uçakların küçültülmüş, uçabilen kopyası'},
    {w:'Kuyruk',d:'Uçağın dengesini sağlayan arka bölüm'},
    {w:'Silindir',d:'Pistonlu motorda yakıtın yandığı bölme'},
    {w:'Piston',d:'Silindir içinde gidip gelerek güç üreten parça'},
    {w:'Kanat açıklığı',d:'Bir kanat ucundan diğerine olan mesafe'},
    {w:'Lövye',d:'Pilotun uçağı yönlendirdiği kumanda kolu'},
    {w:'Seyrüsefer',d:'Uçağın yerini ve rotasını belirleme işi'},
    {w:'Meteoroloji',d:'Hava durumunu inceleyen bilim'},
    {w:'Taksi',d:'Uçağın yerde kendi gücüyle ilerlemesi'},
    {w:'Yolcu uçağı',d:'İnsan taşımak için tasarlanmış uçak'},
    {w:'Eğitim uçağı',d:'Pilot adaylarının uçmayı öğrendiği uçak'},
    {w:'Pilot',d:'Uçağı kullanan kişi'},
    {w:'Kabin ekibi',d:'Uçuşta yolcuların güvenliğinden sorumlu ekip'},
    {w:'Yakıt deposu',d:'Uçağın yakıtının taşındığı bölme'},
    {w:'Hız göstergesi',d:'Uçağın havaya göre hızını gösteren gösterge'},
    {w:'Burun',d:'Uçağın en ön kısmı'},
    {w:'Kanat profili',d:'Kanadın kesitine bakıldığında görülen şekil'},
    {w:'Havalimanı',d:'Uçakların kalkış ve iniş yaptığı, yolcuların karşılandığı tesis'}
  ],

  /* ---------- Arşiv: jetonla açılan yazılar (oyunu değiştirmez) ---------- */
  lore: [
    { id: 'agah', price: 20, title: 'Reddedilenler Kulübü Tüzüğü', teaser: 'Agah\'ın el yazısıyla', label: 'Islak bir kâğıt', hint: 'Biraz klor kokuyor',
      text: [
        'Madde 1: Bu kulübe üye olmak için en az bir kulüpten reddedilmiş olmak gerekir. Sekiz kulüpten reddedilenler otomatik olarak başkan olur. Başkan benim.',
        'Madde 2: Kulübün resmî sporu düşmektir. Düşmek ayıp değildir. Düşüp kalkmamak ayıptır. Düşüp havuza girmek ise sanattır.',
        'Madde 3: Kulüp hiçbir başvuruyu reddetmez. Çünkü reddedilmenin ne olduğunu biliyoruz.',
        'Madde 4: Mehmet şeref üyesidir. Kendisi bunu henüz bilmiyor.',
        'Madde 5: Bu tüzük, başkan canı sıkıldıkça değiştirilebilir.'
      ] },
    { id: 'mehmet1', price: 40, title: 'Mehmet\'in Defteri: İlk Sayfa', teaser: 'Sınıf listelerinin değiştiği gece', label: 'Defterden bir sayfa', hint: 'Pazar gecesi, 23.58',
      text: [
        'Pazar gecesi, 23.58. Okulun sitesindeki listeler değişti. Ekranın önündeydim, gördüm. Bir saniye önce bir şeydi, bir saniye sonra başka bir şey.',
        'Yeni isimler: Vecihi Hürkuş. Nuri Demirağ. Ali Çelikten. Ve tarih öğretmeni olarak... bu ismi yazmaya elim varmıyor.',
        'Bu isimleri biliyorum. Herkes biliyor. Ama kimse fark etmiyor. Musa \'tanıdık geliyor\' dedi ve konuyu değiştirdi. Herkes konuyu değiştiriyor.',
        'Benim adım bütün kulüp listelerinden aynı gece silindi. Tesadüf değil. Hikâyeye yeni karakterler eklenince, birilerinin çıkarılması gerekiyormuş.',
        'Not: Sınıfta biri var. Okulun önünde bana dönüp baktı. Herkesten farklı baktı. Sanki o da bir şeyler hatırlıyor. Onu izleyeceğim.'
      ] },
    { id: 'vecihi', price: 60, title: 'Hurdalıktan Gökyüzüne', teaser: 'Öteki dünyada Vecihi Hürkuş', label: 'Bir uçak, bir ceza', hint: 'İzmir, bir kış sabahı',
      text: [
        'Bizim dünyamızda Vecihi Hürkuş 1896\'da İstanbul\'da doğdu. Gençliğinde Birinci Dünya Savaşı\'nda, ardından Kurtuluş Savaşı\'nda pilot olarak görev yaptı.',
        'Savaştan sonra İzmir\'deydi. Elinin altında hurdaya ayrılmış uçakların parçaları vardı. Ve aklında bir fikir: Bir Türk\'ün tasarladığı, Türkiye\'de yapılmış bir uçak.',
        'O uçağın adı Vecihi K-VI oldu. Türkiye\'de tasarlanıp yapılan ilk uçak olarak kabul edilir. 1925\'in ocak ayında onunla havalandı.',
        'Ama uçuş için resmî izin almamıştı. Başarısının ödülü bir ceza oldu. Tanıdık geldi mi? Bizim oyundaki Vecihi de ilk maketini izinsiz uçurduğu için müdürün odasına çağrıldı.',
        'Vecihi Hürkuş pes etmedi. Sonraki yıllarda yeni uçaklar tasarladı ve Türkiye\'nin ilk sivil havacılık okullarından birini kurdu. Hayatı boyunca çoğu zaman yalnız çalıştı. Çoğu zaman ikinci plana itildi. Ama hep uçtu.'
      ] },
    { id: 'nuri', price: 60, title: 'Fabrika Hayali', teaser: 'Öteki dünyada Nuri Demirağ', label: 'Kapanan bir kapı', hint: 'Büyük düşünmenin bedeli',
      text: [
        'Bizim dünyamızda Nuri Demirağ 1886\'da Sivas\'ın Divriği ilçesinde doğdu. Ülkenin demiryollarının yapımında üstlendiği işlerle tanındı; Demirağ soyadı da demir yollarıyla olan bu bağından gelir.',
        '1930\'larda gözünü göklere çevirdi. İstanbul\'da bir uçak fabrikası kurdu ve Yeşilköy\'de bir havaalanı yaptırdı. Fabrikasında Nu.D.36 adlı bir eğitim uçağı ve Nu.D.38 adlı bir yolcu uçağı üretildi.',
        'Ama hayal ettiği büyük siparişler hiç gelmedi. Destek bulamayan fabrika bir süre sonra kapandı. Nuri Demirağ, büyük düşünmenin bedelini hayatı boyunca ödedi.',
        'Oyundaki Nuri\'nin düşmanlarını hatırla. Dedikodular, lekelenmeye çalışılan bir isim. Bazı hikâyeler, hangi dünyada anlatılırsa anlatılsın aynı yerden kırılır.'
      ] },
    { id: 'ali', price: 60, title: 'İlk Kanatlar', teaser: 'Öteki dünyada Ali Çelikten', label: 'Sessiz bir bekleyiş', hint: 'Saygı istenmez',
      text: [
        'Bizim dünyamızda Ali Çelikten 1883\'te İzmir\'de doğdu. Afrika kökenli bir aileden geliyordu.',
        'Gençliğinde denizciydi. Sonra havacılık okuluna girdi ve Osmanlı ordusunda pilot oldu. Bugün dünyanın ilk siyahi askerî pilotlarından biri olarak anılıyor.',
        'Hayatı kolay geçmedi. Farklı olduğu için yolunun her adımında kendini yeniden kanıtlamak zorunda kaldı. Ama bunu bağırarak değil, işini iyi yaparak yaptı.',
        'Oyundaki Ali\'nin bahçedeki o sessiz bekleyişini hatırla. Bazı insanlar saygıyı istemez. Kazanır.'
      ] },
    { id: 'ataturk', price: 100, title: 'Bir Öğretmenin Gençliği', teaser: 'Öteki dünyada direnişin ilk günleri', label: 'Bir gemi, bir sabah', hint: 'Mayıs',
      text: [
        'Bizim dünyamızda, 1919 yılının mayıs ayında, ülke savaştan yenik çıkmış ve işgal altındaydı. Pek çok insan her şeyin bittiğine inanıyordu.',
        '19 Mayıs 1919\'da Mustafa Kemal, küçük bir gemiyle Samsun\'a çıktı. Yanında birkaç arkadaşı vardı. Elinde büyük bir ordu yoktu. Sadece bir inanç vardı.',
        'Birkaç hafta sonra Amasya\'da yayımlanan genelgede şu cümle yer aldı: Milletin istiklalini yine milletin azim ve kararı kurtaracaktır. Yani kimse gelip kurtarmayacaktı. İnsanlar birbirine güvenip kendi kendilerini kurtaracaktı.',
        'Ardından Erzurum\'da ve Sivas\'ta kongreler toplandı. Dağınık direniş grupları tek bir amaç etrafında birleşti. 23 Nisan 1920\'de Ankara\'da Büyük Millet Meclisi açıldı.',
        'Bu hikâyenin en önemli kısmı tek bir kahramanın gücü değildi. Birbirine güvenmeyi seçen insanlardı. Köylüler, öğretmenler, askerler, kadınlar, çocuklar.',
        'Yıllar sonra, havacılığın önemine inanan Mustafa Kemal\'in teşvikiyle Türk Tayyare Cemiyeti kuruldu. Bugün Türk Hava Kurumu olarak biliniyor.',
        'Oyundaki tarih öğretmenini düşün. Neden hep birlikte durmaktan bahsediyor? Belki de bunu bir kitaptan öğrenmedi. Belki de yaşadı.'
      ] },
    { id: 'oteki', price: 120, title: 'Öteki Dünya', teaser: 'Mehmet\'in kütüphanede bulduğu kitap', label: 'Kapağı olmayan bir kitap', hint: 'En arka raf',
      text: [
        'Kütüphanenin en arka rafında, kimsenin almadığı eski bir tarih kitabı buldum. Kapağı yoktu. Ama içinde fotoğraflar vardı.',
        'Bir uçağın önünde duran bir adam. Altında yazan isim: Vecihi Hürkuş. Fotoğraf yüz yıllık. Ama yüz, sınıfta yanımda oturan çocuğun yüzü.',
        'Başka bir sayfada, takım elbiseli gülümseyen bir adam. Nuri Demirağ. Fabrikasının önünde. Başka bir sayfada bir pilot şapkasıyla Ali Çelikten.',
        'Ve son sayfalarda... kalpaklı bir adam. Tarih öğretmenimiz. Ama kitapta öğretmen değil. Kitapta bir ülkeyi yeniden kuran biri.',
        'Kitaba göre bu insanlar yüz yıl önce yaşadı. Uçaklar yaptılar, fabrikalar kurdular, bir ülkeyi kurtardılar. Kitaba göre bu dünyada değil, başka bir dünyada.',
        'Ertesi gün kitabı tekrar görmek için kütüphaneye gittim. Raf boştu. Kütüphaneci böyle bir kitabın hiç olmadığını söyledi.',
        'Ama fotoğrafları defterime kopyalamıştım. Kopyalar hâlâ duruyor. Demek ki o öteki dünya gerçek. Belki de asıl dünya o. Belki de biz onun bir yankısıyız.'
      ] },
    { id: 'neden', price: 150, title: 'Bu Dünyaya Ne Oldu?', teaser: 'Mehmet\'in teorisi', label: '???', hint: '???',
      text: [
        'Bir teorim var. Kimseye anlatmadım. Abdullah bile bilmiyor.',
        'Öteki dünyada bu insanlar zor bir zamanda doğdular. Savaş, yokluk, işgal. Ve o zorluğun içinde birbirlerine tutunarak büyük işler yaptılar.',
        'Bizim dünyamızda ise her şey kolay. Kimse kimseye tutunmak zorunda değil. Herkes kendi telefonunda, kendi derdinde.',
        'Belki biri, ya da bir şey, bir deney yapıyor. Aynı insanları alıp kolay bir dünyaya koyuyor. Ve soruyor: Zorunda olmasalar da birbirlerine tutunurlar mı?',
        'Bu yüzden sınıflar son haftada değişti. Bu yüzden benim yerim silindi. Deneyin bir gözlemciye ihtiyacı vardı. Hikâyede yeri olmayan ama her şeyi gören biri.',
        'Ve bu yüzden bazı günler kendini tekrarlıyor. Deney başarısız olunca, biri zamanı geri sarıyor. Aynı pazartesi. Aynı alarm. Aynı gazete.',
        'Geri saran kim? Bilmiyorum. Ama sanırım bu satırları okuyor.'
      ] },
    { id: 'mehmet2', price: 250, title: 'Mehmet\'in Defteri: Son Sayfa', teaser: 'Sana yazılmış', label: '???', hint: '???',
      text: [
        'Bu sayfayı açtıysan, birçok kez buradaydın. Bulmacaları çözdün, jetonları biriktirdin, geri döndün. Tekrar tekrar.',
        'Ben her seferinde hatırlıyorum. Sen de bir şekilde hatırlıyorsun. Yoksa bu sayfaya kadar gelemezdin.',
        'Bazı zaman çizelgelerinde Vecihi\'yi müdüre sattın. Bazılarında onu korudun. Bazılarında Musa\'yı kapıda bıraktın. Bazılarında onu takımına aldın. Hepsini gördüm. Hepsini bu deftere yazdım.',
        'Sana bir şey söyleyeceğim ve bunu başka hiçbir sayfada bulamayacaksın: Doğru son diye bir şey yok. Sadece seçtiğin son var.',
        'Ama bir şeyi fark ettim. Herkesi bir arada tuttuğun zaman çizelgelerinde, ben de bir takıma giriyorum. Kendi adımla. Ve o zaman çizelgelerinde günler kendini tekrar etmiyor. Zaman ileri akıyor. Eylül geliyor.',
        'Belki deneyin cevabı budur. Belki zaman, insanlar birbirine tutunduğunda ileri akar.',
        'Hikâyenin tamamını okumak istiyorsan, defteri kapatma. Oyunu tekrar oyna. Ama bu sefer biri sana yardım etmeni istediğinde, yardım et.',
        'Görüşürüz. Bir sonraki pazartesi. Saat 07.00.',
        '— M.'
      ] }
  ],

  script: `
# ======================================================================
#                                1. GÜN
# ======================================================================
== start
name
music okul
bg bahce
news "1. Gün" "Yeni sınıfını bul ve yeni sınıf arkadaşlarınla tanış."
"Okulun son haftası. Okulun önü kalabalık. Ama bir şey farklı."
"Kapının yanındaki panoya yeni sınıf listeleri asılmış. Son haftada, kimse nedenini bilmeden. Herkes ismini arıyor."
music gizem
show mehmet notr
"Kalabalığın kenarında biri sana bakıyor. Sessiz, gözlüklü bir çocuk. Elinde eski, kalın bir defter."
"Bakışlarınız bir an kesişiyor. Sanki seni tanıyormuş gibi. Sanki bir şey söyleyecekmiş gibi."
"Sonra arkasını dönüp kalabalığa karışıyor."
hide mehmet
music okul
musa mutlu "{name}! Sonunda! Seni yarım saattir arıyorum!"
me "Musa? Sen bu kadar erken hiç gelmezdin."
musa mutlu "Listeyi görmeden uyuyamadım. Ve tahmin et ne oldu? Yine aynı sınıftayız! 9-B!"
musa notr "Ortaokuldan beri ayrılmadık. LGS'de bile aynı liseye düştük. Son haftada bile aynı sınıf. Bu artık tesadüf değil, kader."
me "Ya da sen benim tercih listemi kopyaladın."
musa saskin "Ben mi? Asla! ...Belki birkaç satırına baktım. Ama sadece ilham almak için."
"İkiniz de gülüyorsunuz. Musa'yla her şey hep böyle kolaydı."
me "Az önce bize bakan çocuk kimdi? Gözlüklü olan."
musa dusunceli "Mehmet mi? Ha... Ortaokulda herkesin konuştuğu çocuktu. Hocaların gözdesi, bütün proje yarışmalarının birincisi."
musa gergin "Ama dün gece listeler değişince bütün kulüplerden adı silinmiş. Hepsinden. Ne olduğunu kimse bilmiyor. Kendisi de söylemiyor."
musa notr "Her neyse. Asıl haberi duydun mu? Sınıfa yeni gelenler var. Son haftada! Kim okulun son haftasında nakil olur?"
musa dusunceli "Bir de isimleri... nasıl desem... tuhaf."
me "Nasıl tuhaf?"
musa dusunceli "Sanki bir yerden tanıdık. Tarih kitabından mı, bir belgeselden mi... Çıkaramıyorum."
?timelines>=2 musa gergin "Bir de garip bir his var. Bu konuşmayı daha önce yapmışız gibi. Saçmalıyorum, değil mi?"
?timelines>=2 me "Belki de."
clear
bg sinif
"9-B. Pencerelerden sabah güneşi giriyor. Bütün yıl başka bir sınıftaydın. Şimdi sıraların yarısında tanımadığın yüzler var."
"Arka sırada biri çantasını sanki içinde bomba varmış gibi dikkatle yere bırakıyor."
vecihi saskin "Dur! Basma! O çantada el yapımı bir karbüratör var!"
me "Bir ne?"
vecihi mutlu "Karbüratör. Motorun kalbi. Havayla yakıtı karıştırıp motora veriyor. Bunu yaz boyunca hurda parçalardan yaptım."
vecihi notr "Ben Vecihi. Bir gün kendi uçağımı yapacağım. Kendi tasarımım, kendi motorum. Belki bu yaz başlarım."
"Gözlerinin altında morluklar var. Konuşurken heyecanlı, ama sesinde garip bir yorgunluk saklı."
vecihi gergin "...Tabii kimse inanmıyor. Söylediğimde gülüyorlar. Alıştım artık."
nuri dusunceli "Gülmeleri normal, Vecihi. Hurdalıktan uçak çıkmaz. Uçak fabrikada yapılır."
nuri notr "Nuri Demirağ. Bir gün bu ülkenin ilk büyük uçak fabrikasını kuracağım. Adımı şimdiden aklına yaz."
vecihi kizgin "Fabrika kurmak için önce uçak yapmayı bilmen lazım, Nuri."
nuri mutlu "Ben de onun için seni işe alacağım. Maaşın iyi olur, söz."
ali notr "İkiniz bağırmayı bırakırsanız birileri de sınıfa girebilir."
"Sınıf bir anda sakinleşiyor. Konuşan çocuğun sesinde bağırmadan susturan bir şey var."
ali mutlu "Ali Çelikten. Hoş geldin. Bunlara aldırma, her sabah böyleler. Kavga ediyor gibi görünüyorlar ama birbirlerini çok severler."
nuri dusunceli "Severmişiz. Kim söylemiş?"
vecihi notr "Ben söylemedim."
ali mutlu "Gördün mü? Aynı anda cevap verdiler."
clear
music agah
"Kapı bir anda açılıyor. Elinde bir yığın kâğıtla nefes nefese bir çocuk içeri dalıyor."
agah saskin "Havacılık kulübü burası mı? Hayır mı? Robotik kulübü? O da mı değil? Satranç? Kim olursa olsun, beni alın!"
agah mutlu "Agah! Yedi kulübe başvurdum, yedisi de reddetti. Sekizinci kulübü bulana kadar her kapıyı çalacağım!"
musa saskin "Burası sınıf, Agah. 9-B."
agah dusunceli "Sınıf... Bir sınıf da bir çeşit kulüp sayılmaz mı? Üyelik formu var mı?"
"Sınıfta ilk kahkahalar. Agah, sanki alkış almış gibi eğilip selam veriyor."
music gizem
musa gergin "{name}... bunlar... sence de tarih kitabındaki birilerine benzemiyor mu? Vecihi, Nuri, Ali..."
me "Sadece isim benzerliği olmalı."
musa dusunceli "Olabilir. Ama hepsi aynı sınıfta? Aynı yıl?"
clear
music off
"Zil çalıyor. Kapıdan bir öğretmen giriyor ve sınıf, kimse söylemeden ayağa kalkıyor."
show ataturk notr
"Uzun boylu, dik duruşlu, gözleri insanın içini okuyormuş gibi bakan biri. Başında kalpağı var."
ataturk notr "Oturun çocuklar. Bu hafta tarih derslerinize ben gireceğim."
ali notr "Hocam, eski hocamıza ne oldu?"
ataturk dusunceli "Bana sadece bu sınıfın son haftasının bana emanet edildiği söylendi. Gerisini ben de bilmiyorum."
"Sınıfta kısa bir uğultu. Kimse sorgulamıyor. Sanki hep böyleymiş gibi."
ataturk notr "Önce bir şey söyleyeyim. Size tarih ezberletmeyeceğim. Tarih, tarih ve isim ezberlemek değildir."
ataturk dusunceli "Tarih, insanların neden öyle davrandığını anlamaktır. Bir karar neden verildi? Başka bir karar verilseydi ne olurdu?"
"Bu soruyu sorarken bir an sana bakıyor. Belki de sana öyle geliyor."
ataturk notr "Tahtaya bir cümle yazacağım. Okul bitene kadar silinmeyecek."
"Tebeşir tahtada gıcırdıyor."
ataturk notr "'Hayatta en hakiki mürşit ilimdir.' Mürşit ne demek, bilen var mı?"
ali notr "Yol gösteren, efendim."
ataturk mutlu "Aferin Ali. Yani hayatta size yolu gösterecek olan şey; korkunuz değil, kalabalık değil, birinin size bağırması değil. Bilgi."
ataturk notr "Kafanız karıştığında bu cümleye bakın. Bir karar vermeden önce bilgiyle düşünün."
vecihi gergin "Hocam... peki bilgi bir şeyin imkânsız olduğunu söylerse?"
ataturk dusunceli "O zaman bilgiyi daha derin arayın, Vecihi. İmkânsız denen şeylerin çoğu, sadece henüz denenmemiş şeylerdir."
"Vecihi'nin yüzünde, sınıfa girdiğinden beri ilk kez gerçek bir gülümseme beliriyor."
clear
music okul
bg bahce
"Öğle arası. Bahçe her zamanki gibi kalabalık. Kantinden kaçan herkes burada."
"Bir bankta Musa, ikinize yer ayırmış, el sallıyor."
"Diğer tarafta, ağacın altındaki taş masada Vecihi, Nuri ve Ali motor çizimleri yaymış, tartışıyor. Vecihi seni görünce yanında yer açıyor."
choice "Kimin yanına oturacaksın?"
  * "Musa'nın yanına." musa+1 flag:musa_masa -> g1_musa
  * "Efsanelerin masasına." vecihi+1 -> g1_efsane

== g1_musa
musa mutlu "Biliyordum! Sana poğaça aldım. Peynirli. Hâlâ peynirli seviyorsun, değil mi?"
me "Dört yıldır aynı poğaçayı yiyorum, Musa."
musa mutlu "İşte bu yüzden en iyi arkadaşınım. Ben bu tür şeyleri unutmam."
musa dusunceli "Yeni gelenlerle de takılırsın tabii, biliyorum. Ama... yerin hep burada. Bunu bil yeter."
"Musa bunu gülerek söylüyor. Ama gözleri bir saniye fazla uzun süre efsanelerin masasında kalıyor."
jump g1_kulup

== g1_efsane
vecihi mutlu "Otur otur! Bak, bu kanat profili. Herkes düz yapıyor, ben hafif kavisli yaptım. Kaldırma kuvveti yüzde on beş artıyor."
nuri dusunceli "Teoride. Pratikte havada parçalanır."
ali notr "Denemeden bilemeyiz, Nuri."
vecihi mutlu "İşte! Ali beni anlıyor."
"Bir süre çizimlerin üzerinde tartışıyorsunuz. Zamanın nasıl geçtiğini anlamıyorsun."
"Göz ucuyla bahçenin diğer tarafına bakıyorsun. Musa tek başına oturuyor, iki poğaçanın birine dokunmamış, telefonuna bakıyor."
jump g1_kulup

== g1_kulup
clear
bg sinif
"Son derse birkaç dakika var. Ali tahtaya bir duyuru asıyor."
ali notr "Havacılık kulübünün yaz dönemi başvuruları bu akşam bitiyor. Kısa bir yazı istiyorlar: Neden havacılık?"
agah mutlu "Ben de yazacağım! Bu sefer sekizinci kez! Sekiz uğurlu sayıdır!"
nuri notr "Kim söyledi?"
agah dusunceli "Ben. Az önce. Artık uğurlu."
ali mutlu "Sen de yaz, {name}. Kim bilir."
poem
?poem:vecihi vecihi mutlu "Motor, perçin, pervane! Benim dilimden konuşuyorsun! Atölyede bir yerin var, bilesin."
?poem:nuri nuri mutlu "Yatırım, sanayi, gelecek. Sonunda büyük düşünen biri. Fabrikamda bir masan olabilir."
?poem:ali ali mutlu "Cesaret, ufuk, saygı. Bir pilot gibi yazmışsın. Bunu unutma."
clear
bg bahce
"Okul çıkışı. Bahçede Vecihi, elinde bir maket uçakla bekliyor."
vecihi gergin "{name}! Bir dakikan var mı? Yardım lazım. Bunu kimseye gösteremem, gülerler."
me "Ne bu?"
vecihi mutlu "İlk prototip. Kanatları sabah gösterdiğim kavisli profille yaptım. Eğer uçarsa... teorim doğru demek."
music yarisma
vecihi gergin "Sen kuyruğundan tut, ben üç deyince bırak. Tamam mı? Bir... iki..."
cutscene bahce_ucusu "Maket uçak havalanıyor. Bir tur, iki tur. Vecihi sevinçle bağırıyor. Sonra rüzgâr dönüyor ve uçak doğruca okul girişinin camına çarpıyor."
vecihi saskin "Hayır hayır hayır hayır..."
clear
music off
bg giris
"Beş dakika sonra ikiniz de okul girişindesiniz. Kapının yanındaki camlardan biri kırık, yerde cam kırıkları. Müdür elinde maketin bir kanadıyla bekliyor."
mudur kizgin "Biri BENİM okul bahçemin üstünde izinsiz uçak uçurmuş. Ve BENİM camımı kırmış."
show vecihi gergin
mudur kizgin "Bu okulda kurallar var. Kuralları çiğneyenin cezası da var."
mudur notr "Vecihi'nin adını daha önce de duydum. Hep bir şeyler patlatıyor, hep bir şeyler kırıyor."
"Vecihi başını eğmiş. Ellerini sıkıyor. Bir şey söylemeye çalışıyor ama sesi çıkmıyor."
mudur kizgin "{name}. Sen oradaydın. Her şeyi gördün. Kimin yaptığını bana söyleyeceksin."
choice key "Müdür sana bakıyor. Vecihi de."
  * "Kazaydı. Ben de ona yardım ediyordum. Cezayı birlikte alırız." birlik vecihi+2 flag:vecihi_korudu -> g1_koru
  * "Vecihi yaptı, efendim. Ben sadece izliyordum." bencil vecihi-2 flag:vecihi_ihbar -> g1_ihbar

== g1_koru
music okul
"Vecihi şaşkınlıkla sana dönüyor."
mudur dusunceli "Demek ikiniz. Peki."
mudur uzgun "İkinize de bir hafta okul sonrası ceza. Ve camı siz tamir ettireceksiniz. Harçlıklarınızdan."
clear
bg bahce
"Dışarı çıktığınızda güneş batmak üzere."
vecihi notr "Bunu yapmak zorunda değildin. Tamamen benim suçumdu."
me "Uçak uçtu ama, değil mi? İki tur attı."
vecihi mutlu "İki tur attı! Teorim doğru! Kavisli profil işe yarıyor!"
vecihi notr "Kimse bana yardım etmezdi. Herkes sadece gülerdi. Sen... sen farklısın."
vecihi mutlu "Sağ ol, ortak."
"Ortak. Bu kelimeyi ilk kez duyuyorsun. Ama hoşuna gidiyor."
call uyari
jump g2

== g1_ihbar
music huzun
mudur mutlu "Dürüstlüğün için teşekkürler, {name}. Bu okulda dürüst öğrencilere ihtiyacımız var."
mudur kizgin "Vecihi. Bir hafta okul sonrası ceza. Ve velin yarın burada olacak."
vecihi uzgun "Ama efendim, uçak uçtu... Teorim..."
mudur kizgin "Teorini cezanda düşünürsün."
clear
bg koridor
"Koridorda Vecihi yanından geçiyor. Durmuyor. Sana bakmıyor."
vecihi uzgun "Hep aynı hikâye. Bir şey yaparsın, biri seni satar. Alıştım."
"Arkasından müdürün kapısı yeniden açılıyor."
mudur mutlu "{name}, bir saniye. Senin gibi öğrencilerin adını aklımda tutarım. İleride işimize yarayacaksın."
"Müdür gülümsüyor. Bu gülümsemenin ileride çok işine yarayacağını hissediyorsun. Ama göğsünde küçük, rahatsız edici bir ağırlık var."
call uyari
jump g2

# ======================================================================
#                              UYARILAR
# ======================================================================
== uyari
?bencil>=2&!flag:uyari1 jump uyari_ataturk
?bencil>=3&!flag:uyari2 jump uyari_mehmet
return

== uyari_ataturk
set uyari1
music huzun
clear
bg koridor_los
"Ders çıkışı. Koridor boşalmış. Arkandan sakin bir ses adını söylüyor."
show ataturk notr
ataturk notr "{name}. Biraz yürüyelim mi?"
"Birlikte pencerenin önüne kadar yürüyorsunuz. Bir süre ikiniz de dışarı bakıyorsunuz."
ataturk dusunceli "Bu sınıfa ilk girdiğim gün herkese baktım. Kim ne olacak, kim nereye gidecek diye."
ataturk notr "Sende bir şey gördüm. İnsanları bir araya getirebilecek bir şey. Bu herkeste olmaz."
ataturk dusunceli "Ama son günlerde verdiğin bazı kararları izledim. Kızgın değilim. Endişeliyim."
ataturk notr "Bir insan ilk kez başkasının sırtına basarak yükseldiğinde, ikincisi daha kolay gelir. Üçüncüsünde artık fark etmezsin bile."
me "Hocam, ben sadece..."
ataturk notr "Biliyorum. Herkes 'sadece' der. Ben de gençtim, çocuğum. Kestirme yolların ne kadar cazip göründüğünü bilirim."
ataturk dusunceli "Hep söylerim: Yurtta sulh, cihanda sulh. İnsanlar bunu büyük sözler sanır. Ama barış önce insanın kendi sınıfında, kendi arkadaşlarıyla başlar."
ataturk mutlu "Sana güveniyorum. Hâlâ. Bu yüzden konuşuyorum. Güvenmediğim birine hiçbir şey söylemezdim."
ataturk notr "Yolun daha başındasın. Henüz istediğin yöne dönebilirsin. Bunu unutma."
"Omzuna hafifçe dokunup gidiyor. Koridorda adımlarının sesi uzun süre yankılanıyor."
hide ataturk
return

== uyari_mehmet
set uyari2
music gizem
"Telefonun titriyor. Kayıtlı olmayan bir numara."
phone mehmet "Bunu daha önce gördüm. Bu yol nereye çıkıyor, biliyorum. Burada bitmiyor."
phone mehmet "Atatürk seni uyardı, değil mi? Her seferinde uyarır. Her seferinde aynı pencerenin önünde."
"Profil fotoğrafında sadece eski, kalın bir defter var. Okulun önünde gördüğün defter."
"'Kimsin?' diye yazıyorsun. Cevap gelmiyor. Sadece 'görüldü'."
return

# ======================================================================
#                                2. GÜN
# ======================================================================
== g2
music off
clear
bg giris
news "2. Gün" "Kulüpler yaz dönemi üye listelerini açıklıyor."
?aware>=1&!flag:geri1 phone mehmet "Hey. Geri döndün. Bu sefer farklı mı olacak?"
?aware>=1 set geri1
"Alarm çalmadan uyandın. Saat altı buçuk. Bir daha uyuyamadın."
"Okula geldiğinde giriş kapısını hademe açıyor. Esneyerek. Senden başka kimse yok."
bg sinif_sabah
"Koridorlar boş. 9-B bomboş. Sabah ışığı sıraların üstüne yatmış."
me "Erken gelmek böyle bir şeymiş demek. Bu kadar sessiz olduğunu bilmiyordum."
"Kendi sırana oturuyorsun. Tahtada hâlâ dünkü cümle duruyor: 'Hayatta en hakiki mürşit ilimdir.'"
me "Okulun son haftası ve sınıflar değişti. Hem de kimse nedenini bilmeden. Kimse de sormuyor. Bu normal mi?"
me "Bir de yeni gelenler. Vecihi, Nuri, Ali. Musa haklı. Bu isimleri bir yerden biliyorum."
me "Tarih kitabında mı gördüm? Bir belgeselde mi? Ya da... daha önce bu sınıfta mı?"
"Kendi sorunla kendin gülüyorsun. Ama gülüşün boş sınıfta biraz fazla yankılanıyor."
music huzun
?flag:vecihi_korudu me "Dün müdürün karşısında ağzımdan çıkan şeye ben bile şaşırdım. 'Cezayı birlikte alırız.' Harçlığım gitti."
?flag:vecihi_korudu me "Ama Vecihi'nin yüzü... Ona ilk kez biri yardım etmiş gibi bakıyordu."
?flag:vecihi_korudu me "'Ortak' dedi bana. Bir günde. Bazı insanlar bunu söylemek için yıllar bekler."
?flag:vecihi_ihbar me "Dün doğruyu söyledim. Uçağı Vecihi uçurdu. Camı Vecihi kırdı. Ben yalan söylemedim."
?flag:vecihi_ihbar me "O zaman neden bütün gece aklımdan çıkmadı?"
?flag:vecihi_ihbar "Müdürün gülümsemesi gözünün önüne geliyor. 'İleride işimize yarayacaksın.' Göğsündeki ağırlık hâlâ orada. Biraz daha küçülmüş. Bu da ayrıca rahatsız edici."
?flag:musa_masa me "Musa yine poğaça aldı. Dört yıldır. Peynirli. Hiç sormadan."
?flag:musa_masa me "Bazen o olmasa bu okulda ne yapardım bilmiyorum. Bunu ona hiç söylemedim. Söylesem kafası büyür."
?!flag:musa_masa me "Musa dün bahçede, bankta tek başına oturdu. İki poğaça almıştı. Biri benimdi."
?!flag:musa_masa me "Bir şey demedi. Musa hiçbir zaman bir şey demez. Bu daha kötü."
me "Neyse. Kafamı boşaltmam lazım. Biraz yürüyeyim."
music gizem
"Sıraların arasında dolaşıyorsun. Arka sırada, Nuri'nin sırasında bir rulo kâğıt unutulmuş. Lastikle bağlanmış."
"Lastik kopmuş. Kâğıtlar sıranın üstüne yarı açılmış."
me "Bakmamam lazım. ...Sadece bir köşesine."
"Bir fabrika planı. Ama okul ödevi gibi değil. Gerçek bir mimarın masasından çıkmış gibi."
"Hangarlar. Montaj hatları. Bir pist. Rüzgâr yönü küçük oklarla işaretlenmiş. Her çizginin yanında silgi izleri, düzeltmeler, tarihler."
"Köşede küçük, düzgün harflerle bir not: 'Önce eğitim uçağı. Sonra yolcu uçağı. Sonra her şey.'"
"Bir başka sayfada bir uçağın yan görünüşü. Altında birkaç kez silinip yeniden yazılmış bir isim. Okuyamıyorsun."
me "Bunu... bizim yaşımızda biri mi çizmiş?"
show nuri notr
nuri notr "Genelde insanlar başkasının sırasını karıştırmadan önce izin ister."
me "Nuri! Ben... lastik kopmuştu. Kâğıtlar açılmıştı. Kapatacaktım."
nuri dusunceli "Kapatmadan önce üç dakika baktın. Kapıda bekliyordum."
me "...Üç dakika mı?"
nuri mutlu "İki buçuk. Abarttım. Ama dikkatli baktın. Çoğu insan ilk sayfada sıkılır."
"Nuri kâğıtları topluyor. Özenle, köşeleri tek tek hizalayarak. Sanki kâğıtlar değil de cam taşıyormuş gibi."
nuri notr "Peki. Ne gördün? Dürüst ol. Nezaketen söylenen yorumlardan nefret ederim."
set nuri_plan
choice "Nuri cevap bekliyor."
  * "Bu bir okul projesi değil. Gerçek bir fabrika." nuri+1 -> g2_nuri_a
  * "Pist kısa. Bir de rüzgâr oku ters duruyor." nuri+1 flag:nuri_pist -> g2_nuri_b

== g2_nuri_a
nuri mutlu "Gerçek olacak. Henüz değil. Ama olacak."
nuri notr "Bunu söylediğimde insanlar genelde güler. Sen gülmedin. Not ettim."
jump g2_nuri_son

== g2_nuri_b
nuri saskin "..."
"Nuri kâğıdı yeniden açıyor. Uzun uzun bakıyor."
nuri dusunceli "Rüzgâr oku. ...Haklısın. Üç yıldır kimse fark etmedi. Ben bile."
nuri mutlu "Vecihi görse bir hafta dalga geçerdi. Ona söylemiyorsun. Anlaştık mı?"
me "Anlaştık."
jump g2_nuri_son

== g2_nuri_son
music okul
"Nuri sıranın üstüne oturuyor. İlk kez onu bağırmadan, iddialaşmadan konuşurken görüyorsun."
nuri notr "Dokuz yaşındaydım. Babamla şehre inmiştik. Gökyüzünden bir uçak geçti. Bütün çarşı başını kaldırıp baktı."
nuri dusunceli "Babam dedi ki: 'Bunları yapanlar başka memleketlerde.' Hava durumu söyler gibi. Değiştirilemez bir şeymiş gibi."
nuri notr "O gün karar verdim. Başka memleketlerde değil. Burada."
me "Vecihi de uçak yapmak istiyor. Neden ikiniz birlikte çalışmıyorsunuz?"
nuri mutlu "Vecihi bir uçak yapmak istiyor. Ben bin tane."
nuri dusunceli "O bir usta. Her uçağı ilk uçağıymış gibi yapar, elleriyle, gece yarısına kadar. Ben ise bir düzen kurmak istiyorum. Vecihi yorulsa bile uçakların yapılmaya devam ettiği bir düzen."
nuri notr "İkisi de lazım. Ama bunu ona söylersen inkâr ederim."
me "Söylemem."
nuri dusunceli "Bir de şu var. İnsanlar büyük konuşanı sevmez. 'Fabrika' dediğimde gülüyorlar. Arkamdan 'kendini bir şey sanıyor' diyorlar."
nuri notr "Gülsünler. Gülenlerin hiçbiri bir şey inşa etmedi."
?flag:vecihi_ihbar nuri dusunceli "Dün Vecihi'yi müdüre söyleyen sendin, değil mi? Bütün okul konuşuyor."
?flag:vecihi_ihbar nuri notr "Seni yargılamıyorum. Kural kuraldır. Ama Vecihi kırıldığında bunu göstermez. Sadece daha çok çalışır. Ve daha yalnız kalır."
?flag:vecihi_korudu nuri mutlu "Dün Vecihi'yle cezayı paylaşmışsın. Bütün akşam onu anlattı. Telefonda. Bana. Beni sevmediğini iddia eden Vecihi."
"Koridordan ayak sesleri gelmeye başlıyor. Okul uyanıyor."
nuri notr "Planları gördüğünü kimseye söyleme. Henüz hazır değiller."
nuri mutlu "Ama hazır olduklarında, ilk görenlerden biri sen olursun. Belki."
hide nuri
clear
bg koridor
"İlk teneffüs. Koridor bir anda doluyor."
"Koridordaki panoda kulüp listeleri. Havacılık, robotik, bilim, model uçak..."
"Her listenin en üstünde aynı isimler: Vecihi, Nuri, Ali. Okula geleli iki gün olmuş, ama şimdiden her kulübün yıldızı olmuşlar."
music huzun
show mehmet notr
"Panonun önünde Mehmet duruyor. Parmağını listelerin üzerinde gezdiriyor. Tek tek. Yavaşça."
"Hiçbirinde adı yok."
"Bir an duruyor. Omuzları hafifçe çöküyor. Sonra defterine bir şey yazıyor ve tek kelime etmeden gidiyor."
hide mehmet
music agah
show agah uzgun
agah uzgun "Sekizinci kulüp de reddetti. Ama sorun değil. Dokuzuncu kulübü kendim kuracağım."
me "Ne kulübü?"
agah mutlu "Bilmiyorum. Reddedilenler Kulübü. Üyelik şartı: En az bir kulüpten reddedilmiş olmak. Şimdiden yüz kişiyiz bence."
agah dusunceli "Mehmet'i de alırım. Az önce yüzünü gördün mü? O da reddedilmiş. Hem de hepsinden."
hide agah
music off
clear
bg bahce
"Öğle arası. Bahçede bir kalabalık toplanmış. Kahkahalar duyuluyor."
"Yaklaşınca ortada Ali'yi görüyorsun. Etrafında üç dört kişi."
show ali gergin
"Birisi bağırıyor: Herkesin saygı duyduğu Ali! Öğretmenlerin sevgilisi! Bir kere de yere in, bizim gibi ol bakalım!"
"Bir diğeri Ali'nin kulüp başvuru formunu elinden kapıyor ve havaya kaldırıyor."
"Üçüncüsü: Bakalım saygı duyulan Ali formunu geri almak için zıplayacak mı?"
"Gülüşmeler. Ali bir şey demiyor. Kızmıyor, bağırmıyor. Sadece bekliyor. Sakin. Ama elleri hafifçe titriyor."
"Kalabalıktaki birkaç kişi sana bakıyor. Sen ne yaparsan, onlar da onu yapacak gibi."
choice key "Herkes sana bakıyor. Ne yapacaksın?"
  * "Ali'nin yanına geç. 'Yeter artık. Formu geri verin.'" birlik ali+2 flag:ali_destek -> g2_ali_iyi
  * "Sen de gül ve uzaklaş. Seni ilgilendirmez." bencil ali-2 flag:ali_guldu -> g2_ali_kotu

== g2_ali_iyi
music okul
"Kalabalığın içinden geçip Ali'nin yanına duruyorsun."
me "Yeter artık. Formu geri verin."
"Bir an sessizlik. Sonra formu tutan çocuk omuz silkip kâğıdı yere atıyor ve gidiyor. Diğerleri de arkasından."
"Ali yere eğilip formu alıyor. Tozunu silkiyor."
ali mutlu "Teşekkür ederim. Gerek yoktu, ama... teşekkür ederim."
me "Neden bir şey demedin?"
ali dusunceli "Çünkü bağırsaydım, onların istediğini yapmış olurdum. Bazı insanlar seni kızdırmak için uğraşır. En büyük cevap, kızmamaktır."
ali notr "Ama yalnız durmak zor. Bunu da itiraf edeyim."
ali mutlu "Bir tavsiye: Kalabalığın tarafında durmak kolaydır. Değerli olan, doğru tarafta durmaktır. Bugün sen doğru taraftaydın."
"Etraftaki birkaç öğrenci size farklı bakıyor. Saygıyla."
call uyari
jump g2_atolye

== g2_ali_kotu
music huzun
"Kalabalıkla birlikte gülüyorsun. Sonra arkanı dönüp uzaklaşıyorsun."
"Arkandan bir kâğıt yırtılma sesi geliyor. Ardından daha fazla kahkaha."
clear
"Birkaç dakika sonra koridorda Ali'yle karşılaşıyorsun. Elinde yırtık formunun parçaları var."
show ali notr
ali notr "Anlıyorum."
"Tek kelime. Ama içinde koca bir hayal kırıklığı var."
ali dusunceli "Seni suçlamıyorum. Kalabalığın tarafında durmak kolaydır. Herkes bir gün yapar."
ali notr "Ama ben insanları zor anlarda nerede durduklarına göre hatırlarım."
"Ali gidiyor. Koridordaki birkaç öğrenci bu konuşmayı duymuş. Sana eskisinden biraz farklı bakıyorlar."
call uyari
jump g2_atolye

== g2_atolye
music okul
clear
bg sinif
"Son ders bitiyor. Çantalar toplanıyor."
musa notr "{name}! Okuldan sonra atölyeye mi gidiyorsun? Ben de gelebilir miyim?"
musa mutlu "Ortaokulda hep birlikte bir şeyler yapardık, hatırlıyor musun? O rezil roket mesela?"
me "Bahçedeki çöp kutusunu yakan roket mi?"
musa mutlu "İşte o! Efsaneydi!"
show vecihi notr
vecihi notr "Atölye mi? Bugün motoru deneyecektim. Gel istersen, {name}. Ama... kalabalık olmasın. Yeni motor tehlikeli, çok kişi olursa dikkatim dağılır."
musa gergin "...Ben de geliyordum aslında. Ama sorun değilse."
"Musa gülümsüyor. Ama elleri çantasının askısını sıkıyor."
choice key "Musa bekliyor. Vecihi de."
  * "Musa da gelsin. Ne kadar kalabalık o kadar iyi." birlik musa+2 flag:musa_davet -> g2_musa_iyi
  * "Musa, başka zaman olur mu? Bugün olmaz." bencil musa-2 flag:musa_ret -> g2_musa_kotu

== g2_musa_iyi
music okul
musa mutlu "Gerçekten mi? Tamam! Söz, hiçbir şeye dokunmayacağım!"
vecihi notr "...Peki. Ama çöp kutusu yakmak yok."
clear
bg atolye
"Okulun atölyesi: sıraları duvara itilmiş eski bir fizik sınıfı. Yağ, metal ve eski kahve kokusu. Masalarda yarım kalmış projeler."
"Köşede bir çocuk yere uzanmış, bir pervanenin altında bir şeyle uğraşıyor."
selim mutlu "Selim! Atölyenin demirbaşıyım. Burada yaşıyorum sayılır."
selim notr "Kurallar basit: Bir şey kırarsanız ben tamir ederim. Ben bir şey kırarsam kimseye söylemezsiniz."
musa mutlu "Adil."
music gizem
selim dusunceli "Siz de Mehmet'in eski arkadaşları mısınız? Bütün yıl her akşam buradaydı. Pazartesiden beri hiç uğramadı."
me "Neden?"
selim dusunceli "Bilmiyorum. Pazar akşamı geldi, bütün aletlerini topladı ve gitti. Listeler değişmeden birkaç saat önce. Tek kelime etmedi. Ama tezgâhını hâlâ kimseye vermedim."
"Selim'in elleri bir an duruyor. Sonra pervaneye geri dönüyor."
clear
music okul
"Bir saat boyunca Vecihi'nin motoru üzerinde çalışıyorsunuz. Musa her şeye dokunuyor. Selim her şeyi geri yerine koyuyor."
music yarisma
vecihi mutlu "Hazır mısınız? Üç... iki... bir..."
"Motor öksürüyor. Titriyor. Ve sonra... çalışıyor. Atölye homurtuyla doluyor."
musa mutlu "ÇALIŞTI!"
selim mutlu "Kimse bir şey kırmadı! Bu atölye tarihinde bir ilk!"
music okul
vecihi notr "Ben hep tek başıma çalışırdım. Kimse benimle bir şey yapmak istemezdi."
vecihi mutlu "Ama dört kişi... dört kişi daha iyiymiş."
musa mutlu "Atölye takımı! Bunun bir adı olmalı."
selim dusunceli "Yağlı Eller Kulübü?"
musa saskin "Agah duyarsa üye olmak isteyecek."
"Herkes gülüyor. O akşam atölyeden çıkarken Musa sana dönüyor."
musa mutlu "Teşekkürler. Davet ettiğin için. Bunun benim için ne demek olduğunu bilemezsin."
call uyari
jump g3

== g2_musa_kotu
music huzun
musa uzgun "Tabii. Başka zaman."
musa notr "Sorun değil. Gerçekten. Zaten bugün ödevim vardı."
"Musa gülümsüyor, ama gözleri gülmüyor. Çantasını alıp yalnız çıkıyor. Kapıda bir an durup arkasına bakıyor, sonra gidiyor."
clear
bg atolye
"Atölye, yani eski fizik sınıfı. Yağ, metal ve eski kahve kokusu."
selim notr "Selim. Atölyenin demirbaşıyım. Musa gelmedi mi? Hep birlikte gezersiniz sanıyordum."
me "Bugün işi varmış."
selim dusunceli "Hm. Yarım saat önce bahçede tek başına oturuyordu. Ama tamam."
selim notr "Eskiden Mehmet de buraya gelirdi. Bir gün aletlerini toplayıp gitti. İnsanlar bazen böyle sessizce gider."
"Vecihi'nin motoru o akşam çalışıyor. Ama atölye garip bir şekilde boş geliyor."
call uyari
jump g3

# ======================================================================
#                                3. GÜN
# ======================================================================
== g3
music yarisma
clear
bg koridor
news "3. Gün" "Bölge ön elemesi bugün. Okulun takımları sırayla jüriye çıkacak."
bg yarisma
"Konferans salonu bir hangara çevrilmiş. Her takımın masasında bir uçak modeli. Hava gerginlik kokuyor."
"Salonun en ucundaki masada tek bir kişi var. Agah. Masasının üstünde elle yazılmış bir tabela: 'Reddedilenler Takımı'."
show agah gergin
agah gergin "Sonunda bir takımım var! Tek üyesi benim, ama sayılır!"
agah saskin "Ama bir sorun var. Küçük bir sorun. Pek de küçük değil aslında."
"Modelinin kuyruğu yerde, iki parça halinde."
agah uzgun "Taşırken düşürdüm. Yarışmaya on dakika var. Tamir edemezsem diskalifiye olacağım. Sekiz kulüp reddetti, şimdi de kendi kurduğum takımdan atılacağım."
show selim dusunceli
selim dusunceli "Çantamda yapıştırıcı ve kelepçe var. Ama tek başıma yetişemem. Bir kişi daha lazım."
"Sen düşünürken arkandan bir ses fısıldıyor: Bırak. Agah elenirse bir rakip azalır. Bu yarışmada her puan önemli."
choice key "On dakika var. Agah da bir rakip."
  * "Yardım et. Rakip de olsa." birlik agah+2 flag:agah_tamir -> g3_agah_iyi
  * "Bize ne? Bir rakip eksilir." bencil agah-2 flag:agah_bozuk -> g3_agah_kotu

== g3_agah_iyi
"Selim yapıştırıcıyı uzatıyor, sen kuyruğu tutuyorsun. Agah her saniye 'bitti mi' diye soruyor."
selim notr "Agah. Bir daha sorarsan seni de yapıştırırım."
agah dusunceli "Anlaşıldı. Susuyorum. ...Bitti mi?"
"Son saniyede kuyruk yerine oturuyor. Kelepçe tık diye kapanıyor."
agah mutlu "HAYATIMI KURTARDIN! Yani modelimin hayatını! Yani ikisi aynı şey!"
agah mutlu "Reddedilenler Takımı'nın ilk onur üyesi sensin. Kartını sonra basarım."
selim mutlu "Bence bu yarışmanın en güzel anı buydu. Jüri görmedi ama."
call uyari
jump g3_juri

== g3_agah_kotu
"Arkanı dönüp kendi masana yürüyorsun. Selim bir an sana bakıyor, sonra tek başına tamire girişiyor."
"Yetişmiyor. Biraz sonra hoparlörden duyuru geliyor: Reddedilenler Takımı yarışmadan çekildi."
show agah uzgun
agah uzgun "Sorun değil. Alışkınım. Dokuz oldu."
agah notr "Gülmek için bir şey bulurum. Hep bulurum."
"Agah'ın sesi ilk kez gülmüyor."
"Ama artık bir rakip eksik. Garip bir şekilde, bu hoşuna gidiyor."
call uyari
jump g3_juri

== g3_juri
music yarisma
clear
"Sıra sizin takıma geldi. Vecihi'nin tasarımı masada: hafif, zarif, herkesinkinden farklı."
"Kanatlarda o kavisli profil var. Müdürün camını kıran maketin büyümüş, mükemmelleşmiş hali."
show vecihi gergin
vecihi gergin "Ben anlatamam. Jüriye bakınca dilim tutuluyor. Her seferinde. Kelimeler kayboluyor."
vecihi gergin "Sen anlatır mısın? Lütfen. Sen insanlarla konuşmayı biliyorsun."
"Jürinin önüne geçiyorsun. Kavisli kanadı, kaldırma kuvvetini, motorun hafifliğini anlatıyorsun."
"Jüri üyeleri birbirine bakıyor. Not alıyorlar. Biri başını sallıyor."
"Jüri başkanı gözlüğünü çıkarıyor."
"Jüri başkanı: Çok etkileyici. Bu yıl gördüğümüz en özgün tasarım. Peki, bu tasarım kime ait?"
"Salonda sessizlik. Vecihi başını eğmiş. Ağzını açıyor ama ses çıkmıyor."
"Bu ödül kimin adına yazılırsa, bütün okul onu konuşacak. Bunu biliyorsun."
choice key "Jüri cevap bekliyor."
  * "Vecihi'nin. Ben sadece anlattım." birlik vecihi+2 flag:tasarim_vecihi -> g3_tasarim_iyi
  * "Benim." bencil vecihi-3 flag:tasarim_calindi -> g3_tasarim_kotu

== g3_tasarim_iyi
music okul
"Jüri Vecihi'ye dönüyor. Vecihi başını kaldırıyor. Yavaşça. Sanki inanamıyormuş gibi."
vecihi saskin "Ben... evet. Benim. Kavisli profil benim fikrim."
"Jüri başkanı: O halde soruları senden dinleyelim, genç adam."
"Ve Vecihi konuşmaya başlıyor. Önce kekeleyerek. Sonra daha hızlı. Sonra gözleri parlayarak."
"Salondan ilk alkış geliyor. Sonra bir tane daha. Sonra herkes."
show ataturk mutlu
"Salonun en arkasında Atatürk ayakta alkışlıyor. Sonra sınıfına döner gibi yanınızdaki öğrencilere dönüyor."
ataturk kararli "Bakın gençler. Bugün burada ne gördünüz? Kimsenin ciddiye almadığı bir çocuğun, sesini bulduğunu gördünüz."
ataturk mutlu "Hep söylerim: Cesaretimizi takviye ve idame eden sizsiniz. Yani bizi ayakta tutan, umudumuzu diri tutan sizlersiniz."
ataturk dusunceli "Bugün Vecihi bunu gösterdi. Ama bir de onu sahneye çıkaran arkadaşı."
"Göz göze geliyorsunuz. Hafifçe başını eğip selam veriyor."
call uyari
jump g3_aksam

== g3_tasarim_kotu
music huzun
me "Benim."
"Jüri seni tebrik ediyor. Not defterlerine adını yazıyorlar. İlk ödül senin."
vecihi uzgun "..."
"Vecihi bir şey söylemeye çalışıyor. Ağzını açıyor. Kapıyor. Tekrar açıyor."
vecihi gergin "Ama... o kanat... ben..."
"Jüri başkanı: Bir şey mi söyleyecektin, evlat?"
"Herkes Vecihi'ye bakıyor. Hep yorgun görünen, hep bir şeyler kıran, müdürün kara listesindeki o çocuğa."
vecihi uzgun "Hayır. Bir şey yok."
"Kimse ona inanmazdı zaten. Bunu ikiniz de biliyorsunuz."
show ataturk kizgin
"Salonun en arkasında Atatürk duruyor. Herkes alkışlıyor. O alkışlamıyor."
"Sadece sana bakıyor. Uzun uzun."
hide ataturk
call uyari
jump g3_aksam

== g3_aksam
music gizem
clear
bg koridor_los
"Okul çıkışı. Herkes eve dağılıyor."
show mehmet notr
"Mehmet yine tek başına, hızlı adımlarla okuldan çıkıyor. Elinde bir dosya var. Etrafına bakıyor, sanki takip edilmekten korkuyormuş gibi."
hide mehmet
"Sabah okulun önündeki bakışı aklına geliyor. Sanki seni tanıyormuş gibi bakışı."
choice "Onu takip edecek misin?"
  * "Takip et." mehmet+1 flag:mehmet_takip -> g3_mehmet
  * "Boş ver. Eve git." -> g3_gece

== g3_mehmet
bg giris
"Mehmet giriş kapısından çıkıyor. On saniye bekleyip arkasından çıkıyorsun."
bg sokak
"Mehmet okuldan çıkıp ana caddeye doğru yürüyor. Mesafeni koruyorsun."
"Yol uzun sürüyor. Hava kararıyor. Sonra yanağına soğuk bir şey değiyor."
"Kar. Haziranın yirmi üçünde, kar yağıyor. Yoldan geçenlerin hiçbiri başını kaldırıp bakmıyor bile."
"Mehmet komşu okulun, Kilim Sosyal Bilimler Lisesi'nin önünde duruyor. Lambanın altındaki bankta biri onu bekliyor. Bir çam ağacının arkasına saklanıp izliyorsun."
"Bekleyen çocuğun üstünde o okulun forması var. Takım kaptanı. Bugün ön elemede yüksek puan alan takımın kaptanı."
"Mehmet dosyayı masaya bırakıyor. Kaptan dosyayı açıp göz gezdiriyor, başını sallıyor ve masanın altından bir zarf uzatıyor."
"Dosyanın kapağı bir an açık kalıyor. İçinde bir uçak çizimi. Bugün jürinin çok beğendiği o rakip uçak."
"Demek bütün o projeleri... Mehmet yapıyormuş."
"Kaptan okula doğru koşturuyor. Mehmet zarfı cebine koyuyor, banktaki karı elinin tersiyle silip oturuyor."
show mehmet notr
mehmet notr "Ağacın arkasında saklanmana gerek yok. Beni takip ettiğini okuldan beri biliyorum."
mehmet dusunceli "Bir de kar. Sen de görüyorsun, değil mi? Herkes görmüyor."
me "Sen... bütün takımların projelerini sen mi yapıyorsun?"
mehmet dusunceli "Bazılarını. Çoğunu. Pazartesiden beri hiçbir kulüp beni tanımıyor, {name}. Ama yeteneğim bir yere gitmedi. Bir şekilde yaşamam lazım."
mehmet notr "Onlar benim adımı saklıyor. Ben onların projesini yapıyorum. Adil bir anlaşma. Ya da öyle olduğunu söylüyorum kendime."
me "Neden hiçbir kulüp seni almadı? Eskiden herkesin en iyisiydin."
mehmet dusunceli "Güzel soru. Ben de çok sordum."
mehmet notr "Onlar geldiğinde. Vecihi, Nuri, Ali... Geldikleri gün, sanki benim için ayrılmış yer birden yok oldu. Sanki hikâye beni yazmayı unuttu."
me "Hikâye mi? Ne hikâyesi?"
mehmet mutlu "Dil sürçmesi. Unut."
me "Sabah okulun önünde bana öyle bakıyordun. Beni tanıyor musun?"
mehmet dusunceli "Herkes herkesi bir yerden tanır. Aynı okul, aynı koridorlar."
me "Bu cevap değil."
mehmet notr "Biliyorum."
"Bir süre sessizlik. Mehmet elindeki eski defteri göğsüne bastırıyor."
mehmet dusunceli "Sana bir şey söyleyeyim. Ama sadece bir kez söyleyeceğim, ondan sonra hiç söylemedim say."
mehmet notr "Bu hafta vereceğin kararlar sandığından çok daha önemli. Her biri. Küçük görünenler bile."
mehmet dusunceli "Bazı insanlar bu sınıfa ait değil. Bazıları ait olduğu halde silindi. Ve bazıları... aynı günü birden fazla kez yaşıyor."
me "Ne demek istiyorsun? Defterde ne var?"
mehmet mutlu "Çok soru soruyorsun. Bu iyi bir şey. Çoğu insan hiç sormaz."
mehmet notr "Ama bugünlük bu kadar. Henüz değil, {name}."
"Mehmet köşeyi dönüyor. Arkasından koşuyorsun."
hide mehmet
"Köşeyi döndüğünde sokak bomboş. Ne Mehmet var, ne ayak sesi. Sadece kar. Ve karın üstünde tek bir ayak izi bile yok."
"Telefonun titriyor."
phone mehmet "Kimseye söyleme. Ne gördüğünü de, ne duyduğunu da. Yarın görüşürüz."
jump g3_gece

== g3_gece
music okul
clear
bg sinif
"O gece. Saat on biri geçiyor. Telefonun art arda titremeye başlıyor."
chat "Atölye Ekibi" "Abdullah, Musa, Selim, Sen ve 1 kişi daha"
> sys "23:14"
> selim "uyuyan var mı"
> musa "uyuyabildiğimi mi sanıyorsun"
> musa "bugün kafam hala o salonda"
> selim "aynen ya ön eleme ayrı bi stres"
> selim "ellerim hala yapıştırıcı kokuyo"
> ?flag:tasarim_vecihi musa "vecihi jüriye konuşurken yüzünü gördünüz mü"
> ?flag:tasarim_vecihi selim "adam ilk defa gülümsedi bence"
> ?flag:tasarim_vecihi selim "atatürk hoca ayakta alkışladı ya 😭"
> ?flag:tasarim_calindi musa "{name} ödül için tebrikler bu arada 🏆"
> ?flag:tasarim_calindi me "sağ ol"
> ?flag:tasarim_calindi selim "vecihi bi garipti ama sonra"
> ?flag:tasarim_calindi selim "tek kelime etmeden çıktı salondan"
> ?flag:tasarim_calindi selim "neyse"
> ?flag:agah_tamir selim "agahın modeli de son saniye yetişti efsaneydi"
> ?flag:agah_tamir musa "jüriye selam verirken eğildi ya model neredeyse yine düşüyodu"
> ?flag:agah_tamir selim "reddedilenler takımı onur üyesi kartım geldi bu arada"
> ?flag:agah_tamir selim "el yazısıyla yazmış 'kart' diye"
> ?flag:agah_bozuk selim "agah yarışamadı biliyonuz mu"
> ?flag:agah_bozuk musa "ya yazık oldu"
> ?flag:agah_bozuk selim "tek başıma yetiştiremedim kuyruğu"
> ?flag:agah_bozuk selim "bi kişi daha olsa olurdu aslında"
> musa "asıl olay nuri"
> musa "gördünüz mü bugün salona nasıl girdi"
> selim "takım elbiseyle mi gelmişti o ya"
> musa "KRAVATLA"
> musa "ön elemeye kravatla gelen insan"
> selim "jsjsjsjs"
> musa "babası salonun yarısını kiralamış diyolar"
> selim "yok artık"
> musa "valla bi tanesi söyledi"
> musa "fabrika kuracakmış ya"
> musa "kuracağı fabrika babasının cüzdanı"
> selim "ajsjsjsjsjs"
> selim "bugün kantinde herkese ısmarladı ama"
> musa "işte o yüzden ısmarlıyo"
> musa "sevilmek için para veriyo"
> selim "dur ya o kadar da değil"
> musa "kanka o çocuk ortaokulda da böyleymiş"
> musa "herkes arkasından konuşuyomuş zaten"
> me "kim söyledi bunları"
> musa "duydum işte"
> musa "herkes biliyo"
> selim "bi de planlarını kopyalamış diye bi şey dolaşıyo"
> musa "AYNEN onu ben de duydum"
> musa "başka okulun projesiymiş"
> typing "Abdullah"
> abdullah "Arkadaşlar."
> abdullah "Biraz durabilir miyiz?"
> selim "abdullah uyanıkmış 😳"
> abdullah "Nuri burada değil. Kendini savunamayacağı bir yerde onun hakkında konuşuyoruz."
> abdullah "Hem de duyduğumuz şeylerle. Hiçbirimiz görmedik."
> musa "ya şaka yapıyoruz"
> abdullah "Biliyorum. Ama şakalar da bir yere gidiyor."
> abdullah "Biri bunun ekran görüntüsünü alsa, yarın koridorda 'Musa öyle dedi' diye dolaşır."
> musa "..."
> musa "tamam haklısın"
> selim "ben de özür dilerim ya kravat kısmı komikti ama"
> abdullah "Kravat kısmı komikti, kabul ediyorum."
> selim "JSJSJSJ"
> abdullah "Ama gerisi değil. Fabrika lafı, kopya lafı."
> abdullah "Nuri'nin büyük hayalleri var. Bizim beğenmememiz onları yanlış yapmıyor."
> me "haklısın"
> musa "tamamdır kapattık konuyu"
> sys "Musa bir çıkartma gönderdi: 🤐"
> abdullah "Teşekkürler."
> abdullah "Madem herkes uyanık, size bir şey sormak istiyorum."
> abdullah "Ciddi bir şey. Biraz uzun sürebilir."
> selim "uzun sürecekse çay koyayım"
> musa "saat 23.30 selim"
> selim "çay saat tanımaz"
> abdullah "Yarın öğrenci meclisinde bir öneri sunacağım."
> abdullah "Önce sizin fikrinizi almak istedim."
> me "ne önerisi"
> abdullah "Eşit eğitim."
> abdullah "Fark ettiniz mi bilmiyorum. Bu hafta listeler değiştiğinden beri her şey kulüplere gidiyor."
> abdullah "Laboratuvar saatleri, atölye malzemesi, hocaların ek dersleri."
> abdullah "Kulübü olmayanlar kapıdan çevriliyor."
> selim "atölyede de öyle valla"
> selim "dün iki tane çocuk geldi lehim yapacaklarmış"
> selim "müdür yardımcısı 'önce yarışma takımları' dedi gönderdi"
> selim "ben de bakakaldım"
> abdullah "İşte tam bunu diyorum."
> musa "ama yarışma takımları okulu temsil ediyo"
> musa "biraz öncelik normal değil mi"
> abdullah "Biraz öncelik normal. Ama şu an biraz değil, hepsi."
> abdullah "Bir de şu var: Bu öncelik yıllardır çalışan insanların elinden alınıp yeni gelenlere veriliyor."
> abdullah "Mesela biri var. İsmini vermeyeceğim."
> abdullah "Ortaokulda herkesin en iyisiydi. Proje yarışmalarının hepsini o kazanırdı."
> abdullah "Bu hafta hiçbir kulüp onu almadı. Hiçbiri."
> selim "biliyorum kimi diyosun"
> selim "tezgâhı hala duruyo atölyede"
> selim "kimseye vermedim"
> musa "ya o neden alınmadı gerçekten"
> abdullah "Kimse bilmiyor. Bilmemek de beni rahatsız ediyor."
> me "önerin tam olarak ne"
> abdullah "Basit. Kulüp üyesi olsun olmasın, her öğrenci aynı laboratuvar saatini ve aynı öğretmen desteğini alsın."
> abdullah "Kimseden bir şey almıyoruz. Sadece kimse geride kalmasın."
> musa "güzel de para nerden gelcek"
> musa "yönetim direkt 'bütçe yok' der"
> abdullah "Bütçe var."
> abdullah "Okulun yıllık raporunu okudum. Bütçe geçen yıla göre artmış."
> selim "sen okulun yıllık raporunu mu okudun"
> selim "eğlence anlayışına saygı duyuyorum"
> abdullah "Bir de rakamlar tutmuyor."
> abdullah "Kulüplere giden para artmış, kulübü olmayanlara giden azalmış. Ama ikisinin toplamı bütçeye denk gelmiyor."
> abdullah "Arada bir yerde para kayboluyor."
> me "nasıl yani kayboluyor"
> abdullah "Henüz bilmiyorum. Emin olmadan kimseyi suçlamak istemiyorum. Az önce Nuri'ye yaptığımız gibi."
> musa "auch"
> musa "hak ettik"
> abdullah "Yarın sadece öneriyi sunacağım. Bütçe kısmını soru olarak soracağım."
> abdullah "Ama tek başıma çıkarsam 'kıskanç çocuk' derler. Arkamda birkaç kişi olsa..."
> selim "ben varım"
> selim "atölye zaten herkese açık olmalı"
> musa "ben bi düşüneyim"
> musa "yani mantıklı ama yönetimle kavga gibi olcak"
> abdullah "Anlıyorum Musa. Zorlamıyorum."
> abdullah "{name}?"
> typing "Sen"
> me "yarın konuşmanı dinlerim"
> me "dinleyip öyle karar vericem"
> abdullah "Adil."
> abdullah "Herkes dinlesin, sonra karar versin. Zaten bunu istiyorum."
> selim "tamam o zaman yarın konferans salonu"
> selim "abdullah'ın TED konuşması"
> abdullah "Lütfen öyle demeyin, heyecanlanıyorum."
> musa "heyecanlanan abdullah 😭 ilk defa görüyorum"
> sys "00:02"
> musa "ya alakasız bi şey sorucam"
> musa "ama bütün gün kafama takıldı"
> selim "sor"
> musa "yeni gelenler"
> musa "vecihi, nuri, ali"
> musa "sizce de bi yerden tanıdık değil mi"
> selim "SEN DE Mİ"
> selim "ilk gün aynısını düşündüm"
> musa "isimler sanki bi kitaptan çıkmış gibi"
> abdullah "Türkiye'de Ali ve Nuri isimli çok insan var."
> musa "abdullah lütfen"
> musa "Vecihi Hürkuş diyorum"
> musa "Nuri DEMİRAĞ"
> musa "o kadar yaygın değil"
> selim "bi de tarih hocası"
> selim "onu hiç söylemicem bile"
> abdullah "..."
> abdullah "Tamam, itiraf ediyorum. İlk derste ben de bir an durdum."
> me "ben de"
> musa "gördünüz mü"
> musa "deli olan bi tek ben değilim"
> selim "geçen hafta tarih kitabının havacılık ünitesine bakıyodum"
> selim "ödev için"
> selim "bi sayfada eski fotoğraflar vardı"
> selim "şimdi düşününce"
> typing "Selim"
> sys "Selim bir fotoğraf gönderdi."
> sys "Fotoğraf yüklenemedi."
> selim "ya"
> selim "neden gitmedi bu"
> selim "dur tekrar atıyorum"
> sys "Fotoğraf yüklenemedi."
> musa "selim internetin kötü"
> selim "wifi tam çekiyo ama"
> selim "garip"
> abdullah "Yarın kitabı getir, birlikte bakarız."
> selim "kitap..."
> selim "ya kitap dolapta yok"
> selim "dün oradaydı eminim"
> musa "tamam artık korkmaya başladım"
> musa "gece 12'de bu konuyu açan da benim ama"
> abdullah "Muhtemelen basit bir açıklaması vardır."
> abdullah "Muhtemelen."
> selim "abdullah ikinci 'muhtemelen' hiç yardımcı olmadı"
> musa "{name} sen ne düşünüyosun"
> typing "Sen"
> me "bence"
> me "bence ben uyuyorum"
> me "yarın konferans var kafam çalışmıyo"
> musa "HAYIR beni bu konuşmayla yalnız bırakma"
> selim "ajsjsjsj korkak"
> me "iyi geceler 😴"
> abdullah "İyi geceler. Yarın görüşürüz."
> selim "iyi geceler"
> musa "iyi geceler ama bu gece ışık açık uyuyorum"
> seen "Görüldü: Abdullah, Musa, Selim, Mehmet"
music gizem
"Telefonu kapatmak üzereyken bir şey gözüne çarpıyor."
"'Görüldü' listesinde bir isim daha var. Mehmet."
"Grup bilgisine bakıyorsun. Grubu Selim kurmuş, eylülde. İlk eklenen kişi: Mehmet."
"Aylardır tek bir mesaj yazmamış. Ama hepsini okumuş."
jump g4

# ======================================================================
#                                4. GÜN
# ======================================================================
== g4
music okul
clear
bg koridor
news "4. Gün" "Öğrenci meclisi konferans salonunda toplanıyor. Gündemde bir reform önerisi ve takım kaptanlığı var."
phone mehmet "Dün gece görüldü yazan son kişi bendim. Selim'in fotoğrafı neden gitmedi, merak ediyorsun değil mi? Ben de ilk seferinde merak etmiştim."
?aware>=1&!flag:geri2 phone mehmet "Yine buradasın. Konferans salonu. Abdullah'ın konuşması. Bu sefer dinle."
?aware>=1 set geri2
music gizem
bg koridor_los
"Toplantıya yarım saat var. Kitaplarını dolabına bırakmak için arka koridora sapıyorsun. Işıklar henüz yanmamış."
"Dolapların arkasından alçak sesler geliyor. Duruyorsun."
"Bir dolabın kenarından bakıyorsun. Abdullah. Elinde konuşma notları. Karşısında..."
show abdullah notr
show mehmet notr
"...Mehmet."
?!flag:mehmet_takip "Mehmet'i biriyle konuşurken ilk kez görüyorsun."
?flag:mehmet_takip "Dün akşam kafenin önündeki sesin aynısı. Ama bu sefer konuştuğu kişi sen değilsin."
abdullah notr "Bütün yıl tek kelime etmedin. Grupta bile. Şimdi konuşmamdan yarım saat önce beni koridorda mı durduruyorsun?"
mehmet notr "Bugün bütçeden bahsedeceksin. Rakamların tutmadığından."
abdullah saskin "Bunu kimseye söylemedim."
mehmet dusunceli "Söylemene gerek yok. Notların ters duruyor. Ben ters okumayı iyi bilirim."
abdullah dusunceli "...Peki. Evet. Bahsedeceğim. Ne olmuş?"
mehmet notr "Bahset. Ama bir ismi aklında tut."
mehmet notr "{name}."
"Kendi adını duyunca nefesin kesiliyor. Dolabın soğuk metaline yaslanıyorsun."
abdullah dusunceli "{name} mi? Bizim sınıftaki? Neden?"
?bencil>=3 mehmet dusunceli "Bu hafta onu izledim. Bir şey ters gittiğinde hep kazanan tarafta duruyor. Tesadüf olmayacak kadar hep."
?bencil>=3&flag:vecihi_ihbar mehmet notr "Pazartesi Vecihi'yi müdüre teslim etti. Müdür o günden beri adını ezbere biliyor."
?bencil>=3&flag:ali_guldu mehmet notr "Salı bahçede Ali'ye gülenlerin arasındaydı. En önde değil. Ama oradaydı."
?bencil>=3&flag:musa_ret mehmet notr "Musa'yı atölyenin kapısında bıraktı. Dört yıllık arkadaşını."
?bencil>=3&flag:agah_bozuk mehmet notr "Dün Agah'ın kırık modelinin yanından geçip gitti. Bir rakip eksilsin diye."
?bencil>=3&flag:tasarim_calindi mehmet notr "Ve dün jürinin önünde bir tasarımı kendi adına yazdırdı. O tasarımın kime ait olduğunu ikimiz de biliyoruz."
?bencil>=3 abdullah notr "Herkes hata yapar. Ben insanları bir haftayla yargılamam."
?bencil>=3 mehmet dusunceli "Ben de bir haftayla yargılamıyorum."
?bencil>=3 mehmet notr "Ben bu haftayı daha önce de gördüm."
?bencil>=3 abdullah saskin "Ne demek bu?"
?bencil<3 mehmet dusunceli "Ona güvenme demiyorum. Bu hafta iyi şeyler yaptı."
?bencil<3&flag:vecihi_korudu mehmet notr "Pazartesi Vecihi'yle cezayı paylaştı. Gerek yokken."
?bencil<3&flag:ali_destek mehmet notr "Salı bahçede Ali'nin yanına geçti. Herkes gülerken."
?bencil<3&flag:musa_davet mehmet notr "Musa'yı atölyeye çağırdı. Vecihi istemediği halde."
?bencil<3&flag:agah_tamir mehmet notr "Dün bir rakibin kırık modelini tamir etti. Kendi yarışmasından on dakika çalarak."
?bencil<3&flag:tasarim_vecihi mehmet notr "Ve dün jürinin önünde bir ödülü sahibine verdi. Kendi adına yazdırabilecekken."
?bencil<3 abdullah dusunceli "O zaman sorun ne?"
?bencil<3 mehmet dusunceli "Sorun şu: Bunlar yetmeyebilir. Bu akşam, belki yarın, biri ona bir teklif yapacak. Kimsenin bilmeyeceği bir teklif."
?bencil<3 mehmet notr "Ne cevap vereceğini bilmiyorum. Bu sefer gerçekten bilmiyorum."
?bencil<3 abdullah saskin "'Bu sefer' mi?"
mehmet notr "Sadece şunu söyleyeceğim: Bütçenin izini sürersen, bir gün bir masaya varacaksın. O masada kim oturuyorsa, adını yüksek sesle söylemekten korkma."
mehmet dusunceli "Ben bir kere sustum. Sonra beni kimse hatırlamadı."
"Mehmet susuyor. Sonra başını çeviriyor. Doğrudan saklandığın dolaba bakıyor."
music off
mehmet notr "Günaydın, {name}."
"Kalbin bir an duruyor gibi. Abdullah da sana dönüyor."
abdullah saskin "{name}? Ne zamandır oradasın?"
me "Ben... kitaplarımı bırakmaya gelmiştim."
mehmet notr "Toplantı başlıyor. İyi şanslar, Abdullah."
hide mehmet
"Mehmet yanından geçip gidiyor. Omzu omzuna değmiyor. Bir şey söylemiyor. Defterini göğsüne bastırmış."
?bencil>=3 abdullah notr "Ne duyduysan duydun. Ben henüz hiçbir şeye inanmadım. Ama dinledim."
?bencil>=3 abdullah dusunceli "Bana inanmamam için bir sebep verme, {name}. Lütfen."
?bencil<3 abdullah mutlu "Mehmet'le konuşmak böyle bir şeymiş demek. Bir yıllık sessizlik, ardından bir bilmece."
?bencil<3 abdullah notr "Ne demek istediğini bilmiyorum. Ama bugün salonda yanımda olursan, sanırım ona cevap vermiş olursun."
"Abdullah notlarını katlayıp salona doğru yürüyor. Bir süre koridorda tek başına kalıyorsun."
hide abdullah
clear
bg konferans
"Konferans salonu tıklım tıklım. Öğrenciler, öğretmenler, en önde yönetim."
"Normalde bu toplantılar sıkıcı geçer. Ama bugün salonda garip bir gerginlik var."
show abdullah notr
"Kürsüye bir öğrenci çıkıyor. Abdullah. Sınıfın en sessiz, en sakin öğrencisi. Mikrofonu ayarlıyor. Acele etmiyor."
abdullah notr "Herkese iyi günler. Uzun konuşmayacağım. Ama söyleyeceklerimi sonuna kadar dinlemenizi rica ediyorum."
abdullah notr "Bu hafta okulumuza çok değerli insanlar geldi. Vecihi, Nuri, Ali. Onları gerçekten takdir ediyorum. Bunu baştan söyleyeyim, yanlış anlaşılmasın."
abdullah dusunceli "Ama onlar geldiğinden beri, sadece dört günde, bu okulda bir şey değişti. Ve kimse bundan bahsetmiyor."
abdullah notr "Öğretmenlerimizin ilgisi, laboratuvar saatleri, atölye malzemeleri, ek dersler... Hepsi kulüp üyelerine gidiyor. Özellikle yarışma takımlarına."
abdullah dusunceli "Peki kulübü olmayanlar? Reddedilenler? Onlar ne olacak?"
"Salonun arkasından biri gülüyor. Agah olduğunu fark ediyorsun, ama bu sefer gülmüyor. Başıyla onaylıyor."
abdullah notr "Dün bir arkadaşım laboratuvara girmek istedi. Kapıda 'Önce yarışma takımları' dendi. O arkadaşım ortaokulda okul birincisiydi."
abdullah uzgun "Bir başka arkadaşım bütün yıl bu okulun en parlak proje öğrencisiydi. Pazartesi sabahı adı bütün kulüp listelerinden silinmişti. Adını söylemeyeceğim. Kendisi biliyor."
"Salonun bir köşesinde Mehmet başını eğiyor."
mudur kizgin "Abdullah, burası şikâyet yeri değil. Yarışma takımları bu okulun yüzünü ağartıyor. Kaynaklar da ona göre dağıtılır."
abdullah notr "Saygıyla söylüyorum, efendim: Bir okulun yüzü kupalarla ağarmaz. Öğrencileriyle ağarır. Hepsiyle."
"Salonda bir uğultu. Birkaç kişi alkışlıyor. Birkaç kişi ıslık çalıyor."
"Bir kulüp öğrencisi ayağa kalkıyor: Biz çalıştık, kazandık! Şimdi elimizdekini paylaşmak mı zorundayız?"
abdullah dusunceli "Elinizdekini almak istemiyorum. Sizin kadar şansı olmayanların da bir şansı olsun istiyorum. Bu ikisi aynı şey değil."
show nuri dusunceli
nuri dusunceli "Güzel konuşuyorsun Abdullah. Ama gerçekçi olalım. Bütçe nereden gelecek? Para ağaçta yetişmiyor."
abdullah notr "Bütçe var, Nuri. Bu okulun bütçesi geçen yıla göre arttı. Ama kulüplere giden para arttığı halde kulübü olmayanlara giden para azaldı."
abdullah dusunceli "Ve bir kısmının nereye gittiğini kimse bilmiyor. Rakamlar tutmuyor."
mudur kizgin "Yeter! Asılsız iddialarla bu toplantıyı sabote edemezsin."
abdullah notr "İddia etmiyorum, efendim. Soru soruyorum. Bir öğrencinin soru sorması sabotaj mıdır?"
"Salonda derin bir sessizlik. Ön sıralarda Atatürk, hiçbir şey söylemeden bu konuşmayı dinliyor. Yüzünde belli belirsiz bir gurur."
show ali notr
ali notr "Ben Abdullah'ı destekliyorum. Kulüp üyesiyim. Ama reddedilenlerin ne hissettiğini biliyorum."
abdullah mutlu "Teşekkürler, Ali."
abdullah notr "Önerim basit: Eşit eğitim. Kulüp üyesi olsun olmasın, her öğrenci aynı laboratuvar saatini, aynı öğretmen desteğini alsın."
abdullah notr "Kimseden bir şey almıyoruz. Sadece kimse geride kalmasın diyoruz."
abdullah dusunceli "Oylamaya geçmeden önce son bir şey: Bir gün siz de bir şeyden reddedilebilirsiniz. O gün bugünkü oyunuzu hatırlayacaksınız."
"Oylama başlıyor. Tek tek eller kalkıyor. Oylar başa baş."
"Sıra senin sınıfına geldiğinde herkes sana dönüyor. Bu sınıfta kimin dediği olursa, salonun geri kalanı da onu izleyecek."
choice key "Abdullah'ın eşit eğitim reformu."
  * "Destekliyorum. Herkes aynı şansı hak ediyor." birlik abdullah+2 flag:reform_destek -> g4_reform_iyi
  * "Karşıyım. Önce kulüpler gelmeli." bencil abdullah-2 flag:reform_karsi -> g4_reform_kotu

== g4_reform_iyi
music okul
"Elini kaldırıyorsun. Arkandan birkaç el daha kalkıyor. Sonra bir sıra daha."
"Sonuç: Öneri, bir sonraki toplantıda yönetime sunulmak üzere kabul edildi."
abdullah mutlu "Teşekkürler. Kazanır mıyız bilmiyorum. Yönetim yine de reddedebilir. Ama bugün yalnız olmadığımı bilmek... güzel."
abdullah dusunceli "Bütçe konusunu da araştırmaya devam edeceğim. Bir şeyler yanlış, {name}. Hissediyorum."
call uyari
jump g4_kaptan

== g4_reform_kotu
music huzun
"Elini indiriyorsun. Arkandaki sıralar da indiriyor."
"Sonuç: Öneri reddedildi."
abdullah notr "Saygı duyuyorum. Herkesin bir sebebi vardır."
abdullah dusunceli "Ama bir gün kulübü olmayan biri olursan, bu oyu hatırla. Ben hatırlayacağım."
"Salondan çıkarken Mehmet yanından geçiyor. Hiçbir şey söylemiyor. Ama defterine bir şey yazdığını görüyorsun."
call uyari
jump g4_kaptan

== g4_kaptan
music off
clear
bg konferans
"Toplantının ikinci maddesi: Büyük yarışma için takım kaptanının seçimi."
"Kaptan; takımın tasarımını, kadrosunu ve sponsorla ilişkileri yönetecek. Okulun yüzü olacak."
"İki aday kalıyor: Sen ve Vecihi."
show vecihi gergin
vecihi gergin "Ben aday olmak istemedim. Ali beni yazdı. Bana verme, {name}. Kimse beni kaptan olarak görmez."
vecihi uzgun "Müdür beni zaten sevmiyor. Jüri karşısında dilim tutuluyor. İnsanlar beni ciddiye almıyor."
me "Ama takımın en iyi tasarımcısı sensin."
vecihi notr "Tasarımcı olmak başka, kaptan olmak başka. Kaptan konuşur. Ben sadece çizerim."
"Oylar sayılıyor. Berabere. Son oy senin."
"Kaptan olursan bütün okul seni tanıyacak. Sponsorlar seninle konuşacak. Bu, bir kapı. Belki de en büyük kapı."
choice key "Kaptanlık için son oy."
  * "Vecihi. Bu takımın beyni o." birlik vecihi+2 flag:kaptan_vecihi -> g4_kaptan_iyi
  * "Kendime veriyorum." bencil vecihi-2 flag:kaptan_mc -> g4_kaptan_kotu

== g4_kaptan_iyi
music huzun
"Senin oyunla Vecihi öne geçiyor. Vecihi şaşkın şaşkın sana bakıyor."
"Ama takımın birkaç üyesi itiraz ediyor: Vecihi jüri önünde konuşamaz, sponsorlarla nasıl konuşacak?"
"Oylama yenileniyor. Bu sefer Ali de aday. Kaptan Ali oluyor. Vecihi bir oy farkla kaybediyor."
"Yine ikinci."
vecihi uzgun "Hep ikinci. Okulda ikinci. Yarışmada ikinci. Şimdi de bu."
vecihi notr "Ama bu sefer bana oy veren biri vardı. Biri bana inandı. Bu... bu da bir şey. Belki de en önemli şey."
ali notr "Kaptan benim ama tasarım Vecihi'nin. Bunu herkes bilecek. Söz veriyorum."
call uyari
jump g4_nuri

== g4_kaptan_kotu
music huzun
"Elini kendine kaldırıyorsun. Salonda kısa bir sessizlik. Sonra alkışlar."
"Kaptan sensin."
mudur mutlu "Tebrikler {name}. Doğru seçim. Okulumuzun yüzü olacaksın. Sponsorlar seni sevecek."
vecihi uzgun "Tebrikler. Gerçekten."
"Vecihi tebrik ediyor, ama gözleri yerde. Ondan sonra salondan ilk çıkan o oluyor."
"Ön sırada Atatürk alkışlamıyor. Sadece not defterine bir şey yazıyor ve kapatıyor."
call uyari
jump g4_nuri

== g4_nuri
music off
clear
bg koridor
"Toplantıdan sonra koridorda fısıltılar başlıyor. Telefonlar elden ele dolaşıyor."
"Bir mesaj grubu: 'Nuri'nin fabrika planları çalıntıymış. Başka bir okulun projesini kopyalamış.'"
show nuri kizgin
nuri kizgin "Yalan! Hepsi yalan! O planları üç yıldır çiziyorum!"
nuri dusunceli "Bu ilk değil. Ortaokuldan beri birileri benim hakkımda böyle şeyler yayar. Büyük düşünen birini kimse sevmez."
nuri kizgin "Düşmanlarım, beni yıkamazlarsa adımı lekelemeye çalışıyor."
"Etrafta bir grup öğrenci var. Birisi gülerek sana soruyor: Sen ne düşünüyorsun {name}? Sen de onun takımındasın. Doğru mu?"
"Herkes sana bakıyor. Senin söyleyeceğin şey, bu dedikodunun ya biteceği ya da büyüyeceği yer."
"Nuri de sana bakıyor. Gururlu. Yardım istemeyecek kadar gururlu."
choice key "Nuri hakkındaki dedikodu."
  * "Nuri'yi savun. 'Kanıt yoksa susun.'" birlik nuri+2 flag:nuri_savundu -> g4_nuri_iyi
  * "Dedikoduya katıl. 'Kim bilir, belki doğrudur.'" bencil nuri-3 flag:nuri_karsi -> g4_nuri_kotu

== g4_nuri_iyi
music okul
me "Kanıtınız var mı? Yoksa susun. Bir insanın adını telefondan gelen bir mesajla lekeleyemezsiniz."
?flag:nuri_plan me "Ben o planları gördüm. Silgi izleri, düzeltmeler, yıllara yayılmış tarihler. Kopya plan böyle olmaz."
"Grup dağılıyor. Bir kısmı utanmış görünüyor."
nuri notr "Sana teşekkür etmeyeceğim, {name}. Kimseye borçlu olmayı sevmem."
nuri dusunceli "Kendi yolumu kendim çizerim. Hep öyle yaptım. Senin takımında, senin gölgende değil."
nuri mutlu "Ama bunu unutmayacağım. Nuri Demirağ, iyiliği unutan biri değildir."
call uyari
jump g4_sponsor

== g4_nuri_kotu
music huzun
me "Kim bilir. Belki doğrudur. Dumansız ateş olmaz."
"Grup gülüyor. Telefonlar yeniden çalışmaya başlıyor. Dedikodu artık senin adınla yayılıyor."
nuri kizgin "Demek sen de onlardansın."
?flag:nuri_plan nuri dusunceli "Sen o planları gördün. Salı sabahı, boş sınıfta. Silgi izlerini gördün. Ve yine de."
nuri dusunceli "Tamam. Artık ne olduğunu biliyorum. Bu da bir bilgi. Ve ben bilgiyi asla boşa harcamam."
nuri kizgin "Bu okuldan sonra da hayat var, {name}. O hayatta karşılaşacağız."
call uyari
jump g4_sponsor

== g4_sponsor
music off
clear
bg aksam_sinif
"Akşam. Okul boşalmış. Müdür seni boş bir sınıfa çağırıyor ve kapıyı arkandan kapatıyor."
mudur mutlu "{name}, otur lütfen. Çay?"
mudur notr "Sana bir haberim var. Büyük bir şirket okulumuzun yarışma takımlarına sponsor oluyor. Ciddi bir bütçe."
mudur notr "Normalde bu para bütün kulüpler arasında eşit paylaştırılır. Kurallar böyle."
mudur dusunceli "Ama kurallar bazen esnetilebilir. Senin takımın okulumuzun en büyük umudu. Ona biraz fazlasını ayırabiliriz. Yarışma için, tabii ki."
mudur mutlu "Kimsenin bilmesine gerek yok. Aramızda kalsın."
?birlik>=6 jump g4_ret
"Bir an düşünüyorsun. Ama sadece bir an."
"Daha iyi malzeme. Daha iyi motor. Daha yüksek bir puan. Ve kimse bilmeyecek."
me "Neden olmasın? Fazla para, fazla başarı demek."
set para_aldi
mudur mutlu "Akıllı çocuk. Seninle iyi anlaşacağız."
"Odadan çıkarken göğsündeki o rahatsız edici ağırlık yine geliyor. Ama bu sefer daha hafif. Her seferinde biraz daha hafif."
jump g5

== g4_ret
music okul
"Bir an düşünüyorsun."
"Aklına konferans salonu geliyor. Abdullah'ın sakin sesi. 'Kimseden bir şey almıyoruz. Sadece kimse geride kalmasın diyoruz.'"
me "Hayır, efendim. Teşekkür ederim ama hayır."
me "Bütün kulüpler eşit almalı. Bunu Abdullah'tan öğrendim."
mudur saskin "...Peki."
mudur notr "Nasıl istersen. Ama bu tür teklifler insanın önüne iki kere gelmez, bilesin."
"Odadan çıkıyorsun. Koridor sessiz. Ama göğsün hafif. Uzun zamandır olmadığı kadar hafif."
set para_ret
jump g5

# ======================================================================
#                                5. GÜN
# ======================================================================
== g5
music okul
clear
bg koridor
news "5. Gün" "Okulun son günü. Önce büyük yarışma, akşamüstü son gün töreni."
?flag:para_ret jump g5_sizinti_iyi
?bencil>=5 jump g5_sizinti_kotu
jump g5_sizinti_notr

== g5_sizinti_iyi
music okul
"Sabah erken. Abdullah okulun kapısında seni bekliyor. Elinde bir dosya. Gözleri uykusuz."
show abdullah dusunceli
abdullah dusunceli "{name}, bütün gece uyumadım. Bir şey buldum."
abdullah notr "Okul bütçesinde para kayboluyor. Sponsor parasının bir kısmı hiçbir kulübe gitmemiş. Hiçbir yere gitmemiş. Sadece kaybolmuş."
abdullah dusunceli "İzini sürdüm. Yönetime çıkıyor. Birileri sponsor parasını kendi hesabına aktarıyor."
me "Emin misin?"
abdullah notr "Rakamlar yalan söylemez. İnsanlar söyler."
abdullah uzgun "Ama kanıtlarım bir öğrencinin elinde. Tek başıma götürürsem kimse dinlemez. Kıskançlık derler, sabotaj derler."
me "Yalnız değilsin. Seninle geliyorum."
abdullah mutlu "Biliyor musun... Dün akşam müdürün sana para teklif ettiğini öğrendim. Ve reddettiğini."
abdullah notr "O an anladım ki doğru kişiye güveniyorum."
set sizinti_yonetim
jump g5_kadro

== g5_sizinti_notr
music huzun
"Sabah erken. Abdullah okulun kapısında seni bekliyor. Elinde bir dosya."
show abdullah notr
abdullah notr "{name}. Konuşmamız lazım. Yalnız."
"Bahçenin boş bir köşesine gidiyorsunuz."
abdullah dusunceli "Bütçede para kayboluyor. Sponsor parası. İzini sürdüm."
abdullah notr "Senin takımına çıkıyor."
"Dosyayı uzatıyor. Rakamlar, tarihler. Ve senin imzan."
abdullah uzgun "Kimseye söylemeyeceğim. Çünkü sende hâlâ bir gelecek görüyorum. Konferans salonunda nasıl baktığını gördüm. İçinde iyi bir şey var."
abdullah notr "Ama bu son uyarım. Ve benim de sınırlarım var."
abdullah dusunceli "Senin yanında artık duramam. Üzgünüm."
"Abdullah gidiyor. Bahçenin kapısında Mehmet ve Selim onu bekliyor. Üçü birlikte yürüyor."
"Selim bir an dönüp sana bakıyor. Sonra başını çevirip gidiyor. Mehmet hiç dönmüyor."
set sizinti_uyari
jump g5_kadro

== g5_sizinti_kotu
music off
"Sabah okulun panosunun önünde bir kalabalık var."
"Panoya belgeler asılmış. Abdullah'ın hazırladığı belgeler. Rakamlar, tarihler, banka dökümleri."
"Sponsor parasının büyük kısmı tek bir takıma gitmiş. Senin takımına. Ve senin imzanla."
"Koridorda herkes fısıldaşıyor. Herkes okuyor. Herkes inanıyor."
show abdullah notr
abdullah notr "Herkes kendi gözüyle görsün diye astım. Ben bir şey söylemiyorum. Rakamlar söylüyor."
"Ama öğlene doğru bir şey değişiyor."
"Fısıltılar yavaş yavaş kesiliyor. İnsanlar panonun önünden hızla geçmeye başlıyor."
"Kimse yarışma takımındaki yerini kaybetmek istemiyor. Kimse üniversite başvurusundaki o ödülü kaybetmek istemiyor."
"Bir kulüp öğrencisi Abdullah'a fısıldıyor: Haklısın belki. Ama bunu şimdi yapma. Takımı batırırsan hepimiz batarız."
mudur kizgin "Bu belgeler sahtedir. Bu iddialar asılsızdır. Okulumuzun en başarılı öğrencisine yönelik bir kıskançlık kampanyasından başka bir şey değildir."
abdullah notr "Efendim, imzalar orada. Herkes görebilir."
mudur kizgin "Abdullah. Odama. Şimdi."
"Belgeler panodan indiriliyor. Abdullah müdürün odasına giriyor."
"O gün bir daha görünmüyor."
hide abdullah
set abdullah_sustu
jump g5_kadro

== g5_kadro
music yarisma
clear
bg yarisma
"Yarışmaya bir saat var. Salon dolmaya başladı. Takım kadrosu teslim edilecek."
"Ama kadroda bir kişi fazla. Birinin çıkması gerekiyor."
show musa gergin
musa gergin "{name}... bir dakika konuşabilir miyiz?"
musa notr "Takımda yer var mı? Biliyorum, ben Vecihi gibi tasarımcı değilim. Nuri gibi zengin değilim. Ali gibi saygı da görmüyorum."
musa uzgun "Ama bütün yıl yanındaydım. Dört yıldır yanındayım. Bunu biliyorsun."
?flag:musa_ret musa uzgun "Geçen sefer 'başka zaman' demiştin. Atölyeye gelmek istediğimde. Bu sefer de mi başka zaman?"
?flag:musa_davet musa mutlu "Atölyede o motoru birlikte çalıştırdığımız akşamı hatırlıyor musun? İşte ben o takımda olmak istiyorum."
musa gergin "Sadece... bir kere olsun ikinci tercih olmak istemiyorum."
"Kadro formuna bakıyorsun. Bir boşluk kaldı. Musa'yı alırsan takım biraz zayıflar. Almazsan..."
choice key "Kadroda bir kişilik yer kaldı."
  * "Musa'yı al." birlik musa+2 flag:musa_takim -> g5_musa_iyi
  * "Musa'yı çıkar. Daha iyi biri lazım." bencil musa-3 flag:musa_cikti -> g5_musa_kotu

== g5_musa_iyi
music yarisma
"Formun son satırına Musa'nın adını yazıyorsun."
musa saskin "Gerçekten mi?"
musa mutlu "Ortaokuldan beri aynı takım! Biliyordum! Biliyordum!"
musa notr "Söz veriyorum, çöp kutusu yakmayacağım. Bu sefer gerçekten."
"Musa sana sarılıyor. Sonra utanıp geri çekiliyor ve gülmeye başlıyor. Sen de gülüyorsun."
call uyari
jump g5_yarisma

== g5_musa_kotu
music huzun
me "Üzgünüm Musa. Takım için daha iyi biri lazım."
"Musa bir süre hiçbir şey söylemiyor."
musa kizgin "Anladım."
musa kizgin "Dört yıl. Dört yıl boyunca en yakın arkadaşın oldum. Ve bu kadar ediyormuş."
musa uzgun "Yeni arkadaşların geldiğinde ben arka plana düştüm. Biliyordum zaten. Sadece kendime itiraf etmek istemedim."
"Musa gidiyor. Salonun kapısında Selim onu bekliyor."
"İkisi bir şey konuşuyor. Sonra ikisi birden dönüp sana bakıyor. Arkalarında, kalabalığın içinde, Mehmet de var."
call uyari
jump g5_yarisma

== g5_yarisma
music yarisma
clear
"Yarışma başlıyor. Salon nefesini tutmuş."
cutscene yarisma "Takımın uçağı pistten havalanıyor. Bütün salon nefesini tutuyor. Uçak süzülüyor, dönüyor ve kusursuz bir inişle yere değiyor."
?flag:musa_cikti "Uçuştan hemen önce kumandada tuhaf bir arıza çıkmıştı. Biri kabloları gevşetmişti."
?flag:musa_cikti "Ama yönetim hemen bir teknisyen gönderdi. Arıza son anda düzeltildi."
?flag:musa_cikti "Sabotaj işe yaramadı. Kimin yaptığını tahmin ediyorsun. Ama yönetim seni koruyor. Artık seni korumak zorundalar."
"Puanlar açıklanıyor. Hoparlörden ses yükseliyor."
"Birinci... okulumuzun takımı!"
"Salon alkıştan yıkılıyor. Takım arkadaşların bağırıyor, birbirine sarılıyor."
"Hakem mikrofonu alıyor: Takım lideri, lütfen kupayı almak için sahneye gelsin."
"Bütün gözler sana dönüyor. Kameralar, telefonlar, gazeteciler."
"Bu fotoğraf yarın bütün gazetelerde olacak. Kim o fotoğrafta olacak?"
choice key "Mikrofon sende."
  * "Bütün takımı sahneye çağır. Bunu birlikte yaptık." birlik vecihi+1 musa+1 abdullah+1 -> final
  * "Kupayı tek başına al. Hatırlanacak olan sensin." bencil vecihi-1 musa-1 abdullah-1 -> final

== final
ending

# ======================================================================
#                              İYİ SON
# ======================================================================
== ending_good
music iyi
clear
bg bahce
cutscene son_gun "Son gün töreni. Bütün sınıf sahnede. Kupanın üstünde tek bir isim değil, takımın adı yazıyor."
"Akşamüstü. Son gün töreni. Okulun bahçesi süslenmiş, sandalyeler dizilmiş, karneler masada."
"Abdullah'ın kanıtları sayesinde bütçedeki usulsüzlük ortaya çıktı. Para geri döndü. Eşit eğitim programı başladı."
show agah mutlu
music agah
agah mutlu "Hanımlar beyler! Son gün şerefine: Reddedilenler Takımı'nın uçuş gösterisi!"
agah mutlu "Bu sefer modelim yok. Bu sefer uçan benim! Kendi kanatlarım!"
"Agah karton ve bantla yapılmış devasa kanatlarla okulun basamaklarına tırmanıyor."
agah saskin "Üç... iki... bir..."
"Atlıyor. Kanatlar açılıyor. Bir saniye havada süzülüyor. Bir saniye."
"Sonra doğruca süs havuzunun içine düşüyor."
"Bütün okul kahkahalarla gülüyor. Agah havuzdan çıkıp eğilerek selam veriyor."
agah mutlu "Bir saniye uçtum! Kayıtlara geçsin!"
clear
show ataturk notr
music iyi
ataturk kararli "Vecihi Hürkuş. Sahneye gelir misin?"
show vecihi saskin
vecihi saskin "Ben mi?"
ataturk notr "Bu hafta bu okulda herkes seni ikinci gördü. Ön elemede ikinci, kaptanlıkta ikinci, sıralamada ikinci."
ataturk mutlu "Ben görmedim. İlk günden beri görmedim."
ataturk kararli "Gelecek yıldan itibaren kendi takımın var, Vecihi. Kendi atölyen, kendi tasarımların. Sponsorun da benim."
"Vecihi bir şey söyleyemiyor. Ağzını açıyor, kapatıyor."
show nuri mutlu
nuri mutlu "Ve ortağın da ben. Sana fabrika sözü vermiştim, hatırlıyor musun? İlk günden."
nuri notr "Fabrikamda üretilecek ilk uçak senin tasarımın olacak. Kavisli kanatlarıyla."
vecihi mutlu "Hep ikinciydim. Sınavlarda, yarışmalarda, her yerde."
vecihi mutlu "Ama bu sefer... bu sefer biri beni seçti. Hayır. İki kişi seçti."
vecihi notr "Hayır. Üç kişi. {name}. Sen beni o kırık camın önünde ilk günden seçtin."
vecihi mutlu "İlk uçağımın adını sen koy. Sen olmasaydın bu sahne olmazdı."
choice "Vecihi'nin ilk uçağının adı ne olsun?"
  * "Ortak" flag:ucak_ortak -> e_good_2
  * "9-B" flag:ucak_9b -> e_good_2
  * "İkinci" flag:ucak_ikinci -> e_good_2

== e_good_2
?flag:ucak_ortak vecihi mutlu "Ortak. Tabii ki. İlk gün bana öyle demiştim, değil mi? Mükemmel."
?flag:ucak_9b vecihi mutlu "9-B. Hepimiz. Herkesin adı içinde. Mükemmel."
?flag:ucak_ikinci vecihi mutlu "İkinci! Hah! Bütün dünya bu adla birinci olan uçağı konuşacak. Mükemmel."
clear
show abdullah mutlu
abdullah mutlu "Bütçe geri döndü. Reform başladı. Laboratuvarlar artık herkese açık."
abdullah notr "Söylemiştim, bütçe vardı. Sadece doğru yere gitmiyordu."
?flag:reform_destek abdullah mutlu "O gün konferans salonunda elini ilk kaldıran sendin. Unutmadım."
show mehmet mutlu
mehmet mutlu "Ben de bir şey söylemek istiyorum. Yeni dönemde bir takıma girdim."
mehmet notr "Kendi adımla. Gizli dosya yok, kafede zarf yok. Kendi adım."
mehmet mutlu "Bunu uzun zamandır söyleyemiyordum."
?flag:ali_destek ali mutlu "O gün bahçede ne yaptığını herkes gördü, {name}. Saygı böyle kazanılır. Bağırarak değil, doğru yerde durarak."
?!flag:ali_destek ali notr "Son bir tavsiye, {name}: Başarı paylaşıldıkça büyür. Bunu hiç unutma."
clear
show selim mutlu
selim mutlu "Herkes toplansın! Sınıf fotoğrafı! Agah, havuzdan çık artık!"
agah mutlu "Islakken daha fotojenik oluyorum!"
selim mutlu "{name}, ortaya geç. Bu fotoğraf senin."
choice "Fotoğrafta yanında kim dursun?"
  * "Musa" flag:foto_musa -> e_good_3
  * "Mehmet" flag:foto_mehmet -> e_good_3
  * "Vecihi" flag:foto_vecihi -> e_good_3

== e_good_3
?flag:foto_musa musa mutlu "Ortaokuldan beri her fotoğrafta yan yanayız. Bu da öyle olsun."
?flag:foto_mehmet mehmet mutlu "İlk kez bir fotoğrafın ortasındayım. Arkasında, kenarında değil. Ortasında."
?flag:foto_vecihi vecihi mutlu "Bu fotoğrafta ikinci değilim. Yan yanayız. Eşitiz."
"Flaş patlıyor. Bir an, bütün sınıf aynı karede."
clear
"Akşam. Bahçede güneş batıyor. Herkes gitmiş. Sadece sen ve Musa kaldınız."
show musa notr
musa notr "Biliyor musun, bu hafta seni kaybedeceğim diye çok korktum."
musa dusunceli "Yeni arkadaşlar, efsaneler, yarışmalar... Hepsi o kadar parlaktı ki. Ben yanlarında sönük kaldım sandım."
musa mutlu "Kıskandım da. İtiraf ediyorum. Ama sen hep geri geldin."
musa mutlu "En yakın arkadaşım hâlâ sensin. Dört yıl oldu. Lise bitene kadar dört yıl daha?"
me "Dört yıl daha. Hatta fazlası."
"Telefonun titriyor."
phone mehmet "Bu sefer doğru yaptın. Defteri kapatabilirim."
clear
bg sinif
"Son ders. Sınıf her zamankinden sessiz."
show ataturk notr
ataturk notr "Çocuklar. Bu yılın son dersi. Size uzun bir nutuk atmayacağım, merak etmeyin."
ataturk dusunceli "Sadece size bir şey okumak istiyorum. Belki şimdi tam anlamazsınız. Büyüdükçe daha iyi anlayacaksınız."
ataturk kararli "'Ey Türk gençliği! Birinci vazifen, Türk istiklalini, Türk Cumhuriyetini, ilelebet muhafaza ve müdafaa etmektir.'"
ataturk dusunceli "Vazife kelimesi sizi korkutmasın. Bu, birilerinin size verdiği bir emir değil. Birbirinize verdiğiniz bir söz."
ataturk notr "Bu hafta birbirinizi korudunuz. Ali'yi, Vecihi'yi, Musa'yı, Abdullah'ı. İşte vazife bu. Küçük başlar, büyür."
"Tebeşiri alıp tahtaya, ilk günkü cümlenin altına tek bir satır daha yazıyor."
ataturk kararli "'İstikbal göklerdedir.'"
ataturk notr "Gelecek göklerde, çocuklar. Sizin uçaklarınızda, sizin hayallerinizde. Ama oraya kimse tek başına uçmaz. Bunu bu hafta hepiniz öğrendiniz."
?flag:ucak_ortak headline "Hürkuş-Demirağ yapımı 'Ortak' ilk uçuşunu tamamladı"
?flag:ucak_9b headline "Hürkuş-Demirağ yapımı '9-B' ilk uçuşunu tamamladı"
?flag:ucak_ikinci headline "Adı 'İkinci' olan uçak, rekor uçuşla birinci oldu"
headline "Ali Çelikten havacılık akademisinin onur konuğu"
?flag:sizinti_yonetim headline "Öğrencilerin başlattığı eşit eğitim programı 20. yılında"
headline "Mühendis Mehmet yeni projesini kendi adıyla imzaladı"
headline "Agah'ın 'Reddedilenler Kulübü' bugün binlerce üyeye ulaştı"
headline "Eski 9-B fotoğrafı: En ön sırada {name}"
news "Yirmi yıl sonra" "Efsane oldular. Ve sen hepsinin yanındaydın."
end good

# ======================================================================
#                              NÖTR SON
# ======================================================================
== ending_neutral
music huzun
clear
bg bahce
cutscene son_gun_notr "Son gün töreni. Herkes sahnede, ama gruplar ayrı ayrı duruyor."
"Akşamüstü. Son gün töreni. Bahçe süslenmiş. Ama kalabalık gruplara ayrılmış. Herkes kendi köşesinde."
"Hoparlör: Yılın en başarılı öğrencisi... Vecihi Hürkuş!"
show vecihi mutlu
"Alkışlar var, ama az. Vecihi sahneye çıkıyor. Ödülünü alıyor. Gülümsüyor."
"Sonra etrafına bakıyor. Kimi aradığını biliyorsun. Yanında kimse yok."
vecihi notr "Her şeyi tek başıma yaptım bu hafta. Motor, kanat, tasarım. Kimse yardım etmedi."
vecihi dusunceli "Birinci oldum. Hayatımda ilk kez. Hep bunu hayal ederdim."
vecihi uzgun "Ama nedense düşündüğüm kadar güzel değilmiş."
?flag:vecihi_korudu vecihi notr "O ilk gün için sağ ol, ortak. Müdürün odasında. Sonrası... neyse. Herkes kendi yoluna gitti."
?flag:vecihi_ihbar "Vecihi sahneden inerken yanından geçiyor. Sana bakmıyor bile."
show ataturk notr
ataturk notr "Tebrikler, Vecihi. Her şeyi tek başına yaptın. Bu az şey değil."
"Atatürk sana dönüyor. Kısa bir baş selamı. Ne sıcak, ne soğuk."
ataturk dusunceli "{name}. Bu hafta çok şey yaptın. Bazıları güzeldi. Bazıları... değildi."
ataturk notr "Elinden geleni yaptın mı, bunu sadece sen bilirsin."
clear
show agah notr
"Agah son gün gösterisini yapıyor. Karton kanatlar, okul basamakları."
"Bu sefer kusursuz süzülüyor. Havuzun üstünden geçip çimlere yumuşacık iniyor."
"Ama kimse izlemiyor. Herkes kendi telefonunda, kendi derdinde."
agah uzgun "Gördünüz mü? Uçtum! ...Kimse görmedi mi?"
hide agah
show abdullah notr
abdullah notr "Reformum reddedildi. Okul yönetimi bütçe iddialarımı da reddetti. Delil yetersiz, dediler."
abdullah dusunceli "Ama vazgeçmiyorum. Bazı şeyler okulda değişmiyorsa, dışarıda değiştirilir."
show mehmet notr
abdullah notr "Mehmet'le okul dışında bir atölye kuruyoruz. Sistem değişmiyorsa kendi sistemimizi kurarız."
mehmet notr "Selim de geliyor. Tezgâhımı hâlâ saklıyormuş."
?flag:sizinti_uyari abdullah dusunceli "Sana söylediklerimi unutma, {name}. O gün bahçede. Daha geç değil. Hiçbir zaman çok geç değildir."
?flag:mehmet_takip jump e_neutral_mehmet
jump e_neutral_musa

== e_neutral_mehmet
music gizem
clear
bg atolye
"Tören bittikten sonra telefonun titriyor."
phone mehmet "Atölyeye gel. Bir kereliğine. Abdullah'a söyleme."
"Yeni atölyeleri koridorun sonundaki boş bir sınıf. Tezgâhlar, aletler, yarım projeler. Selim'in tezgâhı köşede."
show mehmet notr
mehmet notr "Geldin. Gelmeyebilirdin. Bazı zaman çizelgelerinde gelmiyorsun."
me "Yine şu zaman çizelgesi lafı."
mehmet dusunceli "Biliyorum. Gitmeden önce sana bir şey göstermek istedim. O gün kafenin önünde sorduğun soruya cevap."
"Eski, kalın defteri açıyor. Sayfaları hızla çeviriyor. Bir sayfada duruyor."
"Sayfada siyah beyaz, yıpranmış bir fotoğraf. Eski bir uçağın önünde duran bir adam."
"Yüzü... tanıdık. Çok tanıdık. Bugün sahnede ödül alan birinin yüzü. Ama yaşlı. Ve yüz yıl önce çekilmiş."
me "Bu... bu Vecihi mi?"
mehmet notr "Diğer sayfalarda başkaları da var. Nuri, Ali. Hatta bir öğretmen."
mehmet dusunceli "Ben bunları ilk geldikleri gün buldum. Kütüphanede, bir tarih kitabında. Ertesi gün kitap rafta yoktu. Ama fotoğraflar defterimde kaldı."
me "Ne demek bu? Onlar kim? Biz neredeyiz?"
mehmet dusunceli "Henüz değil."
mehmet notr "Belki başka bir zaman çizelgesinde. Belki herkesi bir arada tuttuğun bir yılda. O zaman defteri sonuna kadar okursun."
"Defteri kapatıyor. Kapıyı gösteriyor."
mehmet notr "Gitme zamanı, {name}. Bir dahaki sefere."
jump e_neutral_musa

== e_neutral_musa
music huzun
clear
bg bahce
"Akşam olmak üzere. Bahçe boşalıyor."
show musa uzgun
musa uzgun "{name}. Bir dakika."
musa notr "Bunu yıllardır söyleyemedim. Ama bugün okulun son günü. Bugün söylemezsem hiç söyleyemem."
musa kizgin "Ortaokuldan beri yanındaydım. Her gün. Her proje. Her saçma roket."
musa kizgin "Sonra yenileri geldi. Vecihi, Nuri, Ali. Ve ben birden arka plana düştüm. Fark etmedin bile."
musa uzgun "Kıskandım. Hâlâ kıskanıyorum. Bunu söylemek bile utandırıyor beni."
musa uzgun "Ben senin için hep ikinci tercih miydim? Vecihi gibi. Hep ikinci."
"Musa cevap bekliyor. Gözleri dolmuş ama ağlamıyor. Musa hiç ağlamazdı."
choice "Musa cevap bekliyor."
  * "Haklısın. Seni ihmal ettim. Özür dilerim." musa+1 -> e_neutral_kabul
  * "Herkes değişir, Musa." musa-1 -> e_neutral_ret

== e_neutral_kabul
me "Haklısın. Yeni insanlar, yeni heyecanlar... Seni hep orada olacak biri gibi gördüm. Bu yüzden ihmal ettim. Özür dilerim."
musa notr "...Teşekkürler."
musa dusunceli "Bunu duymak istiyordum. Sadece bunu."
musa mutlu "Her şey düzelmeyecek. Biliyorum. Ama bu bir başlangıç."
jump e_neutral_son

== e_neutral_ret
me "Herkes değişir, Musa. Ben de değiştim. Sen de değişmelisin."
musa uzgun "Haklısın. Herkes değişir."
musa notr "Sadece sen değişirken beni de yanında götürürsün sanmıştım."
jump e_neutral_son

== e_neutral_son
"Güneş batıyor. Musa ile bahçede yan yana duruyorsunuz. Okulun duvarları turuncuya boyanıyor."
"Aranızda küçük bir mesafe var. Bir adımlık. Ama ikiniz de o adımı atmıyorsunuz."
show ali notr
ali notr "Daha bitmedi, {name}. Bunu sana söylemek istedim."
ali dusunceli "Asıl yol okuldan sonra başlıyor. Okulda verdiğin kararlar seni tanımlamak zorunda değil. Sonrakiler tanımlar."
hide ali
"Telefonun titriyor."
phone mehmet "Bazı insanlar bu sınıfa hiç ait değildi. Fark ettin mi? Peki ya sen?"
choice "Mehmet'e ne yazacaksın?"
  * "Haklıydın." -> e_neutral_m1
  * "Bir dahaki sefere." -> e_neutral_m2

== e_neutral_m1
phone mehmet "Biliyorum. Ben de bir zamanlar fark etmiştim. İlk fark ettiğimde ben de senin kadar şaşırmıştım."
jump e_neutral_gazete

== e_neutral_m2
phone mehmet "Bir dahaki sefer. Zaman çizelgesi hep orada. Ben de hep burada olacağım."
jump e_neutral_gazete

== e_neutral_gazete
headline "Vecihi Hürkuş tek başına yaptığı uçakla rekor kırdı"
headline "Demirağ fabrikası finansal zorluklarla mücadele ediyor"
headline "{name} havacılıkta sağlam bir kariyer kurdu. Sayfa 9."
headline "Mehmet, Abdullah ve Selim'in bağımsız atölyesi ilk prototipini tanıttı"
headline "Küçük haber: Okul yönetimi bütçe iddialarını reddetmişti"
news "Yirmi yıl sonra" "Başardın. Bazıları neredeyse başarıyordu. Başka bir yol var mıydı?"
end neutral

# ======================================================================
#                              KÖTÜ SON
# ======================================================================
== ending_bad
music kotu
clear
bg bahce
cutscene son_gun_kotu "Son gün töreni. Sahnede tek bir kişi var: sen. Alkışlar zorunlu ve soğuk."
"Akşamüstü. Son gün töreni. Bahçe süslenmiş. Her yerde senin fotoğrafın."
"Okulun girişindeki dev afişte sen. Kupayla. Yalnız."
"Kupa senin. Burs senin. Gazetelerin birinci sayfası senin. Müdür her toplantıda senden bahsediyor."
"Hoparlör adını okuyor. Sahneye çıkıyorsun. Alkışlar geliyor. Ama alkışlar... düz. Zorunlu. Soğuk."
?flag:tasarim_calindi "Vecihi'nin tasarımları okulun koridorunda senin adınla sergileniyor. Kavisli kanatlar. Onun itirazlarını kimse dinlemedi."
?flag:tasarim_calindi "Vecihi bugün törende yok. Yarışmadan sonra okulu bıraktı. Kimse nereye gittiğini sormadı."
?flag:abdullah_sustu "Abdullah'ın sandalyesi boş. Belgeleri panodan indirildiğinden beri okula gelmiyor."
?flag:abdullah_sustu "Herkes haklı olduğunu biliyordu. Kimse bir şey söylemedi."
?flag:musa_cikti "Musa ve Selim'in planı işe yaramadı. Kablolar düzeltildi. Yönetim seni korudu."
?flag:musa_cikti "Kalabalığın en arkasında Mehmet duruyor. Defteri elinde. Sana bakıyor. Hiç gözünü kırpmadan."
show nuri kizgin
nuri kizgin "Tebrikler {name}. Fabrikam hiç kurulamadı. Bütün sponsorlar senin takımına gitti."
nuri dusunceli "Ama sana bir şey söyleyeyim. Bu okul bitiyor. Müdür seni sonsuza kadar koruyamayacak."
nuri kizgin "Dışarıda karşılaşacağız. Ve orada senin adına yalan söyleyecek kimse olmayacak."
clear
"Agah gösterisini yapmıyor. Karton kanatları bir köşede duruyor, katlanmış."
show agah notr
agah notr "Bu hafta gülecek bir şey bulamadım. İlk kez."
hide agah
show ataturk notr
"Sahneden inerken Atatürk'ün önünden geçiyorsun."
"Elini uzatıyorsun. Bütün öğretmenler gibi seni tebrik etmesini bekliyorsun."
"Seni tebrik etmiyor. Elini sıkmıyor. Sadece yüzünü çeviriyor."
"Pencerenin önündeki o konuşmayı hatırlıyorsun. 'Sana güveniyorum. Hâlâ.'"
hide ataturk
show ali notr
ali notr "Sana bir tavsiye vereceğim, {name}. Son tavsiyem. Senin işine karışmayacağım, merak etme."
ali dusunceli "Başarı, yanında kimse kalmadığında da başarı mıdır? Bunu bir gün kendine sor. Bugün değil. Bir gün."
hide ali
clear
show musa notr
"Tören biterken Musa önünden geçiyor. Bir an duruyor."
musa notr "Biliyor musun, dört yıl boyunca seni tanıdığımı sandım."
musa uzgun "Ortaokuldaki sen olsaydın, bu hale gelmezdin."
choice "Musa gitmek üzere."
  * "Özür dilerim, Musa." -> e_bad_ozur
  * "Hiçbir şey söyleme." -> e_bad_sessiz

== e_bad_ozur
me "Özür dilerim, Musa. Gerçekten."
"Musa bir an duruyor. Arkasını dönmeden."
"Omuzları bir saniye gevşiyor. Sanki dönecekmiş gibi."
musa uzgun "Çok geç."
"Sonra yürümeye devam ediyor."
jump e_bad_son

== e_bad_sessiz
"Hiçbir şey söylemiyorsun."
"Musa bekliyor. Bir saniye. İki saniye. Sonra başını sallayıp gidiyor."
"Arkasından bakıyorsun. Selim kapıda onu bekliyor. İkisi birlikte uzaklaşıyor."
jump e_bad_son

== e_bad_son
clear
bg bos_sinif
"Herkes gittikten sonra sınıfa dönüyorsun. Neden bilmiyorsun."
"Sıralar boş. Pencereler kapalı. Güneş çoktan batmış."
"Vecihi'nin sırası. Çantasındaki karbüratörü ilk gün yere bırakırken ne kadar dikkat etmişti."
"Abdullah'ın sırası. Her zaman en düzenli olan."
"Musa'nın sırası. Senin yanındaki. Dört yıldır senin yanındaki."
"Hepsi boş."
"Tahtada hâlâ ilk günün cümlesi duruyor. 'Hayatta en hakiki mürşit ilimdir.' Hafta boyunca kimse silmedi."
"Telefonun titriyor."
phone mehmet "Yine aynı son. Kaçıncı kez, biliyor musun? Ben biliyorum."
phone mehmet "Tekrar dene."
headline "{name}: okul tarihinin en başarılı öğrencisi"
headline "Yıllar sonra bulunan çizimler: Vecihi Hürkuş adını kimse hatırlamıyor"
headline "Demirağ fabrika projesi hiç başlamadı"
headline "Eski öğrenciler okul yıllarını anlatmak istemiyor"
news "Yirmi yıl sonra" "Her şeye sahipsin. Yanında kimse yok."
"Zirveye asansörle çıktıysan orada hep yalnız olursun."
stare ataturk kizgin
end bad
`
};

/* =====================================================================
   0. GECE — üç son da görüldükten sonra ana menüde açılır.
   ===================================================================== */
window.GAME.night0 = {
  bookTitle: 'Tarih 9 · Ünite 6: Türk Havacılığının Öncüleri',
  homework: 'Tarih ödevi: Sayfa 112–117 oku, testi çöz.',
  pages: [
    { no: 112, title: 'Göklere İlk Adım', img: null, text: [
      'Yirminci yüzyılın başında uçak, dünyanın en yeni ve en cesur icatlarından biriydi. İlk motorlu uçuşlardan yalnızca birkaç yıl sonra, Osmanlı Devleti de havacılığa yatırım yapmaya başladı.',
      '1912 yılında İstanbul\'da Yeşilköy\'de bir havacılık okulu açıldı. Burada yetişen ilk pilotlar, çoğu zaman eski ve bakımsız uçaklarla, büyük tehlikeleri göze alarak uçtu.',
      'Bu ünitede, imkânsız görüneni deneyen üç öncüyü tanıyacaksınız: kendi uçağını yapan bir pilot, bir uçak fabrikası kuran bir girişimci ve ilk siyahi askerî pilotlardan biri olan bir havacı.' ] },
    { no: 113, title: 'Vecihi Hürkuş', img: 'art/book/vecihi_b.webp', text: [
      'Vecihi Hürkuş 1896\'da İstanbul\'da doğdu. Birinci Dünya Savaşı\'nda ve Kurtuluş Savaşı\'nda pilot olarak görev yaptı.',
      'Savaştan sonra İzmir\'de, hurdaya ayrılmış uçakların parçalarını da kullanarak kendi uçağını tasarladı. Vecihi K-VI adını verdiği bu uçak, Türkiye\'de tasarlanıp yapılan ilk uçak olarak kabul edilir. 1925\'in ocak ayında bu uçakla havalandı.',
      'Ancak uçuş için resmî izin almadığı için ceza aldı. Hürkuş yılmadı; sonraki yıllarda yeni uçaklar tasarladı ve bir sivil havacılık okulu kurdu.' ] },
    { no: 114, title: 'Nuri Demirağ', img: 'art/book/nuri_a.webp', text: [
      'Nuri Demirağ 1886\'da Sivas\'ın Divriği ilçesinde doğdu. Demiryolu yapımında üstlendiği işlerle tanındı; soyadı da bu demir yollarından gelir.',
      '1930\'larda İstanbul\'da bir uçak fabrikası kurdu ve Yeşilköy\'de bir havaalanı yaptırdı. Fabrikada Nu.D.36 adlı bir eğitim uçağı ile Nu.D.38 adlı bir yolcu uçağı üretildi.',
      'Beklediği siparişleri alamayan fabrika bir süre sonra kapandı. Yine de Demirağ, Türkiye\'de özel havacılık sanayisinin ilk büyük girişimcisi olarak hatırlanır.' ] },
    { no: 115, title: 'Ali Çelikten', img: 'art/book/ali_a.webp', text: [
      'Ali Çelikten 1883\'te İzmir\'de, Afrika kökenli bir ailede doğdu. Gençliğinde denizcilik yaptı.',
      'Daha sonra havacılık eğitimi aldı ve Osmanlı ordusunda pilot oldu. Bugün dünyanın ilk siyahi askerî pilotlarından biri olarak anılır.',
      'Önyargılarla dolu bir dönemde, kendini sözle değil işiyle kanıtladı. Hikâyesi, cesaretin her zaman yüksek sesle konuşmadığını hatırlatır.' ] },
    { no: 116, title: 'Ünite Değerlendirme · 1', quiz: [0, 1] },
    { no: 117, title: 'Ünite Değerlendirme · 2', quiz: [2, 3] }
  ],
  quiz: [
    { q: 'Türkiye\'de tasarlanıp yapılan ilk uçak olarak kabul edilen uçak hangisidir?', a: ['Nu.D.38', 'Vecihi K-VI', 'Nu.D.36', 'Yeşilköy-1'] },
    { q: 'Vecihi Hürkuş, 1925\'teki uçuşundan sonra neden ceza aldı?', a: ['Uçağı düşürdüğü için', 'Yarışmayı kaybettiği için', 'Resmî izin almadan uçtuğu için', 'Uçağı sattığı için'] },
    { q: 'Nuri Demirağ\'ın fabrikasında üretilen yolcu uçağının adı nedir?', a: ['Nu.D.38', 'Vecihi XIV', 'K-VI', 'Tayyare-2'] },
    { q: 'Ali Çelikten hangi şehirde doğmuştur?', a: ['Sivas', 'İstanbul', 'Ankara', 'İzmir'] }
  ],
  chatTitle: 'Atölye Ekibi',
  chatMembers: 'Abdullah, Mehmet, Musa, Selim, Sen',
  chatMembersAfter: 'Abdullah, Musa, Selim, Sen ve 1 kişi daha',
  firstAfter: 20, every: 15,
  /* Her satır bir "patlama": 15 saniyede bir gelir */
  bursts: [
    [['sys','22:41'],['selim','tarih ödevini yapan var mı'],['musa','ödev mi vardı']],
    [['selim','MUSA'],['selim','havacılık ünitesi. 112-117 + test'],['musa','pazar akşamı bunu öğrenmek 😭']],
    [['me','ben şu an yapıyorum'],['me','vecihi hürkuş sayfasındayım'],['mehmet','en güzel sayfa o'],['mehmet','K-VI\'nın kanatlarına bakın bi, hurdadan yapılmış ve uçmuş 🥲']],
    [['abdullah','Mehmet, sen bu kitabı ödevden önce ezberlemişsindir zaten.'],['mehmet','ezber değil sevgi 😌'],['selim','yarın atölyede bi K-VI maketi yapalım mı'],['mehmet','tezgâhımı şimdiden hazırladım']],
    [['musa','ya bi şey sorcam'],['musa','okulun sitesine baktınız mı bugün'],['selim','hayır ne oldu']],
    [['musa','duyurularda bişey var'],['musa','\'sınıf listeleri bu gece güncellenecektir\' yazıyo'],['abdullah','Okulun son haftasında mı?']],
    [['musa','aynen son haftada'],['selim','dalga mı geçiyolar'],['selim','okulun bitmesine 5 gün var'],['me','ciddi misin']],
    [['mehmet','baktım'],['mehmet','gerçekten yazıyor'],['mehmet','yayınlanma saati 00.00 görünüyor ama'],['mehmet','saat daha 22.50']],
    [['abdullah','Sistem hatasıdır muhtemelen.'],['selim','abdullah \'muhtemelen\' dediğinde hiç rahatlamıyorum nedense'],['abdullah','Bunu ilk defa söyleyen sensin. Not ediyorum.']],
    [['musa','bi de duydunuz mu'],['musa','tarih hocası gidiyomuş'],['me','hilal hoca mı?'],['musa','aynen']],
    [['musa','yarından itibaren yerine biri gelcekmiş'],['selim','son hafta için mi??'],['musa','bilmiyorum annem veliler grubunda gördü'],['me','hilal hocaya veda bile edemedik']],
    [['abdullah','Veliler grubundaki bilgiler genelde yanlış çıkar.'],['musa','ama bu sefer müdür yazmış'],['mehmet','kim geliyormuş?']],
    [['musa','isim yok'],['musa','sadece \'çok değerli bir öğretmenimiz\' yazıyo'],['selim','korkutucu derecede belirsiz'],['mehmet','çok değerli bir öğretmen... son hafta için... ilginç']],
    [['abdullah','Pazartesi Hilal Hoca\'ya bir kart yazalım. Hepimiz imzalarız.'],['musa','abdullah her şeyi düzgün yapmaya çalışan bi insan'],['abdullah','Birinin yapması lazım.'],['me','ben kartı çizerim']],
    [['selim','sınıflar karışırsa ne olcak peki'],['selim','ben sınıfımı seviyorum ya'],['musa','{name} ile aynı sınıfa düşmezsem isyan ederim'],['me','merak etme aynı sınıfa düşeriz']],
    [['mehmet','benim için sınıf fark etmez'],['mehmet','atölye ve kulüpler aynı kaldıkça'],['mehmet','bu arada havacılık kulübünün yaz kampı başvurum onaylandı 🚀'],['selim','LETS GOOOO']],
    [['musa','tebrikler kankaaa'],['abdullah','Tebrikler Mehmet. Hak ettin.'],['mehmet','teşekkürler 😊'],['mehmet','yazın planör yapacağız. selim sen de gel']],
    [['selim','planör mü'],['selim','motoru olmayan uçak mı yani'],['mehmet','motoru olmayan ama süzülen. çok daha zarif'],['selim','tamam ikna oldum']],
    [['sys','23:31'],['musa','{name} test kaç soru'],['me','4 soru'],['musa','4 soru için 6 sayfa okumak mı ya']],
    [['selim','vecihi hürkuş\'un neden ceza aldığını bilen var mı'],['mehmet','izinsiz uçtuğu için 😄'],['mehmet','efsane adam'],['abdullah','Mehmet, kopya vermek yok.'],['mehmet','bu kopya değil tarih sevgisi']],
    [['mehmet','ya garip bi şey oldu'],['mehmet','sitesine tekrar girdim'],['mehmet','kulüp listelerinde benim adım yanıp sönüyor']],
    [['selim','nasıl yanıp sönüyor'],['mehmet','bilmiyorum'],['mehmet','bi var bi yok'],['musa','site bozuk herhalde']],
    [['mehmet','olabilir'],['mehmet','ama başka kimsenin adı yanıp sönmüyor'],['abdullah','Yarın okulda sorarız. Kafana takma.']],
    [['sys','23:47'],['mehmet','bi şey daha'],['mehmet','kitabı açın. 113. sayfa. fotoğraflara bakın'],['me','neden']],
    [['mehmet','sanki biraz soluklaşmışlar'],['mehmet','sanki biri silgiyle üstlerinden geçmiş gibi'],['selim','mehmet gece yarısı beni korkutmayı bırak'],['musa','ben artık ışığı açtım']],
    [['mehmet','pardon 😅'],['mehmet','yorgunum herhalde'],['mehmet','iyi geceler herkese. yarın görüşürüz'],['mehmet','aynı sınıfta olsak da olmasak da']],
    [['selim','iyi geceler'],['musa','iyi geceler'],['abdullah','İyi geceler. Pazartesi kartı unutmayın.']],
    [['musa','{name} hala test mi çözüyosun'],['musa','yatıyorum ben bari'],['musa','sabah konuşuruz']]
  ],
  midnight: [
    'Salondaki eski saat çalmaya başlıyor. Bir... iki... üç...',
    'Gece yarısı olmuş...',
  ],
  after: [
    'Telefona bakıyorsun. Grup sohbeti bomboş. Tek bir mesaj bile yok.',
    'Masada açık duran kitap... matematik kitabı. Tarih kitabı değil.',
    'Ne yapıyordum ben? Matematik mi çalışıyordum? Hatırlayamıyorum.'
  ],
  announceTitle: '9/B Duyurular',
  announce: [
    'Değerli 9-B öğrencileri,',
    'Bu hafta tarih derslerinize ben gireceğim. Sınıf listeleri yeniden düzenlendi; yeni listeleri sabah okul panosunda bulacaksınız.',
    'Size bir şey ezberletmeye gelmiyorum. Birlikte düşünmeye geliyorum.',
    'Pazartesi sabahı saat 08.00\'de sınıfta görüşmek üzere. Geç kalmayın.',
    '— Tarih öğretmeniniz'
  ],
  /* Gerçek bir dede saati sesi eklenince:  clockSound: 'art/saat.mp3'  */
  clockSound: 'art/clock.mp3',
  /* Arka plan gece sesi (döngü). Üstüne arabalar ve kedi kavgası eklenir. */
  ambience: 'art/gece.mp3',
  /* Masa için çizim tarzında bir arka plan eklenince:  bg: 'art/oda.jpg'  */
  bg: 'art/oda.jpg',
  creditsSong: 'art/jenerik.mp3',
  credits: [
    ['', 'Pır Pır Havacılık Kulübü'],
    ['Yapım', 'Melikgazi Belediyesi Mehmet Altun Havacılık ve Uzay Bilimleri Mesleki Teknik Anadolu Lisesi', 'big'],
    ['Hikâye', 'Selim Cıngıllıoğlu · Musa Berk Demir'],
    ['Oyuncular', 'Selim Cıngıllıoğlu · Mehmet Emin Bozkurt · Agah Efe Bozkaya · Abdullah Arık · Musa Berk Demir'],
    ['Müzik', 'Abdullah Arık · Agah Efe Bozkaya'],
  ['Müzik kaynakları', 'Alex McCulloch · Technodono · Eldrich Grim · Purrple Cat'],
    ['Geliştirme', 'Selim Cıngıllıoğlu · Mehmet Emin Bozkurt · Claude'],
    ['Teşekkürler', 'Göklere ilk adımı atan herkese'],
    ['', 'İstikbal göklerdedir.']
  ]
};
