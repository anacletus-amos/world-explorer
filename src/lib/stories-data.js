import { PHOTO, photoUrl } from "./images.js";

/**
 * Editorial learning stories authored for World Explorer.
 * These are intentionally general, evergreen explainers (geography and
 * heritage concepts) rather than claims about specific places, and they
 * make no statistical assertions that would need a source.
 * Body paragraphs are separated by a blank line.
 */
export const STORIES = [
  {
    slug: "how-to-read-a-landscape",
    title: "How to Read a Landscape",
    excerpt: "Mountains, rivers and coasts record their own history. Learn to read terrain the way geographers do — in layers.",
    category: "geography",
    heroImage: photoUrl(PHOTO.mountainValley, 1200),
    body: `Every landscape is a document. A river valley tells you how water has worked over thousands of years; a coastline records the slow negotiation between land and sea; a mountain range is the visible edge of forces deep below the surface.\n\nStart with relief — the shape of the land. High, rugged terrain usually means rock that has been pushed upward and is resisting erosion. Gentle rolling country suggests softer rock, longer erosion, or both. Valleys narrow upstream and widen downstream, a pattern you can verify on any map.\n\nNext, look for water. Rivers gather, bend and deposit sediment in predictable ways, building floodplains and deltas. Where a river meets the sea, the delta's shape depends on tides, currents and the amount of sediment carried from upstream.\n\nFinally, look for people. Roads follow valleys and passes because gradients matter; settlements cluster where water, shelter and farmland coincide. Reading a landscape means holding all three layers — geology, water and human choice — in view at once during your next journey.`,
  },
  {
    slug: "why-continents-move",
    title: "Why Continents Move: Plate Tectonics in Plain Language",
    excerpt: "The ground beneath every country profile on this site is in motion. A short tour of the forces that rearrange the map.",
    category: "geography",
    heroImage: photoUrl(PHOTO.alpinePeak, 1200),
    body: `The Earth's outer shell is broken into large slabs called tectonic plates. These plates carry the continents and ocean floors, and they move — slowly, measured in centimetres per year, but relentlessly over geological time.\n\nWhere plates pull apart, new oceanic crust forms and rift valleys open. Where they collide, one plate may dive beneath another, building volcanic arcs and mountain belts such as the Himalayas and the Andes. Where they slide past each other, stress accumulates along faults until it is released as earthquakes.\n\nThis is why the world map in any atlas is a snapshot, not a permanent arrangement. Oceans open and close over tens of millions of years, mountain ranges rise and are worn down, and coastlines migrate as sea level changes.\n\nFor travellers and students, plate tectonics explains patterns that otherwise seem arbitrary: why volcanoes line up in chains, why earthquakes cluster in particular belts, and why similar fossil species appear on continents now separated by oceans.`,
  },
  {
    slug: "what-world-heritage-means",
    title: "What 'World Heritage' Actually Means",
    excerpt: "UNESCO's World Heritage List is often treated as a travel ranking. Its real purpose is conservation — here is how it works.",
    category: "heritage",
    heroImage: photoUrl(PHOTO.colosseum, 1200),
    body: `The World Heritage List, maintained by UNESCO under the 1972 World Heritage Convention, recognises places of 'outstanding universal value' — cultural or natural sites considered significant for humanity as a whole, not only for the country where they stand.\n\nInscription is a commitment, not just an honour. A listed site is expected to be protected, managed and monitored, and it is periodically reviewed. Properties can be removed from the List if the values that justified inscription are lost.\n\nFor visitors, the label is a prompt to look more carefully rather than a guarantee of a perfect experience. Heritage sites are often living places — cities, landscapes and monuments still used by communities — so conservation and everyday life have to be balanced together.\n\nWhen you explore World Explorer's history and heritage coverage, treat World Heritage status as a starting point for learning about why a place matters, how it is protected, and what responsible visiting looks like.`,
  },
  {
    slug: "reading-a-flag",
    title: "Reading a Flag: Colours, Symbols and Stories",
    excerpt: "Flags are compressed statements of identity. Here is how to decode the choices behind the cloth.",
    category: "culture",
    heroImage: photoUrl(PHOTO.europeanStreet, 1200),
    body: `A national flag is one of the smallest pieces of publishing a country produces: a few colours and shapes expected to be recognisable at distance, in wind, and from memory.\n\nStart with geometry. Horizontal and vertical stripes are logical arrangements that reproduce well in cloth and print. Crosses, cantons and circles each carry different heraldic traditions. A single central emblem invites close inspection; distant stripes are identified by colour and proportion.\n\nColours are often given official meanings by governments — courage, land, sea, peace — but those meanings are conventions declared at adoption, not properties of the colours themselves. The same red can signify sacrifice in one flag and celebration in another.\n\nStudying flags teaches a useful habit for this whole platform: distinguish what a symbol officially states from what it has come to mean in practice, and check both before repeating a claim. Our country pages pair each flag with sourced data so you can compare the symbol with the place.`,
  },
  {
    slug: "islands-and-archipelagos",
    title: "Islands and Archipelagos: Geography of the In-Between",
    excerpt: "Island nations face the sea in every direction. Their geography explains their trade routes, languages and resilience.",
    category: "geography",
    heroImage: photoUrl(PHOTO.coastline, 1200),
    body: `An island is land smaller than a continent and surrounded by water, but that simple definition hides an enormous variety. Volcanic islands rise from the ocean floor; coral atolls barely clear the surface; continental islands are fragments of mainland that separated as seas rose.\n\nArchipelagos — chains and clusters of islands — create natural networks. Short sea crossings link communities while still giving each island its own microclimate, dialect and ecology. Many island cultures were seafaring long before imported ships arrived, navigating by stars, currents and bird flight.\n\nIsland geography also concentrates vulnerability: freshwater lenses, storm exposure and a single harbour can shape an entire economy. Understanding that geography helps explain why island nations often lead international discussion on climate adaptation and ocean governance.\n\nBrowse the island countries in our directory and notice how often the same practical questions recur: How does fresh water arrive? Where are the harbours? What grows well, and what must be imported?`,
  },
  {
    slug: "everyday-food-geography",
    title: "Why Cuisines Differ: A Geography of Everyday Food",
    excerpt: "Ingredients follow climate, soil and trade routes. Mapping a cuisine starts with mapping where its food can grow.",
    category: "food",
    heroImage: photoUrl(PHOTO.marketStall, 1200),
    body: `A cuisine is geography made edible. Staple grains follow rainfall and temperature: rice where water is abundant, wheat across temperate belts, maize and potatoes where the Americas' climates supported them. Preservation methods — drying, fermenting, salting, smoking — respond to local abundance and scarcity.\n\nTrade then rewrites the script. Spices, chillies, tomatoes and potatoes travelled between continents and were adopted so thoroughly that they now seem native to cuisines far from their origin. Port cities and market towns are where ingredients from many climates meet.\n\nReligion, migration and colonisation add further layers, shaping which foods are eaten when, by whom, and with what rituals. Two neighbouring regions can therefore have related staples and unmistakably different tables.\n\nWorld Explorer's food coverage starts from this principle: find the farmland, the coastline and the trade route first, and the menu begins to explain itself.`,
  },
];
