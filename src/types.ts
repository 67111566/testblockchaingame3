export interface WeaponNFT {
  tokenId?: number;
  itemName: string;
  description: string;
  image: string;
  isUsed: boolean;
  owner: string;
  // Dynamic stats derived from name/rarity for the game logic
  stats: {
    atk: number;
    def: number;
  };
}

export interface Monster {
  name: string;
  image: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
}

export interface PlayerStats {
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  soulEssence: number; // The "money" currency
  inventory: WeaponNFT[];
  monsterCollection: string[]; // List of monster names defeated/collected
}
