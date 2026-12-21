// Shared by the static renderer and in-page language switcher.
function buildGraph(lang, products) {
  const base = SEO_META.ka.canonical;
  const { canonical: url, title, description } = SEO_META[lang];
  const tr = I18N[lang];
  const ref = key => ({ "@id": base + "#" + key });
  const company = ref("organization");
  const languages = Object.keys(SEO_META);
  const [paper, colors, services] = {
    ka: ["ქაღალდი", ["თეთრი", "კრაფტი", "შავი", "ფერადი"], ["ფლექსოგრაფიული ბეჭდვა ოთხამდე ფერით", "OEM და Private Label", "ექსპორტი"]],
    ru: ["Бумага", ["Белый", "Крафт", "Чёрный", "Цветной"], ["Флексопечать до четырёх цветов", "OEM и выпуск под собственной маркой", "Экспорт бумажных стаканов"]],
    en: ["Paper", ["White", "Kraft", "Black", "Coloured"], ["Custom flexographic printing in up to four colours", "OEM and private label manufacturing", "Paper cup export"]]
  }[lang];
  const color = { white: colors[0], kraft: colors[1], black: colors[2], colored: colors[3] };
  const graph = [];
  const offers = [];
  for (const p of products) {
    const id = ref("product-" + p.id);
    const name = tr["product." + p.group] + " " + p.volume + "ml";
    const variants = [];
    for (const [mode, price, count] of [["wholesale", p.cartonPrice, parseInt(p.cartonQuantity, 10)], ["retail", p.unitPrice, 1]]) {
      const amount = Number(String(price).replace(",", "."));
      if (!(amount > 0 && Number.isFinite(amount))) continue;
      const offer = ref(p.id + "-" + mode);
      graph.push({ "@type": "Offer", ...offer, name: name + " · " + tr["catalog." + mode],
        availability: "https://schema.org/" + p.availability,
        seller: company, itemOffered: id, url: url + "#catalog", price: amount, priceCurrency: "GEL",
        includesObject: { "@type": "TypeAndQuantityNode", typeOfGood: id, amountOfThisGood: count, unitCode: "H87" } });
      variants.push(offer);
      offers.push(offer);
    }
    graph.push({ "@type": "Product", ...id, name, manufacturer: company, brand: ref("brand"),
      image: new URL(cupImages[p.group], base).href, material: paper, color: color[p.group],
      countryOfOrigin: { "@type": "Country", name: "Georgia" }, url: url + "#catalog",
      description: name + " · " + p.paperDensity + " · " + p.dimensions + " · " + p.coating,
      size: p.volume + " ml", offers: variants,
      additionalProperty: { "@type": "PropertyValue", name: tr["spec.cartonQuantity"], value: p.cartonQuantity } });
  }
  services.forEach((name, i) => {
    const key = ["printing", "private-label", "export"][i];
    graph.push({ "@type": "Service", ...ref(key), name, provider: company, url: url + "#about" });
    graph.push({ "@type": "Offer", ...ref(key + "-offer"), seller: company, itemOffered: ref(key) });
    offers.push(ref(key + "-offer"));
  });
  graph.push(
    { "@type": "Brand", ...ref("brand"), name: "CUPGE" },
    { "@type": "Organization", ...company, name: "CUPGE", url: base, description: tr["hero.lead"],
      logo: { "@type": "ImageObject", ...ref("logo"), url: base + "assets/images/logo/cupge-logo-cropped.png" },
      telephone: "+995555516444", email: "info@cupge.com", brand: ref("brand"),
      location: { "@type": "Place", ...ref("factory"), name: "CupGe",
        hasMap: "https://www.google.com/maps/place/Cupge/data=!4m2!3m1!1s0x40678f017da149e5:0x57a470777e907b79",
        geo: { "@type": "GeoCoordinates", latitude: 41.5893017, longitude: 41.642483 } },
      address: { "@type": "PostalAddress", addressCountry: "GE", addressLocality: "Batumi", streetAddress: tr["contacts.addressStreet"] },
      contactPoint: { "@type": "ContactPoint", contactType: "sales", email: "sales@cupge.com", availableLanguage: languages },
      sameAs: ["https://www.instagram.com/cup.ge/", "https://www.facebook.com/profile.php?id=61595053175137"],
      hasOfferCatalog: ref("offers"), makesOffer: offers },
    { "@type": "OfferCatalog", ...ref("offers"), name: tr["catalog.title"], itemListElement: offers },
    { "@type": "WebSite", ...ref("website"), name: "CUPGE", url: base, publisher: company, inLanguage: languages },
    { "@type": "WebPage", "@id": url + "#page", url, name: title, description, inLanguage: lang,
      isPartOf: ref("website"), about: company, mainEntity: company, mentions: ref("offers") }
  );
  return { "@context": "https://schema.org", "@graph": graph };
}
