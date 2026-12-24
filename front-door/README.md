# Front door: where to look first

The addresses of 1099 reference works, free to read, in 397 languages. Nothing here is copied into the library; these are places to go and look.
The same list for a program is [`addresses.json`](addresses.json). To look a word up from here:

```bash
node scripts/look-up.mjs --lang sw "ngoma"            # the addresses to open, in Swahili first
node scripts/look-up.mjs --lang sw --ask "ngoma"      # ask the ones with an open search and list what they answer
```

An encyclopedia says what its writers say. Each row names who runs it, so the reader can weigh where it stands. An article is a lead, not a verdict.

## Reference works outside Wikimedia (297)

Free to read is not free to copy: "Reuse" is what the site itself says, and "unknown" means no terms were found on the pages checked, not that copying is allowed. "About" and "Run by" are a guide to where a work stands, mostly from general knowledge, not read on each site. Notes on single works, including those whose terms bar text mining or AI use, are in `surveyed.json`: read the note before a program visits a site.

| Work | Languages | About | Run by | Reuse |
|---|---|---|---|---|
| [Store norske leksikon](https://snl.no/) (Great Norwegian Encyclopedia) | no, nb, nn | General encyclopedia with sister works (medicine, natural history) | Association owned by Norwegian universities and cultural bodies | free-to-read-only |
| [Norsk biografisk leksikon](https://nbl.snl.no/) (Norwegian Biographical Encyclopedia) | no, nb | National biography of Norway | Foreningen Store norske leksikon (universities' association) | free-to-read-only |
| [Lex.dk](https://lex.dk/) (Lex – Denmark's National Encyclopedia) | da | General encyclopedia plus Danish biography, history, myth | Foreningen lex.dk (Danish universities and cultural bodies) | free-to-read-only |
| [Projekt Runeberg](https://runeberg.org/) (Project Runeberg (incl. Nordisk familjebok)) | sv, no, da, fi | Scanned historic Nordic encyclopedias, biographical dictionaries and literature | Volunteers, Linköping University host | pd |
| [Nordisk familjebok](https://runeberg.org/nf/) (Nordic Family Book (1876-1926)) | sv | Historic general encyclopedia | Volunteers (Project Runeberg) | pd |
| [Svenskt biografiskt lexikon](https://sok.riksarkivet.se/sbl/Start.aspx) (Dictionary of Swedish National Biography) | sv | National biography of Sweden | State (Swedish National Archives) | unknown |
| [Svenskt kvinnobiografiskt lexikon](https://skbl.se/sv) (Biographical Dictionary of Swedish Women) | sv, en | Biographies of Swedish women | University of Gothenburg | open (CC BY) |
| [Uppslagsverket Finland](https://www.uppslagsverket.fi/sv) (Encyclopedia Finland (Swedish)) | sv | Encyclopedia of Finland in Swedish | Foundation (Svenska folkskolans vänner) | unknown |
| [Biografiskt lexikon för Finland](https://www.blf.fi/) (Biographical Dictionary of Finland) | sv | Biographies of Finland | Society of Swedish Literature in Finland | unknown |
| [Kansallisbiografia](https://kansallisbiografia.fi/) (National Biography of Finland) | fi | Finnish national biography | Finnish Literature Society | unknown |
| [Tieteen termipankki](https://tieteentermipankki.fi/wiki/Termipankki:Etusivu) (Helsinki Term Bank for the Arts and Sciences) | fi, sv, en | Scholarly terminology in Finnish | University of Helsinki | open (CC BY-SA 3.0) |
| [Saamelaiskulttuurin ensyklopedia](https://saamelaisensyklopedia.fi/) (Encyclopaedia of Saami Culture) | fi, se, sms, smn, en | Sámi culture and history (address not opened when checked) | University of Helsinki | unknown |
| [Neahttadigisánit](https://sanit.oahpa.no/) (Sámi online dictionaries) | se, sma, smj, sms, smn, no, fi | Sámi dictionaries (address not opened when checked) | UiT The Arctic University of Norway | unknown |
| [Íslensk nútímamálsorðabók](https://islenskordabok.arnastofnun.is/) (Dictionary of Modern Icelandic) | is | Icelandic dictionary | Árni Magnússon Institute (state) | unknown |
| [Eesti Entsüklopeedia](http://entsyklopeedia.ee/) (Estonian Encyclopedia) | et | General encyclopedia (address not opened when checked) | Estonian Encyclopaedia Publishers | unknown |
| [Sõnaveeb](https://sonaveeb.ee/) (Sõnaveeb Estonian dictionary portal) | et, ru, en | Dictionary portal | State (Institute of the Estonian Language) | open (CC BY 4.0) |
| [Nacionālā enciklopēdija](https://enciklopedija.lv/) (National Encyclopedia of Latvia) | lv | General encyclopedia | State (National Library of Latvia) | nc |
| [Tēzaurs](https://tezaurs.lv/) (Tēzaurs Latvian dictionary) | lv | Explanatory dictionary | University of Latvia (IMCS) | unknown |
| [Visuotinė lietuvių enciklopedija](https://www.vle.lt/) (Universal Lithuanian Encyclopedia) | lt | General encyclopedia (address not opened when checked) | State (Science and Encyclopaedia Publishing Centre) | unknown |
| [Lietuvių kalbos žodynas](http://www.lkz.lt/) (Dictionary of the Lithuanian Language) | lt | Historical dictionary | Institute of the Lithuanian Language (state) | unknown |
| [Internetowy Polski Słownik Biograficzny](https://www.ipsb.nina.gov.pl/Home) (Internet Polish Biographical Dictionary) | pl | National biography | State | free-to-read-only |
| [Wirtualny Sztetl](https://sztetl.org.pl/) (Virtual Shtetl) | pl, en, de, he, ru | Jewish local history of Polish lands (address not opened when checked) | POLIN Museum (public-private) | unknown |
| [Encyklopedie dějin města Brna](https://encyklopedie.brna.cz/home-mmb/) (Encyclopedia of the History of Brno) | cs | City history and persons | City of Brno and partners | unknown |
| [Beliana](https://beliana.sav.sk/) (Beliana Slovak encyclopaedia) | sk | General encyclopedia | State (Slovak Academy of Sciences) | open (CC BY-ND, no derivatives) |
| [CoJeCo](https://www.cojeco.cz/) (CoJeCo Czech encyclopedia) | cs | General encyclopedia | Company | free-to-read-only |
| [Biografický slovník českých zemí](https://biography.hiu.cas.cz/wiki/Hlavn%C3%AD_strana) (Biographical Dictionary of the Czech Lands) | cs | National biography | State (Czech Academy of Sciences, Institute of History) | nc |
| [Magyar életrajzi lexikon (MEK)](https://mek.oszk.hu/00300/00355/) (Hungarian Biographical Lexicon) | hu | National biography | State (National Széchényi Library) | nc |
| [A Pallas nagy lexikona (MEK)](https://mek.oszk.hu/00000/00060/) (Pallas Great Lexicon (1893-1900)) | hu | Historic general encyclopedia | State (National Széchényi Library) | nc |
| [Magyar katolikus lexikon](https://lexikon.katolikus.hu/) (Hungarian Catholic Lexicon) | hu | Church and general | Catholic Church in Hungary | unknown |
| [dexonline](https://dexonline.ro/) (dexonline Romanian dictionaries) | ro | Aggregated Romanian dictionaries | Volunteers | open (GPL, part of the data) |
| [Enciclopedia României](http://enciclopediaromaniei.ro/wiki/Enciclopedia_Rom%C3%A2niei) (Encyclopedia of Romania) | ro | Romania, history | Volunteers | unknown |
| [Hrvatska enciklopedija](https://www.enciklopedija.hr/) (Croatian Encyclopedia) | hr | General encyclopedia | State (Miroslav Krleža Institute of Lexicography) | unknown |
| [Hrvatski biografski leksikon](https://hbl.lzmk.hr/Projekt) (Croatian Biographical Lexicon) | hr | National biography | State (Miroslav Krleža Institute of Lexicography) | free-to-read-only |
| [Istrapedia](https://www.istrapedia.hr/) | hr, it | Encyclopedia of Istria | Region of Istria | unknown |
| [Slovenska biografija](https://www.slovenska-biografija.si/) (Slovenian Biography) | sl | National biography | State (Slovenian Academy, ZRC SAZU) | unknown |
| [Fran](https://fran.si/) (Fran, Slovenian dictionaries portal) | sl | Slovenian dictionaries | State (ZRC SAZU) | unknown |
| [Српска енциклопедија](https://srpskaenciklopedija.rs/) (Serbian Encyclopedia) | sr | General encyclopedia | State-backed (Matica srpska, SANU) | unknown |
| [Fjalor i Madh i Gjuhës Shqipe](https://fjalori.online/) (Great Dictionary of the Albanian Language) | sq | Albanian dictionary, opened January 2026 | State (Academy of Sciences of Albania) | free-to-read-only |
| [Дигитален речник на македонскиот јазик](http://drmj.eu/) (Digital Dictionary of the Macedonian Language) | mk | Macedonian dictionary | unknown | unknown |
| [Речник на българския език](https://ibl.bas.bg/rbe/) (Dictionary of the Bulgarian Language) | bg | Bulgarian dictionary | State (Bulgarian Academy of Sciences) | free-to-read-only |
| [Речник на българския език (Читанка)](https://rechnik.chitanka.info/) (Chitanka Bulgarian dictionary) | bg | Bulgarian dictionary | Volunteers | unknown |
| [Енциклопедія Сучасної України](https://esu.com.ua/) (Encyclopedia of Modern Ukraine) | uk | Modern Ukraine | State (National Academy of Sciences of Ukraine) | free-to-read-only |
| [Велика українська енциклопедія](https://vue.gov.ua/) (Great Ukrainian Encyclopedia) | uk | General encyclopedia (address not opened when checked) | State (Encyclopedic Publishing House) | unknown |
| [Internet Encyclopedia of Ukraine](https://www.encyclopediaofukraine.com/) | en | Ukraine and Ukrainians | Canadian Institute of Ukrainian Studies (university) | free-to-read-only |
| [Енциклопедія історії України](https://resource.history.org.ua/cgi-bin/eiu/history.exe?C21COM=F&I21DBN=EIU&P21DBN=EIU) (Encyclopedia of the History of Ukraine) | uk | Ukrainian history | State (Institute of History, NASU) | open (CC BY-SA) |
| [Словник української мови](https://sum.in.ua/) (Dictionary of the Ukrainian Language) | uk | Ukrainian dictionary (1970-80) (address not opened when checked) | Volunteers | unknown |
| [Словник.ua](https://slovnyk.ua/) (Slovnyk.ua Ukrainian dictionary) | uk | Ukrainian dictionary | unknown | unknown |
| [Большая российская энциклопедия](https://bigenc.ru/) (Great Russian Encyclopedia portal) | ru | General encyclopedia (address not opened when checked) | State-funded company | unknown |
| [Фундаментальная электронная библиотека «Русская литература и фольклор»](https://feb-web.ru/) (FEB Russian Literature and Folklore (encyclopedias)) | ru | Literary encyclopedias, dictionaries | Gorky Institute (state) and partners | nc |
| [Православная энциклопедия](https://www.pravenc.ru/) (Orthodox Encyclopedia) | ru | Orthodox Christianity | Church (Moscow Patriarchate) | unknown |
| [Электронная еврейская энциклопедия](https://eleven.co.il/) (Electronic Jewish Encyclopedia (Russian)) | ru | Jews and Judaism | ORT / Society for Research on Jewish Communities | free-to-read-only |
| [Энциклопедический словарь Брокгауза и Ефрона](http://www.vehi.net/brokgauz/) (Brockhaus and Efron Encyclopedic Dictionary) | ru | Historic general encyclopedia (1890-1907) | Volunteers | unknown |
| [Татарская энциклопедия TATARICA](https://tatarica.org/ru) (Tatarica) | tt, ru, en | Tatarstan and Tatars | State (Tatarstan Academy of Sciences) | unknown |
| [Башкирская энциклопедия](https://bashenc.online/ru/) (Bashkir Encyclopedia) | ba, ru | Bashkortostan | State (Republic of Bashkortostan) | free-to-read-only |
| [Чувашская энциклопедия](https://enc.cap.ru/) (Chuvash Encyclopedia) | ru, cv | Chuvashia | State (Chuvash Republic) | unknown |
| [Онлайн словари FU-Lab](https://dict.fu-lab.ru/) (FU-Lab dictionaries (Komi, Mari, Udmurt, Mansi, Nanai)) | kv, udm, mhr, mrj, mns, gld, ru | Finno-Ugric and neighbouring language dictionaries | Research group (FU-Lab, Komi) | unknown |
| [СахаТыла.Ру](https://sakhatyla.ru/) (SakhaTyla Yakut dictionary) | sah, ru, en | Yakut (Sakha) dictionary | Volunteers | open (CC BY-SA 4.0) |
| [ВепКар](http://dictorpus.krc.karelia.ru/ru) (VepKar Open corpus of Veps and Karelian) | vep, krl, olo, ru | Veps and Karelian dictionary/corpus | State (Karelian Research Centre, RAS) | open (CC BY 4.0) |
| [Абхазская интернет-библиотека](http://apsnyteka.org/) (Abkhaz Internet Library) | ru, ab | Abkhaz history, language and reference books | Volunteers | nc |
| [Ирон ӕвзаг](https://ironau.ru/) (Ossetic language online, dictionaries) | os, ru | Ossetic dictionaries and grammar | Volunteers | unknown |
| [Burlang](https://burlang.ru/) (Burlang Buryat dictionary) | bua, ru | Buryat dictionary | Volunteers | unknown |
| [Беларуская энцыклапедыя](https://belarusenc.by/) (Belarusian Encyclopedia (publisher)) | be, ru | General encyclopedia | State | unknown |
| [Скарнік](https://www.skarnik.by/) (Skarnik Belarusian dictionary) | be, ru | Belarusian dictionaries | Volunteers | unknown |
| [Verbum](https://verbum.by/) (Verbum Belarusian dictionaries) | be | Belarusian dictionaries and encyclopedia | Volunteers | unknown |
| [Historisches Lexikon der Schweiz](https://hls-dhs-dss.ch/) (Historical Dictionary of Switzerland) | de, fr, it | Swiss history | Foundation (Swiss Academy of Humanities) | open (CC BY-SA 4.0) |
| [Lexicon Istoric Retic](https://e-lir.ch/) | rm | Romansh history lexicon | Foundation (Lexicon Istoric Retic) | unknown |
| [Deutsche Biographie](https://www.deutsche-biographie.de/) (German Biography (NDB/ADB)) | de | National biography | Bavarian Academy of Sciences (state) | nc |
| [Österreichisches Biographisches Lexikon](https://www.biographien.ac.at/) (Austrian Biographical Lexicon) | de | National biography | Austrian Academy of Sciences (state) | unknown |
| [Wörterbuchnetz](https://woerterbuchnetz.de/) (Trier Dictionary Network (Grimm etc.)) | de, gmh, nds, lb | Historic German dictionaries | Trier University | unknown |
| [DWDS](https://www.dwds.de/) (Digital Dictionary of the German Language) | de | German dictionary | Berlin-Brandenburg Academy (state) | free-to-read-only |
| [Austria-Forum](https://austria-forum.org/) | de, en | Austria | Graz University of Technology | unknown |
| [Zeno.org](http://www.zeno.org/) (Zeno.org (Meyers, Brockhaus, Pierer)) | de | Historic German encyclopedias | Company | pd |
| [Lëtzebuerger Online Dictionnaire](https://lod.lu/) (Luxembourgish Online Dictionary) | lb, de, fr, en, pt | Luxembourgish dictionary | State (Centre for the Luxembourgish Language) | open (CC0) |
| [Sorabicon](https://sorabicon.de/) (Sorabicon Sorbian portal) | hsb, dsb, de | Sorbian culture, lexicon and dictionaries | State-funded (Sorbian Institute) | unknown |
| [Ensie](https://www.ensie.nl/) | nl | Dutch definitions and encyclopedia | Company | unknown |
| [DBNL](https://www.dbnl.org/) (Digital Library for Dutch Literature (incl. lexicons)) | nl, af, fy | Dutch literature, lexicons | Royal Library and partners (state) | free-to-read-only |
| [Geïntegreerde Taal-Bank](https://gtb.ivdnt.org/) (Historical Dutch dictionaries (WNT)) | nl, fy | Historic Dutch and Frisian dictionaries | Dutch Language Institute (state-funded) | unknown |
| [Frysker](https://frysker.nl/) (Frysker Frisian dictionary portal) | fy, nl | Frisian dictionary, spelling and translation | Fryske Akademy (state-funded) | open (CC 'Sharealike 4.0' as stated) |
| [Larousse](https://www.larousse.fr/encyclopedie) (Larousse encyclopedia and dictionaries) | fr | General encyclopedia | Company (Hachette) | free-to-read-only |
| [Encyclopædia Universalis](https://www.universalis.fr/) (Encyclopaedia Universalis) | fr | General encyclopedia | Company | free-to-read-only |
| [Encyclopédie de Diderot et d'Alembert (ARTFL)](https://encyclopedie.uchicago.edu/) (Encyclopédie of Diderot and d'Alembert) | fr | Historic general encyclopedia (1751-72) | University of Chicago | unknown |
| [ENCCRE](https://enccre.academie-sciences.fr/encyclopedie/) (ENCCRE critical digital Encyclopédie) | fr | Critical edition of the Encyclopédie | Académie des sciences, CNRS (state) | unknown |
| [CNRTL](https://www.cnrtl.fr/) (CNRTL (TLFi)) | fr | French dictionaries | State (CNRS / Univ. Lorraine) | unknown |
| [Le Maitron](https://maitron.fr/) (Maitron, dictionary of the labour movement) | fr | Biographies of workers and social movements (address not opened when checked) | University (CNRS, Paris 1) and association | unknown |
| [Dictionnaire biographique du Canada](https://www.biographi.ca/) (Dictionary of Canadian Biography) | en, fr | National biography | University of Toronto and Université Laval | unknown |
| [The Canadian Encyclopedia](https://thecanadianencyclopedia.ca/en) | en, fr | Canada | Historica Canada (non-profit) | unknown |
| [Devri](https://devri.bzh/) (Devri Breton dictionary) | br, fr | Diachronic Breton dictionary | Scholar and partners | unknown |
| [INFCOR](https://adecec.net/infcor/) (INFCOR Corsican language database) | co, fr | Corsican dictionary | Association (ADECEC) | unknown |
| [Auñamendi Eusko Entziklopedia](https://aunamendi.eusko-ikaskuntza.eus/) (Auñamendi Basque Encyclopedia) | es, eu | Basque Country | Eusko Ikaskuntza (learned society) | unknown |
| [Zientzia eta Teknologiaren Hiztegi Entziklopedikoa](https://zthiztegia.elhuyar.eus/) (Basque Dictionary of Science and Technology) | eu, es, fr, en | Science and technology | Elhuyar Foundation | unknown |
| [Gran enciclopèdia catalana](https://www.enciclopedia.cat/) (Great Catalan Encyclopedia) | ca | General encyclopedia | Foundation/company (Grup Enciclopèdia) | free-to-read-only |
| [DIEC2](https://dlc.iec.cat/) (Dictionary of the Catalan Language) | ca | Catalan dictionary | Institut d'Estudis Catalans (academy) | free-to-read-only |
| [Álbum de Galicia](https://consellodacultura.gal/album-de-galicia/) (Album of Galicia) | gl | Biographies of Galicia | State (Consello da Cultura Galega) | open (site's own 'copyleft' terms, unmodified copies only) |
| [Dicionario da Real Academia Galega](https://academia.gal/dicionario) (Dictionary of the Royal Galician Academy) | gl | Galician dictionary | Royal Galician Academy | free-to-read-only |
| [Historia Hispánica (Real Academia de la Historia)](https://historia-hispanica.rah.es/) (Historia Hispánica, Spanish Biographical Dictionary) | es | Hispanic biography | Royal Academy of History (state-chartered) | unknown |
| [Diccionario de la lengua española](https://dle.rae.es/) (Dictionary of the Spanish Language) | es | Spanish dictionary (address not opened when checked) | Royal Spanish Academy | unknown |
| [Infopédia](https://www.infopedia.pt/) | pt | General encyclopedia, dictionaries (address not opened when checked) | Company (Porto Editora) | unknown |
| [Dicionário Priberam](https://dicionario.priberam.org/) (Priberam Portuguese Dictionary) | pt | Portuguese dictionary | Company | free-to-read-only |
| [Enciclopédia Itaú Cultural](https://enciclopedia.itaucultural.org.br/) (Itaú Cultural Encyclopedia) | pt | Brazilian art and culture | Itaú Cultural (bank foundation) | unknown |
| [Povos Indígenas no Brasil](https://pib.socioambiental.org/pt/P%C3%A1gina_principal) (Indigenous Peoples in Brazil) | pt, en, es | Indigenous peoples of Brazil | Instituto Socioambiental (NGO) | unknown |
| [Treccani](https://www.treccani.it/) (Treccani Italian Encyclopedia) | it | General encyclopedia, national biography, vocabulary | Istituto della Enciclopedia Italiana (state-founded company) | free-to-read-only |
| [Sapere.it](https://www.sapere.it/) (Sapere.it (De Agostini)) | it | General encyclopedia | Company | free-to-read-only |
| [Dizionario biografico dei friulani](https://www.dizionariobiograficodeifriulani.it/) (Biographical Dictionary of Friulians) | it, fur | Friulian biography | Istituto Pio Paschini (church-linked) | nc |
| [Encyclopaedia Iranica](https://www.iranicaonline.org/) | en | Iranian civilisation (address not opened when checked) | Columbia University / foundation | unknown |
| [دائرةالمعارف بزرگ اسلامی](https://www.cgie.org.ir/fa) (Great Islamic Encyclopaedia) | fa, ar, en | Islam and Iran | Centre for the Great Islamic Encyclopaedia, Tehran | free-to-read-only |
| [دانشنامه جهان اسلام](https://rch.ac.ir/) (Encyclopaedia of the World of Islam) | fa, ar, en | Islamic world, general and religious | Encyclopaedia Islamica Foundation, Iran (state-linked) | unknown |
| [ویکی فقه](https://fa.wikifeqh.ir/) (WikiFeqh) | fa, ar | Shi'i jurisprudence | Religious organisation, Qom | unknown |
| [دانشنامه اسلامی](https://wiki.ahlolbait.com/) (Ahl al-Bayt Islamic Encyclopedia) | fa | Shi'i Islam | Religious organisation, Iran | unknown |
| [ویکی شیعه](https://en.wikishia.net/view/Main_Page) (WikiShia) | fa, ar, en, ur, tr, id, es, fr, de, ru, hi, sw | Shi'i Islam | Ahl al-Bayt World Assembly (state-linked, Iran) | unknown |
| [لغت‌نامه دهخدا (واژه‌یاب)](https://vajehyab.com/) (Dehkhoda dictionary via Vajehyab) | fa | Persian dictionaries | Company | unknown |
| [دانشنامه رشد](http://daneshnameh.roshd.ir/) (Roshd Encyclopedia) | fa | School encyclopedia (address not opened when checked) | State (Ministry of Education, Iran) | unknown |
| [فەرهەنگی زمانی یەکگرتووی کوردی هاوچەرخ](https://ferheng.info/) (Dictionary of contemporary unified Kurdish) | ckb, kmr | Kurdish dictionary, Sorani and Kurmanji | unknown | unknown |
| [کوردیپێدیا](https://www.kurdipedia.org/) (Kurdipedia) | ckb, kmr, ar, en, fa, tr | Kurdish biography, library and history (address not opened when checked) | Volunteers | unknown |
| [TDV İslâm Ansiklopedisi](https://islamansiklopedisi.org.tr/) (TDV Encyclopedia of Islam) | tr | Islam, Turkish and Muslim history | Turkish Diyanet Foundation (state-linked religious) | free-to-read-only |
| [Atatürk Ansiklopedisi](https://ataturkansiklopedisi.gov.tr/) (Atatürk Encyclopedia) | tr | Atatürk and republic | State (Türkiye) | unknown |
| [Güncel Türkçe Sözlük](https://sozluk.gov.tr/) (Turkish Language Association dictionaries) | tr | Turkish dictionaries | State (TDK) | unknown |
| [الموسوعة العربية](https://arab-ency.com.sy/) (Arab Encyclopedia (Syria)) | ar | General encyclopedia | State (Syria) | free-to-read-only |
| [المعرفة](https://www.marefa.org/) (Marefa) | ar | General encyclopedia | Volunteers/foundation | unknown |
| [موسوعة الجزيرة](https://www.aljazeera.net/encyclopedia/) (Al Jazeera Encyclopedia) | ar | People, places, events | Al Jazeera (Qatar state-funded) | free-to-read-only |
| [المعاني](https://www.almaany.com/) (Almaany dictionaries) | ar, en, fa, tr, ur | Arabic dictionaries (address not opened when checked) | Company | unknown |
| [الدرر السنية](https://dorar.net/) (Dorar Al-Saniyya encyclopedias) | ar | Sunni Islam encyclopedias (address not opened when checked) | Religious foundation (Saudi Arabia) | unknown |
| [الموسوعة التفاعلية للقضية الفلسطينية](https://www.palquest.org/) (Interactive Encyclopedia of the Palestine Question) | ar, en | Palestine (address not opened when checked) | Institute for Palestine Studies | unknown |
| [معجم الدوحة التاريخي للغة العربية](https://www.dohadictionary.org/) (Doha Historical Dictionary of Arabic) | ar | Historical Arabic dictionary | Arab Center (Qatar-funded) | free-to-read-only |
| [ⴰⵎⴰⵣⵉⵖ — DGLAi](https://tal.ircam.ma/dglai/) (General Dictionary of the Amazigh Language) | zgh, fr, ar | Amazigh dictionary | State (Royal Institute of Amazigh Culture, Morocco) | free-to-read-only |
| [Encyclopédie berbère](https://journals.openedition.org/encyclopedieberbere/) (Berber Encyclopaedia) | fr | Berber/Amazigh world | Peeters / OpenEdition | unknown |
| [המכלול](https://www.hamichlol.org.il/) (Hamichlol) | he | General encyclopedia, Orthodox-edited (address not opened when checked) | Orthodox Jewish volunteers | unknown |
| [מילוג](https://milog.co.il/) (Milog Hebrew dictionary) | he | Hebrew dictionary | Company | free-to-read-only |
| [Jewish Encyclopedia](https://www.jewishencyclopedia.com/) (The Jewish Encyclopedia (1901-1906)) | en | Jews and Judaism, historic | Volunteers / Kopelman Foundation | pd |
| [YIVO Encyclopedia of Jews in Eastern Europe](https://encyclopedia.yivo.org/) | en | East European Jewry | YIVO Institute | unknown |
| [ייִדיש ווערטערבוך](https://www.cs.uky.edu/~raphael/yiddish/dictionary.cgi) (Yiddish dictionary lookup (Finkel)) | yi, en | Yiddish dictionary | University of Kentucky scholar | unknown |
| [Նայիրի](http://www.nayiri.com/) (Nayiri Armenian dictionaries) | hy, en, fr | Armenian dictionaries (address not opened when checked) | Volunteers | unknown |
| [საქართველოს ენციკლოპედია](https://georgianencyclopedia.ge/ka) (Encyclopedia Georgia) | ka | Georgia | State (Georgian National Academy) | unknown |
| [ლექსიკონები (საქართველოს პარლამენტის ეროვნული ბიბლიოთეკა)](http://www.nplg.gov.ge/gwdict/) (National Parliamentary Library of Georgia dictionaries) | ka | Georgian dictionaries and encyclopedias | State (National Parliamentary Library) | unknown |
| [Obastan](https://obastan.com/) (Obastan Azerbaijani dictionaries) | az | Azerbaijani dictionaries | Company | unknown |
| [Эл-Сөздүк](https://el-sozduk.kg/) (El-Sozduk Kyrgyz dictionaries) | ky, ru, en, tr | Kyrgyz dictionaries, including the Manas encyclopedia | Company (Tamgasoft) | unknown |
| [UzPedia](https://uzpedia.uz/) | uz | General encyclopedia | unknown | unknown |
| [Sozdik.kz](https://sozdik.kz/) (Sozdik Kazakh dictionary) | kk, ru | Kazakh dictionary | Company | unknown |
| [Қазақстан тарихы](https://e-history.kz/kz) (History of Kazakhstan portal) | kk, ru, en | Kazakh history, people and sources | State (Kazakhstan) | unknown |
| [Türkmen diliniň düşündirişli sözlügi](https://enedilim.com/sozluk) (Turkmen explanatory dictionary (Ene dilim)) | tk | Turkmen dictionary | Volunteers | unknown |
| [Электронный корпус тувинского языка](https://tuvancorpus.ru/) (Tuvan language corpus and lexical database) | tyv, ru | Tuvan texts and lexicon | University (Tuvan State University) | unknown |
| [Монгол хэлний их тайлбар толь](https://mongoltoli.mn/) (Great Mongolian Explanatory Dictionary) | mn | Mongolian dictionary (address not opened when checked) | State (Mongolian Academy of Sciences) | unknown |
| [لۇغەت](https://lughet.com/) (Lughet Uyghur dictionary) | ug, en, ar, zh, tr | Uyghur dictionary | unknown | unknown |
| [বাংলাপিডিয়া](https://bn.banglapedia.org/) (Banglapedia) | bn, en | Bangladesh | Asiatic Society of Bangladesh | free-to-read-only |
| [विकासपीडिया](https://en.vikaspedia.in/) (Vikaspedia) | hi, en, bn, ta, te, mr, gu, kn, ml, or, pa, as, ur, ne, sa, mai, kok, mni, brx, doi, ks, sd, sat | Development, farming, health | State (Government of India, C-DAC) | unknown |
| [मराठी विश्वकोश](https://vishwakosh.marathi.gov.in/) (Marathi Vishwakosh) | mr | General encyclopedia (address not opened when checked) | State (Government of Maharashtra) | unknown |
| [मराठी विश्वकोश प्रथमावृत्ती](https://marathivishwakosh.org/) (Marathi Vishwakosh, ज्ञानमंडळ) | mr | General encyclopedia, new entries | State (Government of Maharashtra) | unknown |
| [ગુજરાતી વિશ્વકોશ](https://gujarativishwakosh.org/) (Gujarati Vishwakosh) | gu | General encyclopedia | Gujarat Vishwakosh Trust | unknown |
| [ગુજરાતી લેક્સિકોન](https://www.gujaratilexicon.com/) (Gujarati Lexicon) | gu, en, hi | Gujarati dictionary | Chandaria Foundation | free-to-read-only |
| [தமிழ் இணையக் கல்விக்கழகம்](https://www.tamilvu.org/) (Tamil Virtual Academy) | ta | Tamil dictionaries, encyclopedias, library | State (Tamil Nadu) | unknown |
| [தமிழ் விக்கி](https://tamil.wiki/) (Tamil Wiki) | ta, en | Tamil literature and culture; edited, not part of Wikimedia | Volunteers (Vishnupuram literary circle) | open (CC BY-SA 4.0) |
| [സർവ്വവിജ്ഞാനകോശം](http://web-edition.sarvavijnanakosam.gov.in/) (Sarvavijnanakosam (Malayalam encyclopaedia)) | ml | General encyclopedia (address not opened when checked) | State (Kerala) | unknown |
| [ഓളം](https://olam.in/) (Olam Malayalam dictionary) | ml, en | Malayalam dictionary | Volunteers | unknown |
| [ಅಲರ್](https://alar.ink/) (Alar Kannada dictionary) | kn, en | Kannada dictionary | Volunteer (V. Krishna / Zerodha) | open (ODC-ODbL) |
| [ఆంధ్రభారతి](https://andhrabharati.com/dictionary/) (Andhrabharati Telugu dictionaries) | te, sa | Telugu dictionaries | Volunteers | free-to-read-only |
| [ଓଡ଼ିଆ ବିଭବ](https://odiabibhaba.in/or) (Odia Bibhaba) | or, en | Digitised Odia dictionaries, encyclopedias and books | Volunteers (Srujanika) | unknown |
| [ਪੰਜਾਬੀ ਪੀਡੀਆ](https://punjabipedia.org/) (Punjabipedia) | pa | General encyclopedia | Punjabi University, Patiala (state) | unknown |
| [The Sikh Encyclopedia](https://www.thesikhencyclopedia.com/) | en | Sikhism | Volunteers | free-to-read-only |
| [انسائيڪلوپيڊيا سنڌيانا](https://encyclopediasindhiana.org/) (Encyclopedia Sindhiana) | sd | Sindh | State (Sindhi Language Authority) | unknown |
| [اردو لغت](https://udb.gov.pk/) (Urdu Lughat (Urdu Dictionary Board)) | ur | Urdu dictionary | State (Pakistan) | unknown |
| [ریختہ ڈکشنری](https://www.rekhtadictionary.com/) (Rekhta Dictionary) | ur, hi, en | Urdu dictionary | Rekhta Foundation (non-profit) | free-to-read-only |
| [हिन्दवी डिक्शनरी](https://www.hindwidictionary.com/) (Hindwi Dictionary) | hi, awa, bra, bho | Hindi and its sister languages | Rekhta Foundation (non-profit) | free-to-read-only |
| [भारतकोश](https://bharatdiscovery.org/) (Bharatkosh) | hi | General encyclopedia of India (address not opened when checked) | Volunteers | unknown |
| [XOBDO](https://www.xobdo.org/) (XOBDO Northeast India dictionaries) | as, en, brx, mni, kha, lus, nag | Assamese and Northeast languages | Volunteers | unknown |
| [Cologne Digital Sanskrit Dictionaries](https://www.sanskrit-lexicon.uni-koeln.de/) | sa, en, de, fr | Sanskrit dictionaries | University of Cologne | unknown |
| [Digital South Asia Library dictionaries](https://dsal.uchicago.edu/dictionaries/) (Digital Dictionaries of South Asia) | as, bn, gu, hi, kn, ks, ml, mr, ne, or, pa, pi, ps, fa, sa, sd, si, ta, te, ur, bal, dv | South Asian dictionaries | University of Chicago | unknown |
| [Rigpa Wiki](https://www.rigpawiki.org/) | en, bo, fr | Tibetan Buddhism (address not opened when checked) | Rigpa (Buddhist organisation) | unknown |
| [Treasury of Lives](https://treasuryoflives.org/) | en, bo, zh | Biographies, Inner Asia and Himalaya (address not opened when checked) | Non-profit | unknown |
| [Digital Dictionary of Buddhism](http://www.buddhism-dict.net/ddb/) | en, zh, ja, ko, sa | East Asian Buddhism | Scholar (C. Muller) and contributors | unknown |
| [සිංහල විශ්වකෝෂය](https://www.encyclopedia.gov.lk/) (Sinhala Encyclopaedia) | si | General encyclopedia (address not opened when checked) | State (Sri Lanka) | unknown |
| [මධුර ශබ්දකෝෂය](https://www.maduraonline.com/) (Madura Sinhala dictionary) | si, en | Sinhala dictionary | Company/individual (Madura Kulatunga) | free-to-read-only |
| [ރަދީފު](https://app.radheef.mv/) (Radheef Dhivehi dictionary) | dv | Dhivehi dictionary | unknown | unknown |
| [नेपाली बृहत् शब्दकोश](https://nepaliacademy.gov.np/) (Nepali Brihat Shabdakosh) | ne | Nepali dictionary (address not opened when checked) | State (Nepal Academy) | unknown |
| [SEAlang Library](http://sealang.net/library/) (SEAlang Library dictionaries) | th, my, km, lo, vi, mnw, shn, id, jv | Southeast Asian dictionaries | CRCL / universities | unknown |
| [វចនានុក្រមខ្មែរ ជួន ណាត](https://angkordatabase.asia/links/chuon-naths-khmer-dictionary) (Chuon Nath Khmer Dictionary (5th ed., 1967)) | km | Khmer dictionary | Royal University of Phnom Penh (state) | unknown |
| [မြန်မာ-အင်္ဂလိပ် အဘိဓာန်](https://www.myanmar-dictionary.org/) (Myanmar-English Online Dictionary) | my, en | Burmese dictionary | Volunteer (C. Amthor) | unknown |
| [สารานุกรมไทยสำหรับเยาวชน](https://saranukromthai.or.th/index) (Thai Junior Encyclopedia) | th | General encyclopedia | Royal foundation (Thailand) | unknown |
| [สถาบันพระปกเกล้า wiki](https://wiki.kpi.ac.th/) (King Prajadhipok's Institute wiki) | th | Thai politics | State (King Prajadhipok's Institute) | unknown |
| [พจนานุกรมราชบัณฑิตยสถาน](https://dictionary.orst.go.th/) (Royal Institute Dictionary) | th | Thai dictionary | State (Royal Society of Thailand) | unknown |
| [Bách Khoa Toàn Thư (bktt.vn)](https://bktt.vn/) (Bach Khoa Toan Thu (bktt.vn)) | vi | General encyclopedia, small | unknown | unknown |
| [VDict](https://vdict.com/) (VDict Vietnamese dictionaries) | vi, en, fr, zh | Vietnamese dictionary | Company | free-to-read-only |
| [Kamus Besar Bahasa Indonesia](https://kbbi.kemendikdasmen.go.id/) (Great Dictionary of Indonesian) | id | Indonesian dictionary | State (Indonesia) | free-to-read-only |
| [Ensiklopedia Sastra Indonesia](https://ensiklopedia.kemendikdasmen.go.id/sastra/) (Encyclopedia of Indonesian Literature) | id | Indonesian literature | State (Indonesia) | free-to-read-only |
| [Ensiklopedi Sejarah Indonesia](https://esi.kemenbud.go.id/) (Encyclopedia of Indonesian History) | id | Indonesian history | State (Indonesia) | unknown |
| [Pusat Rujukan Persuratan Melayu](https://prpm.dbp.gov.my/) (Malay Literary Reference Centre) | ms | Malay dictionary and encyclopedia | State (Dewan Bahasa dan Pustaka) | free-to-read-only |
| [Singapore Infopedia](https://www.nlb.gov.sg/main/infopedia) | en | Singapore (address not opened when checked) | State (National Library Board) | unknown |
| [BASAbali Wiki](https://dictionary.basabali.org/) | ban, id, en | Balinese dictionary and culture (address not opened when checked) | Non-profit | unknown |
| [Sastra Jawa](https://www.sastra.org/) (Sastra Jawa (Yayasan Sastra Lestari)) | jv, id | Javanese dictionaries and texts | Foundation (Yayasan Sastra Lestari) | unknown |
| [Webonary](https://www.webonary.org/) (Webonary minority-language dictionaries) | mul | Hundreds of minority-language dictionaries (address not opened when checked) | SIL International (Christian organisation) | unknown |
| [CulturEd Philippines](https://philippineculturaleducation.com.ph/) (CulturEd: Sagisag Kultura) | tl, en | Philippine culture | State (NCCA) | free-to-read-only |
| [KWF Diksiyonaryo ng Wikang Filipino](https://kwfdiksiyonaryo.ph/) (KWF Dictionary of Filipino) | tl, fil | Filipino dictionary | State (Komisyon sa Wikang Filipino) | unknown |
| [百度百科](https://baike.baidu.com/) (Baidu Baike) | zh | General encyclopedia | Company (Baidu) | unknown |
| [中国大百科全书](https://www.zgbk.com/) (Encyclopedia of China) | zh | General encyclopedia | State (Encyclopedia of China Publishing House) | free-to-read-only |
| [萌娘百科](https://zh.moegirl.org.cn/) (Moegirlpedia) | zh | Pop culture | Volunteers/company | unknown |
| [國家文化資料庫 (臺灣大百科全書)](https://nrch.culture.tw/) (National Repository of Cultural Heritage, home of the Encyclopedia of Taiwan) | zh | Taiwan | State (Ministry of Culture, Taiwan) | unknown |
| [教育部重編國語辭典修訂本](https://dict.revised.moe.edu.tw/) (MOE Revised Mandarin Dictionary) | zh | Mandarin dictionary | State (Ministry of Education, Taiwan) | open (CC BY-ND 3.0 TW, no derivatives) |
| [教育部臺灣客語辭典](https://hakkadict.moe.edu.tw/) (MOE Taiwan Hakka Dictionary) | hak | Hakka dictionary | State (Ministry of Education, Taiwan) | free-to-read-only |
| [教育部臺灣台語常用詞辭典](https://sutian.moe.edu.tw/zh-hant/) (MOE Dictionary of Taiwanese Taigi) | nan | Taiwanese dictionary | State (Ministry of Education, Taiwan) | open (CC BY-ND 3.0 TW, no derivatives) |
| [原住民族語言線上辭典](https://e-dictionary.ilrdf.org.tw/) (Online Dictionary of Aboriginal Languages) | ami, tay, pwn, bnn, pyu, dru, trv, xsy, tao, ckv, szy, xnb, sxr, tsu, ssf | Taiwan Indigenous languages | State-funded foundation (ILRDF) | unknown |
| [萌典](https://www.moedict.tw/) (MoeDict) | zh, nan, hak | Mandarin, Taiwanese and Hakka dictionaries | Volunteers (g0v) | open (CC BY-ND 3.0 TW, no derivatives) |
| [粵典](https://words.hk/) (words.hk Cantonese dictionary) | yue, en | Cantonese dictionary | Volunteers | nc |
| [中國哲學書電子化計劃字典](https://ctext.org/dictionary.pl?if=en) (Chinese Text Project dictionary) | lzh, zh, en | Classical Chinese | Scholar (D. Sturgeon) | unknown |
| [한국민족문화대백과사전](https://encykorea.aks.ac.kr/) (Encyclopedia of Korean Culture) | ko | Korean culture | State (Academy of Korean Studies) | free-to-read-only |
| [두산백과](https://www.doopedia.co.kr/) (Doosan Encyclopedia) | ko | General encyclopedia | Company (Doosan) | free-to-read-only |
| [한국향토문화전자대전](http://www.grandculture.net/korea) (Digital Local Culture of Korea) | ko | Korean local history | State (Academy of Korean Studies) | free-to-read-only |
| [한국민속대백과사전](https://folkency.nfm.go.kr/) (Encyclopedia of Korean Folk Culture) | ko, en, zh, es | Korean folklore (address not opened when checked) | State (National Folk Museum) | unknown |
| [우리말샘](https://opendict.korean.go.kr/main) (Urimalsaem open Korean dictionary) | ko | Open Korean dictionary (address not opened when checked) | State (National Institute of Korean Language) | unknown |
| [コトバンク](https://kotobank.jp/) (Kotobank) | ja | Aggregated encyclopedias and dictionaries | Company (DIGITALIO / Asahi) | free-to-read-only |
| [JLect](https://www.jlect.com/) (JLect Ryukyuan and Japonic dictionary) | ryu, ja, en | Okinawan and Japonic languages | Volunteer | free-to-read-only |
| [アイヌ民族博物館 アイヌと自然デジタル図鑑](https://ainugo.nam.go.jp/siror/) (Ainu and Nature Digital Encyclopedia) | ain, ja | Ainu names and uses of nature | State-funded (National Ainu Museum) | unknown |
| [JMdict/EDICT](https://www.edrdg.org/jmdict/j_jmdict.html) (JMdict (EDRDG)) | ja, en, de, fr, ru, es, hu, nl, sl, sv | Japanese multilingual dictionary | Volunteers / EDRDG | open (CC BY-SA 4.0) |
| [Encyclopedia of Shinto](https://d-museum.kokugakuin.ac.jp/eos/) | en, ja | Shinto | Kokugakuin University (Shinto) | free-to-read-only |
| [Te Ara](https://teara.govt.nz/) (Te Ara, the Encyclopedia of New Zealand) | en, mi | New Zealand (address not opened when checked) | State (New Zealand) | nc |
| [Te Aka](https://maoridictionary.co.nz/) (Te Aka Māori Dictionary) | mi, en | Māori dictionary | AUT University / Te Murumāra Foundation | free-to-read-only |
| [Nā Puke Wehewehe ʻŌlelo Hawaiʻi](https://wehewehe.org/) (Hawaiian dictionaries) | haw, en | Hawaiian dictionaries (address not opened when checked) | University of Hawaiʻi at Hilo | unknown |
| [Fare Vāna'a](https://www.farevanaa.pf/dictionnaire.php) (Tahitian Academy online dictionary) | ty, fr | Tahitian dictionary | Tahitian Academy (public) | free-to-read-only |
| [Solomon Islands Historical Encyclopaedia](https://www.solomonencyclopaedia.net/) (Solomon Islands Historical Encyclopaedia 1893-1978) | en | Solomon Islands, colonial years | Universities (Australia) with Solomon Islands partners | nc |
| [Dictionary of Sydney](https://dictionaryofsydney.org/) | en | Sydney (address not opened when checked) | State Library of NSW | unknown |
| [Australian Dictionary of Biography](https://adb.anu.edu.au/) | en | National biography | Australian National University | free-to-read-only |
| [AUSTLANG](https://collection.aiatsis.gov.au/austlang/search) | en | Aboriginal and Torres Strait languages (address not opened when checked) | State (AIATSIS) | unknown |
| [South African History Online](https://sahistory.org.za/) | en | South African history | Non-profit | nc |
| [isiZulu.net](https://isizulu.net/) | zu, en | Zulu dictionary (address not opened when checked) | Company/volunteers | unknown |
| [e-Stellenbosch / Ensiklopedie van Suid-Afrikaanse Teater (ESAT)](https://esat.sun.ac.za/index.php/Main_Page) (Encyclopaedia of South African Theatre (ESAT)) | en, af | South African theatre | Stellenbosch University | unknown |
| [Dictionary of African Christian Biography](https://dacb.org/) | en, fr, pt, sw | African Christian biography | Boston University (Christian) | nc |
| [Beta maṣāḥǝft](https://betamasaheft.eu/) | gez, am, en | Ethiopian manuscripts, persons, places | University of Hamburg | unknown |
| [አማርኛ መዝገበ ቃላት](https://dictionary.abyssinica.com/) (Abyssinica Amharic Dictionary) | am, en | Amharic dictionary | Company | free-to-read-only |
| [ትግርኛ መዝገበ ቃላት](https://geezexperience.com/) (Tigrinya Dictionary (GeezExperience)) | ti, en, de | Tigrinya dictionary | Volunteer/company | unknown |
| [Bargery's Hausa Dictionary](http://maguzawa.dyndns.ws/) (Bargery's Hausa-English Dictionary) | ha, en | Hausa dictionary (1934) | Volunteer scholar | unknown |
| [Nkọwa okwu](https://nkowaokwu.com/) (Nkowa okwu Igbo dictionary and Igbo API) | ig, en | Igbo dictionary | Volunteers | free-to-read-only |
| [YorùbáName](https://www.yorubaname.com/) (YorubaName) | yo, en | Dictionary of Yoruba names and meanings | Volunteers | unknown |
| [Akan (Twi) Dictionary](https://www.akandictionary.com/) | tw, ak, en | Twi dictionary | Volunteers/company | unknown |
| [Bamadaba](https://www.mali-pense.net/bm/lexicon/index.htm) (Bamadaba Bambara dictionary) | bm, fr | Bambara dictionary | CNRS / INALCO (state) | unknown |
| [Dictionnaire lingala-français](https://dic.lingala.be/) (Lingala.be dictionary) | ln, fr, en, nl | Lingala dictionary | Volunteer | unknown |
| [Kamusi ya TUKI (MobiTUKI)](https://swahili-dictionary.com/english-swahili) (TUKI English-Swahili and Swahili-English Dictionary) | sw, en | Swahili dictionary | unknown | free-to-read-only |
| [Kamusi](https://www.kamusi.org/) (Kamusi Project) | sw, mul | Swahili and many linked languages | Non-profit (Kamusi Project International) | nc |
| [VaShona](https://vashona.com/en/) (VaShona Project) | sn, en | Shona dictionary | Volunteers | free-to-read-only |
| [Pindula](https://www.pindula.co.zw/) | en | Zimbabwe: people, places, organisations | Company/volunteers | unknown |
| [Rakibolana sy Rakipahalalana Malagasy](https://motmalgache.org/bins/homePage) (Malagasy Dictionary and Encyclopedia) | mg, fr, en | Malagasy dictionary and encyclopedia of Madagascar | Volunteer scholar | free-to-read-only |
| [Qaamuus Soomaali](https://qaamuus.net/) (Somali dictionary) | so | Somali dictionary | unknown | unknown |
| [Memoria Chilena](https://www.memoriachilena.gob.cl/) | es | Chilean history and culture | State (National Library of Chile) | unknown |
| [EcuRed](https://www.ecured.cu/) | es | General encyclopedia | State (Cuba) | nc |
| [Enciclopedia Banrepcultural](https://enciclopedia.banrepcultural.org/) (Banrepcultural Encyclopedia) | es | Colombia | State (Central Bank of Colombia) | unknown |
| [Enciclopedia de la Literatura en México](https://www.elem.mx/) (Encyclopedia of Literature in Mexico) | es | Mexican literature | State-backed foundation | nc |
| [Diccionario enciclopédico de la medicina tradicional mexicana](http://www.medicinatradicionalmexicana.unam.mx/) (Library of Mexican Traditional Medicine) | es, nah, myn | Mexican traditional medicine | UNAM (state university) | free-to-read-only |
| [Diccionario de Historia de Venezuela](https://bibliofep.fundacionempresaspolar.org/dhv/) (Dictionary of the History of Venezuela) | es | Venezuelan history | Fundación Empresas Polar (company foundation) | free-to-read-only |
| [autores.uy](https://autores.uy/) (Authors of Uruguay) | es | Biographical database of Uruguayan authors | Volunteers (Creative Commons Uruguay circle) | open (CC BY-SA 4.0) |
| [Portal Guaraní](https://www.portalguarani.com/) (Portal Guarani) | es, gn | Art, culture and history of Paraguay | Company | free-to-read-only |
| [Base de Datos de Pueblos Indígenas u Originarios](https://bdpi.cultura.gob.pe/) (Peru database of Indigenous peoples) | es | Indigenous peoples and languages of Peru | State (Ministry of Culture, Peru) | unknown |
| [Gran Diccionario Náhuatl](https://gdn.iib.unam.mx/) (Great Nahuatl Dictionary) | nah, es | Nahuatl dictionaries (address not opened when checked) | UNAM (state university) | unknown |
| [Online Nahuatl Dictionary (Wired Humanities)](https://nahuatl.wired-humanities.org/) (Online Nahuatl Dictionary) | nah, en, es | Nahuatl dictionary | University of Oregon | unknown |
| [CORLEXIM](https://corlexim.cl/) (CORLEXIM Mapudungun lexical corpus) | arn, es | Historic Mapudungun dictionaries | University researchers (Chile) | nc |
| [Runasimi](https://www.runasimi.de/) (Runasimi Quechua dictionary) | qu, es, de, en | Quechua dictionary | Volunteer (P. Jacobs) | nc |
| [iGuarani](https://www.iguarani.com/) (iGuarani Guarani dictionary) | gn, es | Guarani dictionary | unknown | free-to-read-only |
| [Potomitan](https://www.potomitan.info/) (Potomitan Creole resources) | gcf, ht, gcr, rcf, fr | Creole dictionaries and texts | Association | unknown |
| [FirstVoices](https://www.firstvoices.com/) | mul | Indigenous languages of Canada | First Peoples' Cultural Council (Indigenous Crown corporation) | unknown |
| [Ojibwe People's Dictionary](https://ojibwe.lib.umn.edu/) | oj, en | Ojibwe dictionary | University of Minnesota | nc |
| [itwêwina](https://itwewina.altlab.app/) (itwêwina Plains Cree Dictionary) | cr, crk, en | Plains Cree dictionary | University of Alberta | unknown |
| [Navajo Word of the Day](https://navajowotd.com/) | nv, en | Navajo words with notes | Volunteer | unknown |
| [ᏣᎳᎩ — Cherokee-English Dictionary](https://cherokeedictionary.net/) (Cherokee-English Dictionary) | chr, en | Cherokee dictionary | Volunteer | unknown |
| [Inuktut Tusaalanga](https://tusaalanga.ca/) (Tusaalanga Inuktut) | iu, en, fr | Inuktut glossary and lessons | Pirurvik Centre (Inuit-owned) | unknown |
| [Oqaasileriffik Ordbog](https://ordbog.gl/) (Greenlandic dictionaries (Oqaasileriffik)) | kl, da, en | Greenlandic dictionary (address not opened when checked) | State (Greenland Language Secretariat) | unknown |
| [Geiriadur Prifysgol Cymru](https://geiriadur.ac.uk/gpc2/gpc.html) (Dictionary of the Welsh Language) | cy, en | Welsh dictionary | University of Wales | free-to-read-only |
| [Y Bywgraffiadur Cymreig](https://bywgraffiadur.cymru/) (Dictionary of Welsh Biography) | cy, en | National biography | National Library of Wales (state) | unknown |
| [eDIL](https://dil.ie/) (Electronic Dictionary of the Irish Language) | sga, mga, en | Medieval Irish dictionary | Queen's University Belfast | free-to-read-only |
| [Teanglann](https://www.teanglann.ie/en/) (Foras na Gaeilge dictionary library) | ga, en | Irish dictionaries | State (Foras na Gaeilge) | free-to-read-only |
| [Am Faclair Beag](https://www.faclair.com/) | gd, en | Scottish Gaelic dictionary (with Dwelly) | Volunteers | unknown |
| [Dictionaries of the Scots Language](https://dsl.ac.uk/) | sco, en | Scots dictionaries | Charity (Scots Language Dictionaries) | nc |
| [Gerlyver Kernewek](https://cornishdictionary.org.uk/) (Cornish Dictionary) | kw, en | Cornish dictionary | Akademi Kernewek | unknown |
| [Πύλη για την ελληνική γλώσσα](https://www.greek-language.gr/greekLang/index.html) (Portal for the Greek Language) | el, grc | Greek dictionaries and encyclopedic guides | State (Centre for the Greek Language) | unknown |
| [Εγκυκλοπαίδεια Μείζονος Ελληνισμού](http://www.ehw.gr/) (Encyclopaedia of the Hellenic World) | el, en | Greek world outside Greece | Foundation of the Hellenic World | unknown |
| [Μεγάλη Κυπριακή Εγκυκλοπαίδεια (Polignosi)](https://www.polignosi.com/) (Polignosi Cyprus encyclopedia) | el | Cyprus | Company | free-to-read-only |
| [Perseus Digital Library](https://www.perseus.tufts.edu/hopper/) (Perseus Digital Library (LSJ, Lewis & Short, Smith)) | grc, la, en | Classical dictionaries and encyclopedias | Tufts University | unknown |
| [Logeion](https://logeion.uchicago.edu/) | grc, la, en | Greek and Latin dictionaries | University of Chicago | unknown |
| [ROMLEX](http://romani.uni-graz.at/romlex/) (ROMLEX Romani lexicon) | rom, en, de | Romani dialect lexicon | University of Graz | unknown |
| [RomArchive](https://www.romarchive.eu/en/) | en, de, rom | Roma arts and history | Roma-led, German state-funded | free-to-read-only |
| [Plena Ilustrita Vortaro de Esperanto](https://vortaro.net/) (Complete Illustrated Esperanto Dictionary) | eo | Esperanto dictionary | SAT (association) | unknown |
| [Reta Vortaro](https://reta-vortaro.de/) | eo, mul | Esperanto multilingual dictionary | Volunteers | open (GPL 2.0) |
| [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/) | en | Philosophy | Stanford University | free-to-read-only |
| [Internet Encyclopedia of Philosophy](https://iep.utm.edu/) | en | Philosophy | Volunteer scholars, UT Martin | free-to-read-only |
| [Encyclopedia of Mathematics](https://encyclopediaofmath.org/wiki/Main_Page) | en | Mathematics | European Mathematical Society / Springer | free-to-read-only |
| [Scholarpedia](http://www.scholarpedia.org/article/Main_Page) | en | Peer-reviewed science articles | Volunteer scholars | nc |
| [Encyclopedia of Life](https://eol.org/) | en, mul | Species (address not opened when checked) | Smithsonian (state) and partners | unknown |
| [MedlinePlus](https://medlineplus.gov/) | en, es | Health | State (US National Library of Medicine) | pd |
| [OEIS](https://oeis.org/) (On-Line Encyclopedia of Integer Sequences) | en | Integer sequences | OEIS Foundation | open (CC BY-SA 4.0) |
| [nLab](https://ncatlab.org/nlab/show/HomePage) | en | Mathematics, physics, philosophy | Volunteers | unknown |
| [DLMF](https://dlmf.nist.gov/) (NIST Digital Library of Mathematical Functions) | en | Special functions | State (US NIST) | nc |
| [World History Encyclopedia](https://www.worldhistory.org/) | en, mul | History (address not opened when checked) | Non-profit | nc |
| [Catholic Encyclopedia](https://www.newadvent.org/cathen/) (Catholic Encyclopedia (1907-1912)) | en | Catholicism, historic | Lay Catholic (K. Knight) | free-to-read-only |
| [Encyclopædia Britannica, 11th edition](https://www.gutenberg.org/ebooks/search/?query=encyclopaedia+britannica+11th) (Encyclopaedia Britannica, 11th edition (1910-11)) | en | Historic general encyclopedia | Volunteers (Project Gutenberg) | pd |
| [SF Encyclopedia](https://sf-encyclopedia.com/) (Encyclopedia of Science Fiction) | en | Science fiction | SFE Ltd (editors) | free-to-read-only |
| [Densho Encyclopedia](https://encyclopedia.densho.org/) | en | Japanese American incarceration (address not opened when checked) | Densho (community non-profit) | unknown |
| [Holocaust Encyclopedia](https://encyclopedia.ushmm.org/) | en, es, fr, ar, fa, ru, tr, ur, zh, id, ko, el, hi, hu, it, pt | Holocaust | US Holocaust Memorial Museum (state-chartered) | free-to-read-only |
| [Glottolog](https://glottolog.org/) | en | Languages of the world | Max Planck Institute (state-funded) | open (CC BY 4.0) |
| [WALS Online](https://wals.info/) (World Atlas of Language Structures) | en | Language structure atlas | Max Planck Institute (state-funded) | open (CC BY 4.0) |
| [Pleiades](https://pleiades.stoa.org/) (Pleiades gazetteer) | en | Ancient places gazetteer | NYU / Univ. of North Carolina | open (CC BY) |
| [GeoNames](https://www.geonames.org/) | mul | World gazetteer | Company/volunteers | open (CC BY 4.0) |
| [D-PLACE](https://d-place.org/) (D-PLACE Database of Places, Language, Culture, Environment) | en | Cultural practices of societies | Max Planck Institute (state-funded) | nc |
| [World Historical Gazetteer](https://whgazetteer.org/) | en, mul | Historical places | University of Pittsburgh | open (CC BY 4.0) |

## Wikimedia projects, by language (351)

| Language | Code | Projects |
|---|---|---|
| аԥсшәа | ab | [Авикипедиа](https://ab.wikipedia.org) |
| Acèh | ace | [Wikipedia](https://ace.wikipedia.org) |
| адыгабзэ | ady | [Википедие](https://ady.wikipedia.org) |
| Afrikaans | af | [Wikipedia](https://af.wikipedia.org) · [Wiktionary](https://af.wiktionary.org) · [Wikibooks](https://af.wikibooks.org) · [Wikiquote](https://af.wikiquote.org) |
| алтай тил | alt | [Википедия](https://alt.wikipedia.org) |
| አማርኛ | am | [ውክፔዲያ](https://am.wikipedia.org) · [Wiktionary](https://am.wiktionary.org) |
| Pangcah | ami | [Wikipedia](https://ami.wikipedia.org) |
| aragonés | an | [Wikipedia](https://an.wikipedia.org) · [Wiktionary](https://an.wiktionary.org) |
| Ænglisc | ang | [Wikipǣdia](https://ang.wikipedia.org) · [Wikiwordbōc](https://ang.wiktionary.org) |
| Obolo | ann | [Wìkìpedia](https://ann.wikipedia.org) |
| अंगिका | anp | [विकिपीडिया](https://anp.wikipedia.org) |
| العربية | ar | [ويكيبيديا](https://ar.wikipedia.org) · [ويكاموس](https://ar.wiktionary.org) · [ويكي كتب](https://ar.wikibooks.org) · [ويكي الاقتباس](https://ar.wikiquote.org) · [ويكي مصدر](https://ar.wikisource.org) · [ويكي الجامعة](https://ar.wikiversity.org) |
| ܐܪܡܝܐ | arc | [ܘܝܩܝܦܕܝܐ](https://arc.wikipedia.org) |
| الدارجة | ary | [ويكيپيديا](https://ary.wikipedia.org) |
| مصرى | arz | [ويكيبيديا](https://arz.wikipedia.org) |
| অসমীয়া | as | [অসমীয়া ৱিকিপিডিয়া](https://as.wikipedia.org) · [ৱিকিউদ্ধৃতি](https://as.wikiquote.org) · [ৱিকিউৎস](https://as.wikisource.org) |
| asturianu | ast | [Wikipedia](https://ast.wikipedia.org) · [Wikcionariu](https://ast.wiktionary.org) |
| Atikamekw | atj | [Wikipetcia](https://atj.wikipedia.org) |
| авар | av | [Wikipedia](https://av.wikipedia.org) |
| Kotava | avk | [Wikipedia](https://avk.wikipedia.org) |
| अवधी | awa | [विकिपीडिया](https://awa.wikipedia.org) |
| Aymar aru | ay | [Wikipedia](https://ay.wikipedia.org) · [Wiktionary](https://ay.wiktionary.org) |
| azərbaycanca | az | [Vikipediya](https://az.wikipedia.org) · [Vikilüğət](https://az.wiktionary.org) · [Vikikitab](https://az.wikibooks.org) · [Vikisitat](https://az.wikiquote.org) · [Vikimənbə](https://az.wikisource.org) |
| تۆرکجه | azb | [ویکی‌پدیا](https://azb.wikipedia.org) |
| башҡортса | ba | [Википедия](https://ba.wikipedia.org) · [Викидәреслек](https://ba.wikibooks.org) |
| Basa Bali | ban | [Wikipédia](https://ban.wikipedia.org) · [Wikisource](https://ban.wikisource.org) |
| Boarisch | bar | [Wikipedia](https://bar.wikipedia.org) |
| Batak Toba | bbc | [Wikipedia](https://bbc.wikipedia.org) |
| Bikol Central | bcl | [Wikipedia](https://bcl.wikipedia.org) · [Wiksyunaryo](https://bcl.wiktionary.org) · [Wikiquote](https://bcl.wikiquote.org) · [Wikisource](https://bcl.wikisource.org) |
| Bajau Sama | bdr | [Wikipidia](https://bdr.wikipedia.org) |
| беларуская | be | [Вікіпедыя](https://be.wikipedia.org) · [Вікіслоўнік](https://be.wiktionary.org) · [Вікікнігі](https://be.wikibooks.org) · [Wikiquote](https://be.wikiquote.org) · [Вікікрыніцы](https://be.wikisource.org) |
| беларуская (тарашкевіца) | be-tarask | [Вікіпэдыя](https://be-tarask.wikipedia.org) |
| Betawi | bew | [Wikipédi](https://bew.wikipedia.org) · [Wikikamus](https://bew.wiktionary.org) |
| български | bg | [Уикипедия](https://bg.wikipedia.org) · [Уикиречник](https://bg.wiktionary.org) · [Уикикниги](https://bg.wikibooks.org) · [Уикицитат](https://bg.wikiquote.org) · [Уикиизточник](https://bg.wikisource.org) |
| भोजपुरी | bh | [विकिपीडिया](https://bh.wikipedia.org) |
| Bislama | bi | [Wikipedia](https://bi.wikipedia.org) |
| Banjar | bjn | [Wikipidia](https://bjn.wikipedia.org) · [Wiktionary](https://bjn.wiktionary.org) · [Wikipapadah](https://bjn.wikiquote.org) |
| ပအိုဝ်ႏဘာႏသာႏ | blk | [ဝီခီပီးဒီးယား](https://blk.wikipedia.org) · [ဝိစ်သိဉ်နရီ](https://blk.wiktionary.org) |
| bamanankan | bm | [Wikipedia](https://bm.wikipedia.org) |
| বাংলা | bn | [উইকিপিডিয়া](https://bn.wikipedia.org) · [উইকিঅভিধান](https://bn.wiktionary.org) · [উইকিবই](https://bn.wikibooks.org) · [উইকিউক্তি](https://bn.wikiquote.org) · [উইকিসংকলন](https://bn.wikisource.org) · [উইকিভ্রমণ](https://bn.wikivoyage.org) |
| བོད་ཡིག | bo | [Wikipedia](https://bo.wikipedia.org) |
| bòo pìkkà | bol | [Wikipidiya](https://bol.wikipedia.org) |
| বিষ্ণুপ্রিয়া মণিপুরী | bpy | [উইকিপিডিয়া](https://bpy.wikipedia.org) |
| brezhoneg | br | [Wikipedia](https://br.wikipedia.org) · [Wikeriadur](https://br.wiktionary.org) · [Wikiarroud](https://br.wikiquote.org) · [Wikimammenn](https://br.wikisource.org) |
| bosanski | bs | [Wikipedia](https://bs.wikipedia.org) · [Wikiknjige](https://bs.wikibooks.org) · [Wikicitati](https://bs.wikiquote.org) · [Wikizvor](https://bs.wikisource.org) |
| Batak Mandailing | btm | [Wikipedia](https://btm.wikipedia.org) · [Wikikamus](https://btm.wiktionary.org) |
| Basa Ugi | bug | [Wikipedia](https://bug.wikipedia.org) |
| буряад | bxr | [Wikipedia](https://bxr.wikipedia.org) |
| català | ca | [Viquipèdia](https://ca.wikipedia.org) · [Viccionari](https://ca.wiktionary.org) · [Viquillibres](https://ca.wikibooks.org) · [Viquidites](https://ca.wikiquote.org) · [Viquitexts](https://ca.wikisource.org) |
| Chavacano de Zamboanga | cbk-zam | [Wikipedia](https://cbk-zam.wikipedia.org) |
| 閩東語 / Mìng-dĕ̤ng-ngṳ̄ | cdo | [Wikipedia](https://cdo.wikipedia.org) |
| нохчийн | ce | [Википеди](https://ce.wikipedia.org) |
| Cebuano | ceb | [Wikipedia](https://ceb.wikipedia.org) |
| Chamoru | ch | [Wikipedia](https://ch.wikipedia.org) |
| ᏣᎳᎩ | chr | [Wikipedia](https://chr.wikipedia.org) · [Wiktionary](https://chr.wiktionary.org) |
| Tsetsêhestâhese | chy | [Tsétsêhéstâhese Wikipedia](https://chy.wikipedia.org) |
| کوردی | ckb | [ویکیپیدیا](https://ckb.wikipedia.org) · [ویکیفەرھەنگ](https://ckb.wiktionary.org) |
| corsu | co | [Wikipedia](https://co.wikipedia.org) · [Wiktionary](https://co.wiktionary.org) |
| qırımtatarca | crh | [Vikipediya](https://crh.wikipedia.org) |
| čeština | cs | [Wikipedie](https://cs.wikipedia.org) · [Wikislovník](https://cs.wiktionary.org) · [Wikiknihy](https://cs.wikibooks.org) · [Wikicitáty](https://cs.wikiquote.org) · [Wikizdroje](https://cs.wikisource.org) · [Wikiverzita](https://cs.wikiversity.org) · [Wikicesty](https://cs.wikivoyage.org) |
| kaszëbsczi | csb | [Wikipedia](https://csb.wikipedia.org) · [Wiktionary](https://csb.wiktionary.org) |
| словѣньскъ / ⰔⰎⰑⰂⰡⰐⰠⰔⰍⰟ | cu | [Википєдїꙗ](https://cu.wikipedia.org) |
| чӑвашла | cv | [Википеди](https://cv.wikipedia.org) · [Wikibooks](https://cv.wikibooks.org) |
| Cymraeg | cy | [Wicipedia](https://cy.wikipedia.org) · [Wiciadur](https://cy.wiktionary.org) · [Wicilyfrau](https://cy.wikibooks.org) · [Wikiquote](https://cy.wikiquote.org) · [Wicidestun](https://cy.wikisource.org) |
| dansk | da | [Wikipedia](https://da.wikipedia.org) · [Wiktionary](https://da.wiktionary.org) · [Wikibooks](https://da.wikibooks.org) · [Wikiquote](https://da.wikiquote.org) · [Wikisource](https://da.wikisource.org) |
| dagbanli | dag | [Dagbani Wikipedia](https://dag.wikipedia.org) |
| Deutsch | de | [Wikipedia](https://de.wikipedia.org) · [Wiktionary](https://de.wiktionary.org) · [Wikibooks](https://de.wikibooks.org) · [Wikiquote](https://de.wikiquote.org) · [Wikisource](https://de.wikisource.org) · [Wikiversity](https://de.wikiversity.org) · [Wikivoyage](https://de.wikivoyage.org) |
| Dagaare | dga | [Wikipiideɛ](https://dga.wikipedia.org) |
| Thuɔŋjäŋ | din | [Wikipedia](https://din.wikipedia.org) |
| Zazaki | diq | [Wikipedia](https://diq.wikipedia.org) · [Wikiqısebend](https://diq.wiktionary.org) |
| dolnoserbski | dsb | [Wikipedija](https://dsb.wikipedia.org) |
| Kadazandusun | dtp | [Wikipedia](https://dtp.wikipedia.org) |
| डोटेली | dty | [विकिपिडिया](https://dty.wikipedia.org) |
| ދިވެހިބަސް | dv | [ވިކިޕީޑިއާ](https://dv.wikipedia.org) · [ވިކިރަދީފު](https://dv.wiktionary.org) |
| ཇོང་ཁ | dz | [Wikipedia](https://dz.wikipedia.org) |
| eʋegbe | ee | [Wikipedia](https://ee.wikipedia.org) |
| Ελληνικά | el | [Βικιπαίδεια](https://el.wikipedia.org) · [Βικιλεξικό](https://el.wiktionary.org) · [Βικιβιβλία](https://el.wikibooks.org) · [Βικιφθέγματα](https://el.wikiquote.org) · [Βικιθήκη](https://el.wikisource.org) · [Βικιεπιστήμιο](https://el.wikiversity.org) · [Βικιταξίδια](https://el.wikivoyage.org) |
| emiliàn e rumagnòl | eml | [Wikipedia](https://eml.wikipedia.org) |
| English | en | [Wikipedia](https://en.wikipedia.org) · [Wiktionary](https://en.wiktionary.org) · [Wikibooks](https://en.wikibooks.org) · [Wikiquote](https://en.wikiquote.org) · [Wikisource](https://en.wikisource.org) · [Wikiversity](https://en.wikiversity.org) · [Wikivoyage](https://en.wikivoyage.org) |
| Esperanto | eo | [Vikipedio](https://eo.wikipedia.org) · [Vikivortaro](https://eo.wiktionary.org) · [Vikilibroj](https://eo.wikibooks.org) · [Vikicitaro](https://eo.wikiquote.org) · [Vikifontaro](https://eo.wikisource.org) · [Vikivojaĝo](https://eo.wikivoyage.org) |
| español | es | [Wikipedia](https://es.wikipedia.org) · [Wikcionario](https://es.wiktionary.org) · [Wikilibros](https://es.wikibooks.org) · [Wikiquote](https://es.wikiquote.org) · [Wikisource](https://es.wikisource.org) · [Wikiversidad](https://es.wikiversity.org) · [Wikiviajes](https://es.wikivoyage.org) |
| eesti | et | [Vikipeedia](https://et.wikipedia.org) · [Vikisõnastik](https://et.wiktionary.org) · [Vikiõpikud](https://et.wikibooks.org) · [Vikitsitaadid](https://et.wikiquote.org) · [Vikitekstid](https://et.wikisource.org) |
| euskara | eu | [Wikipedia](https://eu.wikipedia.org) · [Wiktionary](https://eu.wiktionary.org) · [Wikibooks](https://eu.wikibooks.org) · [Wikiquote](https://eu.wikiquote.org) · [Wikiteka](https://eu.wikisource.org) |
| estremeñu | ext | [Güiquipedia](https://ext.wikipedia.org) |
| فارسی | fa | [ویکی‌پدیا](https://fa.wikipedia.org) · [ویکی‌واژه](https://fa.wiktionary.org) · [ویکی‌کتاب](https://fa.wikibooks.org) · [ویکی‌گفتاورد](https://fa.wikiquote.org) · [ویکی‌نبشته](https://fa.wikisource.org) · [ویکی‌سفر](https://fa.wikivoyage.org) |
| mfantse | fat | [Wikipedia](https://fat.wikipedia.org) |
| Fulfulde | ff | [Wikipedia](https://ff.wikipedia.org) |
| suomi | fi | [Wikipedia](https://fi.wikipedia.org) · [Wikisanakirja](https://fi.wiktionary.org) · [Wikikirjasto](https://fi.wikibooks.org) · [Wikisitaatit](https://fi.wikiquote.org) · [Wikiaineisto](https://fi.wikisource.org) · [Wikiopisto](https://fi.wikiversity.org) · [Wikimatkat](https://fi.wikivoyage.org) |
| Na Vosa Vakaviti | fj | [Wikipedia](https://fj.wikipedia.org) · [Wiktionary](https://fj.wiktionary.org) |
| føroyskt | fo | [Wikipedia](https://fo.wikipedia.org) · [Wiktionary](https://fo.wiktionary.org) · [Wikiheimild](https://fo.wikisource.org) |
| fɔ̀ngbè | fon | [Wikipedya](https://fon.wikipedia.org) |
| français | fr | [Wikipédia](https://fr.wikipedia.org) · [Wiktionnaire](https://fr.wiktionary.org) · [Wikilivres](https://fr.wikibooks.org) · [Wikiquote](https://fr.wikiquote.org) · [Wikisource](https://fr.wikisource.org) · [Wikiversité](https://fr.wikiversity.org) · [Wikivoyage](https://fr.wikivoyage.org) |
| arpetan | frp | [Vouiquipèdia](https://frp.wikipedia.org) |
| Nordfriisk | frr | [Wikipedia](https://frr.wikipedia.org) |
| furlan | fur | [Vichipedie](https://fur.wikipedia.org) |
| Frysk | fy | [Wikipedy](https://fy.wikipedia.org) · [Wikiwurdboek](https://fy.wiktionary.org) · [Wikibooks](https://fy.wikibooks.org) |
| Gaeilge | ga | [Vicipéid](https://ga.wikipedia.org) · [Vicífhoclóir](https://ga.wiktionary.org) |
| Gagauz | gag | [Vikipediya](https://gag.wikipedia.org) |
| 贛語 | gan | [維基百科](https://gan.wikipedia.org) |
| kriyòl gwiyannen | gcr | [Wikipédja](https://gcr.wikipedia.org) |
| Gàidhlig | gd | [Uicipeid](https://gd.wikipedia.org) · [Wiktionary](https://gd.wiktionary.org) |
| galego | gl | [Wikipedia](https://gl.wikipedia.org) · [Wiktionary](https://gl.wiktionary.org) · [Wikibooks](https://gl.wikibooks.org) · [Wikiquote](https://gl.wikiquote.org) · [Wikisource](https://gl.wikisource.org) |
| گیلکی | glk | [Wikipedia](https://glk.wikipedia.org) |
| Avañe'ẽ | gn | [Vikipetã](https://gn.wikipedia.org) · [Wiktionary](https://gn.wiktionary.org) |
| गोंयची कोंकणी / Gõychi Konknni | gom | [विकिपीडिया](https://gom.wikipedia.org) · [Wiktionary](https://gom.wiktionary.org) |
| Bahasa Hulontalo | gor | [Wikipedia](https://gor.wikipedia.org) · [Wikikamus](https://gor.wiktionary.org) · [Wikilumadu](https://gor.wikiquote.org) |
| 𐌲𐌿𐍄𐌹𐍃𐌺 | got | [Wikipedia](https://got.wikipedia.org) |
| Ghanaian Pidgin | gpe | [Wikipedia](https://gpe.wikipedia.org) |
| Alemannisch | gsw | [Wikipedia](https://als.wikipedia.org) |
| ગુજરાતી | gu | [વિકિપીડિયા](https://gu.wikipedia.org) · [વિકિકોશ](https://gu.wiktionary.org) · [વિકિસૂક્તિ](https://gu.wikiquote.org) · [વિકિસ્રોત](https://gu.wikisource.org) |
| wayuunaiki | guc | [Wikipeetia](https://guc.wikipedia.org) |
| farefare | gur | [Wikipiidiya](https://gur.wikipedia.org) |
| gungbe | guw | [Wikipedia](https://guw.wikipedia.org) · [Wiktionary](https://guw.wiktionary.org) · [Wikiquote](https://guw.wikiquote.org) |
| Gaelg | gv | [Wikipedia](https://gv.wikipedia.org) · [Wiktionary](https://gv.wiktionary.org) |
| Hausa | ha | [Wikipedia](https://ha.wikipedia.org) · [Wiktionary](https://ha.wiktionary.org) |
| 客家語 / Hak-kâ-ngî | hak | [Wikipedia](https://hak.wikipedia.org) |
| Hawaiʻi | haw | [Wikipedia](https://haw.wikipedia.org) |
| עברית | he | [ויקיפדיה](https://he.wikipedia.org) · [ויקימילון](https://he.wiktionary.org) · [ויקיספר](https://he.wikibooks.org) · [ויקיציטוט](https://he.wikiquote.org) · [ויקיטקסט](https://he.wikisource.org) · [ויקימסע](https://he.wikivoyage.org) |
| हिन्दी | hi | [विकिपीडिया](https://hi.wikipedia.org) · [विक्षनरी](https://hi.wiktionary.org) · [विकिपुस्तक](https://hi.wikibooks.org) · [विकिसूक्ति](https://hi.wikiquote.org) · [विकिस्रोत](https://hi.wikisource.org) · [विकिविश्वविद्यालय](https://hi.wikiversity.org) · [विकियात्रा](https://hi.wikivoyage.org) |
| Fiji Hindi | hif | [Wikipedia](https://hif.wikipedia.org) · [Sabdkosh](https://hif.wiktionary.org) |
| hrvatski | hr | [Wikipedija](https://hr.wikipedia.org) · [Wiktionary](https://hr.wiktionary.org) · [Wikibooks](https://hr.wikibooks.org) · [Wikicitat](https://hr.wikiquote.org) · [Wikizvor](https://hr.wikisource.org) |
| hornjoserbsce | hsb | [Wikipedija](https://hsb.wikipedia.org) · [Wikisłownik](https://hsb.wiktionary.org) |
| Kreyòl ayisyen | ht | [Wikipedya](https://ht.wikipedia.org) |
| magyar | hu | [Wikipédia](https://hu.wikipedia.org) · [Wikiszótár](https://hu.wiktionary.org) · [Wikikönyvek](https://hu.wikibooks.org) · [Wikidézet](https://hu.wikiquote.org) · [Wikiforrás](https://hu.wikisource.org) |
| հայերեն | hy | [Վիքիպեդիա](https://hy.wikipedia.org) · [Վիքիբառարան](https://hy.wiktionary.org) · [Վիքիգրքեր](https://hy.wikibooks.org) · [Վիքիքաղվածք](https://hy.wikiquote.org) · [Վիքիդարան](https://hy.wikisource.org) |
| Արեւմտահայերէն | hyw | [Ուիքիփետիա](https://hyw.wikipedia.org) |
| interlingua | ia | [Wikipedia](https://ia.wikipedia.org) · [Wiktionario](https://ia.wiktionary.org) · [Wikibooks](https://ia.wikibooks.org) |
| Jaku Iban | iba | [Wikipedia](https://iba.wikipedia.org) |
| Bahasa Indonesia | id | [Wikipedia](https://id.wikipedia.org) · [Wikikamus](https://id.wiktionary.org) · [Wikibuku](https://id.wikibooks.org) · [Wikikutip](https://id.wikiquote.org) · [Wikisumber](https://id.wikisource.org) · [Wikiwisata](https://id.wikivoyage.org) |
| Interlingue | ie | [Wikipedia](https://ie.wikipedia.org) · [Wiktionary](https://ie.wiktionary.org) |
| Igbo | ig | [Wikipedia](https://ig.wikipedia.org) · [Wiktionary](https://ig.wiktionary.org) · [Wikiquote](https://ig.wikiquote.org) |
| Igala | igl | [Wikipídiya](https://igl.wikipedia.org) |
| Iñupiatun | ik | [Wikipedia](https://ik.wikipedia.org) |
| Ilokano | ilo | [Wikipedia](https://ilo.wikipedia.org) |
| гӀалгӀай | inh | [Википеди](https://inh.wikipedia.org) |
| Ido | io | [Wikipedio](https://io.wikipedia.org) · [Wikivortaro](https://io.wiktionary.org) |
| íslenska | is | [Wikipedia](https://is.wikipedia.org) · [Wikiorðabók](https://is.wiktionary.org) · [Wikibækur](https://is.wikibooks.org) · [Wikivitnun](https://is.wikiquote.org) · [Wikiheimild](https://is.wikisource.org) |
| medžuslovjansky | isv | [Vikipedija](https://isv.wikipedia.org) |
| italiano | it | [Wikipedia](https://it.wikipedia.org) · [Wikizionario](https://it.wiktionary.org) · [Wikibooks](https://it.wikibooks.org) · [Wikiquote](https://it.wikiquote.org) · [Wikisource](https://it.wikisource.org) · [Wikiversità](https://it.wikiversity.org) · [Wikivoyage](https://it.wikivoyage.org) |
| ᐃᓄᒃᑎᑐᑦ / inuktitut | iu | [ᐅᐃᑭᐱᑎᐊ](https://iu.wikipedia.org) · [Wiktionary](https://iu.wiktionary.org) |
| 日本語 | ja | [Wikipedia](https://ja.wikipedia.org) · [Wiktionary](https://ja.wiktionary.org) · [Wikibooks](https://ja.wikibooks.org) · [Wikiquote](https://ja.wikiquote.org) · [Wikisource](https://ja.wikisource.org) · [ウィキバーシティ](https://ja.wikiversity.org) · [ウィキボヤージュ](https://ja.wikivoyage.org) |
| Patois | jam | [Wikipidia](https://jam.wikipedia.org) |
| la .lojban. | jbo | [Wikipedia](https://jbo.wikipedia.org) · [Wiktionary](https://jbo.wiktionary.org) |
| Jawa | jv | [Wikipédia](https://jv.wikipedia.org) · [Wikisastra](https://jv.wiktionary.org) · [Wikisumber](https://jv.wikisource.org) |
| ქართული | ka | [ვიკიპედია](https://ka.wikipedia.org) · [ვიქსიკონი](https://ka.wiktionary.org) · [ვიკიწიგნები](https://ka.wikibooks.org) · [ვიკიციტატა](https://ka.wikiquote.org) · [ვიკიწყარო](https://ka.wikisource.org) |
| Qaraqalpaqsha | kaa | [Wikipedia](https://kaa.wikipedia.org) · [Wikisózlik](https://kaa.wiktionary.org) |
| Taqbaylit | kab | [Wikipedia](https://kab.wikipedia.org) |
| Karai-karai | kai | [Wikipèdiya](https://kai.wikipedia.org) |
| Jju | kaj | [Wikipedia](https://kaj.wikipedia.org) |
| адыгэбзэ | kbd | [Уикипедиэ](https://kbd.wikipedia.org) · [Википсалъалъэ](https://kbd.wiktionary.org) |
| Kabɩyɛ | kbp | [Wikipediya](https://kbp.wikipedia.org) |
| Tyap | kcg | [Wikipedia](https://kcg.wikipedia.org) · [Swánga̱lyiatwuki](https://kcg.wiktionary.org) |
| Kongo | kg | [Wikipedia](https://kg.wikipedia.org) |
| Kumoring | kge | [Wikipidiya](https://kge.wikipedia.org) |
| Gĩkũyũ | ki | [Wikipedia](https://ki.wikipedia.org) |
| қазақша | kk | [Уикипедия](https://kk.wikipedia.org) · [Уикисөздік](https://kk.wiktionary.org) · [Уикикітап](https://kk.wikibooks.org) |
| kalaallisut | kl | [Wiktionary](https://kl.wiktionary.org) |
| ភាសាខ្មែរ | km | [វិគីភីឌា](https://km.wikipedia.org) · [Wiktionary](https://km.wiktionary.org) · [Wikibooks](https://km.wikibooks.org) |
| ಕನ್ನಡ | kn | [ವಿಕಿಪೀಡಿಯ](https://kn.wikipedia.org) · [ವಿಕ್ಷನರಿ](https://kn.wiktionary.org) · [ವಿಕಿಕೋಟ್](https://kn.wikiquote.org) · [ವಿಕಿಸೋರ್ಸ್](https://kn.wikisource.org) |
| Yerwa Kanuri | knc | [Wikipedia](https://knc.wikipedia.org) |
| 한국어 | ko | [위키백과](https://ko.wikipedia.org) · [위키낱말사전](https://ko.wiktionary.org) · [위키책](https://ko.wikibooks.org) · [위키인용집](https://ko.wikiquote.org) · [위키문헌](https://ko.wikisource.org) · [위키배움터](https://ko.wikiversity.org) |
| перем коми | koi | [Википедия](https://koi.wikipedia.org) |
| къарачай-малкъар | krc | [Википедия](https://krc.wikipedia.org) |
| کٲشُر | ks | [وِکیٖپیٖڈیا](https://ks.wikipedia.org) · [وِکیٖلۄغَتھ](https://ks.wiktionary.org) |
| Ripoarisch | ksh | [Wikipedia](https://ksh.wikipedia.org) |
| kurdî | ku | [Wîkîpediya](https://ku.wikipedia.org) · [Wîkîferheng](https://ku.wiktionary.org) · [Wikibooks](https://ku.wikibooks.org) · [Wikiquote](https://ku.wikiquote.org) |
| Kʋsaal | kus | [Wikipiidia](https://kus.wikipedia.org) |
| коми | kv | [Wikipedia](https://kv.wikipedia.org) |
| kernowek | kw | [Wikipedia](https://kw.wikipedia.org) · [Wiktionary](https://kw.wiktionary.org) |
| кыргызча | ky | [Википедия](https://ky.wikipedia.org) · [Wiktionary](https://ky.wiktionary.org) · [Wikiquote](https://ky.wikiquote.org) |
| Latina | la | [Vicipaedia](https://la.wikipedia.org) · [Victionarium](https://la.wiktionary.org) · [Vicilibri](https://la.wikibooks.org) · [Vicicitatio](https://la.wikiquote.org) · [Wikisource](https://la.wikisource.org) |
| Ladino | lad | [Vikipedya](https://lad.wikipedia.org) |
| Lëtzebuergesch | lb | [Wikipedia](https://lb.wikipedia.org) · [Wiktionnaire](https://lb.wiktionary.org) |
| лакку | lbe | [Википедия](https://lbe.wikipedia.org) |
| лезги | lez | [Википедия](https://lez.wikipedia.org) |
| Lingua Franca Nova | lfn | [Vicipedia](https://lfn.wikipedia.org) |
| Luganda | lg | [Wikipedia](https://lg.wikipedia.org) |
| Limburgs | li | [Wikipedia](https://li.wikipedia.org) · [Wiktionary](https://li.wiktionary.org) · [Wikibeuk](https://li.wikibooks.org) · [Wikiquote](https://li.wikiquote.org) · [Wikibrónne](https://li.wikisource.org) |
| Ligure | lij | [Wikipedia](https://lij.wikipedia.org) · [Wikivivàgna](https://lij.wikisource.org) |
| Ladin | lld | [Wikipedia](https://lld.wikipedia.org) |
| lombard | lmo | [Wikipedia](https://lmo.wikipedia.org) · [Wiktionary](https://lmo.wiktionary.org) |
| lingála | ln | [Wikipedia](https://ln.wikipedia.org) · [Wiktionary](https://ln.wiktionary.org) |
| ລາວ | lo | [ວິກິພີເດຍ](https://lo.wikipedia.org) · [Wiktionary](https://lo.wiktionary.org) |
| lietuvių | lt | [Vikipedija](https://lt.wikipedia.org) · [Vikižodynas](https://lt.wiktionary.org) · [Wikibooks](https://lt.wikibooks.org) · [Wikiquote](https://lt.wikiquote.org) · [Vikišaltiniai](https://lt.wikisource.org) |
| latgaļu | ltg | [Vikipedeja](https://ltg.wikipedia.org) |
| latviešu | lv | [Vikipēdija](https://lv.wikipedia.org) · [Wiktionary](https://lv.wiktionary.org) |
| 文言 | lzh | [維基大典](https://zh-classical.wikipedia.org) |
| Madhurâ | mad | [Wikipedia](https://mad.wikipedia.org) · [Wikioca'](https://mad.wiktionary.org) · [Wikigherbhung](https://mad.wikisource.org) |
| मगही | mag | [विकिपीडिया](https://mag.wikipedia.org) |
| मैथिली | mai | [विकिपिडिया](https://mai.wikipedia.org) |
| Basa Banyumasan | map-bms | [Wikipedia](https://map-bms.wikipedia.org) |
| мокшень | mdf | [Википедиесь](https://mdf.wikipedia.org) |
| Malagasy | mg | [Wikipedia](https://mg.wikipedia.org) · [Wiktionary](https://mg.wiktionary.org) · [Wikibooks](https://mg.wikibooks.org) |
| олык марий | mhr | [Википедий](https://mhr.wikipedia.org) |
| Māori | mi | [Wikipedia](https://mi.wikipedia.org) · [Wiktionary](https://mi.wiktionary.org) |
| Minangkabau | min | [Wikipedia](https://min.wikipedia.org) · [Wikikato](https://min.wiktionary.org) · [Wikibuku](https://min.wikibooks.org) · [Wikipituah](https://min.wikiquote.org) · [Wikibasurek](https://min.wikisource.org) |
| македонски | mk | [Википедија](https://mk.wikipedia.org) · [Викиречник](https://mk.wiktionary.org) · [Викикниги](https://mk.wikibooks.org) · [Wikisource](https://mk.wikisource.org) |
| മലയാളം | ml | [വിക്കിപീഡിയ](https://ml.wikipedia.org) · [വിക്കിനിഘണ്ടു](https://ml.wiktionary.org) · [വിക്കിപാഠശാല](https://ml.wikibooks.org) · [വിക്കിചൊല്ലുകൾ](https://ml.wikiquote.org) · [വിക്കിഗ്രന്ഥശാല](https://ml.wikisource.org) · [വിക്കിയാത്ര](https://ml.wikivoyage.org) |
| монгол | mn | [Википедиа](https://mn.wikipedia.org) · [Викитоль](https://mn.wiktionary.org) |
| ꯃꯤꯇꯩ ꯂꯣꯟ | mni | [ꯋꯤꯀꯤꯄꯦꯗꯤꯌꯥ](https://mni.wikipedia.org) · [ꯋꯤꯛꯁꯟꯅꯔꯤ](https://mni.wiktionary.org) |
| ဘာသာမန် | mnw | [ဝဳကဳပဳဒဳယာ](https://mnw.wikipedia.org) · [ဝိက်ရှေန်နရဳ](https://mnw.wiktionary.org) |
| moore | mos | [Wikipidiya](https://mos.wikipedia.org) |
| मराठी | mr | [विकिपीडिया](https://mr.wikipedia.org) · [Wiktionary](https://mr.wiktionary.org) · [विकिबुक्स](https://mr.wikibooks.org) · [Wikiquote](https://mr.wikiquote.org) · [विकिस्रोत](https://mr.wikisource.org) |
| кырык мары | mrj | [Википеди](https://mrj.wikipedia.org) |
| Bahasa Melayu | ms | [Wikipedia](https://ms.wikipedia.org) · [Wikikamus](https://ms.wiktionary.org) · [Wikibuku](https://ms.wikibooks.org) · [Wikipetik](https://ms.wikiquote.org) · [Wikisumber](https://ms.wikisource.org) |
| Malti | mt | [Wikipedija](https://mt.wikipedia.org) · [Wikizzjunarju](https://mt.wiktionary.org) |
| Mirandés | mwl | [Biquipédia](https://mwl.wikipedia.org) |
| မြန်မာဘာသာ | my | [ဝီကီပီးဒီးယား](https://my.wikipedia.org) · [ဝစ်ရှင်နရီ](https://my.wiktionary.org) · [ဝီကီရင်းမြစ်](https://my.wikisource.org) |
| эрзянь | myv | [Википедиясь](https://myv.wikipedia.org) |
| مازِرونی | mzn | [ویکی‌پدیا](https://mzn.wikipedia.org) |
| Dorerin Naoero | na | [Wiktionary](https://na.wiktionary.org) |
| Nāhuatl | nah | [Huiquipedia](https://nah.wikipedia.org) · [Wiktionary](https://nah.wiktionary.org) |
| 閩南語 / Bân-lâm-gí | nan | [Wikipedia](https://zh-min-nan.wikipedia.org) · [Wiktionary](https://zh-min-nan.wiktionary.org) · [Wiki Tô·-su-kóan](https://zh-min-nan.wikisource.org) |
| Napulitano | nap | [Wikipedia](https://nap.wikipedia.org) · [Wikisource](https://nap.wikisource.org) |
| Plattdüütsch | nds | [Wikipedia](https://nds.wikipedia.org) · [Wiktionary](https://nds.wiktionary.org) |
| Nedersaksies | nds-nl | [Wikipedia](https://nds-nl.wikipedia.org) |
| नेपाली | ne | [विकिपिडिया](https://ne.wikipedia.org) · [Wiktionary](https://ne.wiktionary.org) · [विकिपुस्तक](https://ne.wikibooks.org) |
| नेपाल भाषा | new | [Wikipedia](https://new.wikipedia.org) |
| Li Niha | nia | [Wikipedia](https://nia.wikipedia.org) · [Wikikamus](https://nia.wiktionary.org) |
| Nederlands | nl | [Wikipedia](https://nl.wikipedia.org) · [WikiWoordenboek](https://nl.wiktionary.org) · [Wikibooks](https://nl.wikibooks.org) · [Wikiquote](https://nl.wikiquote.org) · [Wikisource](https://nl.wikisource.org) · [Wikivoyage](https://nl.wikivoyage.org) |
| norsk nynorsk | nn | [Wikipedia](https://nn.wikipedia.org) · [Wiktionary](https://nn.wiktionary.org) · [Wikiquote](https://nn.wikiquote.org) |
| norsk | no | [Wikipedia](https://no.wikipedia.org) · [Wiktionary](https://no.wiktionary.org) · [Wikibøker](https://no.wikibooks.org) · [Wikiquote](https://no.wikiquote.org) · [Wikikilden](https://no.wikisource.org) |
| Novial | nov | [Wikipedia](https://nov.wikipedia.org) |
| ߒߞߏ | nqo | [ߥߞߌߔߘߋߞߎ](https://nqo.wikipedia.org) |
| isiNdebele seSewula | nr | [Wikiphidiya](https://nr.wikipedia.org) |
| Nouormand | nrm | [Wikipedia](https://nrm.wikipedia.org) |
| Sesotho sa Leboa | nso | [Wikipedia](https://nso.wikipedia.org) |
| Nupe | nup | [Wikipedia](https://nup.wikipedia.org) |
| Diné bizaad | nv | [Wikipedia](https://nv.wikipedia.org) |
| Chi-Chewa | ny | [Wikipedia](https://ny.wikipedia.org) |
| occitan | oc | [Wikipèdia](https://oc.wikipedia.org) · [Wikiccionari](https://oc.wiktionary.org) · [Wikilibres](https://oc.wikibooks.org) |
| livvinkarjala | olo | [Wikipedii](https://olo.wikipedia.org) |
| Oromoo | om | [Wikipedia](https://om.wikipedia.org) · [Wiktionary](https://om.wiktionary.org) |
| ଓଡ଼ିଆ | or | [ଉଇକିପିଡ଼ିଆ](https://or.wikipedia.org) · [ଉଇକିଅଭିଧାନ](https://or.wiktionary.org) · [ଉଇକିପାଠାଗାର](https://or.wikisource.org) |
| ирон | os | [Википеди](https://os.wikipedia.org) |
| ਪੰਜਾਬੀ | pa | [ਵਿਕੀਪੀਡੀਆ](https://pa.wikipedia.org) · [Wiktionary](https://pa.wiktionary.org) · [Wikibooks](https://pa.wikibooks.org) · [ਵਿਕੀਸਰੋਤ](https://pa.wikisource.org) |
| Pangasinan | pag | [Wikipedia](https://pag.wikipedia.org) |
| Kapampangan | pam | [Wikipedia](https://pam.wikipedia.org) |
| Papiamentu | pap | [Wikipedia](https://pap.wikipedia.org) |
| Picard | pcd | [Wikipedia](https://pcd.wikipedia.org) |
| Naijá | pcm | [Wikipedia](https://pcm.wikipedia.org) · [Wikitok](https://pcm.wikiquote.org) |
| Deitsch | pdc | [Wikipedia](https://pdc.wikipedia.org) |
| Pälzisch | pfl | [Wikipedia](https://pfl.wikipedia.org) |
| पालि | pi | [Wikipedia](https://pi.wikipedia.org) |
| polski | pl | [Wikipedia](https://pl.wikipedia.org) · [Wikisłownik](https://pl.wiktionary.org) · [Wikibooks](https://pl.wikibooks.org) · [Wikicytaty](https://pl.wikiquote.org) · [Wikiźródła](https://pl.wikisource.org) · [Wikipodróże](https://pl.wikivoyage.org) |
| Piemontèis | pms | [Wikipedia](https://pms.wikipedia.org) · [Wikisource](https://pms.wikisource.org) |
| پنجابی | pnb | [وکیپیڈیا](https://pnb.wikipedia.org) · [وکشنری](https://pnb.wiktionary.org) |
| Ποντιακά | pnt | [Βικιπαίδεια](https://pnt.wikipedia.org) |
| Nawat | ppl | [Wikiamachti](https://ppl.wikipedia.org) |
| پښتو | ps | [ويکيپېډيا](https://ps.wikipedia.org) · [ويکيسيند](https://ps.wiktionary.org) · [ويکيسفر](https://ps.wikivoyage.org) |
| português | pt | [Wikipédia](https://pt.wikipedia.org) · [Wikcionário](https://pt.wiktionary.org) · [Wikilivros](https://pt.wikibooks.org) · [Wikiquote](https://pt.wikiquote.org) · [Wikisource](https://pt.wikisource.org) · [Wikiversidade](https://pt.wikiversity.org) · [Wikivoyage](https://pt.wikivoyage.org) |
| pinayuanan | pwn | [Wikipedia](https://pwn.wikipedia.org) |
| Runa Simi | qu | [Wikipedia](https://qu.wikipedia.org) · [Wiktionary](https://qu.wiktionary.org) |
| ရခိုင် | rki | [ဝီကီးပီးဒီးယား](https://rki.wikipedia.org) |
| rumantsch | rm | [Wikipedia](https://rm.wikipedia.org) |
| romani čhib | rmy | [Vikipidiya](https://rmy.wikipedia.org) |
| ikirundi | rn | [Wikipedia](https://rn.wikipedia.org) |
| română | ro | [Wikipedia](https://ro.wikipedia.org) · [Wikționar](https://ro.wiktionary.org) · [Wikimanuale](https://ro.wikibooks.org) · [Wikicitat](https://ro.wikiquote.org) · [Wikisource](https://ro.wikisource.org) · [Wikivoyage](https://ro.wikivoyage.org) |
| tarandíne | roa-tara | [Wikipedia](https://roa-tara.wikipedia.org) |
| руски | rsk | [Википедия](https://rsk.wikipedia.org) |
| русский | ru | [Википедия](https://ru.wikipedia.org) · [Викисловарь](https://ru.wiktionary.org) · [Викиучебник](https://ru.wikibooks.org) · [Викицитатник](https://ru.wikiquote.org) · [Викитека](https://ru.wikisource.org) · [Викиверситет](https://ru.wikiversity.org) · [Wikivoyage](https://ru.wikivoyage.org) |
| русиньскый | rue | [Вікіпедія](https://rue.wikipedia.org) |
| armãneashti | rup | [Wikipedia](https://roa-rup.wikipedia.org) · [Wiktionary](https://roa-rup.wiktionary.org) |
| Ikinyarwanda | rw | [Wikipedia](https://rw.wikipedia.org) · [Wiktionary](https://rw.wiktionary.org) |
| संस्कृतम् | sa | [विकिपीडिया](https://sa.wikipedia.org) · [विकिशब्दकोशः](https://sa.wiktionary.org) · [विकिपुस्तकानि](https://sa.wikibooks.org) · [विकिसूक्तिः](https://sa.wikiquote.org) · [विकिस्रोतः](https://sa.wikisource.org) |
| саха тыла | sah | [Бикипиэдьийэ](https://sah.wikipedia.org) · [Биики_Домох](https://sah.wikiquote.org) · [Бикитиэкэ](https://sah.wikisource.org) |
| ᱥᱟᱱᱛᱟᱲᱤ | sat | [ᱣᱤᱠᱤᱯᱤᱰᱤᱭᱟ](https://sat.wikipedia.org) · [ᱣᱤᱠᱤ ᱟᱹᱲᱟᱹ ᱢᱩᱨᱟᱹᱭ](https://sat.wiktionary.org) |
| sardu | sc | [Wikipedia](https://sc.wikipedia.org) |
| sicilianu | scn | [Wikipedia](https://scn.wikipedia.org) · [Wikizziunariu](https://scn.wiktionary.org) |
| Scots | sco | [Wikipedia](https://sco.wikipedia.org) |
| سنڌي | sd | [وڪيپيڊيا](https://sd.wikipedia.org) · [Wiktionary](https://sd.wiktionary.org) |
| davvisámegiella | se | [Wikipedia](https://se.wikipedia.org) |
| Sängö | sg | [Wikipedia](https://sg.wikipedia.org) · [Wiktionary](https://sg.wiktionary.org) |
| žemaitėška | sgs | [Wikipedia](https://bat-smg.wikipedia.org) |
| srpskohrvatski / српскохрватски | sh | [Wikipedija](https://sh.wikipedia.org) · [Wikirječnik](https://sh.wiktionary.org) |
| Taclḥit | shi | [Wikipedia](https://shi.wikipedia.org) |
| တႆး | shn | [ဝီႇၶီႇၽီးတီးယႃး](https://shn.wikipedia.org) · [ဝိၵ်ႇသျိၼ်ႇၼရီႇ](https://shn.wiktionary.org) · [ဝီႇၶီႇပပ်ႉ](https://shn.wikibooks.org) · [ဝီႇၶီႇဝွႆးဢဵတ်ႇꩡ်](https://shn.wikivoyage.org) |
| tacawit | shy | [Wikasegzawal](https://shy.wiktionary.org) |
| සිංහල | si | [විකිපීඩියා](https://si.wikipedia.org) · [Wiktionary](https://si.wiktionary.org) · [Wikibooks](https://si.wikibooks.org) |
| Simple English | simple | [Wikipedia](https://simple.wikipedia.org) · [Wiktionary](https://simple.wiktionary.org) |
| slovenčina | sk | [Wikipédia](https://sk.wikipedia.org) · [Wikislovník](https://sk.wiktionary.org) · [Wikiknihy](https://sk.wikibooks.org) · [Wikicitáty](https://sk.wikiquote.org) · [Wikizdroje](https://sk.wikisource.org) |
| سرائیکی | skr | [وکیپیڈیا](https://skr.wikipedia.org) · [وکشنری](https://skr.wiktionary.org) |
| slovenščina | sl | [Wikipedija](https://sl.wikipedia.org) · [Wikislovar](https://sl.wiktionary.org) · [Wikiknjige](https://sl.wikibooks.org) · [Wikinavedek](https://sl.wikiquote.org) · [Wikivir](https://sl.wikisource.org) · [Wikiverza](https://sl.wikiversity.org) |
| Gagana Samoa | sm | [Wikipedia](https://sm.wikipedia.org) · [Wiktionary](https://sm.wiktionary.org) |
| anarâškielâ | smn | [Wikipedia](https://smn.wikipedia.org) |
| chiShona | sn | [Wikipedia](https://sn.wikipedia.org) |
| Soomaaliga | so | [Wikipedia](https://so.wikipedia.org) · [Wiktionary](https://so.wiktionary.org) |
| shqip | sq | [Wikipedia](https://sq.wikipedia.org) · [Wiktionary](https://sq.wiktionary.org) · [Wikibooks](https://sq.wikibooks.org) · [Wikiquote](https://sq.wikiquote.org) |
| српски / srpski | sr | [Википедија](https://sr.wikipedia.org) · [Викиречник](https://sr.wiktionary.org) · [Викикњиге](https://sr.wikibooks.org) · [Викицитат](https://sr.wikiquote.org) · [Викизворник](https://sr.wikisource.org) |
| Sranantongo | srn | [Wikipedia](https://srn.wikipedia.org) |
| SiSwati | ss | [Wikipedia](https://ss.wikipedia.org) · [Wiktionary](https://ss.wiktionary.org) |
| Sesotho | st | [Wikipedia](https://st.wikipedia.org) · [Wiktionary](https://st.wiktionary.org) |
| Seeltersk | stq | [Wikipedia](https://stq.wikipedia.org) |
| Sunda | su | [Wikipedia](https://su.wikipedia.org) · [Wiktionary](https://su.wiktionary.org) · [Wikiquote](https://su.wikiquote.org) · [Wikipabukon](https://su.wikisource.org) |
| svenska | sv | [Wikipedia](https://sv.wikipedia.org) · [Wiktionary](https://sv.wiktionary.org) · [Wikibooks](https://sv.wikibooks.org) · [Wikiquote](https://sv.wikiquote.org) · [Wikisource](https://sv.wikisource.org) · [Wikiversity](https://sv.wikiversity.org) · [Wikivoyage](https://sv.wikivoyage.org) |
| Kiswahili | sw | [Wikipedia](https://sw.wikipedia.org) · [Wiktionary](https://sw.wiktionary.org) |
| ꠍꠤꠟꠐꠤ | syl | [ꠃꠁꠇꠤꠙꠤꠒꠤꠀ](https://syl.wikipedia.org) |
| ślůnski | szl | [Wikipedia](https://szl.wikipedia.org) |
| Sakizaya | szy | [Wikipitiya](https://szy.wikipedia.org) |
| தமிழ் | ta | [விக்கிப்பீடியா](https://ta.wikipedia.org) · [விக்சனரி](https://ta.wiktionary.org) · [விக்கிநூல்கள்](https://ta.wikibooks.org) · [விக்கிமேற்கோள்](https://ta.wikiquote.org) · [விக்கிமூலம்](https://ta.wikisource.org) |
| Tayal | tay | [Wikipidia](https://tay.wikipedia.org) |
| ತುಳು | tcy | [ವಿಕಿಪೀಡಿಯ](https://tcy.wikipedia.org) · [ವಿಕ್ಷನರಿ](https://tcy.wiktionary.org) · [ವಿಕಿಸೋರ್ಸ್](https://tcy.wikisource.org) |
| ᥖᥭᥰ ᥖᥬᥲ ᥑᥨᥒᥰ | tdd | [ᥝᥤᥱ ᥑᥤᥱ ᥚᥤᥱ ᥖᥤᥱ ᥕᥣᥱ](https://tdd.wikipedia.org) |
| తెలుగు | te | [వికీపీడియా](https://te.wikipedia.org) · [విక్షనరీ](https://te.wiktionary.org) · [Wikibooks](https://te.wikibooks.org) · [వికీవ్యాఖ్య](https://te.wikiquote.org) · [వికీసోర్స్](https://te.wikisource.org) |
| tetun | tet | [Wikipedia](https://tet.wikipedia.org) |
| тоҷикӣ | tg | [Википедиа](https://tg.wikipedia.org) · [Wiktionary](https://tg.wiktionary.org) · [Wikibooks](https://tg.wikibooks.org) |
| ไทย | th | [วิกิพีเดีย](https://th.wikipedia.org) · [Wiktionary](https://th.wiktionary.org) · [วิกิตำรา](https://th.wikibooks.org) · [วิกิคำคม](https://th.wikiquote.org) · [วิกิซอร์ซ](https://th.wikisource.org) |
| ትግርኛ | ti | [ዊኪፔዲያ](https://ti.wikipedia.org) · [ዊኪ-መዝገበ-ቃላት](https://ti.wiktionary.org) |
| ትግሬ | tig | [ዊኪፒድያ](https://tig.wikipedia.org) |
| Türkmençe | tk | [Wikipediýa](https://tk.wikipedia.org) · [Wikisözlük](https://tk.wiktionary.org) |
| Tagalog | tl | [Wikipedia](https://tl.wikipedia.org) · [Wiksiyonaryo](https://tl.wiktionary.org) · [Wikibooks](https://tl.wikibooks.org) · [Wikiquote](https://tl.wikiquote.org) · [Wikisource](https://tl.wikisource.org) |
| tolışi | tly | [Vikipedija](https://tly.wikipedia.org) |
| Setswana | tn | [Wikipedia](https://tn.wikipedia.org) · [Wiktionary](https://tn.wiktionary.org) |
| lea faka-Tonga | to | [Wikipedia](https://to.wikipedia.org) |
| toki pona | tok | [lipu Wikipesija](https://tok.wikipedia.org) |
| Tok Pisin | tpi | [Wikipedia](https://tpi.wikipedia.org) · [Wiktionary](https://tpi.wiktionary.org) |
| Türkçe | tr | [Vikipedi](https://tr.wikipedia.org) · [Vikisözlük](https://tr.wiktionary.org) · [Vikikitap](https://tr.wikibooks.org) · [Vikisöz](https://tr.wikiquote.org) · [Vikikaynak](https://tr.wikisource.org) · [Vikigezgin](https://tr.wikivoyage.org) |
| Seediq | trv | [Wikipidiya](https://trv.wikipedia.org) |
| Xitsonga | ts | [Wikipedia](https://ts.wikipedia.org) · [Wiktionary](https://ts.wiktionary.org) |
| татарча / tatarça | tt | [Wikipedia](https://tt.wikipedia.org) · [Wiktionary](https://tt.wiktionary.org) · [Wikibooks](https://tt.wikibooks.org) |
| chiTumbuka | tum | [Wikipedia](https://tum.wikipedia.org) |
| Twi | tw | [Wikipedia](https://tw.wikipedia.org) |
| reo tahiti | ty | [Wikipedia](https://ty.wikipedia.org) |
| тыва дыл | tyv | [Википедия](https://tyv.wikipedia.org) |
| удмурт | udm | [Википедия](https://udm.wikipedia.org) |
| ئۇيغۇرچە / Uyghurche | ug | [Wikipedia](https://ug.wikipedia.org) · [Wiktionary](https://ug.wiktionary.org) |
| українська | uk | [Вікіпедія](https://uk.wikipedia.org) · [Вікісловник](https://uk.wiktionary.org) · [Вікіпідручник](https://uk.wikibooks.org) · [Вікіцитати](https://uk.wikiquote.org) · [Вікіджерела](https://uk.wikisource.org) · [Вікімандри](https://uk.wikivoyage.org) |
| اردو | ur | [ویکیپیڈیا](https://ur.wikipedia.org) · [ویکی لغت](https://ur.wiktionary.org) · [ویکی کتب](https://ur.wikibooks.org) · [ویکی اقتباس](https://ur.wikiquote.org) · [ویکی ماخذ](https://ur.wikisource.org) |
| oʻzbekcha / ўзбекча | uz | [Vikipediya](https://uz.wikipedia.org) · [Vikilugʻat](https://uz.wiktionary.org) · [Vikiiqtibos](https://uz.wikiquote.org) |
| Tshivenda | ve | [Wikipedia](https://ve.wikipedia.org) |
| vèneto | vec | [Wikipedia](https://vec.wikipedia.org) · [Wikisionario](https://vec.wiktionary.org) · [Wikisource](https://vec.wikisource.org) |
| vepsän kel’ | vep | [Vikipedii](https://vep.wikipedia.org) |
| Tiếng Việt | vi | [Wikipedia](https://vi.wikipedia.org) · [Wiktionary](https://vi.wiktionary.org) · [Wikibooks](https://vi.wikibooks.org) · [Wikiquote](https://vi.wikiquote.org) · [Wikisource](https://vi.wikisource.org) · [Wikivoyage](https://vi.wikivoyage.org) |
| West-Vlams | vls | [Wikipedia](https://vls.wikipedia.org) |
| Volapük | vo | [Vükiped](https://vo.wikipedia.org) · [Vükivödabuk](https://vo.wiktionary.org) |
| võro | vro | [Wikipedia](https://fiu-vro.wikipedia.org) |
| walon | wa | [Wikipedia](https://wa.wikipedia.org) · [Wiccionaire](https://wa.wiktionary.org) · [Wikisource](https://wa.wikisource.org) |
| Winaray | war | [Wikipedia](https://war.wikipedia.org) |
| Wolof | wo | [Wikipedia](https://wo.wikipedia.org) · [Wiktionary](https://wo.wiktionary.org) |
| 吴语 | wuu | [维基百科](https://wuu.wikipedia.org) |
| хальмг | xal | [Wikipedia](https://xal.wikipedia.org) |
| isiXhosa | xh | [Wikipedia](https://xh.wikipedia.org) |
| მარგალური | xmf | [ვიკიპედია](https://xmf.wikipedia.org) |
| ייִדיש | yi | [װיקיפּעדיע](https://yi.wikipedia.org) · [װיקיװערטערבוך](https://yi.wiktionary.org) · [װיקיביבליאָטעק](https://yi.wikisource.org) |
| Yorùbá | yo | [Wikipedia](https://yo.wikipedia.org) |
| 粵語 | yue | [維基百科](https://zh-yue.wikipedia.org) · [維基辭典](https://yue.wiktionary.org) |
| Vahcuengh | za | [Wikipedia](https://za.wikipedia.org) |
| Zeêuws | zea | [Wikipedia](https://zea.wikipedia.org) |
| ⵜⴰⵎⴰⵣⵉⵖⵜ ⵜⴰⵏⴰⵡⴰⵢⵜ | zgh | [ⵡⵉⴽⵉⴱⵉⴷⵢⴰ](https://zgh.wikipedia.org) · [ⵡⵉⴽⵉⵎⴰⵡⴰⵍ](https://zgh.wiktionary.org) |
| 中文 | zh | [Wikipedia](https://zh.wikipedia.org) · [Wiktionary](https://zh.wiktionary.org) · [Wikibooks](https://zh.wikibooks.org) · [Wikiquote](https://zh.wikiquote.org) · [Wikisource](https://zh.wikisource.org) · [維基學院](https://zh.wikiversity.org) · [维基导游](https://zh.wikivoyage.org) |
| isiZulu | zu | [Wikipedia](https://zu.wikipedia.org) · [Wiktionary](https://zu.wiktionary.org) |

Rebuild: `node scripts/build-front-door.mjs` (built 2026-12-24; 147 closed projects left out).
