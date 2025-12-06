// Forschungs-Upgrades (Tickets aus ADHS-App)

const RESEARCH_UPGRADES = {
  "incomeBoost": {
    "id": "incomeBoost",
    "name": "Mehr Gewinn",
    "description": "Erhöht alle Stadteinnahmen dauerhaft.",
    "type": "multiplier",
    "perTicket": 0.01,
    "maxLevel": 50
  },
  "buildingDiscount": {
    "id": "buildingDiscount",
    "name": "Günstiger Bauen",
    "description": "Reduziert die Baukosten von Gebäuden.",
    "type": "discount_build",
    "perTicket": 0.01,
    "maxLevel": 30
  },
  "upgradeDiscount": {
    "id": "upgradeDiscount",
    "name": "Upgrade-Rabatt",
    "description": "Reduziert die Kosten von Gebäude-Upgrades.",
    "type": "discount_upgrade",
    "perTicket": 0.01,
    "maxLevel": 30
  },
  "luckBoost": {
    "id": "luckBoost",
    "name": "Glücks-Segen",
    "description": "Erhöht die Effektivität von Glücksgebäuden.",
    "type": "luck_bonus",
    "perTicket": 0.01,
    "maxLevel": 40
  },
  "offlineCap": {
    "id": "offlineCap",
    "name": "Längere Offline-Zeit",
    "description": "Erhöht das Offline-Limit über 24 Stunden hinaus (für später).",
    "type": "offline_cap",
    "perTicket": 0.5,
    "maxLevel": 10
  }
};
