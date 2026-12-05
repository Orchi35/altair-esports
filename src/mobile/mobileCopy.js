const COPY = Object.freeze({
  tr:Object.freeze({
    skip:"İçeriğe geç",
    back:"Geri",
    navLabel:"Ana gezinme",
    tabs:Object.freeze({ home:"Ana sayfa", matches:"Maçlar", squad:"Kadro", play:"Oyna", club:"Kulüp" }),
  }),
  en:Object.freeze({
    skip:"Skip to content",
    back:"Back",
    navLabel:"Main navigation",
    tabs:Object.freeze({ home:"Home", matches:"Matches", squad:"Squad", play:"Play", club:"Club" }),
  }),
});

export function getMobileCopy(locale) {
  return COPY[locale] || COPY.tr;
}
