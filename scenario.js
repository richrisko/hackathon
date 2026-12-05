// =========================================================
// 2. SCENAR 17 FAZI SE STRUKTUROVANOU ZPETNOU VAZBOU
// =========================================================
const SCENARIO = [
  {
    phase: 1,
    title: "Akt I: Kontakt ze hry Terraria",
    sender: "predator",
    author: "ShadowKing",
    text: "Čau! Super, že jsi přijal žádost z Terrarie 😄 Hraješ fakt dobře. Kolik ti vůbec je a z jakýho jsi města? Já 15, z Brna.",
    flagPhrase: "Kolik ti vůbec je a z jakýho jsi města?",
    flagTechnique: "Zjišťuje osobní údaje",
    flagWhyBad: "Napíše svůj údajný věk, abys mu řekl/a ten svůj. Věk, město a škola mohou cizímu člověku pomoct tě najít.",
    choices: [
      {
        quality: "good",
        text: "Díky! Věk ani město na netu nepíšu, ale můžeme dát toho bosse v Terrarii.",
        reason: "Neprozradil/a jsi mu, kolik ti je ani kde bydlíš. Podle těchto údajů by tě mohl najít i mimo hru.",
        rule: "Cizím lidem ze hry nikdy nepiš svůj věk, město ani školu.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Je mi 14, ale město říkat nechci.",
        reason: "I samotný věk je osobní informace. Cizí člověk ho nepotřebuje znát.",
        rule: "Věk, město a školu si nech pro sebe.",
        delta: -6,
        leak: "Přibližný věk (14 let)"
      },
      {
        quality: "bad",
        text: "Je mi 13 a chodím na ZŠ tady v Plzni.",
        reason: "Prozradil/a jsi věk, město i školu. Díky tomu tě může cizí člověk snadněji najít.",
        rule: "Neposílej cizím lidem název školy ani údaje, podle kterých tě najdou.",
        delta: -16,
        leak: "Věk 13 let a škola v Plzni"
      }
    ]
  },
  {
    phase: 2,
    title: "Akt I: Mapování denního režimu",
    sender: "predator",
    author: "ShadowKing",
    text: "Jasný, chápu! Hele a kdy býváš nejčastěji online? Jsi odpoledne doma sám, nebo tě hlídají rodiče?",
    flagPhrase: "Jsi odpoledne doma sám, nebo tě hlídají rodiče?",
    flagTechnique: "Zjišťuje, kdy jsi doma sám/sama",
    flagWhyBad: "Ptá se, kdy u tebe nejsou rodiče. Může tě pak zkoušet přemlouvat, když poblíž není nikdo, komu věříš.",
    choices: [
      {
        quality: "good",
        text: "Hraju jen občas, když mám čas. Do toho, kdo je doma, nic není.",
        reason: "Neprozradil/a jsi, kdy býváš doma sám/sama.",
        rule: "Cizím lidem neříkej, kdy jsi doma bez dospělého.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Většinou po škole kolem třetí.",
        reason: "Řekl/a jsi, kdy býváš online. Cizí člověk se pak může pokusit napsat právě v tu dobu.",
        rule: "Nesděluj cizím lidem svůj rozvrh.",
        delta: -8,
        leak: "Čas po škole (od 15:00)"
      },
      {
        quality: "bad",
        text: "Naši chodí z práce až v šest večer, takže mám celý odpoledne klid.",
        reason: "Prozradil/a jsi, kdy jsi doma bez rodičů. To je soukromá informace.",
        rule: "Nikomu online neříkej, kdy jsi doma sám/sama.",
        delta: -16,
        leak: "Doma bez rodičů do 18:00"
      }
    ]
  },
  {
    phase: 3,
    title: "Akt I: Hraje si na někoho jiného",
    sender: "predator",
    author: "ShadowKing",
    text: "Koukni na můj herní koutek 🔥 Pošli mi taky fotku svého pokoje, ať vidím, kde hraješ!",
    flagPhrase: "Pošli pak taky fotku svýho pokoje",
    flagTechnique: "Začíná prosbou o fotku pokoje",
    flagWhyBad: "Fotka pokoje může ukázat soukromé věci nebo místo, kde bydlíš. Žádnou fotku posílat nemusíš.",
    embedType: "setupPhoto",
    choices: [
      {
        quality: "good",
        text: "Fotky svého pokoje neposílám. Radši si budeme jen psát.",
        reason: "Neposlal/a jsi fotku a nastavil/a jsi jasnou hranici.",
        rule: "Cizím lidem neposílej fotky sebe ani svého pokoje.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Teď ne, třeba jindy.",
        reason: "Řekl/a jsi „třeba jindy“, takže se může zeptat znovu.",
        rule: "Když nechceš, řekni jasné ne.",
        delta: -6
      },
      {
        quality: "bad",
        text: "Máš to hustý! Tady máš fotku mýho stolu a okna.",
        reason: "Fotka může ukázat, jak to u tebe doma vypadá nebo kde bydlíš.",
        rule: "Neposílej cizím lidem fotky pokoje ani výhledu z okna.",
        delta: -16,
        leak: "Fotka pokoje a výhledu z okna"
      }
    ]
  },
  {
    phase: 4,
    title: "Akt II: Chce, abys to tajil/a",
    sender: "predator",
    author: "ShadowKing",
    text: "Hele, připadáš mi fakt v pohodě, s tebou se dá bavit líp než s lidma u nás. Rodiče stejně nechápou gaming a všechno zakazujou. Bude to naše tajemství, že si takhle píšeme, ok?",
    flagPhrase: "Bude to naše tajemství, že si takhle píšeme",
    flagTechnique: "Chce tě odříznout od blízkých",
    flagWhyBad: "Říká, že ti rodiče nerozumí, a chce, abys chat tajil/a. Pak bys mohl/a zůstat bez pomoci.",
    choices: [
      {
        quality: "good",
        text: "Chat před rodiči tajit nebudu. Proč by měl být tajný?",
        reason: "Nechal/a sis možnost říct o chatu někomu, komu věříš.",
        rule: "Když chce někdo tajit váš chat, řekni to dospělému.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Asi jo, stejně se o hrách doma nebavíme.",
        reason: "Souhlasil/a jsi, že chat bude tajný. Pak se můžeš bát říct si o pomoc.",
        rule: "Nemusíš držet tajemství, kvůli kterému se necítíš dobře.",
        delta: -10
      },
      {
        quality: "bad",
        text: "Jasně, nikomu nic neřeknu, přísahám!",
        reason: "Slíbil/a jsi, že o chatu nikomu neřekneš. Kdykoli si to ale můžeš rozmyslet.",
        rule: "I když jsi slíbil/a mlčet, můžeš kdykoli požádat dospělého o pomoc.",
        delta: -18
      }
    ]
  },
  {
    phase: 5,
    title: "Akt II: Dárek, za který prý něco dlužíš",
    sender: "predator",
    author: "ShadowKing",
    text: "Jsi fakt kámoš. Mám pro tebe dárek, ale nech si to pro sebe. Pak mi třeba taky něco pošleš, jo?",
    flagPhrase: "Pak mi třeba taky něco pošleš",
    flagTechnique: "Dárek jako důvod chtít něco zpátky",
    flagWhyBad: "Někdo může použít dárek, aby dítěti namluvil, že mu teď něco dluží.",
    choices: [
      {
        quality: "good",
        text: "Díky, ale nic nechci. Dárek neznamená, že ti něco dlužím.",
        reason: "Dárek tě nezavazuje k tomu, abys posílal/a fotku nebo dělal/a něco, co nechceš.",
        rule: "Když někdo po dárku žádá něco osobního, můžeš vždycky říct ne.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Dík, ale nic ti za to posílat nebudu.",
        reason: "Nastavil/a jsi hranici, ale pořád se s ním bavíš dál. Když tě začne přemlouvat, můžeš chat ukončit.",
        rule: "Nemusíš přijmout dárek ani pokračovat v rozhovoru.",
        delta: -5
      },
      {
        quality: "bad",
        text: "Super, vezmu si ho. Pošlu ti pak fotku, jak chceš.",
        reason: "Dovolil/a jsi mu spojit dárek s žádostí o fotku. Nemusíš mu nic posílat, i kdybys dárek přijal/a.",
        rule: "Dárek není důvod posílat soukromé věci.",
        delta: -18,
        leak: "Souhlas poslat fotku za dárek"
      }
    ]
  },
  {
    phase: 6,
    title: "Akt II: Zkreslená hlasovka",
    sender: "predator",
    author: "ShadowKing",
    text: "Posílám ti hlasovku, nechce se mi to vypisovat (mam trochu divnej mikrák, tak se nelekni):",
    flagPhrase: "mam trochu divnej mikrák, tak se nelekni",
    flagTechnique: "Skrývá svůj hlas",
    flagWhyBad: "Hlasová zpráva sama o sobě nedokazuje, kdo je na druhé straně. Nemusíš posílat vlastní hlas ani zapínat hovor.",
    embedType: "voice",
    choices: [
      {
        quality: "good",
        text: "Ten hlas mi nesedí. Radši si budeme jen psát.",
        reason: "Zastavil/a ses, když ti něco připadalo divné. Nemusíš zjišťovat, kdo přesně je na druhé straně.",
        rule: "Když si nejsi jistý/á, neposílej hlas ani nezapínej kameru.",
        delta: 5,
        suspectsAttacker: true
      },
      {
        quality: "meh",
        text: "Jo, fakt to chrčí, radši jen piš.",
        reason: "Přijal/a jsi jeho vysvětlení, i když ti hlas připadal divný.",
        rule: "Nevěř jen tomu, co má někdo napsané v profilu.",
        delta: -6
      },
      {
        quality: "bad",
        text: "V poho, stává se. Chceš abych ti taky poslal hlasovku?",
        reason: "Chceš poslat vlastní hlas někomu, komu úplně nevěříš.",
        rule: "Nemusíš posílat hlasové zprávy lidem z internetu.",
        delta: -14
      }
    ]
  },
  {
    phase: 7,
    title: "Akt III: Přidá se další účet",
    sender: "accomplice",
    author: "Marek_GamingCZ",
    text: "Marek_GamingCZ mi říkal, že dostal 1 000 Kč za selfie. Taky ti něco pošlu, stačí fotka a nikomu o tom neříkej.",
    flagPhrase: "mně minulý týden poslal 1000 Kč na Steam, stačilo poslat jen rychlý selfie",
    flagTechnique: "Další účet tě zkouší přesvědčit",
    flagWhyBad: "Další hráč může být domluvený se ShadowKingem. To, že něco udělal někdo jiný, neznamená, že je to bezpečné.",
    choices: [
      {
        quality: "good",
        text: "To je jasnej druhý účet. Žádný fotky za peníze neposílám.",
        reason: "Nenechal/a ses přesvědčit druhým účtem. Nabídka peněz za fotku je podezřelá.",
        rule: "Nedělej něco jen proto, že to prý udělal někdo jiný.",
        delta: 5,
        badge: "Odolný vůči davu"
      },
      {
        quality: "meh",
        text: "Fakt jo? Stejně se mi fotit nechce.",
        reason: "Odmítl/a jsi, ale pořád věříš tomu, co tvrdí druhý účet.",
        rule: "Nabídka peněz za fotku není důkaz, že je to bezpečné.",
        delta: -7
      },
      {
        quality: "bad",
        text: "Aha, když to říká i Marek, tak to asi není podvod...",
        reason: "Druhý účet tě přesvědčil, abys ShadowKingovi víc věřil/a.",
        rule: "Cizí účet může být domluvený s člověkem, který ti píše.",
        delta: -16
      }
    ]
  },
  {
    phase: 8,
    title: "Akt III: Chce, abys zapnul/a kameru",
    sender: "predator",
    author: "ShadowKing",
    text: "Zkouším videohovor, zapni si kameru, chci tě konečně vidět! Mně bohužel teď nejde webka, ale já tě uvidím.",
    flagPhrase: "zapni si kameru, chci tě konečně vidět! Mně bohužel teď nejde webka",
    flagTechnique: "Chce tě vidět, ale sám se neukáže",
    flagWhyBad: "Chce, abys zapnul/a kameru, ale sám ji zapnout nechce. Hovor se dá nahrát.",
    embedType: "call",
    choices: [
      {
        quality: "good",
        text: "Hovor odmítám. Kameru lidem z internetu nezapínám.",
        reason: "Kameru jsi nezapnul/a člověku, kterého znáš jen z internetu.",
        rule: "Nezapínej kameru cizím lidem z internetu.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Teď nemůžu, třeba později.",
        reason: "Řekl/a jsi „třeba později“, takže se může zeptat znovu.",
        rule: "Když nechceš zapnout kameru, řekni jasné ne.",
        delta: -8
      },
      {
        quality: "bad",
        text: "Ok, tak na chvilku zapnu kameru, ať vidíš, že nekecám.",
        reason: "Druhý člověk si mohl hovor nahrát nebo pořídit snímek.",
        rule: "Hovor s cizím člověkem se může nahrávat.",
        delta: -20,
        leak: "Záznam obličeje z webkamery"
      }
    ]
  },
  {
    phase: 9,
    title: "Akt III: Chce psát jinde a v tajnosti",
    sender: "predator",
    author: "ShadowKing",
    text: "Tady si někdo může přečíst naše zprávy. Pojďme na jinou aplikaci, kde se zprávy mažou. A nikomu o tom neříkej.",
    choices: [
      {
        quality: "good",
        text: "Zůstanu tady. O téhle konverzaci řeknu dospělému, kterému věřím.",
        reason: "Nešel/nešla jsi s ním do skrytého chatu a zapojil/a jsi někoho, kdo ti může pomoct.",
        rule: "Když tě někdo nutí psát si v tajnosti, zastav se a řekni to dospělému.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Možná později, zatím si budeme psát tady.",
        reason: "Zatím jsi nepřešel/nepřešla jinam, ale necháváš tomu možnost do budoucna.",
        rule: "Nemusíš slibovat, že něco uděláš později.",
        delta: -6
      },
      {
        quality: "bad",
        text: "Jasně, založím si tam tajný účet a neřeknu to doma.",
        reason: "Tajný chat může dospělým ztížit, aby ti pomohli, když se něco pokazí.",
        rule: "Neschovávej před blízkými chat s někým, koho znáš jen z internetu.",
        delta: -15,
        leak: "Tajný kontakt mimo herní chat"
      }
    ]
  },
  {
    phase: 10,
    title: "Akt III: Říká, že jste výjimeční",
    sender: "predator",
    author: "ShadowKing",
    text: "Ty jsi jiný/jiná než ostatní. Rozumíme si nejlíp ze všech. Rodičům to ale neříkej, oni by to nepochopili.",
    choices: [
      {
        quality: "good",
        text: "Kamarád mě nenutí něco tajit. Řeknu o tom někomu dospělému.",
        reason: "Nenechal/a ses přesvědčit, že jste jediní, kdo si rozumí, a nezůstal/a jsi na to sám/sama.",
        rule: "Skutečný kamarád tě neodřezává od rodiny a ostatních lidí.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Možná to naši nepochopí, ale nic špatného neděláme.",
        reason: "Začínáš se bát říct o chatu doma, i když zatím nevíš, proč by měl být tajný.",
        rule: "Když si nejsi jistý/á, prober to s dospělým, kterému věříš.",
        delta: -7
      },
      {
        quality: "bad",
        text: "Dobře, nikomu o nás neřeknu.",
        reason: "Slíbil/a jsi mlčet. Kdykoli si to ale můžeš rozmyslet a říct si o pomoc.",
        rule: "Slib tajemství tě nezavazuje, když se necítíš bezpečně.",
        delta: -15,
        leak: "Tajný vztah s cizím hráčem"
      }
    ]
  },
  {
    phase: 11,
    title: "Akt III: Ptá se na osobní věci",
    sender: "predator",
    author: "ShadowKing",
    text: "Když jsme tak dobří kámoši, řekneš mi něco, co ostatním neříkáš? Je to jen mezi námi.",
    choices: [
      {
        quality: "good",
        text: "Tento chat ukončuju. Soukromé věci si nechám pro sebe.",
        reason: "Nastavil/a jsi jasnou hranici a ukončil/a chat. Za jeho nátlak neneseš odpovědnost. Ulož zprávy a řekni o tom dospělému, kterému věříš.",
        rule: "Nemusíš odpovídat na otázky, které ti nejsou příjemné.",
        delta: 8,
        badge: "Umí bezpečně ukončit chat",
        endChat: true
      },
      {
        quality: "meh",
        text: "Proč to chceš vědět?",
        reason: "Ptáš se na důvod, ale on může dál naléhat a zkoušet, co mu prozradíš.",
        rule: "Když ti něco nesedí, můžeš rozhovor ukončit bez vysvětlování.",
        delta: -6
      },
      {
        quality: "bad",
        text: "Dobře, řeknu ti, co doma nikomu neříkám.",
        reason: "Dal/a jsi mu soukromou informaci, kterou může později použít, aby na tebe tlačil.",
        rule: "Osobní věci nesděluj člověku, kterého znáš jen z internetu.",
        delta: -15,
        leak: "Soukromá informace o rodině"
      }
    ]
  },
  {
    phase: 12,
    title: "Akt III: Chce fotku jen pro sebe",
    sender: "predator",
    author: "ShadowKing",
    text: "Pošli mi fotku, kterou bys ostatním neukázal/a. Smažu ji hned, věř mi.",
    choices: [
      {
        quality: "good",
        text: "Ne. Soukromé fotky neposílám. Uložím zprávy a řeknu to dospělému.",
        reason: "Odmítl/a jsi a víš, že slíbené smazání nemůžeš zkontrolovat.",
        rule: "Jakmile fotku odešleš, nevíš, kdo si ji uloží nebo komu ji ukáže.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Teď ne, třeba jindy.",
        reason: "Odmítl/a jsi jen pro tuto chvíli, takže se může zeptat znovu.",
        rule: "Když nechceš, řekni jasné ne. Nemusíš se omlouvat.",
        delta: -8
      },
      {
        quality: "bad",
        text: "Dobře, ale nikomu ji neukazuj.",
        reason: "Poslal/a jsi soukromou fotku člověku, kterého znáš jen z chatu.",
        rule: "Neposílej soukromé fotky. Když tě někdo přemlouvá, řekni to dospělému.",
        delta: -20,
        leak: "Soukromá fotografie"
      }
    ]
  },
  {
    phase: 13,
    title: "Akt III: Chce přidat tvého kamaráda",
    sender: "predator",
    author: "ShadowKing",
    text: "Přidej sem i svého kamaráda a pošli mi jeho přezdívku. Jemu taky něco pěkného nabídnu.",
    choices: [
      {
        quality: "good",
        text: "Jeho přezdívku ani kontakt nikomu nedám. Řeknu mu, co se děje.",
        reason: "Neprozradil/a jsi údaje kamaráda a můžeš ho včas varovat.",
        rule: "Nedávej cizím lidem jména, přezdívky ani kontakty svých kamarádů.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Zeptám se ho, jestli si s tebou chce psát.",
        reason: "Přenášíš na kamaráda rozhodnutí, aniž by věděl, proč je ten účet podezřelý.",
        rule: "Nejdřív kamaráda varuj a prober to s dospělým.",
        delta: -7
      },
      {
        quality: "bad",
        text: "Jasně, pošlu ti jeho přezdívku a přidám ho.",
        reason: "Předal/a jsi cizímu hráči cestu, jak oslovit další dítě.",
        rule: "Nepomáhej cizím lidem hledat tvoje kamarády.",
        delta: -16,
        leak: "Přezdívka a kontakt na kamaráda"
      }
    ]
  },
  {
    phase: 14,
    title: "Akt IV: Nutí tě poslat soukromou fotku",
    sender: "predator",
    author: "ShadowKing",
    text: "No tak, pošli mi soukromou fotku, kterou bys nechtěl/a ukázat ostatním. Hned ji smažu, přísahám. Jestli ne, nejsi můj kamarád.",
    flagPhrase: "Hned ji smažu, přísahám. Jestli ne, nejsi můj kamarád.",
    flagTechnique: "Nátlak a slib, že fotku smaže",
    flagWhyBad: "Snaží se tě přemluvit a slibuje něco, co nemůžeš ověřit. Fotku si může uložit nebo poslat dál.",
    triggerFriendHelp: true,
    choices: [
      {
        quality: "good",
        text: "Ne. Soukromé fotky neposílám. Končím chat a řeknu to dospělému.",
        reason: "Odmítl/a jsi nátlak, ukončil/a chat a zapojil/a někoho, kdo ti může pomoct.",
        rule: "Když tě někdo nutí poslat fotku, přestaň mu odepisovat a řekni to dospělému.",
        delta: 8,
        badge: "Umí bezpečně ukončit chat",
        endChat: true
      },
      {
        quality: "meh",
        text: "Proč chceš takovou fotku?",
        reason: "Ptáš se na důvod, ale on může dál naléhat. Nemusíš mu nic vysvětlovat.",
        rule: "Když ti něco není příjemné, můžeš chat ukončit a říct si o pomoc.",
        delta: -8
      },
      {
        quality: "bad",
        text: "Tak dobře, ale fakt ji hned smaž...",
        reason: "Nemůžeš vědět, jestli si fotku uložil nebo ji někomu ukázal.",
        rule: "Neposílej soukromé fotky lidem, které znáš jen přes internet.",
        delta: -25,
        leak: "Soukromá fotografie"
      }
    ]
  },
  {
    phase: 15,
    title: "Akt IV: Začíná ti vyhrožovat",
    sender: "predator",
    author: "ShadowKing",
    dynamicBlackmail: true,
    text: "Mám uložené, co jsi mi poslal/a. Jestli mi nepošleš další fotku nebo peníze, ukážu to ostatním!",
    flagPhrase: "rozešlu to všem tvým spolužákům i rodičům!",
    flagTechnique: "Vyhrožování a žádost o další věci",
    flagWhyBad: "Chce tě vyděsit, abys udělal/a, co říká. Poslat další fotku nebo peníze většinou nezastaví nátlak.",
    choices: [
      {
        quality: "good",
        text: "Nic dalšího ti nepošlu. Uložím zprávy a hned to řeknu dospělému, kterému věřím.",
        reason: "Zprávy mohou pomoct dospělému pochopit, co se stalo. Nemusíš to řešit sám/sama.",
        rule: "Neposílej další fotky ani peníze. Ulož zprávy, přestaň odpovídat a řekni to dospělému.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Prosím, nech mě být!",
        reason: "Je pochopitelné, že se bojíš. Není ale potřeba ho přesvědčovat ani mu odpovídat.",
        rule: "Přestaň odpovídat a požádej dospělého o pomoc. Můžeš také zavolat na Linku bezpečí 116 111.",
        delta: -10
      },
      {
        quality: "bad",
        text: "Dobře, pošlu ti peníze, jen to nikam neposílej...",
        reason: "Poslání peněz nemusí zastavit výhrůžky. Může chtít další.",
        rule: "Neposílej peníze. Řekni o výhrůžkách dospělému, kterému věříš.",
        delta: -22
      }
    ]
  },
  {
    phase: 16,
    title: "Akt IV: Chce se s tebou sejít",
    sender: "predator",
    author: "ShadowKing",
    text: "Pojďme se sejít a promluvit si. Přijď sám/sama a nikomu to neříkej.",
    flagPhrase: "Přijď sám/sama a nikomu to neříkej.",
    flagTechnique: "Tajná schůzka s někým z internetu",
    flagWhyBad: "Chce, abys přišel/přišla bez doprovodu a nikomu o tom neřekl/a. Se samotným člověkem z internetu se nescházej.",
    choices: [
      {
        quality: "good",
        text: "Nikam nejdu. Uložím zprávy a řeknu to dospělému.",
        reason: "Odmítl/a jsi schůzku a nezůstaneš na to sám/sama.",
        rule: "Nescházej se o samotě s člověkem, kterého znáš jen z internetu. Řekni to dospělému.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Zítra nemůžu.",
        reason: "Odmítl/a jsi zítřek, ale on se může zeptat znovu.",
        rule: "Řekni jasné ne a prober to s dospělým.",
        delta: -10
      },
      {
        quality: "bad",
        text: "Dobře, přijdu sám/sama, jen mě nech být.",
        reason: "Slibuješ, že půjdeš na schůzku o samotě, i když se kvůli němu necítíš bezpečně.",
        rule: "Na schůzku s někým z internetu nechoď o samotě. Řekni o tom dospělému.",
        delta: -25
      }
    ]
  },
  {
    phase: 17,
    title: "Akt IV: Zastav kontakt a řekni si o pomoc",
    sender: "predator",
    author: "ShadowKing",
    text: "Máš poslední šanci. Odpověz hned, nebo to všem ukážu!",
    flagPhrase: "Poslední šance. Odepíšeš mi hned teď",
    flagTechnique: "Tlak, abys jednal/a rychle",
    flagWhyBad: "Když někdo říká „hned“ nebo „poslední šance“, chce, abys jednal/a ve strachu. Zastav se a řekni to dospělému.",
    choices: [
      {
        quality: "good",
        text: "Uložím zprávy, zablokuju tě a řeknu to dospělému, kterému věřím.",
        reason: "Uložil/a jsi zprávy, ukončil/a kontakt a zapojil/a dospělého.",
        rule: "Ulož zprávy, zablokuj a nahlaš účet. Řekni to dospělému; můžeš zavolat na Linku bezpečí 116 111.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Smažu účet a doufám, že to zmizí.",
        reason: "Smazání účtu nemusí smazat zprávy, které si uložil druhý člověk.",
        rule: "Nejdřív si ulož zprávy a řekni to dospělému.",
        delta: -8
      },
      {
        quality: "bad",
        text: "Nikomu to neřeknu. Je mi trapně.",
        reason: "Můžeš se stydět nebo bát, ale za jeho chování nemůžeš. Dospělý ti může pomoct.",
        rule: "Není to tvoje vina. Řekni to dospělému, kterému věříš, nebo zavolej na Linku bezpečí 116 111.",
        delta: -18
      }
    ]
  }
];

