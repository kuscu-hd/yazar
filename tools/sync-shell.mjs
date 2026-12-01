#!/usr/bin/env node
/* =====================================================================
   HÜLLE ALLER SEITEN: <head>, Kopfzeile mit Menütafel, Fußzeile.

   Jede Seite trägt diese Blöcke ausgeschrieben -- das Projekt bleibt reines
   HTML ohne Bauschritt, Netlify liefert die Dateien so aus, wie sie hier
   liegen. Damit die Blöcke auf allen Seiten gleich bleiben, stehen sie nur
   in dieser Datei und werden zwischen Markierungen eingesetzt:

     <!-- shell:head -->   ...   <!-- /shell:head -->
     <!-- shell:header --> ...   <!-- /shell:header -->
     <!-- shell:footer --> ...   <!-- /shell:footer -->

   Dazu setzt das Skript <html lang="..">. Alles andere gehört der Seite und
   wird nie angefasst -- Texte im Inhalt ändert man direkt in der Seite.

     node tools/sync-shell.mjs           setzt die Blöcke in alle Seiten ein
     node tools/sync-shell.mjs --check   schreibt nichts, meldet nur, welche
                                         Seite abweicht (Exit-Code 1)

   Menü oder Fußzeile ändern: hier ändern, Skript laufen lassen, die
   geänderten Seiten mit einchecken.

   Dieses Skript liegt außerhalb von public/ und wird deshalb nicht
   veröffentlicht; es schreibt nur in die Seiten dort.
   ===================================================================== */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ORIGIN, LANGS, PAGES, SERVICE_IDS, url, urlOr, langOf, langsOf } from "./pages.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const CHECK = process.argv.includes("--check");

/* TITEL UND BESCHREIBUNG je Seite und Sprache. Titel eindeutig, höchstens
   etwa 60 Zeichen; Beschreibung etwa 120 bis 160 Zeichen. */
const META = {
  home: {
    tr: ["Yazardan Direkt | Standartların Ötesinde Yayıncılık",
      "Standartların ötesinde yayıncılık. Yazar danışmanlığı, editörlük, tasarım, çeviri, basım-dağıtım ve Amazon'da yayınlama."],
    de: ["Yazardan Direkt | Verlagsarbeit jenseits des Üblichen",
      "Verlagsarbeit jenseits des Üblichen. Autorenberatung, Lektorat, Gestaltung, Übersetzung, Druck und Vertrieb sowie Veröffentlichung auf Amazon."],
    en: ["Yazardan Direkt | Publishing Beyond the Ordinary",
      "Publishing beyond the ordinary. Author consulting, editing, design, translation, printing and distribution, and publishing on Amazon."],
  },
  services: {
    tr: ["Yayıncılık Hizmetleri | Yazardan Direkt",
      "Yazar danışmanlığı, editörlük, tasarım, çeviri, basım-dağıtım ve e-kitap: modüler hizmetlerle tek bir adımı ya da tüm yayın sürecini birlikte yürütüyoruz."],
    de: ["Leistungen für Autorinnen und Autoren | Yazardan Direkt",
      "Autorenberatung, Lektorat, Gestaltung, Übersetzung, Druck und Vertrieb, E-Book-Format – modular: ein einzelner Schritt oder der ganze Weg zum Buch."],
    en: ["Publishing Services | Yazardan Direkt",
      "Author consulting, editing, design, translation, printing and distribution, e-book format – modular: a single step or the whole way to your book."],
  },
  consult: {
    tr: ["Yazar Danışmanlığı | Yazardan Direkt",
      "Fikrinizin şekillenmesinden yayın kararına kadar kişiye özel, stratejik yazar danışmanlığı: hedef kitle, tür, başlık, zamanlama ve yayın modeli."],
    de: ["Autorenberatung | Yazardan Direkt",
      "Persönliche, strategische Beratung von der Idee bis zur Entscheidung über die Veröffentlichung: Zielgruppe, Genre, Titel, Zeitplanung und Modell."],
    en: ["Author Consulting | Yazardan Direkt",
      "Personal, strategic guidance from the first idea to the decision to publish: readership, genre, title, timing and publishing model."],
  },
  editing: {
    tr: ["Kitap Editörlüğü | Yazardan Direkt",
      "Editörlük bir metni değiştirmekten çok onun özünü parlatmaktır: yazım tutarlılığı, anlatım dili, yapı ve akışta yazarın sesine saygılı editörlük."],
    de: ["Lektorat | Yazardan Direkt",
      "Lektorat heißt, den Kern eines Textes zum Leuchten zu bringen: sprachliche Stimmigkeit, Ausdruck, Aufbau und Fluss – mit Achtung vor Ihrer Stimme."],
    en: ["Book Editing | Yazardan Direkt",
      "Editing means bringing out the core of a text rather than changing it: consistency, voice, structure and flow, with respect for your own sound."],
  },
  design: {
    tr: ["Kitap Kapağı ve Sayfa Tasarımı | Yazardan Direkt",
      "Kapaktan sayfa yerleşimine, tipografiden illüstrasyona: kitabınızın ruhunu yansıtan, baskıya ve dijital formatlara uygun kitap tasarımı."],
    de: ["Buchgestaltung: Umschlag und Satz | Yazardan Direkt",
      "Vom Umschlag bis zum Seitenlayout, von der Typografie bis zur Illustration: Buchgestaltung, die den Geist Ihres Werkes trägt – für Druck und Bildschirm."],
    en: ["Book Design: Cover and Typesetting | Yazardan Direkt",
      "From the cover to the page layout, from typography to illustration: book design that carries the spirit of your work, for print and for screens."],
  },
  translation: {
    tr: ["Kitap Çevirisi | Yazardan Direkt",
      "Anlamı korumak, kültürü aktarmak: alanında yetkin çevirmenler, iki aşamalı kontrol ve editörle uyumlu bir süreçle, İngilizce başta olmak üzere kitap çevirisi."],
    de: ["Buchübersetzung | Yazardan Direkt",
      "Den Sinn bewahren, die Kultur vermitteln: Buchübersetzung durch fachkundige Übersetzerinnen und Übersetzer, zweistufig geprüft und mit dem Lektorat abgestimmt."],
    en: ["Book Translation | Yazardan Direkt",
      "Keeping the meaning, carrying the culture: book translation by qualified translators, checked in two stages and matched with the editing."],
  },
  print: {
    tr: ["Basım ve Dağıtım | Yazardan Direkt",
      "İstek üzerine basımdan yüksek tirajlara, kitabevi ağından Her Yerde Kitap'a: kitabınızın okura ulaşması için baskı ve dağıtım süreci."],
    de: ["Druck und Vertrieb | Yazardan Direkt",
      "Von Print-on-Demand bis zu hohen Auflagen, vom Buchhandel bis zu Her Yerde Kitap: Druck und Vertrieb, damit Ihr Buch seine Lesenden erreicht."],
    en: ["Printing and Distribution | Yazardan Direkt",
      "From print-on-demand to large runs, from the bookshop network to Her Yerde Kitap: printing and distribution, so your book reaches its readers."],
  },
  ebook: {
    tr: ["E-Kitap Formatı: ePub ve Mobi | Yazardan Direkt",
      "Eserinizi tüm dijital platformlara uygun ePub ve Mobi dosyalarına dönüştürüyoruz: içindekiler, bağlantılar, görsel düzen ve dosya kontrolü dahil."],
    de: ["E-Book-Format: ePub und Mobi | Yazardan Direkt",
      "Wir machen Ihr Werk zu ePub- und Mobi-Dateien für alle digitalen Plattformen – mit Inhaltsverzeichnis, Verlinkungen, stimmigem Layout und Dateiprüfung."],
    en: ["E-Book Format: ePub and Mobi | Yazardan Direkt",
      "We turn your work into ePub and Mobi files for every digital platform – table of contents, links, layout and a file check included."],
  },
  amazon: {
    tr: ["Amazon'da Yayınla | Yazardan Direkt",
      "Kitabınızı İngilizceye çevirip Amazon'da Kindle ve Print-on-Demand olarak yayımlayın. Amazon ve İstanbul Books hakkında sık sorulan sorular."],
    de: ["Auf Amazon veröffentlichen | Yazardan Direkt",
      "Ihr Buch ins Englische übersetzt und auf Amazon als Kindle-E-Book und Print-on-Demand veröffentlicht. Häufige Fragen zu Amazon und İstanbul Books."],
    en: ["Publish on Amazon | Yazardan Direkt",
      "Your book translated into English and published on Amazon as a Kindle e-book and print-on-demand. Common questions about Amazon and İstanbul Books."],
  },
  about: {
    tr: ["Hakkımızda | Yazardan Direkt",
      "Üretimi yücelten, emeği kutsayan bir yayınevi: Yazardan Direkt'in yayıncılık anlayışı, ekibi ve yazarlarımızın anlattıkları."],
    de: ["Über uns | Yazardan Direkt",
      "Ein Verlag, der das Schaffen erhöht und die Arbeit achtet: die Haltung von Yazardan Direkt, das Team und was unsere Autorinnen und Autoren sagen."],
    en: ["About Us | Yazardan Direkt",
      "A publisher that honours the making and the work behind it: how Yazardan Direkt sees publishing, the team, and what our authors say."],
  },
  global: {
    tr: ["Yurt Dışında Yayın: Amazon ve İstanbul Books | Yazardan Direkt",
      "İngilizce eserleriniz için Amazon, Türkçe kitaplarınız için İstanbul Books: eserinizi istek üzerine basımla dünyanın dört bir yanındaki okurlarla buluşturuyoruz."],
    de: ["Amazon und İstanbul Books | Yazardan Direkt",
      "Amazon für Ihre englischsprachigen Werke, İstanbul Books für Ihre türkischsprachigen Bücher: per Print-on-Demand zu Lesenden in aller Welt."],
    en: ["Amazon and İstanbul Books | Yazardan Direkt",
      "Amazon for your English works, İstanbul Books for your Turkish books: print-on-demand that reaches readers all over the world."],
  },
  kvkk: {
    tr: ["Aydınlatma Metni | Yazardan Direkt",
      "6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında kişisel verilerin işlenmesine ilişkin aydınlatma metni."],
    de: ["Datenschutzhinweise | Yazardan Direkt",
      "Hinweise zur Verarbeitung personenbezogener Daten nach dem türkischen Gesetz Nr. 6698 (KVKK), übersetzt aus dem Türkischen."],
  },
  privacy: {
    tr: ["Gizlilik ve Güvenlik Politikası | Yazardan Direkt",
      "Yazardan Direkt'in gizlilik ve güvenlik politikası: kişisel bilgilerin kullanımı, paylaşımı, güvenliği ve çerezler."],
    de: ["Datenschutz und Sicherheit | Yazardan Direkt",
      "Die Datenschutz- und Sicherheitsrichtlinie von Yazardan Direkt: Umgang mit persönlichen Daten, Weitergabe, Sicherheit und Cookies."],
    en: ["Privacy Policy | Yazardan Direkt",
      "The privacy and security policy of Yazardan Direkt: how personal data is used, shared and protected, cookies and Google Analytics."],
  },
  imprint: {
    tr: ["Künye | Yazardan Direkt",
      "Yazardan Direkt künyesi: ticaret unvanı, merkez adresi, yetkili kişi, iletişim, sicil, MERSİS ve vergi bilgileri."],
    de: ["Impressum | Yazardan Direkt",
      "Impressum von Yazardan Direkt: Anbieter, Anschrift, Vertretung, Kontakt, Registereintrag, MERSİS-Nummer und Steuernummer."],
    en: ["Legal Notice | Yazardan Direkt",
      "Legal notice of Yazardan Direkt: company name, registered office, representative, contact, registration, MERSİS and tax number."],
  },
  notfound: {
    tr: ["Sayfa bulunamadı | Yazardan Direkt",
      "Aradığınız sayfa bulunamadı. Anasayfaya ya da hizmetlerimize göz atabilirsiniz."],
    de: ["Seite nicht gefunden | Yazardan Direkt",
      "Die gesuchte Seite gibt es nicht."],
  },
  thanks: {
    tr: ["Teşekkürler | Yazardan Direkt",
      "Mesajınız bize ulaştı. Ön değerlendirmenin ardından size özel bir danışman sizinle iletişime geçer."],
    de: ["Vielen Dank | Yazardan Direkt",
      "Ihre Nachricht ist bei uns angekommen. Nach der ersten Sichtung meldet sich eine persönliche Ansprechperson bei Ihnen."],
    en: ["Thank You | Yazardan Direkt",
      "Your message has reached us. After a first review, a consultant of your own will be in touch."],
  },
  contact: {
    tr: ["İletişim | Yazardan Direkt",
      "Eserinizi bize ulaştırın: +90-0216-301-1213, info@yazardandirekt.com, hafta içi 09:00–18:00. Ön değerlendirmenin ardından danışmanınız size ulaşır."],
    de: ["Kontakt | Yazardan Direkt",
      "Senden Sie uns Ihr Werk: +90-0216-301-1213, info@yazardandirekt.com, Montag bis Freitag 9–18 Uhr. Nach der Sichtung meldet sich Ihre Ansprechperson."],
    en: ["Contact | Yazardan Direkt",
      "Send us your manuscript and we begin together. After a first review a consultant of your own will be in touch – by phone, e-mail or WhatsApp."],
  },
};

/* Die Anschrift, bestätigt am 5. Oktober 2026. ACHTUNG: in den Rechtstexten
   steht eine andere ("İstasyon Yolu Sokak No:3"); die bleibt dort unberührt
   und weiter als UNCONFIRMED markiert, bis jemand sagt, welche von beiden
   die eingetragene ist. */
const ADDRESS = {
  street: "Altıntepe Mah. Bahar Sok. No: 8B",
  city: "Maltepe / İstanbul",
};
const HOURS = {
  tr: "Hafta içi 09:00 – 18:00",
  de: "Wochentags 09:00 – 18:00",
  en: "Weekdays 09:00 – 18:00",
};

/* Das Bild, das ein Messenger zeigt, wenn jemand die Adresse weitergibt.
   1200x630 ist das Maß, das Facebook, WhatsApp, LinkedIn und iMessage
   gleichermaßen erwarten. */
const SHARE = {
  image: `${ORIGIN}/assets/share.jpg`,
  width: 1200,
  height: 630,
  alt: {
    tr: "Kitaplarla dolu bir oturma odası",
    de: "Ein Wohnraum voller Bücher",
    en: "A living room full of books",
  },
  locale: { tr: "tr_TR", de: "de_DE", en: "en_GB" },
};
const WHATSAPP = "https://wa.me/905398225698?text=Merhaba%2C%20destek%20almak%20istiyorum.";

const EXTERNAL = {
  shop: "https://heryerdekitap.com",
  blog: "https://heryerdekitap.com/her-yerde-kitap-blog-ve-haberler",
  authors: "https://heryerdekitap.com/brand",
};

/* ---------------------------------------------------------------------
   TEXTE DER HÜLLE
   --------------------------------------------------------------------- */

const TEXT = {
  tr: {
    brand: "Yazardan Direkt",
    menuMain: "Ana menü",
    menuAll: "Tüm menü",
    menuOpen: "Menüyü aç",
    menuClose: "Menüyü kapat",
    whatsappWrite: "WhatsApp'tan yazın",
    menuServices: "Hizmetler alt menüsü",
    menuAllServices: "Tüm hizmetler",
    langLabel: "Dil seçimi",
    langName: { tr: "Türkçe", de: "Almanca", en: "İngilizce" },
    nav: {
      home: "ANASAYFA",
      services: "HİZMETLERİMİZ",
      about: "HAKKIMIZDA",
      amazon: "AMAZONDA YAYINLA",
      contact: "İLETİŞİM",
      team: "EKİBİMİZ",
      global: "Sınırların Ötesi",
      faq: "SIK SORULAN SORULAR",
      shop: "HERYERDEKİTAP – KİTAP SATIŞ",
      blog: "BLOG",
      authors: "YAZARLARIMIZ",
      // Kurzformen für die Leiste, wo acht Punkte nebeneinander stehen
      shopShort: "HERYERDEKİTAP",
      authorsShort: "YAZARLARIMIZ",
    },
    service: {
      consult: "Yazar Danışmanlığı",
      editing: "Editörlük Hizmetleri",
      design: "Tasarım",
      translation: "Çeviri",
      print: "Basım-Dağıtım",
      ebook: "E-Kitap Formatı",
    },
    credo:
      "Üretimi yücelten, emeği kutsayan bir yerden bakıyoruz dünyaya. Sözün kıymetini sadece çok satanlarda değil, doğru yüreklerde arıyoruz.",
    footer: {
      credo:
        "Gücün yazarda, anlamın okurda olduğuna inanıyoruz. Bir kitabın raflarda yer alması değil, bir kalpte yer bulması önemlidir.",
      services: "Hizmetler",
      company: "Kurum",
      reach: "Bize ulaşın",
      rights: "Tüm hakları saklıdır.",
      legalLabel: "Yasal",
      top: "Başa dön",
      about: "Hakkımızda",
      team: "Ekibimiz",
      amazon: "Amazon'da Yayınla",
      global: "Sınırların Ötesi",
      shop: "HeryerdeKitap – Kitap Satış",
      blog: "Blog",
      authors: "Yazarlarımız",
      faq: "Sık sorulan sorular",
      whatsapp: "WhatsApp Desteği",
      // wie in der Fußzeile der alten Seite benannt
      imprint: "Künye",
      privacy: "Gizlilik İlkesi",
      kvkk: "Aydınlatma Metni",
      cookies: "Çerez Ayarları",
    },
  },

  /* Deutsch: die Texte aus der früheren i18n.js, unverändert übernommen.
     Neu ist nur "WhatsApp" (die türkische Fassung "WhatsApp Desteği"
     stammt von der alten Seite) -- in den Seiten als unreviewed markiert. */
  de: {
    brand: "Yazardan Direkt",
    menuMain: "Hauptmenü",
    menuAll: "Gesamtes Menü",
    menuOpen: "Menü öffnen",
    menuClose: "Menü schließen",
    whatsappWrite: "Auf WhatsApp schreiben",
    menuServices: "Untermenü Leistungen",
    menuAllServices: "Alle Leistungen",
    langLabel: "Sprachwahl",
    langName: { tr: "Türkisch", de: "Deutsch", en: "Englisch" },
    nav: {
      home: "STARTSEITE",
      services: "LEISTUNGEN",
      about: "ÜBER UNS",
      amazon: "AUF AMAZON VERÖFFENTLICHEN",
      contact: "KONTAKT",
      team: "UNSER TEAM",
      global: "Über die Grenzen",
      faq: "HÄUFIGE FRAGEN",
      shop: "HERYERDEKİTAP – BUCHVERKAUF",
      blog: "BLOG",
      authors: "UNSERE AUTORINNEN & AUTOREN",
      // Kurzformen für die Leiste, wo acht Punkte nebeneinander stehen
      shopShort: "HERYERDEKİTAP",
      authorsShort: "AUTORINNEN & AUTOREN",
    },
    service: {
      consult: "Autorenberatung",
      editing: "Lektorat",
      design: "Gestaltung",
      translation: "Übersetzung",
      print: "Druck und Vertrieb",
      ebook: "E-Book-Format",
    },
    credo:
      "Wir sehen die Welt von einem Ort aus, der das Schaffen erhöht und die Arbeit achtet. Den Wert des Wortes suchen wir nicht allein in Bestsellerlisten, sondern in den richtigen Herzen.",
    footer: {
      credo:
        "Wir glauben, dass die Kraft bei den Schreibenden und der Sinn bei den Lesenden liegt. Nicht dass ein Buch im Regal steht, ist wichtig, sondern dass es in einem Herzen Platz findet.",
      services: "Leistungen",
      company: "Verlag",
      reach: "Erreichen Sie uns",
      rights: "Alle Rechte vorbehalten.",
      legalLabel: "Rechtliches",
      top: "Nach oben",
      about: "Über uns",
      team: "Unser Team",
      amazon: "Auf Amazon veröffentlichen",
      global: "Über die Grenzen",
      shop: "HeryerdeKitap – Buchverkauf",
      blog: "Blog",
      authors: "Unsere Autorinnen & Autoren",
      faq: "Häufige Fragen",
      whatsapp: "WhatsApp",
      imprint: "Impressum",
      privacy: "Datenschutz und Sicherheit",
      kvkk: "Datenschutzhinweise",
      cookies: "Cookie-Einstellungen",
    },
  },
  /* Englisch: übersetzt aus dem Türkischen, in den Seiten als unreviewed
     markiert. Die Datenschutzerklärung gibt es auf Englisch (übersetzt aus
     der deutschen Fassung), das Aydınlatma Metni nicht -- dorthin führt die
     Fußzeile auf die türkische Fassung. */
  en: {
    brand: "Yazardan Direkt",
    menuMain: "Main menu",
    menuAll: "Full menu",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    whatsappWrite: "Write on WhatsApp",
    menuServices: "Services submenu",
    menuAllServices: "All services",
    langLabel: "Language",
    langName: { tr: "Turkish", de: "German", en: "English" },
    nav: {
      home: "HOME",
      services: "SERVICES",
      about: "ABOUT US",
      amazon: "PUBLISH ON AMAZON",
      contact: "CONTACT",
      team: "OUR TEAM",
      global: "Beyond Borders",
      faq: "FREQUENTLY ASKED",
      shop: "HERYERDEKİTAP – BOOK SALES",
      blog: "BLOG",
      authors: "OUR AUTHORS",
      shopShort: "HERYERDEKİTAP",
      authorsShort: "OUR AUTHORS",
    },
    service: {
      consult: "Author Consulting",
      editing: "Editing",
      design: "Design",
      translation: "Translation",
      print: "Printing and Distribution",
      ebook: "E-Book Format",
    },
    credo:
      "We look at the world from a place that honours the making and holds the work sacred. We look for the worth of a word not only in bestseller lists but in the right hearts.",
    footer: {
      credo:
        "We believe the power lies with the author and the meaning with the reader. What matters is not that a book stands on a shelf but that it finds a place in a heart.",
      services: "Services",
      company: "Company",
      reach: "Reach us",
      rights: "All rights reserved.",
      legalLabel: "Legal",
      top: "Back to top",
      about: "About us",
      team: "Our team",
      amazon: "Publish on Amazon",
      global: "Beyond Borders",
      shop: "HeryerdeKitap – Book Sales",
      blog: "Blog",
      authors: "Our authors",
      faq: "Frequently asked questions",
      whatsapp: "WhatsApp",
      imprint: "Legal Notice",
      privacy: "Privacy Policy",
      kvkk: "Data Protection Notice",
      cookies: "Cookie Settings",
    },
  },
};

/* ---------------------------------------------------------------------
   BAUSTEINE
   --------------------------------------------------------------------- */

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s) => esc(s).replace(/"/g, "&quot;");

const WA_ICON =
  '<svg class="whatsapp-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';

/* aria-current steht nur am Link auf genau diese Seite. Eine Unterseite
   markiert ihren Bereich in der Kopfzeile mit .is-active. */
function link(href, text, here, extra = "") {
  const current = href === here ? ' aria-current="page"' : "";
  return `<a href="${attr(href)}"${extra}${current}>${esc(text)}</a>`;
}

/* Jede Seite nennt sich selbst als kanonisch und verweist per hreflang
   auf beide Fassungen, sich selbst eingeschlossen. x-default ist die
   türkische Fassung -- die Seite ist türkisch, Deutsch ist die Übersetzung. */
function head(page, lang) {
  const [title, description] = META[page.id][lang];
  const abs = (l) => ORIGIN + page[l][1];
  return [
    `<meta charset="UTF-8" />`,
    `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    ...(lang === "tr" ? [] : [`<!-- ${lang.toUpperCase()}: unreviewed -->`]),
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${attr(description)}" />`,
    ...(page.noindex ? [`<meta name="robots" content="noindex" />`] : []),
    // Die Fehlerseite nennt keine kanonische Adresse: sie antwortet unter
    // jeder Adresse, die es nicht gibt.
    ...(page.bare ? [] : [`<link rel="canonical" href="${abs(lang)}" />`]),
    // Gibt es die Seite nur in einer Sprache, wäre hreflang eine Auskunft
    // über eine Seite, die es nicht gibt.
    ...(page.bare || langsOf(page).length < 2
      ? []
      : [
          // Eine Zeile je Sprache, die es von dieser Seite gibt -- nicht
          // fest verdrahtet, sonst fehlt beim Hinzufügen einer Sprache der
          // Rückverweis und die Angaben widersprechen sich gegenseitig.
          ...langsOf(page).map(
            (l) => `<link rel="alternate" hreflang="${l}" href="${abs(l)}" />`
          ),
          `<link rel="alternate" hreflang="x-default" href="${abs("tr")}" />`,
        ]),
    // Was ein Messenger zeigt, wenn jemand die Adresse weitergibt. Titel und
    // Beschreibung sind dieselben wie oben -- zwei Fassungen davon wären
    // zwei Gelegenheiten, auseinanderzulaufen.
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Yazardan Direkt" />`,
    `<meta property="og:title" content="${attr(title)}" />`,
    `<meta property="og:description" content="${attr(description)}" />`,
    ...(page.bare ? [] : [`<meta property="og:url" content="${abs(lang)}" />`]),
    `<meta property="og:locale" content="${SHARE.locale[lang]}" />`,
    `<meta property="og:image" content="${SHARE.image}" />`,
    `<meta property="og:image:width" content="${SHARE.width}" />`,
    `<meta property="og:image:height" content="${SHARE.height}" />`,
    `<meta property="og:image:alt" content="${attr(SHARE.alt[lang])}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    /* Vorher stand hier href="data:," -- das sparte eine Anfrage, ließ den
       Reiter aber leer. Jetzt das Markenzeichen: im Reiter ein "Y", weil
       bei 16 Pixeln von der Strichzeichnung nur ein Fleck bleibt; auf dem
       Startbildschirm, wo Platz ist, das Emblem selbst.
       favicon.ico holen Browser von sich aus aus dem Wurzelverzeichnis. */
    `<link rel="icon" href="/favicon.ico" sizes="any" />`,
    `<link rel="apple-touch-icon" href="/assets/icon-180.png" />`,
    `<link rel="stylesheet" href="/styles.css" />`,
    `<script src="/script.js" defer></script>`,
    /* Cookie-Einwilligung und Google Analytics 4. gtag.js steht bewusst
       NICHT hier: consent.js lädt es erst nach "Kabul et" / "Akzeptieren" /
       "Accept" nach. Wer consent.js ändert, zählt ?v= hoch. */
    `<script src="/consent.js?v=2" defer></script>`,
    /* GA4-Conversions (generate_lead, contact_click). Muss NACH consent.js
       stehen: sendet nur mit Einwilligung über das dort geladene gtag. */
    `<script src="/tracking.js?v=2" defer></script>`,
  ];
}

function header(page, lang) {
  const t = TEXT[lang];
  const langs = langsOf(page);
  const here = page[lang][1];
  const other = lang === "tr" ? "de" : "tr";
  const home = page.id === "home" ? "#top" : url("home", lang);

  /* Die Leiste trägt dieselben Punkte wie das Menü der bisherigen Seite,
     in derselben Reihenfolge. Unter "Hizmetlerimiz" klappt dort ein
     Untermenü auf; hier ebenso, nur dass es auch mit der Tastatur zu
     öffnen ist. Heryerdekitap steht in der Leiste ohne den Zusatz
     "Kitap Satış" -- in der Tafel und in der Fußzeile steht er ganz. */
  const item = (section, href, text, extraClass = "") => {
    const active = href !== here && section === page.section ? " is-active" : "";
    const cls = extraClass || active ? ` class="${(extraClass + active).trim()}"` : "";
    return link(href, text, here, cls);
  };

  // Punkte, die das Haus verlassen, tragen einen kleinen Pfeil. Er steht
  // als Zeichen im Text, nicht als ::after -- dort sitzt schon der
  // Unterstrich, der beim Überfahren aufwächst.
  const out = (href, text) =>
    `<a href="${attr(href)}" class="nav-out">${esc(text)}` +
    `<span class="nav-out-mark" aria-hidden="true">↗</span></a>`;

  const dropItems = SERVICE_IDS.map(
    (id, i) =>
      `        <li>` +
      `<a href="${attr(url(id, lang))}"${url(id, lang) === here ? ' aria-current="page"' : ""}>` +
      `<span class="nav-drop-index" aria-hidden="true">0${i + 1}</span>` +
      `${esc(t.service[id])}</a></li>`
  );

  const primary = [
    `    ${item("home", url("home", lang), t.nav.home)}`,
    `    <div class="nav-item">`,
    `      ${item("services", url("services", lang), t.nav.services)}`,
    `      <button`,
    `        class="nav-caret"`,
    `        type="button"`,
    `        aria-expanded="false"`,
    `        aria-controls="nav-drop-services"`,
    `        aria-label="${attr(t.menuServices)}"`,
    `      >`,
    `        <span class="nav-caret-mark" aria-hidden="true"></span>`,
    `      </button>`,
    `      <div class="nav-drop" id="nav-drop-services">`,
    `        <ul>`,
    ...dropItems,
    `        </ul>`,
    `        <a class="nav-drop-all" href="${attr(url("services", lang))}">${esc(t.menuAllServices)}</a>`,
    `      </div>`,
    `    </div>`,
    `    ${item("about", url("about", lang), t.nav.about)}`,
    `    ${item("amazon", url("amazon", lang), t.nav.amazon)}`,
    `    ${out(EXTERNAL.shop, t.nav.shopShort)}`,
    `    ${out(EXTERNAL.blog, t.nav.blog)}`,
    `    ${out(EXTERNAL.authors, t.nav.authorsShort)}`,
    `    ${item("contact", url("contact", lang), t.nav.contact)}`,
  ];

  // Umschalter: ein Link auf dieselbe Seite in der anderen Sprache.
  // Auf der Fehlerseite gibt es diese Seite in keiner Sprache -- dort führen
  // beide Knöpfe auf die jeweilige Startseite, und keiner ist "aktuell".
  const switcher = (page.bare ? LANGS : langs).map((l) => {
    const on = !page.bare && l === lang;
    const cls = on ? ' class="is-on"' : "";
    const cur = on ? ' aria-current="true"' : "";
    const href = page.bare ? url("home", l) : page[l][1];
    return `    <a href="${attr(href)}" hreflang="${l}" title="${attr(t.langName[l])}"${cls}${cur}>${l.toUpperCase()}</a>`;
  });

  const sub = (href, text) => `          ${link(href, text, here)}`;
  const services = SERVICE_IDS.map((id) => sub(url(id, lang), t.service[id]));

  // Ein Trenner zwischen je zwei Knöpfen, nicht nur hinter dem ersten.
  const SEP = `    <span class="lang-switch-sep" aria-hidden="true"></span>`;
  const switcherRow = switcher.flatMap((item, i) => (i === 0 ? [item] : [SEP, item]));
  return [
    `<header class="site-header">`,
    `  <a class="brand" href="${home}" aria-label="${attr(t.brand)}">`,
    `    <img src="/assets/yazar_logo.png" alt="Yazardan Direkt" width="760" height="247" />`,
    `  </a>`,
    ``,
    `  <nav class="nav-primary" aria-label="${attr(t.menuMain)}">`,
    ...primary,
    `  </nav>`,
    ``,
    `  <nav class="lang-switch" aria-label="${attr(t.langLabel)}">`,
    ...switcherRow,
    `  </nav>`,
    ``,
    `  <button`,
    `    class="nav-toggle"`,
    `    type="button"`,
    `    aria-expanded="false"`,
    `    aria-controls="nav-panel"`,
    `    aria-label="${attr(t.menuOpen)}"`,
    `    data-label-open="${attr(t.menuOpen)}"`,
    `    data-label-close="${attr(t.menuClose)}"`,
    `  >`,
    `    <span class="nav-toggle-bar" aria-hidden="true"></span>`,
    `    <span class="nav-toggle-bar" aria-hidden="true"></span>`,
    `    <span class="nav-toggle-bar" aria-hidden="true"></span>`,
    `  </button>`,
    `</header>`,
    ``,
    `<!-- Die vollständige Tafel, in der Reihenfolge des Menüs der alten Seite.`,
    `     Heryerdekitap, Blog und Yazarlarımız führen wie dort nach`,
    `     heryerdekitap.com. -->`,
    `<div class="nav-panel" id="nav-panel" hidden>`,
    `  <nav class="nav-full" aria-label="${attr(t.menuAll)}">`,
    `    ${link(url("home", lang), t.nav.home, here)}`,
    `    <div class="nav-branch">`,
    `      ${link(url("services", lang), t.nav.services, here)}`,
    `      <div class="nav-sub">`,
    ...services,
    `      </div>`,
    `    </div>`,
    `    <div class="nav-branch">`,
    `      ${link(url("about", lang), t.nav.about, here)}`,
    `      <div class="nav-sub">`,
    sub(url("about", lang) + "#ekip", t.nav.team),
    `      </div>`,
    `    </div>`,
    `    <div class="nav-branch">`,
    `      ${link(url("amazon", lang), t.nav.amazon, here)}`,
    `      <div class="nav-sub">`,
    sub(url("global", lang), t.nav.global),
    `      </div>`,
    `    </div>`,
    `    ${link(EXTERNAL.shop, t.nav.shop, here)}`,
    `    ${link(EXTERNAL.blog, t.nav.blog, here)}`,
    `    ${link(EXTERNAL.authors, t.nav.authors, here)}`,
    `    <div class="nav-branch">`,
    `      ${link(url("contact", lang), t.nav.contact, here)}`,
    `      <div class="nav-sub">`,
    sub(url("contact", lang) + "#sss", t.nav.faq),
    `      </div>`,
    `    </div>`,
    `  </nav>`,
    `  <p class="nav-credo">${esc(t.credo)}</p>`,
    `  <div class="nav-panel-contact">`,
    `    <a href="tel:+902163011213">+90-0216-301-1213</a>`,
    `    <a href="mailto:info@yazardandirekt.com">info@yazardandirekt.com</a>`,
    `  </div>`,
    `</div>`,
    ``,
    `<!-- Direkt schreiben, von jeder Seite aus. Steht unten rechts und`,
    `     wandert nicht mit dem Inhalt. -->`,
    `<a`,
    `  class="wa-float"`,
    `  href="${attr(WHATSAPP)}"`,
    `  rel="noopener"`,
    `  aria-label="${attr(t.whatsappWrite)}"`,
    `>`,
    `  ${WA_ICON}`,
    `</a>`,
  ];
}

function footer(page, lang) {
  const t = TEXT[lang];
  const f = t.footer;
  const here = page[lang][1];
  const a = (href, text) => `        ${link(href, text, here)}`;
  const legal = (id, text) => {
    const target = langOf(id, lang);
    const extra = target === lang ? "" : ` hreflang="${target}"`;
    return link(urlOr(id, lang), text, here, extra);
  };
  return [
    `<footer class="site-footer">`,
    `  <div class="wrap">`,
    `    <div class="site-footer-top">`,
    `      <div>`,
    `        <img class="site-footer-logo" src="/assets/yazar_logo.png" alt="Yazardan Direkt" width="760" height="247" loading="lazy" />`,
    `        <p class="site-footer-credo">${esc(f.credo)}</p>`,
    `      </div>`,
    `      <nav class="site-footer-nav" aria-label="${attr(f.services)}">`,
    `        <p class="site-footer-head">${esc(f.services)}</p>`,
    ...SERVICE_IDS.map((id) => a(url(id, lang), t.service[id])),
    `      </nav>`,
    `      <nav class="site-footer-nav" aria-label="${attr(f.company)}">`,
    `        <p class="site-footer-head">${esc(f.company)}</p>`,
    a(url("about", lang), f.about),
    a(url("about", lang) + "#ekip", f.team),
    a(url("amazon", lang), f.amazon),
    a(url("global", lang), f.global),
    a(EXTERNAL.shop, f.shop),
    a(EXTERNAL.blog, f.blog),
    a(EXTERNAL.authors, f.authors),
    a(url("contact", lang) + "#sss", f.faq),
    `      </nav>`,
    `      <div class="site-footer-nav">`,
    `        <p class="site-footer-head">${esc(f.reach)}</p>`,
    `        <a href="tel:+902163011213">+90-0216-301-1213</a>`,
    `        <a href="mailto:info@yazardandirekt.com">info@yazardandirekt.com</a>`,
    // Anschrift und Zeiten auf jeder Seite: so steht überall dasselbe, und
    // die strukturierten Daten behaupten nichts, was nicht zu lesen wäre.
    `        <address class="site-footer-address">`,
    `          ${esc(ADDRESS.street)}<br />${esc(ADDRESS.city)}`,
    `        </address>`,
    `        <p class="site-footer-hours">${esc(HOURS[lang])}</p>`,
    ...(lang === "tr" ? [] : [`        <!-- ${lang.toUpperCase()}: unreviewed -->`]),
    `        <a class="whatsapp-link" href="${attr(WHATSAPP)}" rel="noopener">`,
    `          ${WA_ICON}`,
    `          <span>${esc(f.whatsapp)}</span>`,
    `        </a>`,
    `      </div>`,
    `    </div>`,
    `    <div class="site-footer-base">`,
    `      <p>© <span class="site-footer-year">2026</span> Yazardan Direkt. <span>${esc(f.rights)}</span></p>`,
    `      <nav class="site-footer-legal" aria-label="${attr(f.legalLabel)}">`,
    ...(lang === "tr" ? [] : [`        <!-- ${lang.toUpperCase()}: unreviewed -->`]),
    `        ${legal("imprint", f.imprint)}`,
    // Das Aydınlatma Metni gibt es nur auf Türkisch und Deutsch. Von einer
    // englischen Seite führt der Weg deshalb auf die türkische Fassung --
    // mit hreflang, damit der Sprachwechsel angesagt ist.
    ...(lang === "tr" ? [] : [`        <!-- ${lang.toUpperCase()}: unreviewed -->`]),
    `        ${legal("privacy", f.privacy)}`,
    ...(lang === "tr" ? [] : [`        <!-- ${lang.toUpperCase()}: unreviewed -->`]),
    `        ${legal("kvkk", f.kvkk)}`,
    // Widerruf der Einwilligung: consent.js fängt den Klick ab und öffnet
    // den Banner. Ohne JavaScript führt der Link auf die Datenschutzerklärung.
    `        <a href="${attr(urlOr("privacy", lang))}#cookies" data-consent-settings>${esc(f.cookies)}</a>`,
    `      </nav>`,
    `      <a href="#top">${esc(f.top)}</a>`,
    `    </div>`,
    `  </div>`,
    `</footer>`,
  ];
}

/* ---------------------------------------------------------------------
   EINSETZEN
   --------------------------------------------------------------------- */

const REGIONS = { head, header, footer };

function fill(html, name, lines, file) {
  const open = `<!-- shell:${name} -->`;
  const close = `<!-- /shell:${name} -->`;
  const a = html.indexOf(open);
  const b = html.indexOf(close);
  if (a < 0 || b < a || html.indexOf(open, a + 1) >= 0) {
    throw new Error(`${file}: Markierung ${open} fehlt, steht doppelt oder falsch herum`);
  }
  // Einrückung von der öffnenden Markierung übernehmen.
  const lineStart = html.lastIndexOf("\n", a) + 1;
  const indent = html.slice(lineStart, a);
  const body = lines.map((l) => (l ? indent + l : "")).join("\n");
  return html.slice(0, a + open.length) + "\n" + body + "\n" + indent + html.slice(b);
}

let changed = 0;
let checked = 0;
for (const page of PAGES) {
  for (const lang of langsOf(page)) {
    const file = page[lang][0];
    const path = join(ROOT, file);
    if (!existsSync(path)) throw new Error(`${file} fehlt`);
    const before = readFileSync(path, "utf8");
    let html = before.replace(/<html lang="[^"]*">/, `<html lang="${lang}">`);
    for (const [name, build] of Object.entries(REGIONS)) html = fill(html, name, build(page, lang), file);
    checked++;
    if (html !== before) {
      changed++;
      if (CHECK) console.log(`weicht ab: ${file}`);
      else writeFileSync(path, html);
    }
  }
}
if (CHECK) {
  console.log(changed ? `${changed} von ${checked} Seiten weichen ab` : `alle ${checked} Seiten stimmen`);
  process.exit(changed ? 1 : 0);
}
console.log(`${checked} Seiten geprüft, ${changed} neu geschrieben`);
