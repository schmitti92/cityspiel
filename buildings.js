// Automatisch generiert – Stadt- & Freizeitpark-Gebäude

const CITY_BUILDINGS = [
  {
    "id": "wohnung_1",
    "name": "Kleine Wohnung",
    "category": "wohnung",
    "cost": 10,
    "effectType": "population",
    "effectValue": 5
  },
  {
    "id": "geschaeft_1",
    "name": "Kiosk am Eck",
    "category": "geschaeft",
    "cost": 10,
    "effectType": "income",
    "effectValue": 5
  },
  {
    "id": "unterhaltung_1",
    "name": "Spielplatz am Park",
    "category": "unterhaltung",
    "cost": 10,
    "effectType": "luck",
    "effectValue": 5
  },
  {
    "id": "wohnung_2",
    "name": "Reihenhaus",
    "category": "wohnung",
    "cost": 20,
    "effectType": "population",
    "effectValue": 10
  },
  {
    "id": "geschaeft_2",
    "name": "Bäckerei Duftgold",
    "category": "geschaeft",
    "cost": 20,
    "effectType": "income",
    "effectValue": 10
  },
  {
    "id": "unterhaltung_2",
    "name": "Kleines Kino",
    "category": "unterhaltung",
    "cost": 20,
    "effectType": "luck",
    "effectValue": 10
  },
  {
    "id": "wohnung_3",
    "name": "Familienhaus",
    "category": "wohnung",
    "cost": 30,
    "effectType": "population",
    "effectValue": 15
  },
  {
    "id": "geschaeft_3",
    "name": "Gemüseladen Frisch & Fit",
    "category": "geschaeft",
    "cost": 30,
    "effectType": "income",
    "effectValue": 15
  },
  {
    "id": "unterhaltung_3",
    "name": "Bürgerpark",
    "category": "unterhaltung",
    "cost": 30,
    "effectType": "luck",
    "effectValue": 15
  },
  {
    "id": "wohnung_4",
    "name": "Stadtvilla",
    "category": "wohnung",
    "cost": 40,
    "effectType": "population",
    "effectValue": 20
  },
  {
    "id": "geschaeft_4",
    "name": "Café Sonnenseite",
    "category": "geschaeft",
    "cost": 40,
    "effectType": "income",
    "effectValue": 20
  },
  {
    "id": "unterhaltung_4",
    "name": "Bowlingbahn",
    "category": "unterhaltung",
    "cost": 40,
    "effectType": "luck",
    "effectValue": 20
  },
  {
    "id": "wohnung_5",
    "name": "Wohnblock",
    "category": "wohnung",
    "cost": 60,
    "effectType": "population",
    "effectValue": 30
  },
  {
    "id": "geschaeft_5",
    "name": "Minimarkt",
    "category": "geschaeft",
    "cost": 60,
    "effectType": "income",
    "effectValue": 30
  },
  {
    "id": "unterhaltung_5",
    "name": "Arcade-Halle",
    "category": "unterhaltung",
    "cost": 60,
    "effectType": "luck",
    "effectValue": 30
  },
  {
    "id": "wohnung_6",
    "name": "Apartmenthaus",
    "category": "wohnung",
    "cost": 80,
    "effectType": "population",
    "effectValue": 40
  },
  {
    "id": "geschaeft_6",
    "name": "Modeboutique",
    "category": "geschaeft",
    "cost": 80,
    "effectType": "income",
    "effectValue": 40
  },
  {
    "id": "unterhaltung_6",
    "name": "Minigolfanlage",
    "category": "unterhaltung",
    "cost": 80,
    "effectType": "luck",
    "effectValue": 40
  },
  {
    "id": "wohnung_7",
    "name": "Loft-Türme",
    "category": "wohnung",
    "cost": 100,
    "effectType": "population",
    "effectValue": 50
  },
  {
    "id": "geschaeft_7",
    "name": "Elektronik-Shop",
    "category": "geschaeft",
    "cost": 100,
    "effectType": "income",
    "effectValue": 50
  },
  {
    "id": "unterhaltung_7",
    "name": "Stadtstrand",
    "category": "unterhaltung",
    "cost": 100,
    "effectType": "luck",
    "effectValue": 50
  },
  {
    "id": "wohnung_8",
    "name": "Gartenresidenz",
    "category": "wohnung",
    "cost": 130,
    "effectType": "population",
    "effectValue": 65
  },
  {
    "id": "geschaeft_8",
    "name": "Fitnessstudio",
    "category": "geschaeft",
    "cost": 130,
    "effectType": "income",
    "effectValue": 65
  },
  {
    "id": "unterhaltung_8",
    "name": "Kletterhalle",
    "category": "unterhaltung",
    "cost": 130,
    "effectType": "luck",
    "effectValue": 65
  },
  {
    "id": "wohnung_9",
    "name": "Panorama-Wohnen",
    "category": "wohnung",
    "cost": 170,
    "effectType": "population",
    "effectValue": 85
  },
  {
    "id": "geschaeft_9",
    "name": "Restaurant Stadtblick",
    "category": "geschaeft",
    "cost": 170,
    "effectType": "income",
    "effectValue": 85
  },
  {
    "id": "unterhaltung_9",
    "name": "Wellness-Spa",
    "category": "unterhaltung",
    "cost": 170,
    "effectType": "luck",
    "effectValue": 85
  },
  {
    "id": "wohnung_10",
    "name": "Skyline-Lofts",
    "category": "wohnung",
    "cost": 220,
    "effectType": "population",
    "effectValue": 110
  },
  {
    "id": "geschaeft_10",
    "name": "Kaufhaus Mitte",
    "category": "geschaeft",
    "cost": 220,
    "effectType": "income",
    "effectValue": 110
  },
  {
    "id": "unterhaltung_10",
    "name": "Konzertbühne",
    "category": "unterhaltung",
    "cost": 220,
    "effectType": "luck",
    "effectValue": 110
  },
  {
    "id": "wohnung_11",
    "name": "Sonnenhof",
    "category": "wohnung",
    "cost": 280,
    "effectType": "population",
    "effectValue": 140
  },
  {
    "id": "geschaeft_11",
    "name": "Kino Sternenhimmel",
    "category": "geschaeft",
    "cost": 280,
    "effectType": "income",
    "effectValue": 140
  },
  {
    "id": "unterhaltung_11",
    "name": "Escape-Room",
    "category": "unterhaltung",
    "cost": 280,
    "effectType": "luck",
    "effectValue": 140
  },
  {
    "id": "wohnung_12",
    "name": "Park-Residenz",
    "category": "wohnung",
    "cost": 340,
    "effectType": "population",
    "effectValue": 170
  },
  {
    "id": "geschaeft_12",
    "name": "Einkaufspassage",
    "category": "geschaeft",
    "cost": 340,
    "effectType": "income",
    "effectValue": 170
  },
  {
    "id": "unterhaltung_12",
    "name": "Stadion",
    "category": "unterhaltung",
    "cost": 340,
    "effectType": "luck",
    "effectValue": 170
  },
  {
    "id": "wohnung_13",
    "name": "City Living",
    "category": "wohnung",
    "cost": 410,
    "effectType": "population",
    "effectValue": 205
  },
  {
    "id": "geschaeft_13",
    "name": "Technik-Megastore",
    "category": "geschaeft",
    "cost": 410,
    "effectType": "income",
    "effectValue": 205
  },
  {
    "id": "unterhaltung_13",
    "name": "Tierpark",
    "category": "unterhaltung",
    "cost": 410,
    "effectType": "luck",
    "effectValue": 205
  },
  {
    "id": "wohnung_14",
    "name": "Premium-Lofts",
    "category": "wohnung",
    "cost": 480,
    "effectType": "population",
    "effectValue": 240
  },
  {
    "id": "geschaeft_14",
    "name": "Luxus-Boulevard",
    "category": "geschaeft",
    "cost": 480,
    "effectType": "income",
    "effectValue": 240
  },
  {
    "id": "unterhaltung_14",
    "name": "Aquapark",
    "category": "unterhaltung",
    "cost": 480,
    "effectType": "luck",
    "effectValue": 240
  },
  {
    "id": "wohnung_15",
    "name": "Königspark",
    "category": "wohnung",
    "cost": 550,
    "effectType": "population",
    "effectValue": 275
  },
  {
    "id": "geschaeft_15",
    "name": "Mega-Einkaufszentrum",
    "category": "geschaeft",
    "cost": 550,
    "effectType": "income",
    "effectValue": 275
  },
  {
    "id": "unterhaltung_15",
    "name": "Großer Jahrmarkt",
    "category": "unterhaltung",
    "cost": 550,
    "effectType": "luck",
    "effectValue": 275
  },
  {
    "id": "special_upgrade_discount",
    "name": "Werkstatt der Meister",
    "category": "unterhaltung",
    "cost": 0,
    "effectType": "none",
    "effectValue": 0
  }
];

const PARK_BUILDINGS = [
  // Fahrgeschäfte (15)
  { id: "ride_1",  kind: "ride",  name: "Kettenkarussell Sternenflug", cost: 0,  entryBoost: 1 },
  { id: "ride_2",  kind: "ride",  name: "Wikinger-Schiff",              cost: 5,  entryBoost: 2 },
  { id: "ride_3",  kind: "ride",  name: "Dschungel-Safari-Rundfahrt",   cost: 10, entryBoost: 3 },
  { id: "ride_4",  kind: "ride",  name: "Piraten-Karussell",            cost: 15, entryBoost: 4 },
  { id: "ride_5",  kind: "ride",  name: "Dino-Karussell",               cost: 20, entryBoost: 5 },
  { id: "ride_6",  kind: "ride",  name: "Magischer Teppich",            cost: 25, entryBoost: 6 },
  { id: "ride_7",  kind: "ride",  name: "Raketen-Jets",                 cost: 30, entryBoost: 7 },
  { id: "ride_8",  kind: "ride",  name: "Geisterbahn Light",            cost: 35, entryBoost: 8 },
  { id: "ride_9",  kind: "ride",  name: "Ballonkarussell",              cost: 40, entryBoost: 9 },
  { id: "ride_10", kind: "ride",  name: "Autoscooter Arena",            cost: 45, entryBoost: 10 },
  { id: "ride_11", kind: "ride",  name: "Kinder-Riesenrad",             cost: 50, entryBoost: 11 },
  { id: "ride_12", kind: "ride",  name: "Abenteuer-Flöße",              cost: 55, entryBoost: 12 },
  { id: "ride_13", kind: "ride",  name: "Schwanenboote",                cost: 60, entryBoost: 13 },
  { id: "ride_14", kind: "ride",  name: "Western-Kutschfahrt",          cost: 65, entryBoost: 14 },
  { id: "ride_15", kind: "ride",  name: "Feenbahn im Park",             cost: 70, entryBoost: 15 },

  // Achterbahnen (10)
  { id: "coaster_1",  kind: "coaster", name: "Feuerdrachen-Achterbahn", cost: 20,  entryBoost: 5 },
  { id: "coaster_2",  kind: "coaster", name: "Blitz des Donners",       cost: 30,  entryBoost: 6 },
  { id: "coaster_3",  kind: "coaster", name: "Nebel-Schlange",          cost: 40,  entryBoost: 7 },
  { id: "coaster_4",  kind: "coaster", name: "Galaxie-Racer",           cost: 50,  entryBoost: 8 },
  { id: "coaster_5",  kind: "coaster", name: "Sturmturm-Coaster",       cost: 60,  entryBoost: 9 },
  { id: "coaster_6",  kind: "coaster", name: "Kristall-Mine-Bahn",      cost: 70,  entryBoost: 10 },
  { id: "coaster_7",  kind: "coaster", name: "Drachenflug XXL",         cost: 80,  entryBoost: 11 },
  { id: "coaster_8",  kind: "coaster", name: "Nachtexpress",            cost: 90,  entryBoost: 12 },
  { id: "coaster_9",  kind: "coaster", name: "Wassersturz-Coaster",     cost: 100, entryBoost: 13 },
  { id: "coaster_10", kind: "coaster", name: "Hyperloop-Schiene",       cost: 100, entryBoost: 14 },

  // Shows (3)
  { id: "show_1", kind: "show", name: "Lichter- & Musikshow", cost: 10, entryBoost: 3 },
  { id: "show_2", kind: "show", name: "Akrobatik-Arena",      cost: 20, entryBoost: 4 },
  { id: "show_3", kind: "show", name: "Magier der Nacht",     cost: 30, entryBoost: 5 },

  // Essen & Trinken (10)
  { id: "food_1",  kind: "food", name: "Burger-Bucht",         cost: 5,  entryBoost: 2 },
  { id: "food_2",  kind: "food", name: "Pizza-Plaza",          cost: 10, entryBoost: 3 },
  { id: "food_3",  kind: "food", name: "Eiscreme-Insel",       cost: 15, entryBoost: 4 },
  { id: "food_4",  kind: "food", name: "Crêpe-Corner",         cost: 20, entryBoost: 5 },
  { id: "food_5",  kind: "food", name: "Pommes-Palast",        cost: 25, entryBoost: 6 },
  { id: "food_6",  kind: "food", name: "Süßwaren-Allee",       cost: 30, entryBoost: 7 },
  { id: "food_7",  kind: "food", name: "Saft & Smoothies Bar", cost: 35, entryBoost: 8 },
  { id: "food_8",  kind: "food", name: "Taco-Terrasse",        cost: 40, entryBoost: 9 },
  { id: "food_9",  kind: "food", name: "Kaffee-Hafen",         cost: 45, entryBoost: 10 },
  { id: "food_10", kind: "food", name: "Hotdog-Hafen",         cost: 50, entryBoost: 11 },

  // Fun / Arcade (5)
  { id: "fun_1", kind: "fun", name: "Arcade-Galaxie",       cost: 15, entryBoost: 4 },
  { id: "fun_2", kind: "fun", name: "Laser-Tag-Dome",      cost: 30, entryBoost: 5 },
  { id: "fun_3", kind: "fun", name: "Minigolf-Welt",       cost: 45, entryBoost: 6 },
  { id: "fun_4", kind: "fun", name: "VR-Abenteuerhalle",   cost: 60, entryBoost: 7 },
  { id: "fun_5", kind: "fun", name: "Schatzsucher-Zone",   cost: 75, entryBoost: 8 },
];
