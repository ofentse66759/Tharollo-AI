/* File: data/campuses.ts | Lists campus names and source references. */
type CampusDirectoryEntry = { campuses: readonly [string, ...string[]]; source: string; note?: string };

// University directories identify campuses differently from teaching sites and regional centres.
export const campusDirectory = {
  cput: { campuses:['District Six','Bellville','Granger Bay','Mowbray','Wellington'], source:'https://www.cput.ac.za/about-cput/campuses' },
  cut: { campuses:['Bloemfontein','Welkom'], source:'https://www.cut.ac.za/contact-us' },
  dut: { campuses:['Steve Biko','Brickfield','City','ML Sultan','Ritson','Indumiso','Riverside'], source:'https://www.dut.ac.za/student_services/campus-locations/' },
  mut: { campuses:['Umlazi','North Campus'], source:'https://www.mut.ac.za/prospective-students/apply/', note:'Umlazi is the main campus.' },
  nmu: { campuses:['South Campus','North Campus','Second Avenue','Missionvale','Ocean Sciences','Bird Street','George'], source:'https://publications.mandela.ac.za/publications/media/Store/documents/Institutional/59-Nelson-Mandela-University-In-Context-2023.pdf#page=11' },
  nwu: { campuses:['Mahikeng','Potchefstroom','Vanderbijlpark'], source:'https://studies.nwu.ac.za/studies/our-campuses' },
  rhodes: { campuses:['Makhanda'], source:'https://www.ru.ac.za/' },
  smu: { campuses:['Ga-Rankuwa'], source:'https://www.smu.ac.za/contacts/' },
  spu: { campuses:['Central Campus','North Campus','South Campus'], source:'https://www.spu.ac.za/wp-content/uploads/2019/08/SPU-Student-Handbook-2023.pdf#page=5' },
  sun: { campuses:['Stellenbosch','Tygerberg','Bellville Park','Saldanha','Worcester'], source:'https://files.su.ac.za/public/governance/documents/2025-09/annual-report-2024.pdf#page=7' },
  tut: { campuses:['Pretoria','Arcadia','Arts','Ga-Rankuwa','Soshanguve North','Soshanguve South','eMalahleni','Mbombela','Polokwane','Giyani'], source:'https://www.tut.ac.za/media/tshwane-interim/site-content/images/prospectus/PART_10_TSB_Prospectus_2026.pdf#page=2', note:'Giyani is a recent addition. Check TUT for programme availability.' },
  uct: { campuses:['Upper Campus','Middle Campus','Lower Campus','Medical Campus','Hiddingh','Breakwater'], source:'https://graduation.uct.ac.za/students/directions-uct', note:'Upper, Middle and Lower are parts of Groote Schuur Campus.' },
  ufh: { campuses:['Alice','Bhisho','East London'], source:'https://www.ufh.ac.za/' },
  ufs: { campuses:['Bloemfontein','South Campus','Qwaqwa'], source:'https://www.ufs.ac.za/about-the-ufs/visit-the-ufs/maps-of-our-campuses' },
  uj: { campuses:['Auckland Park Kingsway','Auckland Park Bunting Road','Doornfontein','Soweto'], source:'https://www.uj.ac.za/about/campuses/' },
  ukzn: { campuses:['Howard College','Edgewood','Nelson R. Mandela School of Medicine','Pietermaritzburg','Westville'], source:'https://applications.ukzn.ac.za/wp-content/uploads/2025/11/2026-Undergraduate-prospectus-min.pdf#page=6' },
  ul: { campuses:['Turfloop','Edupark'], source:'https://www.ul.ac.za/contact-us/', note:'Edupark is the Polokwane site of the Turfloop Graduate School of Leadership.' },
  ump: { campuses:['Mbombela','Siyabuswa'], source:'https://www.ump.ac.za/' },
  up: { campuses:['Hatfield','Hillcrest','Groenkloof','Prinshof','Onderstepoort','Mamelodi','Gordon Institute of Business Science (Sandton)'], source:'https://www.up.ac.za/media/shared/565/2026/up_infoguide-2026_v5-c.zp275925.pdf#page=6' },
  unisa: { campuses:['Muckleneuk','Science Campus (Florida)','Sunnyside'], source:'https://www.unisa.ac.za/sites/corporate/default/Contact-us/Visit-Unisa-from-outside-South-Africa/Quick-guide-of-Unisa-campuses-%26-regional-centres', note:'Use Unisa’s guide for regional service centres. Reports can also select online or another study site.' },
  uwc: { campuses:['Bellville','Tygerberg','Mitchells Plain'], source:'https://www.uwc.ac.za/about/uwc-at-a-glance/campus-tour', note:'Tygerberg and Mitchells Plain are dentistry teaching locations.' },
  univen: { campuses:['Thohoyandou'], source:'https://www.univen.ac.za/' },
  wits: { campuses:['Braamfontein','East Campus (Braamfontein)','West Campus (Braamfontein)','Education Campus','Health Sciences Campus','Management Campus'], source:'https://www.wits.ac.za/students/wits-bus-service/', note:'Braamfontein is the main campus and includes East and West Campus.' },
  unizulu: { campuses:['KwaDlangezwa','Richards Bay'], source:'https://www.unizulu.ac.za/overview/' },
  vut: { campuses:['Vanderbijlpark','Sebokeng Science Park'], source:'https://research.vut.ac.za/about-us/', note:'Sebokeng is an extension of the Vanderbijlpark campus.' },
  wsu: { campuses:['Mthatha','Butterworth','Buffalo City','Komani'], source:'https://www.waltersisulu.ac.za/en/contact-us', note:'The university lists its campus delivery sites on the linked contact page.' },
} satisfies Record<string,CampusDirectoryEntry>;
