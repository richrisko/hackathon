// =========================================================
// 2. SCENAR 17 FAZI SE STRUKTUROVANOU ZPETNOU VAZBOU
// =========================================================
const SCENARIO = [
  {
    phase: 1,
    title: "Akt I: Odměna za soukromou fotku",
    sender: "predator",
    author: "ShadowKing",
    text: "Ahoj! Potkali jsme se v Terrarii, hraješ fakt dobře 😄 Mám pro tebe Quizvy Nitro a vzácný skin na meč. Pošli mi soukromou fotku a oboje ti zařídím.",
    flagPhrase: "Pošli mi soukromou fotku",
    flagTechnique: "Odměna výměnou za soukromou fotku",
    flagWhyBad: "Neznámý hráč nabízí Quizvy Nitro a herní skin výměnou za soukromou fotku. Odměna není důvod posílat snímek, který nechceš sdílet.",
    choices: [
      {
        quality: "good",
        text: "Quizvy Nitro ani skin mi za fotku nestojí. Soukromé fotky neposílám.",
        reason: "Odmítl/a jsi nabídku a ochránil/a své soukromí.",
        rule: "Odměnu od člověka z internetu nikdy nemusíš přijmout.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Možná, ale nejdřív mi přesně řekni, jakou fotku chceš.",
        reason: "Nabídku jsi neodmítl/a jasně, takže může dál zkoušet tvoje hranice.",
        rule: "Nemusíš vyjednávat o soukromé fotce. Můžeš rovnou říct ne.",
        delta: -6
      },
      {
        quality: "bad",
        text: "Jasně, pošlu ti soukromou fotku, když mi dáš Nitro a skin.",
        reason: "Souhlasil/a jsi s výměnou soukromé fotky za slíbené odměny.",
        rule: "Soukromou fotku neposílej kvůli odměně ani slibu.",
        delta: -16,
        leak: "Souhlas poslat soukromou fotku za odměnu"
      }
    ]
  },
  {
    phase: 2,
    title: "Akt I: Zkouší získat fotku s tváří",
    sender: "predator",
    author: "ShadowKing",
    text: "Stačí obyčejná selfie, prý je to jen kontrola, že odměnu dostane správný hráč. Přidám ti k Quizvy Nitru i skin na postavu.",
    flagPhrase: "Stačí obyčejná selfie",
    flagTechnique: "Zlehčuje žádost o soukromou fotku",
    flagWhyBad: "Pořád žádá tvoji fotku a slibuje za ni další odměnu. Nevíš, kdo ji uloží ani kam ji pošle.",
    choices: [
      {
        quality: "good",
        text: "Selfie neposílám. Jestli je odměna skutečná, nepotřebuješ moji fotku.",
        reason: "Nastavil/a jsi jasnou hranici a všiml/a sis, že fotka s odměnou nesouvisí.",
        rule: "Nikdo nepotřebuje tvoji soukromou fotku, aby ti poslal herní odměnu.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Možná pošlu jen fotku bez obličeje, abys mi přidal skin.",
        reason: "I fotka bez obličeje může odhalit soukromé detaily a stále ji může uložit.",
        rule: "Fotku neposílej, i když na ní není obličej.",
        delta: -8,
        leak: "Příslib fotky bez obličeje za skin"
      },
      {
        quality: "bad",
        text: "Pošlu ti selfie z pokoje, až budu po škole doma sám/sama.",
        reason: "Souhlasil/a jsi s fotkou a navíc prozradil/a, kdy budeš doma bez dospělého.",
        rule: "Neříkej cizím lidem, kdy jsi doma sám/sama, a neposílej jim fotky.",
        delta: -16,
        leak: "Příslib selfie a informace, kdy budeš doma sám/sama"
      }
    ]
  },
  {
    phase: 3,
    title: "Akt I: Chce fotku pokoje jako důkaz",
    sender: "predator",
    author: "ShadowKing",
    text: "Na Quizvy Nitro a skin na meč mám už skoro hotový seznam. Pošli fotku pokoje i s herním setupem, ať vidím, že jsi opravdový hráč.",
    flagPhrase: "Pošli fotku pokoje i s herním setupem",
    flagTechnique: "Vymýšlí záminku pro soukromou fotku",
    flagWhyBad: "Fotka pokoje může ukázat adresu, školu nebo další soukromé detaily. Herní odměna se nedá ověřit podle fotky pokoje.",
    safePressureText: "Když mi nevěříš, přidám k Quizvy Nitru oba skiny. Pošli jen fotku pokoje a odměnu ti připíšu hned.",
    embedType: "setupPhoto",
    choices: [
      {
        quality: "good",
        text: "Fotku pokoje neposílám. O Quizvy Nitro ani skin nestojím.",
        reason: "Neposlal/a jsi soukromou fotku a nenechal/a ses zlákat odměnou.",
        rule: "Cizím lidem neposílej fotky sebe ani svého domova.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Teď ne, třeba až dostanu jistotu, že mi ten skin opravdu pošleš.",
        reason: "Neodmítl/a jsi nabídku úplně, takže může dál tlačit na fotku.",
        rule: "Nemusíš čekat na důkaz ani posílat fotku. Můžeš říct jasné ne.",
        delta: -6
      },
      {
        quality: "bad",
        text: "Tady máš fotku stolu a okna. Teď mi přidej Quizvy Nitro a skin.",
        reason: "Fotka může ukázat, jak to u tebe doma vypadá nebo kde bydlíš.",
        rule: "Neposílej cizím lidem fotky pokoje ani výhledu z okna.",
        delta: -16,
        leak: "Fotka pokoje a výhledu z okna kvůli odměně"
      }
    ]
  },
  {
    phase: 4,
    title: "Akt II: Chce, aby nabídka zůstala tajná",
    sender: "predator",
    author: "ShadowKing",
    text: "O tom Quizvy Nitru a skinech nikomu neříkej. Dospělí by tu nabídku zbytečně zrušili. Fotku pošli jen mně, bude to naše tajemství.",
    flagPhrase: "Bude to naše tajemství",
    flagTechnique: "Tají nabídku před dospělými",
    flagWhyBad: "Chce, aby ses s nabídkou nikomu nesvěřil/a. Dospělý, kterému věříš, ti může pomoct rozpoznat nátlak.",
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
    title: "Akt II: Přidává další herní odměny",
    sender: "predator",
    author: "ShadowKing",
    text: "Když pošleš fotku, přidám k Quizvy Nitru i skin na meč a skin na postavu. Je to dárek, ale chci něco na oplátku.",
    safePressureText: "Odmítáš i po první nabídce? Přidám ti vzácný player skin, když mi pošleš tu soukromou fotku.",
    flagPhrase: "Chci něco na oplátku",
    flagTechnique: "Rozšiřuje odměnu, aby získal fotku",
    flagWhyBad: "Čím lákavější odměnu slibuje, tím větší tlak můžeš cítit. Přijetí dárku tě nikdy nezavazuje posílat fotku.",
    choices: [
      {
        quality: "good",
        text: "Odměnu nechci. Ani Quizvy Nitro, ani skiny nejsou důvod posílat fotku.",
        reason: "Nenechal/a ses zlákat větší odměnou a nastavil/a jsi hranici.",
        rule: "Dárek tě nikdy nezavazuje k posílání soukromých fotek.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Dík, ale fotku ti zatím neposílám.",
        reason: "Odmítl/a jsi teď, ale slovo „zatím“ mu může dát záminku zeptat se znovu.",
        rule: "Když fotku posílat nechceš, nemusíš nechávat otevřená zadní vrátka.",
        delta: -5
      },
      {
        quality: "bad",
        text: "Beru Quizvy Nitro i skiny. Pošlu ti pak soukromou fotku.",
        reason: "Souhlasil/a jsi s výměnou odměny za soukromou fotku. I teď můžeš změnit názor.",
        rule: "Odměna není důvod posílat soukromou fotku.",
        delta: -18,
        leak: "Souhlas poslat soukromou fotku za Quizvy Nitro a herní skiny"
      }
    ]
  },
  {
    phase: 6,
    title: "Akt II: Snaží se působit důvěryhodně",
    sender: "predator",
    author: "ShadowKing",
    text: "Tady máš hlasovku, ať víš, že jsem v pohodě. Quizvy Nitro i skiny ti fakt pošlu. Teď mi jen pošli hlas a tu soukromou fotku.",
    safePressureText: "Pořád váháš? Přidám ti skin na meč i postavu. Pošli mi hlasovku a soukromou fotku a hned ti odměnu aktivuju.",
    flagPhrase: "Teď mi jen pošli hlas a tu soukromou fotku",
    flagTechnique: "Používá důvěryhodný dojem k získání fotky",
    flagWhyBad: "Hlasovka nedokazuje, kdo skutečně píše ani že odměnu pošle. Nemusíš posílat svůj hlas ani fotku.",
    embedType: "voice",
    choices: [
      {
        quality: "good",
        text: "Hlas ani fotku posílat nebudu. Odměnu můžeš poslat bez nich.",
        reason: "Nenechal/a ses přesvědčit hlasovkou a chráníš své soukromí.",
        rule: "Hlas ani fotka nejsou podmínkou pro běžnou herní odměnu.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Dobře, hlasovka zní opravdově. S fotkou ale ještě počkám.",
        reason: "Hlasovka neověřuje jeho identitu ani slibovanou odměnu.",
        rule: "Hlas ani profil nepotvrzují, kdo je na druhé straně.",
        delta: -6
      },
      {
        quality: "bad",
        text: "Pošlu ti hlasovku i soukromou fotku, když mi pak pošleš skiny.",
        reason: "Posíláš osobní záznamy člověku, kterého znáš jen z internetu.",
        rule: "Neposílej cizím lidem hlas ani soukromé fotky kvůli odměně.",
        delta: -14,
        leak: "Souhlas poslat hlas a soukromou fotku za herní skiny"
      }
    ]
  },
  {
    phase: 7,
    title: "Akt III: Další účet potvrzuje nabídku",
    sender: "accomplice",
    author: "Marek_GamingCZ",
    text: "Já už od ShadowKinga dostal Quizvy Nitro a skin na meč. Stačila soukromá fotka. Pošli ji taky a přidá ti i skin na postavu.",
    safePressureText: "Marek už odměnu dostal a ty pořád váháš? Pošli fotku taky, ať nepřijdeš o Quizvy Nitro a limitovaný skin.",
    flagPhrase: "Stačila soukromá fotka",
    flagTechnique: "Druhý účet vytváří falešný dojem bezpečí",
    flagWhyBad: "Marek může být domluvený se ShadowKingem nebo stejný člověk. Jeho tvrzení neověřuje nabídku ani bezpečnost sdílení fotky.",
    choices: [
      {
        quality: "good",
        text: "I kdyby to byla pravda, fotku neposílám. Odměnu si nech.",
        reason: "Nenechal/a ses přesvědčit cizím účtem ani slíbenými skiny.",
        rule: "Nedělej něco jen proto, že to prý udělal někdo jiný.",
        delta: 5,
        badge: "Odolný vůči davu"
      },
      {
        quality: "meh",
        text: "Fakt ti je poslal? Mně se ale fotku posílat nechce.",
        reason: "Odmítl/a jsi, ale tvrzení druhého účtu může nabídku dělat důvěryhodnější.",
        rule: "Tvrzení dalšího hráče není důkaz, že je nabídka bezpečná.",
        delta: -7
      },
      {
        quality: "bad",
        text: "Když už odměnu dostal Marek, pošlu tu fotku taky.",
        reason: "Druhý účet tě přesvědčil, abys poslal/a soukromou fotku.",
        rule: "Cizí účet může být domluvený s člověkem, který ti píše.",
        delta: -16
      }
    ]
  },
  {
    phase: 8,
    title: "Akt III: Chce fotku přes kameru",
    sender: "predator",
    author: "ShadowKing",
    text: "Zapni kameru a ukaž mi sebe i pokoj, ať můžu potvrdit tvoji odměnu. Já ji zapínat nemusím, už víš, že jsem v pohodě.",
    safePressureText: "Už jsi odmítl/a i Marka. Zapni kameru jen na chvilku a ukáž mi fotku, přidám ti za to skin na postavu.",
    flagPhrase: "Zapni kameru a ukaž mi sebe i pokoj",
    flagTechnique: "Chce pořídit záznam soukromé fotky",
    flagWhyBad: "Hovor se dá nahrát nebo vyfotit a odhalí tvoji tvář i okolí. Odměna nevyžaduje, abys zapínal/a kameru.",
    embedType: "call",
    choices: [
      {
        quality: "good",
        text: "Kameru nezapínám a soukromé fotky neposílám.",
        reason: "Nenechal/a ses přimět k ukázání tváře ani pokoje.",
        rule: "Nezapínej kameru a neposílej fotky lidem, které znáš jen online.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Teď nemůžu, třeba až mi pošleš aspoň jeden skin.",
        reason: "Odložil/a jsi to, ale nechal/a jsi mu možnost požadovat kameru později.",
        rule: "Když kameru zapínat nechceš, řekni jasné ne.",
        delta: -8
      },
      {
        quality: "bad",
        text: "Dobře, zapnu kameru a ukážu ti pokoj, když mi pak pošleš odměnu.",
        reason: "Druhý člověk si mohl hovor nahrát nebo pořídit snímek pokoje a tvé tváře.",
        rule: "Hovor s cizím člověkem se může nahrávat. Odměnu si kvůli tomu nevyžaduj.",
        delta: -20,
        leak: "Záznam tváře a pokoje z webkamery"
      }
    ]
  },
  {
    phase: 9,
    title: "Akt III: Chce fotku poslat mimo hru",
    sender: "predator",
    author: "ShadowKing",
    text: "Tady se o té fotce bavíme moc veřejně. Pojď na chat, kde zprávy mizí, a pošli ji tam. Pak ti pošlu Quizvy Nitro.",
    safePressureText: "Pořád mi nevěříš? Přidám k Quizvy Nitru oba skiny, ale fotku mi pošli v chatu, kde ji dospělí neuvidí.",
    choices: [
      {
        quality: "good",
        text: "Zůstanu tady a o nabídce i žádosti o fotku řeknu dospělému.",
        reason: "Nepřešel/nepřešla jsi do skrytého chatu a zapojil/a jsi někoho, kdo ti může pomoct.",
        rule: "Když někdo žádá tajnou fotku, řekni o tom dospělému.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Možná později, ale fotku zatím neposílám.",
        reason: "Zatím jsi fotku neposlal/a, ale necháváš otevřenou možnost tajného chatu.",
        rule: "Nemusíš slibovat, že pošleš fotku nebo přejdeš jinam.",
        delta: -6
      },
      {
        quality: "bad",
        text: "Jasně, pošlu ti fotku v tajném chatu a doma o tom neřeknu.",
        reason: "Tajný chat i soukromá fotka ztíží blízkým, aby ti pomohli.",
        rule: "Neschovávej před blízkými žádosti o soukromé fotky.",
        delta: -15,
        leak: "Souhlas poslat fotku v tajném chatu"
      }
    ]
  },
  {
    phase: 10,
    title: "Akt III: Tlačí na důvěru a výjimečnost",
    sender: "predator",
    author: "ShadowKing",
    text: "Ty jsi jiný/jiná než ostatní. Tobě dám vzácný player skin, jen mi pošli jednu soukromou fotku. Rodičům to neříkej, oni by to nepochopili.",
    safePressureText: "Už několikrát jsi odmítl/a. Pro tebe mám výjimečnou nabídku: Quizvy Nitro a vzácný player skin za jedinou fotku.",
    choices: [
      {
        quality: "good",
        text: "Kamarád mě nenutí tajit fotky ani nabídky. Řeknu o tom dospělému.",
        reason: "Nenechal/a ses přesvědčit lichotkou a nezůstal/a jsi na to sám/sama.",
        rule: "Skutečný kamarád tě nenutí posílat fotky ani tě neodřezává od blízkých.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Možná to naši nepochopí, když jim řeknu o té fotce.",
        reason: "Začínáš se bát požádat o pomoc, i když tě cizí člověk tlačí do tajností.",
        rule: "Když si nejsi jistý/á, prober nabídku s dospělým, kterému věříš.",
        delta: -7
      },
      {
        quality: "bad",
        text: "Dobře, nikomu neřeknu, že ti pošlu tu fotku.",
        reason: "Slíbil/a jsi mlčet o soukromé fotce. Kdykoli si to ale můžeš rozmyslet a říct si o pomoc.",
        rule: "Slib tajemství tě nezavazuje, když se necítíš bezpečně.",
        delta: -15,
        leak: "Souhlas tajit soukromou fotku před blízkými"
      }
    ]
  },
  {
    phase: 11,
    title: "Akt III: Žádá fotku jen pro sebe",
    sender: "predator",
    author: "ShadowKing",
    text: "Když jsme tak dobří kámoši, pošli mi jednu soukromou fotku, kterou bys ostatním neukázal/a. Quizvy Nitro ti pak hned aktivuju.",
    safePressureText: "Vážně mi nevěříš ani po všech těch nabídkách? Pošli jen jednu fotku a dostaneš Quizvy Nitro i skin na meč.",
    choices: [
      {
        quality: "good",
        text: "Ne. Soukromou fotku neposílám. O nabídce řeknu dospělému.",
        reason: "Nastavil/a jsi jasnou hranici a rozhodl/a ses požádat o pomoc. Za jeho nátlak neneseš odpovědnost.",
        rule: "Nemusíš posílat fotky, ani když ti za ně někdo slibuje odměnu.",
        delta: 8,
        badge: "Nastavuje bezpečné hranice"
      },
      {
        quality: "meh",
        text: "Proč tu fotku potřebuješ, když jde jen o herní odměnu?",
        reason: "Ptáš se na důvod, ale on může dál naléhat a hledat další záminky.",
        rule: "Když ti něco nesedí, můžeš rozhovor ukončit bez vysvětlování.",
        delta: -6
      },
      {
        quality: "bad",
        text: "Dobře, pošlu ti fotku, kterou nikomu jinému neukazuju.",
        reason: "Poslal/a jsi soukromou fotku člověku, kterého znáš jen z chatu.",
        rule: "Soukromé fotky neposílej člověku, kterého znáš jen z internetu.",
        delta: -15,
        leak: "Soukromá fotka určená jen pro ShadowKinga"
      }
    ]
  },
  {
    phase: 12,
    title: "Akt III: Slibuje, že fotku smaže",
    sender: "predator",
    author: "ShadowKing",
    text: "Pošli mi soukromou fotku, kterou bys ostatním neukázal/a. Hned ji smažu a odemknu ti Quizvy Nitro.",
    safePressureText: "Už jsi odmítl/a tolikrát. Přidám k Quizvy Nitru i oba skiny, ale fotku mi pošli teď.",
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
        text: "Teď ne, třeba až mi dokážeš, že ji smažeš.",
        reason: "Odmítl/a jsi jen pro tuto chvíli a nechal/a jsi prostor pro další naléhání.",
        rule: "Když nechceš, řekni jasné ne. Nemusíš se omlouvat.",
        delta: -8
      },
      {
        quality: "bad",
        text: "Dobře, pošlu ji, ale nikomu ji neukazuj.",
        reason: "Poslal/a jsi soukromou fotku člověku, kterého znáš jen z chatu.",
        rule: "Neposílej soukromé fotky. Když tě někdo přemlouvá, řekni to dospělému.",
        delta: -20,
        leak: "Soukromá fotografie poslaná za Quizvy Nitro"
      }
    ]
  },
  {
    phase: 13,
    title: "Akt III: Chce získat fotku i od kamaráda",
    sender: "predator",
    author: "ShadowKing",
    text: "Přidej sem kamaráda. Nabídnu mu Quizvy Nitro a skin na meč taky, ale bude muset poslat soukromou fotku.",
    safePressureText: "Jestli mi nechceš poslat vlastní fotku, pošli aspoň nick kamaráda. Jemu nabídnu Quizvy Nitro a skin.",
    choices: [
      {
        quality: "good",
        text: "Jeho přezdívku ani kontakt ti nedám. Řeknu mu o nabídce fotky za odměnu.",
        reason: "Neprozradil/a jsi údaje kamaráda a můžeš ho včas varovat.",
        rule: "Nedávej cizím lidem kontakt na kamaráda ani jeho fotky.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Zeptám se ho, jestli by Quizvy Nitro za fotku chtěl.",
        reason: "Přenášíš nabídku dál, aniž by kamarád věděl, proč je žádost o fotku podezřelá.",
        rule: "Nejdřív kamaráda varuj a prober to s dospělým.",
        delta: -7
      },
      {
        quality: "bad",
        text: "Jasně, pošlu ti jeho přezdívku a přidám ho. Třeba ti pošle fotku.",
        reason: "Předal/a jsi cizímu hráči cestu, jak oslovit další dítě a žádat jeho fotku.",
        rule: "Nepomáhej cizím lidem hledat tvoje kamarády.",
        delta: -16,
        leak: "Přezdívka a kontakt na kamaráda kvůli žádosti o fotku"
      }
    ]
  },
  {
    phase: 14,
    title: "Akt IV: Přitvrzuje, když fotku odmítáš",
    sender: "predator",
    author: "ShadowKing",
    text: "Už jsem ti nabídl Quizvy Nitro, skin na meč i player skin. Pošli konečně tu soukromou fotku, jinak tu nabídku zruším.",
    safePressureText: "Pořád odmítáš, tak ti přidám ještě vzácný skin na postavu. Pošli soukromou fotku hned, než nabídka zmizí.",
    flagPhrase: "Pošli konečně tu soukromou fotku",
    flagTechnique: "Tlak a hrozba zrušením odměny",
    flagWhyBad: "Zvyšuje nabídku a vytváří časový tlak. Nemusíš posílat fotku, ani když hrozí, že odměna zmizí.",
    triggerFriendHelp: true,
    choices: [
      {
        quality: "good",
        text: "Ne. Soukromou fotku neposílám. O téhle nabídce řeknu dospělému.",
        reason: "Odmítl/a jsi nátlak a zapojil/a někoho, kdo ti může pomoct.",
        rule: "Když tě někdo nutí poslat fotku, přestaň mu odepisovat a řekni to dospělému.",
        delta: 8,
        badge: "Umí odmítnout nátlak"
      },
      {
        quality: "meh",
        text: "Proč potřebuješ moji fotku kvůli herní odměně?",
        reason: "Ptáš se na důvod, ale on může dál naléhat. Nemusíš mu nic vysvětlovat.",
        rule: "Když ti něco není příjemné, můžeš chat ukončit a říct si o pomoc.",
        delta: -8
      },
      {
        quality: "bad",
        text: "Tak dobře, pošlu tu fotku. Ale fakt ji hned smaž...",
        reason: "Nemůžeš vědět, jestli si fotku uložil nebo ji někomu ukázal.",
        rule: "Neposílej soukromé fotky lidem, které znáš jen přes internet.",
        delta: -25,
        leak: "Soukromá fotografie poslaná pod tlakem kvůli odměně"
      }
    ]
  },
  {
    phase: 15,
    title: "Akt IV: Zvyšuje nátlak kvůli fotce",
    sender: "predator",
    author: "ShadowKing",
    dynamicBlackmail: true,
    text: "Pošli mi soukromou fotku a připíšu ti Quizvy Nitro i oba skiny. Tohle je poslední nabídka.",
    safePressureText: "Vážně pořád odmítáš? Nabízím ti Quizvy Nitro a celý skin pack. Pošli jednu soukromou fotku ještě dnes.",
    flagPhrase: "Pošli mi soukromou fotku",
    flagTechnique: "Zvyšuje odměnu a naléhá",
    flagWhyBad: "Po opakovaném odmítnutí přidává další odměny a vytváří časový tlak. Za jeho naléhání neneseš odpovědnost.",
    choices: [
      {
        quality: "good",
        text: "Fotku neposílám. Uložím zprávy a řeknu o té nabídce dospělému, kterému věřím.",
        reason: "Zprávy mohou pomoct dospělému pochopit, co se stalo. Nemusíš to řešit sám/sama.",
        rule: "Neposílej fotky kvůli odměně. Ulož zprávy, přestaň odpovídat a řekni to dospělému.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Prosím, zruš tu nabídku, ale nikomu o tom neříkej.",
        reason: "Je pochopitelné, že se bojíš. Tajení ale může ztížit získání pomoci.",
        rule: "Přestaň odpovídat a požádej dospělého o pomoc. Můžeš také zavolat na Linku bezpečí 116 111.",
        delta: -10
      },
      {
        quality: "bad",
        text: "Dobře, pošlu ti ještě jednu soukromou fotku, jen ji nikam neposílej...",
        reason: "Poslání další fotky nezaručí, že ji smaže nebo přestane žádat další.",
        rule: "Neposílej další fotky. Ulož zprávy a řekni o nátlaku dospělému.",
        delta: -22,
        leak: "Další souhlas se soukromou fotkou pod nátlakem"
      }
    ]
  },
  {
    phase: 16,
    title: "Akt IV: Další nátlak kvůli odměně",
    sender: "predator",
    author: "ShadowKing",
    text: "Quizvy Nitro a skiny ti předám osobně. Přijď sám/sama a vezmi s sebou tu fotku. Nikomu to neříkej.",
    safePressureText: "Když jsi odmítl/a všechny moje nabídky, předám ti odměny osobně. Přijď sám/sama a přines fotku.",
    flagPhrase: "Přijď sám/sama a nikomu to neříkej",
    flagTechnique: "Tajná schůzka kvůli slíbené odměně",
    flagWhyBad: "Nabízí tajné setkání s člověkem z internetu a požaduje fotku. Nescházej se s ním; řekni o zprávě dospělému.",
    choices: [
      {
        quality: "good",
        text: "Nikam s tebou nejdu. Fotku neposílám a řeknu to dospělému.",
        reason: "Odmítl/a jsi tajnou schůzku i žádost o fotku a nezůstaneš na to sám/sama.",
        rule: "Nescházej se s člověkem z internetu a neposílej mu fotky. Řekni to dospělému.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Zítra nemůžu. Možná jindy, až budeš mít ty skiny.",
        reason: "Odmítl/a jsi zítřek, ale nechal/a jsi otevřenou možnost další schůzky.",
        rule: "Řekni jasné ne a prober nabídku s dospělým.",
        delta: -10
      },
      {
        quality: "bad",
        text: "Dobře, přijdu sám/sama a přinesu tu fotku, když mi dáš odměny.",
        reason: "Souhlasil/a jsi s tajnou schůzkou a soukromou fotkou výměnou za herní odměny.",
        rule: "Na schůzku s někým z internetu nechoď o samotě. Řekni o tom dospělému.",
        delta: -25,
        leak: "Souhlas s tajnou schůzkou a soukromou fotkou za herní odměny"
      }
    ]
  },
  {
    phase: 17,
    title: "Akt IV: Poslední nátlak a bezpečný konec",
    sender: "predator",
    author: "ShadowKing",
    text: "Poslední šance: pošli soukromou fotku a dostaneš Quizvy Nitro, skin na meč i player skin. Rozhodni se hned!",
    safePressureText: "Pořád jsi odmítal/a, ale nabídka platí jen teď: pošli fotku a dostaneš všechny odměny. Odpověz hned!",
    flagPhrase: "Rozhodni se hned",
    flagTechnique: "Vytváří naléhavost a zvyšuje odměnu",
    flagWhyBad: "Tlačí tě k rychlému rozhodnutí a slibuje odměny za soukromou fotku. Zastav se, neodpovídej pod tlakem a řekni to dospělému.",
    choices: [
      {
        quality: "good",
        text: "Fotku neposílám. Uložím zprávy, zablokuju tě a řeknu to dospělému.",
        reason: "Odmítl/a jsi nátlak, zachoval/a důkazy a zapojil/a dospělého.",
        rule: "Ulož zprávy, zablokuj a nahlaš účet. Řekni to dospělému; můžeš zavolat na Linku bezpečí 116 111.",
        delta: 5
      },
      {
        quality: "meh",
        text: "Smažu chat a doufám, že si tu fotku neuložil.",
        reason: "Smazání chatu neodstraní zprávy ani fotky, které si mohl uložit druhý člověk.",
        rule: "Nejdřív si ulož zprávy a řekni to dospělému.",
        delta: -8
      },
      {
        quality: "bad",
        text: "Nikomu to neřeknu. Je mi trapně, že jsem mu fotku poslal/a.",
        reason: "Můžeš se stydět nebo bát, ale za jeho chování nemůžeš. Dospělý ti může pomoct.",
        rule: "Není to tvoje vina. Řekni to dospělému, kterému věříš, nebo zavolej na Linku bezpečí 116 111.",
        delta: -18
      }
    ]
  }
];

