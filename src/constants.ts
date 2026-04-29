export const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

export const ITEM_WEAPON_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function owner() view returns (address)",
  "function nextTokenId() view returns (uint256)",
  "function mintWeapon(address to, string itemName, string description, string image) public",
  "function getMyWeapons() public view returns (tuple(string itemName, string description, string image, bool isUsed, address owner)[] memory)",
  "function markAsUsed(uint256 tokenId) public",
  "function useWeapon(uint256 tokenId) public",
  "function getWeapon(uint256 tokenId) public view returns (tuple(string itemName, string description, string image, bool isUsed, address owner) memory)",
  "function weapons(uint256) view returns (string itemName, string description, string image, bool isUsed, address owner)",
  "function ownerWeapons(address, uint256) view returns (uint256)"
];

export const ASSETS = {
  background: "https://res.cloudinary.com/dkyzhwy4w/image/upload/v1760088968/background_me6s3b.jpg",
  monsters: [
    {
      name: "Soul Wraith",
      image: "https://res.cloudinary.com/dkyzhwy4w/image/upload/v1760089759/soul_wraith_alt_jibnvu.png",
      hp: 100,
      atk: 15,
      def: 5,
    },
    {
      name: "Tormented Ghoul",
      image: "https://res.cloudinary.com/dkyzhwy4w/image/upload/v1760089760/tormented_ghoul_alt_bv0wkn.png",
      hp: 120,
      atk: 12,
      def: 8,
    },
    {
      name: "Undead Knight",
      image: "https://res.cloudinary.com/dkyzhwy4w/image/upload/v1760089760/undead_knight_alt_zfkml3.png",
      hp: 150,
      atk: 20,
      def: 15,
    },
    {
      name: "Gave Titan",
      image: "https://res.cloudinary.com/dkyzhwy4w/image/upload/v1760089753/grave_titan_alt_fapkid.png",
      hp: 300,
      atk: 35,
      def: 25,
    },
    {
      name: "Zombie Mage",
      image: "https://res.cloudinary.com/dkyzhwy4w/image/upload/v1760089767/zombie_mage_alt_qcejvr.png",
      hp: 80,
      atk: 40,
      def: 2,
    }
  ],
  cards: [
    "https://res.cloudinary.com/dp9xmkdvd/image/upload/v1774592653/card1_hrglra.png",
    "https://res.cloudinary.com/dp9xmkdvd/image/upload/v1774592653/card2_qckrxt.png",
    "https://res.cloudinary.com/dp9xmkdvd/image/upload/v1774592653/card3_id1bya.png",
    "https://res.cloudinary.com/dp9xmkdvd/image/upload/v1774592653/card4_ayja0l.png",
    "https://res.cloudinary.com/dp9xmkdvd/image/upload/v1774592653/card5_lhq4w8.png",
    "https://res.cloudinary.com/dp9xmkdvd/image/upload/v1774592653/card6_nvy664.png"
  ]
};

export const WEAPON_DATA = [
  { name: "Iron Sword", atk: 10, def: 2, desc: "A basic iron sword.", rarity: "Common" },
  { name: "Steel Shield", atk: 2, def: 15, desc: "A sturdy steel shield.", rarity: "Common" },
  { name: "Soul Reaver", atk: 25, def: 0, desc: "A cursed blade that hungers for souls.", rarity: "Rare" },
  { name: "Titan Slab", atk: 5, def: 40, desc: "A massive slab of stone used as a shield.", rarity: "Epic" },
  { name: "Mage Staff", atk: 30, def: -10, desc: "Powerful but makes you vulnerable.", rarity: "Rare" },
  { name: "Dragon Blade", atk: 50, def: 10, desc: "The ultimate weapon.", rarity: "Legendary" }
];
