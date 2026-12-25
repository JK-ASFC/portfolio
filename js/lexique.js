/* LEONE — 📖 lexique de la vie en résidence dans les langues du site (#/langues/lexique). Marche sans la base partagée.
   Une ligne = une notion, dans l'ordre de ORD. « a~b » dans la dernière colonne : guadeloupéen ~ martiniquais.
   Traductions à faire relire par des voisins dont c'est la langue (dit dans la page). */
(function () {
  "use strict";
  const ORD = ["fr", "en", "es", "pt", "it", "de", "pl", "ru", "uk", "tr", "ar", "hi", "vi", "ms", "zh", "ja", "ko", "ln", "gcf"];
  const NAMES = { en: "English", es: "Español", pt: "Português", it: "Italiano", de: "Deutsch", pl: "Polski", ru: "Русский", uk: "Українська", tr: "Türkçe", ar: "العربية", hi: "हिन्दी", vi: "Tiếng Việt", ms: "Bahasa Melayu", zh: "中文", ja: "日本語", ko: "한국어", ln: "Lingála", gcf: "Kréyòl Gwadloup", "gcf-MQ": "Kréyòl Matinik" };
  const W = {
    log: `la résidence|student residence|la residencia|a residência|la residenza|das Wohnheim|akademik|общежитие|гуртожиток|yurt|السكن|छात्रावास|ký túc xá|kediaman pelajar|宿舍|学生寮|기숙사|ndako ya bayekoli|rézidans-la
la chambre|bedroom|la habitación|o quarto|la camera|das Zimmer|pokój|комната|кімната|oda|الغرفة|कमरा|phòng|bilik|房间|部屋|방|chambre|chanm-la
le loyer|rent|el alquiler|a renda|l'affitto|die Miete|czynsz|арендная плата|орендна плата|kira|الإيجار|किराया|tiền thuê nhà|sewa|房租|家賃|월세|mbongo ya ndako|lwayé-la
le dépôt de garantie|deposit|la fianza|a caução|la cauzione|die Kaution|kaucja|залог|застава|depozito|مبلغ التأمين|जमानत राशि|tiền đặt cọc|wang cagaran|押金|敷金|보증금|mbongo ya garanti|kosyon-la
le bail|lease|el contrato de alquiler|o contrato de arrendamento|il contratto d'affitto|der Mietvertrag|umowa najmu|договор аренды|договір оренди|kira sözleşmesi|عقد الإيجار|किराया अनुबंध|hợp đồng thuê nhà|perjanjian sewa|租约|賃貸契約|임대차 계약|mokanda ya kofutela ndako|kontra lwayé
l'état des lieux|move-in inventory|el inventario de entrada|a vistoria de entrada|il verbale di consegna|das Übergabeprotokoll|protokół zdawczo-odbiorczy|акт осмотра жилья|акт огляду житла|teslim tutanağı|محضر معاينة السكن|कमरे की स्थिति की सूची|biên bản bàn giao nhà|laporan keadaan bilik|入住检查单|入居時の確認書|입주 상태 확인서|mokanda ya ezalela ya ndako|léta dé lyé
la clé|key|la llave|a chave|la chiave|der Schlüssel|klucz|ключ|ключ|anahtar|المفتاح|चाबी|chìa khóa|kunci|钥匙|鍵|열쇠|fungola|klé-la
la boîte aux lettres|letterbox|el buzón|a caixa de correio|la cassetta delle lettere|der Briefkasten|skrzynka na listy|почтовый ящик|поштова скринька|posta kutusu|صندوق البريد|पत्र पेटी|hộp thư|peti surat|信箱|郵便受け|우편함|sanduku ya mikanda|bwèt a lèt~bwèt lèt
le colis|parcel|el paquete|a encomenda|il pacco|das Paket|paczka|посылка|посилка|kargo paketi|الطرد|पार्सल|bưu kiện|bungkusan|包裹|荷物|택배|kolí|koli-la`,
    quo: `la laverie|laundry room|la lavandería|a lavandaria|la lavanderia|der Waschraum|pralnia|прачечная|пральня|çamaşırhane|غرفة الغسيل|कपड़े धोने का कमरा|phòng giặt|bilik dobi|洗衣房|ランドリー|세탁실|esika ya kosukola bilamba|lavri-la
le lave-linge|washing machine|la lavadora|a máquina de lavar|la lavatrice|die Waschmaschine|pralka|стиральная машина|пральна машина|çamaşır makinesi|الغسالة|वॉशिंग मशीन|máy giặt|mesin basuh|洗衣机|洗濯機|세탁기|masini ya kosukola bilamba|machin a lavé~machin pou lavé
le sèche-linge|dryer|la secadora|a máquina de secar|l'asciugatrice|der Wäschetrockner|suszarka|сушильная машина|сушильна машина|kurutma makinesi|مجفف الملابس|कपड़े सुखाने की मशीन|máy sấy quần áo|mesin pengering|烘干机|乾燥機|건조기|masini ya kokausa bilamba|machin a séché~machin pou séché
la poubelle|bin|el cubo de basura|o caixote do lixo|la pattumiera|der Mülleimer|kosz na śmieci|мусорное ведро|смітник|çöp kutusu|سلة المهملات|कूड़ेदान|thùng rác|tong sampah|垃圾桶|ゴミ箱|쓰레기통|kitunga ya bosoto|poubèl-la
le tri (recyclage)|sorting (recycling)|la separación de residuos|a separação do lixo|la raccolta differenziata|die Mülltrennung|segregacja śmieci|сортировка мусора|сортування сміття|çöp ayrıştırma|فرز النفايات|कचरा अलग करना|phân loại rác|pengasingan sampah|垃圾分类|ゴミの分別|분리수거|kokabola bosoto|triyé poubèl
la cuisine|kitchen|la cocina|a cozinha|la cucina|die Küche|kuchnia|кухня|кухня|mutfak|المطبخ|रसोई|nhà bếp|dapur|厨房|キッチン|주방|kúku|kizin-la
les plaques de cuisson|hob|la placa de cocina|o fogão|il piano cottura|die Kochplatten|płyta kuchenna|варочная панель|варильна поверхня|ocak|موقد الطبخ|चूल्हा|bếp nấu|dapur masak|炉灶|コンロ|가스레인지·인덕션|fulu|plak chofé~plak kuison
le ménage|cleaning|la limpieza|a limpeza|le pulizie|das Putzen|sprzątanie|уборка|прибирання|temizlik|التنظيف|सफ़ाई|dọn dẹp|pembersihan|打扫卫生|掃除|청소|kopetola ndako|nétwayaj
le bruit|noise|el ruido|o barulho|il rumore|der Lärm|hałas|шум|шум|gürültü|الضوضاء|शोर|tiếng ồn|bunyi bising|噪音|騒音|소음|makelele|bwi
la salle commune|common room|la sala común|a sala comum|la sala comune|der Gemeinschaftsraum|sala wspólna|общая комната|спільна кімната|ortak salon|القاعة المشتركة|साझा कमरा|phòng sinh hoạt chung|bilik rekreasi|公共活动室|共用ラウンジ|공용 휴게실|esika ya bato nyonso|sal a tout moun~sal tout moun
emprunter|to borrow|pedir prestado|pedir emprestado|prendere in prestito|ausleihen|pożyczyć|взять на время|позичити|ödünç almak|يستعير|उधार लेना|mượn|meminjam|借用|借りる|빌리다|kodefa|prété`,
    pb: `la fuite d'eau|water leak|la fuga de agua|a fuga de água|la perdita d'acqua|das Wasserleck|wyciek wody|протечка воды|протікання води|su kaçağı|تسرب الماء|पानी का रिसाव|rò rỉ nước|kebocoran air|漏水|水漏れ|누수|mai ezali kotanga|dlo ka koulé
la panne|breakdown|la avería|a avaria|il guasto|der Defekt|awaria|поломка|поломка|arıza|العطل|खराबी|hỏng hóc|kerosakan|故障|故障|고장|eloko ekufi|pàn-la
le chauffage|heating|la calefacción|o aquecimento|il riscaldamento|die Heizung|ogrzewanie|отопление|опалення|ısıtma|التدفئة|हीटिंग|hệ thống sưởi|pemanas|暖气|暖房|난방|chauffage|chofaj-la
la serrure|lock|la cerradura|a fechadura|la serratura|das Schloss|zamek|замок|замок|kilit|القفل|ताला|ổ khóa|mangga pintu|门锁|錠前|자물쇠|serrure|sérir-la
l'alarme incendie|fire alarm|la alarma de incendios|o alarme de incêndio|l'allarme antincendio|der Feueralarm|alarm pożarowy|пожарная тревога|пожежна тривога|yangın alarmı|إنذار الحريق|आग का अलार्म|chuông báo cháy|penggera kebakaran|火警警报|火災報知器|화재경보기|alarme ya moto|alam difé
la sortie de secours|emergency exit|la salida de emergencia|a saída de emergência|l'uscita di emergenza|der Notausgang|wyjście ewakuacyjne|аварийный выход|аварійний вихід|acil çıkış|مخرج الطوارئ|आपातकालीन निकास|lối thoát hiểm|pintu kecemasan|紧急出口|非常口|비상구|porte ya kobima na likama|pòt sékou
les pompiers (18)|fire brigade (18)|los bomberos (18)|os bombeiros (18)|i vigili del fuoco (18)|die Feuerwehr (18)|straż pożarna (18)|пожарные (18)|пожежники (18)|itfaiye (18)|رجال الإطفاء (18)|दमकल (18)|lính cứu hỏa (18)|bomba (18)|消防队（18）|消防（18）|소방서 (18)|ba pompiers (18)|ponpyé (18)
Au secours !|Help!|¡Socorro!|Socorro!|Aiuto!|Hilfe!|Pomocy!|Помогите!|Допоможіть!|İmdat!|النجدة!|बचाओ!|Cứu tôi với!|Tolong!|救命！|助けて！|도와주세요!|Bosalisa ngai!|Anmwé !`,
    pap: `le justificatif de domicile|proof of address|el justificante de domicilio|o comprovativo de morada|la prova di residenza|der Wohnsitznachweis|potwierdzenie adresu|подтверждение адреса|підтвердження адреси|ikametgâh belgesi|إثبات السكن|पते का प्रमाण|giấy chứng minh chỗ ở|bukti alamat|住址证明|住所証明|거주 증명서|mokanda ya esika ofandaka|papyé ladrès
le titre de séjour|residence permit|el permiso de residencia|a autorização de residência|il permesso di soggiorno|der Aufenthaltstitel|karta pobytu|вид на жительство|посвідка на проживання|oturma izni|تصريح الإقامة|निवास परमिट|giấy phép cư trú|permit kediaman|居留证|滞在許可証|체류증|mokanda ya kofanda|kat a séjou~kat séjou
l'aide au logement (APL)|housing benefit|la ayuda al alquiler|o apoio à habitação|il contributo per l'affitto|das Wohngeld|dodatek mieszkaniowy|жилищное пособие|житлова допомога|kira yardımı|إعانة السكن|आवास सहायता|trợ cấp nhà ở|bantuan perumahan|住房补贴|住宅手当|주거 보조금|lisalisi ya ndako|èd pou lojman
l'assurance|insurance|el seguro|o seguro|l'assicurazione|die Versicherung|ubezpieczenie|страховка|страхування|sigorta|التأمين|बीमा|bảo hiểm|insurans|保险|保険|보험|assurance|lasirans
la carte Vitale|health insurance card|la tarjeta sanitaria francesa|o cartão de saúde francês|la tessera sanitaria francese|die französische Gesundheitskarte|francuska karta zdrowia|карта медстрахования|картка медстрахування|Fransız sağlık kartı|بطاقة التأمين الصحي|स्वास्थ्य बीमा कार्ड|thẻ bảo hiểm y tế|kad insurans kesihatan|医保卡|健康保険カード|건강보험 카드|karte ya kolongono|kat vital
le médecin traitant|regular doctor|el médico de cabecera|o médico de família|il medico curante|der Hausarzt|lekarz rodzinny|лечащий врач|сімейний лікар|aile hekimi|الطبيب المعالج|नियमित डॉक्टर|bác sĩ gia đình|doktor tetap|主治医生|かかりつけ医|주치의|monganga na yo|doktè a-w~doktè-w
la bourse|student grant|la beca|a bolsa de estudo|la borsa di studio|das Stipendium|stypendium|стипендия|стипендія|burs|المنحة الدراسية|छात्रवृत्ति|học bổng|biasiswa|助学金|奨学金|장학금|bourse|bous-la`,
    soc: `Bonjour|Hello|Hola|Olá|Buongiorno|Guten Tag|Dzień dobry|Здравствуйте|Добрий день|Merhaba|مرحباً|नमस्ते|Xin chào|Selamat sejahtera|你好|こんにちは|안녕하세요|Mbote|Bonjou
Merci|Thank you|Gracias|Obrigado / obrigada|Grazie|Danke|Dziękuję|Спасибо|Дякую|Teşekkürler|شكراً|धन्यवाद|Cảm ơn|Terima kasih|谢谢|ありがとう|감사합니다|Matondo|Mèsi
S'il te plaît|Please|Por favor|Por favor|Per favore|Bitte|Proszę|Пожалуйста|Будь ласка|Lütfen|من فضلك|कृपया|Làm ơn|Tolong|请|お願いします|부탁합니다|Palado|Souplé
Je ne comprends pas|I don't understand|No entiendo|Não compreendo|Non capisco|Ich verstehe nicht|Nie rozumiem|Я не понимаю|Я не розумію|Anlamıyorum|لا أفهم|मुझे समझ नहीं आया|Tôi không hiểu|Saya tidak faham|我不明白|わかりません|이해하지 못했어요|Nayoki te|An pa ka konprann~Man pa ka konprann
le voisin, la voisine|neighbour|el vecino, la vecina|o vizinho, a vizinha|il vicino, la vicina|der Nachbar, die Nachbarin|sąsiad, sąsiadka|сосед, соседка|сусід, сусідка|komşu|الجار، الجارة|पड़ोसी|hàng xóm|jiran|邻居|隣人|이웃|moto ya pembeni|vwazen, vwazin
la soirée|party|la fiesta|a festa|la festa|die Party|impreza|вечеринка|вечірка|parti|السهرة|पार्टी|buổi tiệc|majlis malam|聚会|パーティー|파티|feti|swaré-la
le rendez-vous|appointment|la cita|o encontro marcado|l'appuntamento|der Termin|umówione spotkanie|встреча|зустріч|randevu|الموعد|मिलने का समय|cuộc hẹn|temu janji|约会 / 预约|待ち合わせ / 予約|약속 / 예약|rendez-vous|randévou-la`
  };
  // une phrase pour les mots propres à la France
  const NOTE = { "le dépôt de garantie": ["Somme rendue au départ si tout est en ordre. On dit aussi « la caution ».", "Money given back when you leave if all is well. Also called “la caution”."], "l'état des lieux": ["Liste de l'état du logement, faite à l'arrivée et au départ.", "A list of the room's condition, made when you arrive and leave."], "l'aide au logement (APL)": ["Versée par la Caf, sous conditions.", "Paid by Caf, under conditions."], "la carte Vitale": ["Carte verte à montrer chez le médecin et à la pharmacie.", "Green card to show at the doctor's and the pharmacy."], "le médecin traitant": ["Le médecin que tu déclares pour être mieux remboursé.", "The doctor you register with to be reimbursed better."], "le justificatif de domicile": ["Un papier qui prouve ton adresse : attestation de logement, facture.", "A paper proving your address: housing certificate, bill."] };
  const CAT = { log: ["🔑 Le logement", "🔑 Housing"], quo: ["🧺 Tous les jours", "🧺 Every day"], pb: ["🚨 Problèmes et urgences", "🚨 Problems and emergencies"], pap: ["📑 Les papiers", "📑 Paperwork"], soc: ["👋 Entre voisins", "👋 Between neighbours"] };
  const ROWS = Object.entries(W).flatMap(([k, txt]) => txt.split("\n").map((l) => ({ k, w: l.split("|") })));
  const tr = (r, lg) => { const x = r.w[ORD.indexOf(lg === "gcf-MQ" ? "gcf" : lg)].split("~"); return lg === "gcf-MQ" && x[1] ? x[1] : x[0]; };
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const KEY = "leone.lexique";
  function render(c, root, bar) {
    const e = c.esc, fr = c.lang() === "fr" || String(c.lang()).startsWith("gcf"), t = (a, b) => (fr ? a : b);
    let lg = c.lang() === "fr" ? "en" : c.lang(), q = ""; try { lg = localStorage.getItem(KEY) || lg; } catch (x) { /* ignore */ } if (!NAMES[lg]) lg = "en";
    const speak = "speechSynthesis" in window;
    root.innerHTML = `${bar}<div class="panel"><p>${e(t("Les mots utiles à la résidence, en français et dans ta langue.", "Useful words for the residence, in French and in your language."))}</p>
      <div class="row"><div class="field"><label for="lqL">${e(t("Ma langue", "My language"))}</label><select id="lqL">${Object.entries(NAMES).map(([k, n]) => `<option value="${k}" ${k === lg ? "selected" : ""}>${e(n)}</option>`).join("")}</select></div>
      <div class="field"><label for="lqQ">${e(t("Chercher un mot", "Find a word"))}</label><input type="search" id="lqQ" autocomplete="off" maxlength="40"></div></div></div><div id="lqOut" aria-live="polite"></div>
      <p class="notice">✍️ ${e(t("Traductions préparées à l'ordinateur, pas encore relues par des personnes dont c'est la langue. Une erreur ? Dis-le aux organisateurs.", "Translations prepared by computer, not yet checked by native speakers. Spotted a mistake? Tell the organisers."))} <a href="#/langues">🗣️ ${e(t("Trouver un voisin pour pratiquer", "Find a neighbour to practise with"))}</a></p>`;
    const draw = () => {
      const s = plain(q.trim()), L = ROWS.filter((r) => !s || plain(`${r.w[0]} ${tr(r, lg)} ${r.w[1]}`).includes(s));
      c.$("#lqOut").innerHTML = Object.keys(CAT).map((k) => { const X = L.filter((r) => r.k === k); return X.length ? `<div class="panel"><h2>${e(CAT[k][fr ? 0 : 1])}</h2><ul class="lq">${X.map((r) => `<li><div><strong lang="fr">${e(r.w[0])}</strong>${NOTE[r.w[0]] ? `<small>${e(NOTE[r.w[0]][fr ? 0 : 1])}</small>` : ""}</div><span lang="${lg}" dir="${lg === "ar" ? "rtl" : "ltr"}">${e(tr(r, lg))}</span>${speak ? `<button type="button" class="icon-btn" data-say="${e(r.w[0])}" aria-label="${e(t("Écouter en français", "Listen in French"))} : ${e(r.w[0])}">🔊</button>` : ""}</li>`).join("")}</ul></div>` : ""; }).join("") || `<div class="empty">${e(t("Aucun mot trouvé.", "No word found."))}</div>`;
    };
    draw();
    c.$("#lqL").onchange = (ev) => { lg = ev.target.value; try { localStorage.setItem(KEY, lg); } catch (x) { /* ignore */ } draw(); };
    c.$("#lqQ").oninput = (ev) => { q = ev.target.value; draw(); };
    c.$("#lqOut").onclick = (ev) => { const b = ev.target.closest("[data-say]"); if (!b) return; const u = new SpeechSynthesisUtterance(b.dataset.say.replace(/\(.*?\)/g, "")); u.lang = "fr-FR"; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); };
  }
  window.LEONE_LEXIQUE = { render, ROWS, ORD, NAMES };
})();
