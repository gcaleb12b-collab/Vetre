import fs from "fs";

function decodeEntities(str) {
  return str
    .replace(/&#8211;/g, "–")
    .replace(/&#8217;/g, "'")
    .replace(/&#038;|&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function stripTags(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, " "));
}

const ARAB_BRANDS = new Set([
  "LATTAFA", "ARMAF", "AFNAN", "AFNAN PARFUMS", "AL HARAMAIN", "RASASI",
  "MAISON ALHAMBRA", "SWISS ARABIAN", "AJMAL", "BHARARA", "ORIENTICA",
  "KHADLAJ", "ZIMAYA", "FRAGRANCE WORLD", "PARIS CORNER", "AL WATANIAH",
  "ARD AL ZAAFARAN", "EMPER", "RIFFS", "DUMONT", "GULF ORCHID"
]);

const NICHE_BRANDS = new Set([
  "CREED", "BYREDO", "INITIO", "PARFUMS DE MARLY", "KILIAN", "BY KILIAN",
  "XERJOFF", "MANCERA", "MONTALE", "ROJA", "ROJA PARFUMS", "ALGHABRA",
  "ALGHABRA PARFUMS", "AMOUAGE", "ACQUA DI PARMA", "DIPTYQUE", "NISHANE",
  "TIZIANA TERENZI", "SIMONE ANDREOLI", "BON PARFUMEUR", "MAISON FRANCIS KURKDJIAN",
  "PENHALIGON'S", "PENHALIGONS", "MEMO PARIS", "LE LABO", "FREDERIC MALLE",
  "EX NIHILO", "BOND NO 9", "BOND NO. 9", "CLIVE CHRISTIAN", "ORTO PARISI",
  "NASOMATTO", "JULIETTE HAS A GUN", "TOM FORD", "BVLGARI LE GEMME", "LOEWE"
]);

const CLASSIC_BRANDS = new Set([
  "CHANEL", "CHRISTIAN DIOR", "DIOR", "GUERLAIN", "GIVENCHY", "YVES SAINT LAURENT",
  "HERMES", "CARTIER", "LANCOME", "ESTEE LAUDER", "RALPH LAUREN", "CALVIN KLEIN",
  "ELIZABETH ARDEN", "OSCAR DE LA RENTA", "CAROLINA HERRERA", "NINA RICCI",
  "ISSEY MIYAKE", "KENZO", "CACHAREL", "CLINIQUE", "DOLCE & GABBANA", "BURBERRY",
  "BVLGARI", "GIORGIO ARMANI", "VERSACE", "HUGO BOSS", "GUY LAROCHE", "ARAMIS"
]);

// Iconic fragrances verified olfactory notes (Spanish)
const OLFACTORY_DB = {
  "SAUVAGE": { family: "Aromática Fougère", top: "Bergamota de Calabria, Pimienta", heart: "Pimienta de Sichuan, Lavanda, Pimienta rosa, Vetiver, Pachulí", base: "Ambroxan, Cedro, Ládano" },
  "BLEU DE CHANEL": { family: "Amaderada Aromática", top: "Pomelo, Limón, Menta, Pimienta rosa", heart: "Jengibre, Nuez moscada, Jazmín, Iso E Super", base: "Incienso, Vetiver, Cedro, Sándalo, Pachulí" },
  "N*5": { family: "Floral Aldehídica", top: "Aldehídos, Ylang-ylang, Neroli, Bergamota, Melocotón", heart: "Iris, Jazmín, Rosa, Lirio de los valles", base: "Sándalo, Vainilla, Musgo de roble, Vetiver, Pachulí" },
  "N°5": { family: "Floral Aldehídica", top: "Aldehídos, Ylang-ylang, Neroli, Bergamota, Melocotón", heart: "Iris, Jazmín, Rosa, Lirio de los valles", base: "Sándalo, Vainilla, Musgo de roble, Vetiver, Pachulí" },
  "COCO MADEMOISELLE": { family: "Ámbar Floral", top: "Naranja, Mandarina, Bergamota, Flor de azahar", heart: "Rosa turca, Jazmín, Mimosa, Ylang-ylang", base: "Pachulí, Almizcle blanco, Vainilla, Vetiver, Haba tonka" },
  "MISS DIOR": { family: "Chipre Floral", top: "Iris, Peonía, Lirio de los valles", heart: "Albaricoque, Rosa, Melocotón", base: "Vainilla, Almizcle, Haba tonka, Benjuí, Sándalo" },
  "GOOD GIRL": { family: "Ámbar Floral", top: "Almendra, Café, Bergamota, Limón", heart: "Nardo, Jazmín sambac, Flor de azahar, Rosa de Bulgaria", base: "Haba tonka, Cacao, Vainilla, Praliné, Sándalo" },
  "AVENTUS": { family: "Chipre Frutal", top: "Piña, Bergamota, Grosellas negras, Manzana", heart: "Abedul, Pachulí, Jazmín de Marruecos, Rosa", base: "Almizcle, Musgo de roble, Ámbar gris, Vainilla" },
  "DELINA": { family: "Floral", top: "Lichi, Ruibarbo, Bergamota, Nuez moscada", heart: "Rosa turca, Peonía, Almizcle, Petalia, Vainilla", base: "Cachemira, Cedro, Vetiver de Haití, Incienso" },
  "ANGELS' SHARE": { family: "Ámbar Vainilla", top: "Coñac", heart: "Canela, Haba tonka, Roble", base: "Praliné, Vainilla, Sándalo" },
  "STRONGER WITH YOU": { family: "Ámbar Especiada", top: "Pimienta rosa, Enebro, Violeta", heart: "Caramelo, Canela, Lavanda, Salvia", base: "Vainilla, Haba tonka, Ámbar, Gamuza" },
  "ACQUA DI GIO": { family: "Acuática Aromática", top: "Lima, Limón, Bergamota, Jazmín, Naranja, Mandarina", heart: "Notas marinas, Jazmín, Calone, Romero, Melocotón", base: "Almizcle blanco, Cedro, Musgo de roble, Pachulí, Ámbar" },
  "EROS": { family: "Aromática Fougère", top: "Menta, Manzana verde, Limón", heart: "Haba tonka, Ambroxan, Geranio", base: "Vainilla de Madagascar, Cedro de Virginia, Vetiver, Musgo de roble" },
  "YARA": { family: "Ámbar Vainilla", top: "Orquídea, Heliotropo, Mandarina", heart: "Acorde gourmet, Frutas tropicales", base: "Vainilla, Almizcle, Sándalo" },
  "CLUB DE NUIT INTENSE": { family: "Amaderada Especiada", top: "Limón, Piña, Grosellas negras, Bergamota, Manzana", heart: "Abedul, Jazmín, Rosa", base: "Almizcle, Ámbar gris, Pachulí, Vainilla" },
  "MOJAVE GHOST": { family: "Ámbar Floral", top: "Sapodilla, Almizcle ambreta", heart: "Magnolia, Violeta, Sándalo", base: "Ámbar gris, Cedro" },
  "OMBRE LEATHER": { family: "Cuero", top: "Cardamomo", heart: "Cuero, Jazmín sambac", base: "Ámbar, Musgo, Pachulí" },
  "LA VIE EST BELLE": { family: "Floral Frutal Gourmand", top: "Grosellas negras, Pera", heart: "Iris, Jazmín, Flor de azahar", base: "Praliné, Vainilla, Pachulí, Haba tonka" },
  "L'INTERDIT": { family: "Ámbar Floral", top: "Pera, Bergamota", heart: "Nardo, Flor de azahar, Jazmín sambac", base: "Pachulí, Vainilla, Ambroxan, Vetiver" },
  "1 MILLION": { family: "Amaderada Especiada", top: "Mandarina roja, Pomelo, Menta", heart: "Canela, Especias, Rosa", base: "Ámbar, Cuero, Notas amaderadas, Pachulí" },
  "EXPLORER": { family: "Amaderada Aromática", top: "Bergamota, Pimienta rosa, Esclarea", heart: "Vetiver de Haití, Cuero", base: "Ambroxan, Akigalawood, Pachulí de Indonesia, Vainilla" },
  "212 VIP": { family: "Ámbar Amaderada", top: "Maracuyá, Ron", heart: "Almizcle, Gardenia", base: "Haba tonka, Vainilla" },
  "BORN IN ROMA": { family: "Ámbar Floral", top: "Grosellas negras, Pimienta rosa, Bergamota", heart: "Jazmín, Jazmín sambac, Té de jazmín", base: "Vainilla Bourbon, Cachemira, Madera de gaiac" },
  "MYSLF": { family: "Amaderada Aromática", top: "Bergamota de Calabria, Bergamota verde", heart: "Flor de azahar del naranjo de Túnez", base: "Ambrofix, Pachulí" },
};

function findOlfactory(titleUpper) {
  for (const [key, notes] of Object.entries(OLFACTORY_DB)) {
    if (titleUpper.includes(key)) return notes;
  }
  return null;
}

function titleCaseBrand(b) {
  const map = {
    "YSL": "Yves Saint Laurent",
    "CH": "Carolina Herrera",
    "D&G": "Dolce & Gabbana",
    "DOLCE&GABBANA": "Dolce & Gabbana",
    "CK": "Calvin Klein",
    "JPG": "Jean Paul Gaultier",
    "P. RABANNE": "Paco Rabanne",
    "ANTONIO BANDERA": "Antonio Banderas",
    "BANANA REPUBLICA": "Banana Republic",
    "VIKTOR & ROLF": "Viktor & Rolf",
    "PARFUMS DE MARLY": "Parfums de Marly",
    "ACQUA DI PARMA": "Acqua di Parma",
    "GIORGIO ARMANI": "Giorgio Armani",
    "CAROLINA HERRERA": "Carolina Herrera",
    "CHRISTIAN DIOR": "Christian Dior",
    "OSCAR DE LA RENTA": "Oscar de la Renta",
    "ISSEY MIYAKE": "Issey Miyake",
    "ELIZABETH ARDEN": "Elizabeth Arden",
    "SALVATORE FERRAGAMO": "Salvatore Ferragamo",
    "VAN CLEEF & ARPELS": "Van Cleef & Arpels",
    "MAISON FRANCIS KURKDJIAN": "Maison Francis Kurkdjian",
    "JULIETTE HAS A GUN": "Juliette Has a Gun",
  };
  const upper = b.trim().toUpperCase();
  if (map[upper]) return map[upper];
  return upper
    .split(/\s+/)
    .map(w => (w.length <= 2 && w !== "CK" ? w.toLowerCase() : w.charAt(0) + w.slice(1).toLowerCase()))
    .join(" ")
    .replace(/^[a-z]/, c => c.toUpperCase());
}

async function scrapeDisabellas() {
  console.log("Fetching Disabellas brands...");
  const mHtml = await (await fetch("https://www.disabellas.hn/marcas.php")).text();
  const brandList = [...new Set([...mHtml.matchAll(/productos\.php\?c=\d+&t=([^"']+)/gi)]
    .map(m => decodeURIComponent(m[1]).trim().toUpperCase()))]
    .filter(b => b.length > 1)
    .sort((a, b) => b.length - a.length);

  // Add common prefix aliases that appear in product titles
  const extraBrands = [
    "CHRISTIAN DIOR", "PARFUMS DE MARLY", "MAISON FRANCIS KURKDJIAN", "MAISON ALHAMBRA",
    "ROJA PARFUMS", "ALGHABRA PARFUMS", "ALGHABRA", "BVLGARI LE GEMME", "SIMONE ANDREOLI",
    "KILIAN", "BY KILIAN", "BYREDO", "INITIO", "XERJOFF", "MANCERA", "MONTALE", "NISHANE",
    "TIZIANA TERENZI", "DIPTYQUE", "LE LABO", "AMOUAGE", "CREED", "TOM FORD", "PENHALIGON'S",
    "JEAN PAUL GAULTIER", "PACO RABANNE", "THIERRY MUGLER", "MUGLER", "MARC JACOBS",
    "VICTORIA'S SECRET", "BATH & BODY WORKS", "SOL DE JANEIRO", "BRITNEY SPEARS", "PARIS HILTON",
    "BILLIE EILISH", "SABRINA CARPENTER", "RABBANE", "RABANNE", "VALENTINO", "PRADA", "GUCCI",
    "LOEWE", "HERMES", "CARTIER", "YVES SAINT LAURENT", "GIVENCHY", "CHANEL", "VERSACE",
    "LANCOME", "RALPH LAUREN", "HUGO BOSS", "CHOPARD", "MONTBLANC", "FERRAGAMO",
    "CLINIQUE", "ESTEE LAUDER", "MOSCHINO", "NARCISO RODRIGUEZ", "KENZO", "CACHAREL",
    "MICHAEL KORS", "TOMMY HILFIGER", "LACOSTE", "NAUTICA", "PERRY ELLIS", "GUESS",
    "COACH", "KATE SPADE", "JIMMY CHOO", "JUICY COUTURE", "HOLLISTER", "JOOP!",
    "DAVIDOFF", "BULGARI", "BVLGARI", "BHARARA", "RASASI", "ORIENTICA", "KHADLAJ", "ZIMAYA",
    "SWISS ARABIAN", "FRAGRANCE WORLD", "PARIS CORNER", "ARD AL ZAAFARAN", "ELIE SAAB"
  ];
  const allBrands = [...new Set([...brandList, ...extraBrands])].sort((a, b) => b.length - a.length);

  async function fetchCategoryPages(baseUrl, maxPages, tag) {
    const items = [];
    for (let pn = 0; pn < maxPages; pn += 5) {
      const batch = [];
      for (let p = pn; p < Math.min(pn + 5, maxPages); p++) {
        const url = `${baseUrl}&pn=${p}`;
        batch.push(
          fetch(url).then(r => r.text()).then(html => {
            const cardRegex = /<div class="thumbnail3">\s*<a href="producto\.php\?pr=(\d+)[^"]*"[^>]*>\s*<img[^>]*src="([^"]+)"[^>]*>\s*<\/a>[\s\S]*?<span class="bebas[^"]*">([\s\S]*?)<\/span>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>\s*<\/p>/gi;
            let m;
            while ((m = cardRegex.exec(html)) !== null) {
              const id = m[1];
              const imgRel = m[2].trim();
              const rawTitle = decodeEntities(m[3].replace(/<[^>]+>/g, " "));
              const priceBlock = decodeEntities(m[4].replace(/<[^>]+>/g, " "));
              // Look for all L. prices; if discounted, the current price is usually the first or last non-crossed one
              // Check raw m[4] for <del> or <strike> or multiple L. prices
              const cleanPriceHtml = m[4].replace(/<(del|s|strike)[^>]*>[\s\S]*?<\/\1>/gi, "");
              const priceMatches = [...cleanPriceHtml.matchAll(/L\.\s*([\d,]+\.\d{2})/gi)];
              const priceMatch = priceMatches.length > 0 ? priceMatches[priceMatches.length - 1] : priceBlock.match(/L\.\s*([\d,]+\.\d{2})/i);
              if (!priceMatch) continue;
              const refPrice = parseFloat(priceMatch[1].replace(/,/g, ""));
              if (!refPrice || isNaN(refPrice)) continue;
              if (/agotado/i.test(rawTitle) || /agotado/i.test(m[0])) continue;
              items.push({ id, imgRel, rawTitle, refPrice, tag });
            }
          }).catch(err => console.error(`Err ${url}:`, err.message))
        );
      }
      await Promise.all(batch);
    }
    return items;
  }

  console.log("Fetching Disabellas Perfumes (27 pages)...");
  const perfumesMain = await fetchCategoryPages("https://www.disabellas.hn/productos.php?d=1&t=PERFUMES", 27, "perfume");
  console.log("Fetching Disabellas Ofertas (8 pages)...");
  const ofertasItems = await fetchCategoryPages("https://www.disabellas.hn/productos.php?t=OFERTAS&ofertas=1", 8, "oferta");
  console.log("Fetching Disabellas Decants & Body Spray...");
  const decantsItems = await fetchCategoryPages("https://www.disabellas.hn/productos.php?d=3&t=DECANTS", 1, "decant");
  const bodyItems = await fetchCategoryPages("https://www.disabellas.hn/productos.php?d=4&t=BODY+SPRAY", 1, "bodyspray");

  const ofertaIds = new Set(ofertasItems.map(x => x.id));
  const byId = new Map();
  for (const item of [...perfumesMain, ...ofertasItems, ...decantsItems, ...bodyItems]) {
    if (!byId.has(item.id)) {
      byId.set(item.id, item);
    }
  }

  const parsedPerfumes = [];
  for (const item of byId.values()) {
    const upper = item.rawTitle.toUpperCase().trim();
    // Skip children's perfumes unless requested? User asked Caballero, Dama, Unisex, Sets, Miniatura, Ofertas, Destacados.
    // Let's keep (W), (M), (U), and classify others cleanly
    let gender = "Unisex";
    if (/\(W\)|WOMAN|WOMEN|DAMA|FEMME|POUR FEMME|GIRL/i.test(upper)) gender = "Dama";
    else if (/\(M\)|MEN|MAN|CABALLERO|HOMME|POUR HOMME|BOY/i.test(upper)) gender = "Caballero";
    else if (/\(U\)|UNISEX/i.test(upper)) gender = "Unisex";
    else if (/\(FN\)|\(MN\)|NIÑA|NIÑO|KIDS/i.test(upper)) continue; // Exclude kids to focus on adult luxury boutique

    // Clean prefix like "SET/" or "MINI/"
    const isSet = /^SET\s*\//i.test(upper) || /\b\d+\s*PZ\b|\bESTUCHE\b/i.test(upper);
    const isMini = /\bMINI\b|\bMINIATURA\b/i.test(upper) || /\b([578]|10|15)\s*ML\b/i.test(upper);
    const cleanForBrand = upper.replace(/^(SET|TESTER|MINI)\s*\/\s*/i, "").trim();

    let matchedBrand = "";
    for (const b of allBrands) {
      if (cleanForBrand.startsWith(b + " ") || cleanForBrand.startsWith(b + "/") || cleanForBrand.startsWith(b + "-")) {
        matchedBrand = b;
        break;
      }
    }
    if (!matchedBrand) {
      // Check if brand appears after "SET/ BRAND / ..." or first 1-2 words
      const firstToken = cleanForBrand.split(/\s+/)[0];
      matchedBrand = firstToken || "Exclusivo";
    }

    const brandUpper = matchedBrand.toUpperCase();
    const brandDisplay = titleCaseBrand(matchedBrand);

    // Extract ml
    const mlMatch = upper.match(/(\d+(?:\.\d+)?)\s*ML\b/i);
    const ml = mlMatch ? `${mlMatch[1]} ml` : (item.tag === "decant" ? "Decant" : "Presentación estándar");

    // Extract concentration
    let concentration = "Eau de Parfum";
    if (/EXTRAIT DE PARFUM|EXTRAIT/i.test(upper)) concentration = "Extrait de Parfum";
    else if (/\bPARFUM\b|LE PARFUM|ELIXIR/i.test(upper) && !/EAU DE PARFUM/i.test(upper)) concentration = "Parfum";
    else if (/EAU DE PARFUM|\bEDP\b/i.test(upper)) concentration = "Eau de Parfum";
    else if (/EAU DE TOILETTE|\bEDT\b/i.test(upper)) concentration = "Eau de Toilette";
    else if (/EAU DE COLOGNE|\bEDC\b|COLOGNE/i.test(upper)) concentration = "Eau de Cologne";
    else if (/BODY MIST|MIST/i.test(upper) || item.tag === "bodyspray") concentration = "Body Mist";
    else if (item.tag === "decant") concentration = "Decant";

    // Segment classification
    let segment = "Diseñador";
    if (ARAB_BRANDS.has(brandUpper) || /LATTAFA|ARMAF|AFNAN|AL HARAMAIN|RASASI|MAISON ALHAMBRA|BHARARA|ZIMAYA|KHADLAJ/i.test(upper)) {
      segment = "Árabe";
    } else if (NICHE_BRANDS.has(brandUpper) || /EXTRAIT|CREED|BYREDO|INITIO|MARLY|KILIAN|XERJOFF|ROJA|ALGHABRA|AMOUAGE|MANCERA|MONTALE|NISHANE|LE GEMME/i.test(upper)) {
      segment = "Nicho";
    }

    // Style classification
    const styles = [segment];
    if (CLASSIC_BRANDS.has(brandUpper)) styles.push("Clásico");
    else styles.push("Moderno");
    if (segment === "Nicho") styles.push("Exclusivo");
    if (isSet) styles.push("Set de regalo");
    if (isMini) styles.push("Miniatura");
    if (ofertaIds.has(item.id) || item.tag === "oferta") styles.push("Oferta");

    // Clean display name (preserve exact commercial name without translating, just clean trailing (W)/(M)/(U) and SET/ prefix formatting)
    let displayName = item.rawTitle
      .replace(/\s*\([WMU]\)\s*$/i, "")
      .replace(/^SET\s*\/\s*/i, "Set ")
      .replace(/\s+/g, " ")
      .trim();

    // Make nicer casing if ALL CAPS
    if (displayName === displayName.toUpperCase()) {
      displayName = displayName
        .toLowerCase()
        .replace(/(^|\s|\/|-)([a-záéíóúñ])/g, (m, p1, p2) => p1 + p2.toUpperCase())
        .replace(/\bEdp\b/g, "EDP")
        .replace(/\bEdt\b/g, "EDT")
        .replace(/\bEdc\b/g, "EDC")
        .replace(/\bMl\b/g, "ml")
        .replace(/\bPz\b/g, "pz")
        .replace(/\bCk\b/g, "CK")
        .replace(/\bYsl\b/g, "YSL")
        .replace(/\bCh\b/g, "CH");
    }

    const veltrePrice = Math.round((item.refPrice + 200) * 100) / 100;
    const olfactory = findOlfactory(upper);

    parsedPerfumes.push({
      id: `perf-${item.id}`,
      category: "perfume",
      name: displayName,
      brand: brandDisplay,
      gender,
      concentration,
      ml,
      segment,
      styles: [...new Set(styles)],
      isSet,
      isMini,
      isOffer: ofertaIds.has(item.id) || item.tag === "oferta",
      isNew: parseInt(item.id, 10) >= 6600,
      isBestSeller: Boolean(olfactory) || ["Chanel", "Christian Dior", "Carolina Herrera", "Versace", "Lattafa", "Armaf", "Creed", "Giorgio Armani", "Valentino", "Yves Saint Laurent"].includes(brandDisplay),
      price: veltrePrice,
      adminReferencePrice: item.refPrice,
      acquisitionCost: null,
      stock: 5,
      available: true,
      image: item.imgRel.startsWith("http") ? item.imgRel : `https://www.disabellas.hn/${item.imgRel.replace(/^\//, "")}`,
      images: [item.imgRel.startsWith("http") ? item.imgRel : `https://www.disabellas.hn/${item.imgRel.replace(/^\//, "")}`],
      olfactory: olfactory || undefined,
      description: `Fragancia original ${brandDisplay} en presentación de ${ml} (${concentration}), seleccionada para la colección ${gender === "Unisex" ? "unisex" : `de ${gender.toLowerCase()}`} de VELTRÉ.`
    });
  }

  console.log("Total perfumes scraped:", parsedPerfumes.length);
  return parsedPerfumes;
}

async function scrapeWatches() {
  const watches = [];
  const seenModels = new Set();

  // 1. Casio Store by DIACO (casiostorehn.com)
  console.log("Fetching Casio Store by DIACO (Honduras)...");
  for (let page = 1; page <= 4; page++) {
    const res = await fetch(`https://casiostorehn.com/products.json?limit=250&page=${page}`);
    if (!res.ok) break;
    const data = await res.json();
    if (!data.products || data.products.length === 0) break;
    for (const p of data.products) {
      const variant = p.variants?.[0];
      if (!variant || !variant.available) continue;
      const refPrice = parseFloat(variant.price);
      if (!refPrice || isNaN(refPrice)) continue;
      const img = p.images?.[0]?.src;
      if (!img) continue;

      const title = p.title.trim();
      const type = (p.product_type || "").toLowerCase();
      const tags = (Array.isArray(p.tags) ? p.tags.join(" ") : String(p.tags || "")).toLowerCase();
      const body = stripTags(p.body_html || "");
      const combined = `${title} ${type} ${tags} ${body}`.toLowerCase();

      const isGShock = combined.includes("g-shock") || combined.includes("gshock");
      const isBabyG = combined.includes("baby-g") || combined.includes("babyg");
      const isEdifice = combined.includes("edifice");
      const isVintage = combined.includes("vintage");

      // Determine gender conservatively (no guessing without cue)
      let gender = "General";
      if (isBabyG || /\bdama\b|\bmujer\b|\bsheen\b|\bltp-/.test(combined)) gender = "Dama";
      else if (/\bcaballero\b|\bhombre\b|\bedifice\b|\bmtp-/.test(combined)) gender = "Caballero";

      let watchType = "Analógico";
      if (/ana-digi|analogico digital|analógico-digital|anadigi/.test(combined)) watchType = "Ana-Digi";
      else if (/digital/.test(combined) || isVintage || /\bf-91|\ba158|\ba168|\ba700|\bdw-/.test(combined)) watchType = "Digital";
      else if (/cronografo|cronógrafo/.test(combined) || isEdifice) watchType = "Cronógrafo";

      let material = "Resina y acero";
      if (/acero inoxidable|stainless/.test(combined)) material = "Acero inoxidable";
      else if (/resina/.test(combined)) material = "Resina de alta resistencia";

      let color = "Negro";
      if (/dorad|gold/.test(combined)) color = "Dorado";
      else if (/platead|silver|acero/.test(combined)) color = "Plateado";
      else if (/blanco|white/.test(combined)) color = "Blanco";
      else if (/azul|blue/.test(combined)) color = "Azul";
      else if (/rosa|pink|rose/.test(combined)) color = "Rosa dorado";
      else if (/verde|green/.test(combined)) color = "Verde";

      let strap = material.includes("Acero") ? "Brazalete de acero inoxidable" : "Correa de resina";
      if (/cuero|piel/.test(combined)) strap = "Correa de cuero";
      else if (/malla/.test(combined)) strap = "Malla milanesa de acero";

      const styles = [];
      if (watchType === "Digital") styles.push("Digital");
      if (watchType === "Cronógrafo") styles.push("Cronógrafo");
      if (isGShock || isBabyG || /deportiv|resistente al agua|200m/.test(combined)) styles.push("Deportivo");
      if (isVintage) styles.push("Clásico");
      if (isEdifice) styles.push("Elegante");
      if (color === "Dorado") styles.push("Dorado");
      if (color === "Plateado") styles.push("Plateado");
      if (material === "Acero inoxidable") styles.push("Acero inoxidable");
      if (styles.length === 0) styles.push("Moderno");

      const modelCode = title.split(/\s+/).find(w => /[A-Z]+-\d+/i.test(w)) || title;
      const dedupeKey = `CASIO-${modelCode.toUpperCase()}`;
      if (seenModels.has(dedupeKey)) continue;
      seenModels.add(dedupeKey);

      watches.push({
        id: `watch-casio-${p.id}`,
        category: "watch",
        name: title,
        brand: "Casio",
        collection: isGShock ? "G-Shock" : isBabyG ? "Baby-G" : isEdifice ? "Edifice" : isVintage ? "Vintage" : "Casio Clásico",
        model: modelCode,
        gender,
        watchType,
        material,
        color,
        strap,
        styles: [...new Set(styles)],
        features: body ? body.slice(0, 240) : `${watchType} con respaldo oficial de marca en Honduras.`,
        price: Math.round(refPrice),
        adminReferencePrice: Math.round(refPrice),
        priceSource: "Casio Store by DIACO (Honduras)",
        acquisitionCost: null,
        stock: 4,
        available: true,
        isNew: page === 1 && watches.length < 18,
        isBestSeller: isGShock || isVintage || isEdifice,
        image: img,
        images: (p.images || []).slice(0, 4).map(i => i.src),
        description: `Reloj ${isGShock ? "Casio G-Shock" : "Casio"} modelo ${modelCode}, disponible con garantía comercial en Honduras.`
      });
    }
  }

  // 2. Centro Citizen Honduras (centrocitizen.com) — Citizen, Orient, Bulova, Fossil
  console.log("Fetching Centro Citizen Honduras (Citizen, Orient, Bulova, Fossil)...");
  for (let page = 1; page <= 5; page++) {
    const res = await fetch(`https://www.centrocitizen.com/wp-json/wc/store/v1/products?per_page=100&page=${page}`);
    if (!res.ok) break;
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) break;
    for (const p of items) {
      if (!p.is_in_stock) continue;
      const cats = (p.categories || []).map(c => decodeEntities(c.name));
      const catStr = cats.join(" ").toLowerCase();
      let brand = null;
      if (catStr.includes("citizen")) brand = "Citizen";
      else if (catStr.includes("orient")) brand = "Orient";
      else if (catStr.includes("bulova")) brand = "Bulova";
      else if (catStr.includes("fossil")) brand = "Fossil";
      if (!brand) continue; // Only verified requested brands

      const rawPrice = parseFloat(p.prices?.price || "0");
      const minor = p.prices?.currency_minor_unit ?? 2;
      const refPrice = rawPrice / Math.pow(10, minor);
      if (!refPrice || isNaN(refPrice)) continue;

      const img = p.images?.[0]?.src;
      if (!img) continue;

      const name = decodeEntities(p.name);
      const dedupeKey = `${brand.toUpperCase()}-${name.toUpperCase()}`;
      if (seenModels.has(dedupeKey)) continue;
      seenModels.add(dedupeKey);

      let gender = "General";
      if (/\bdama\b|\bdamas\b/.test(catStr)) gender = "Dama";
      else if (/\bcaballero\b/.test(catStr)) gender = "Caballero";

      let watchType = "Cuarzo";
      if (catStr.includes("eco-drive")) watchType = "Eco-Drive";
      else if (catStr.includes("automático") || catStr.includes("automatico")) watchType = "Automático";
      else if (catStr.includes("analogico digital")) watchType = "Ana-Digi";
      else if (catStr.includes("digital")) watchType = "Digital";
      else if (catStr.includes("analogico")) watchType = "Analógico";
      if (/chrono|crono/i.test(name)) watchType = "Cronógrafo";

      const descText = stripTags(p.short_description || p.description || "");
      const combined = `${name} ${catStr} ${descText}`.toLowerCase();

      let material = "Acero inoxidable";
      if (/titanio|titanium/.test(combined)) material = "Titanio";
      else if (/resina|caucho|silic/.test(combined)) material = "Acero y polímero";

      let color = "Plateado";
      if (/dorad|oro|gold/.test(combined)) color = "Dorado";
      else if (/bicolor|two.?tone/.test(combined)) color = "Bicolor";
      else if (/negro|black/.test(combined)) color = "Negro";
      else if (/azul|blue/.test(combined)) color = "Azul";
      else if (/rosa|rose/.test(combined)) color = "Rosa dorado";

      let strap = "Brazalete de acero inoxidable";
      if (/cuero|piel|leather/.test(combined)) strap = "Correa de cuero";
      else if (/caucho|silic|resina/.test(combined)) strap = "Correa de silicona";

      const styles = ["Clásico"];
      if (brand === "Citizen" || brand === "Orient" || brand === "Bulova") styles.push("Elegante");
      if (catStr.includes("promaster") || /sport|diver|buceo/i.test(combined)) styles.push("Deportivo");
      if (watchType === "Cronógrafo") styles.push("Cronógrafo");
      if (material === "Acero inoxidable") styles.push("Acero inoxidable");
      if (color === "Dorado") styles.push("Dorado");
      if (color === "Plateado") styles.push("Plateado");
      if (color === "Bicolor") styles.push("Bicolor");
      if (brand === "Fossil") styles.push("Moderno");
      if (gender === "Dama") styles.push("Minimalista");

      const modelMatch = name.replace(new RegExp(`^${brand}\\s*[–-]?\\s*`, "i"), "").trim();

      watches.push({
        id: `watch-${brand.toLowerCase()}-${p.id}`,
        category: "watch",
        name,
        brand,
        collection: catStr.includes("eco-drive") ? "Eco-Drive" : catStr.includes("promaster") ? "Promaster" : brand,
        model: modelMatch || name,
        gender,
        watchType,
        material,
        color,
        strap,
        styles: [...new Set(styles)],
        features: descText ? descText.slice(0, 240) : `Movimiento ${watchType} con caja de ${material.toLowerCase()}.`,
        price: Math.round(refPrice),
        adminReferencePrice: Math.round(refPrice),
        priceSource: "Centro Citizen Honduras (Multiplaza)",
        acquisitionCost: null,
        stock: 3,
        available: true,
        isNew: page === 1 && watches.filter(w => w.brand === brand).length < 6,
        isBestSeller: ["Citizen", "Orient", "Bulova"].includes(brand) && watches.filter(w => w.brand === brand).length < 8,
        image: img,
        images: (p.images || []).slice(0, 4).map(i => i.src),
        description: `Reloj ${brand} modelo ${modelMatch || name} (${watchType}), disponible en Honduras con precio de mercado verificado.`
      });
    }
  }

  // Keep a well-balanced, curated but rich catalog of watches (say up to 160 across Casio, G-Shock, Citizen, Orient, Fossil, Bulova)
  const byBrand = {};
  for (const w of watches) {
    const key = w.collection === "G-Shock" ? "G-Shock" : w.brand;
    byBrand[key] = byBrand[key] || [];
    byBrand[key].push(w);
  }
  console.log("Watch counts by brand:", Object.fromEntries(Object.entries(byBrand).map(([k, v]) => [k, v.length])));

  const curatedWatches = [];
  for (const [k, list] of Object.entries(byBrand)) {
    // Take up to 35 per brand/collection ensuring mix of Caballero, Dama, General
    const dama = list.filter(x => x.gender === "Dama").slice(0, 14);
    const cab = list.filter(x => x.gender === "Caballero").slice(0, 15);
    const gen = list.filter(x => x.gender === "General").slice(0, 10);
    const picked = new Map();
    for (const item of [...cab, ...dama, ...gen, ...list].slice(0, 40)) {
      picked.set(item.id, item);
    }
    curatedWatches.push(...picked.values());
  }
  console.log("Curated watches total:", curatedWatches.length);
  return curatedWatches;
}

async function main() {
  const [perfumes, watches] = await Promise.all([scrapeDisabellas(), scrapeWatches()]);
  const catalog = {
    updatedAt: new Date().toISOString(),
    perfumes,
    watches
  };
  fs.writeFileSync("data/catalog.json", JSON.stringify(catalog, null, 2));
  console.log(`Saved data/catalog.json (${perfumes.length} perfumes, ${watches.length} watches)`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
