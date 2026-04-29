/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sword, Shield, Coins, ShoppingBag, Swords, User, RefreshCcw, Trophy, Skull } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useWeb3 } from './hooks/useWeb3';
import { ASSETS, WEAPON_DATA } from './constants';
import { WeaponNFT, Monster, PlayerStats } from './types';

// Mock stats helper
const getStatsForWeapon = (name: string) => {
  const data = WEAPON_DATA.find(w => w.name === name);
  return data ? { atk: data.atk, def: data.def } : { atk: 5, def: 2 };
};

export default function App() {
  const { account, contract, connectWallet, isReady } = useWeb3();
  const [view, setView] = useState<'town' | 'inventory' | 'battle' | 'merchant' | 'monster-book'>('town');
  const [player, setPlayer] = useState<PlayerStats>({
    hp: 100,
    maxHp: 100,
    atk: 10,
    def: 5,
    soulEssence: 0,
    inventory: [],
    monsterCollection: []
  });
  const [currentMonster, setCurrentMonster] = useState<Monster | null>(null);
  const [battleLogs, setBattleLogs] = useState<string[]>([]);
  const [isMinting, setIsMinting] = useState(false);
  const [activeWeapon, setActiveWeapon] = useState<WeaponNFT | null>(null);

  // Sync weapons from contract or use local state if not connected
  const syncWeapons = useCallback(async () => {
    if (contract && account) {
      try {
        const rawWeapons = await contract.getMyWeapons();
        const formatted: WeaponNFT[] = rawWeapons.map((w: any, index: number) => ({
          tokenId: index,
          itemName: w.itemName,
          description: w.description,
          image: w.image,
          isUsed: w.isUsed,
          owner: w.owner,
          stats: getStatsForWeapon(w.itemName)
        }));
        setPlayer(prev => ({ ...prev, inventory: formatted }));
        if (formatted.length > 0 && !activeWeapon) {
            setActiveWeapon(formatted[0]);
        }
      } catch (e) {
        console.error("Sync error:", e);
      }
    }
  }, [contract, account, activeWeapon]);

  useEffect(() => {
    if (isReady) syncWeapons();
  }, [isReady, syncWeapons]);

  // Game Actions
  const mintRandomWeapon = async () => {
    if (!contract || !account) {
      // Mock minting for demo if no wallet
      const randomWeaponData = WEAPON_DATA[Math.floor(Math.random() * WEAPON_DATA.length)];
      const randomCard = ASSETS.cards[Math.floor(Math.random() * ASSETS.cards.length)];
      const newWeapon: WeaponNFT = {
        itemName: randomWeaponData.name,
        description: randomWeaponData.desc,
        image: randomCard,
        isUsed: false,
        owner: "LocalUser",
        stats: { atk: randomWeaponData.atk, def: randomWeaponData.def }
      };
      setPlayer(prev => ({ 
        ...prev, 
        inventory: [...prev.inventory, newWeapon],
        soulEssence: Math.max(0, prev.soulEssence - 10) 
      }));
      return;
    }

    setIsMinting(true);
    try {
      const randomWeaponData = WEAPON_DATA[Math.floor(Math.random() * WEAPON_DATA.length)];
      const randomCard = ASSETS.cards[Math.floor(Math.random() * ASSETS.cards.length)];
      
      const tx = await contract.mintWeapon(
        account,
        randomWeaponData.name,
        randomWeaponData.desc,
        randomCard
      );
      await tx.wait();
      syncWeapons();
      confetti();
    } catch (e) {
      alert("Minting failed. Localhost node running?");
    } finally {
      setIsMinting(false);
    }
  };

  const sellWeapon = (index: number) => {
    setPlayer(prev => {
      const inv = [...prev.inventory];
      const sold = inv.splice(index, 1)[0];
      const bonus = sold.stats.atk + sold.stats.def;
      return {
        ...prev,
        inventory: inv,
        soulEssence: prev.soulEssence + bonus,
        atk: prev.atk + 1 // Selling gives permanent stat boost
      };
    });
    if (activeWeapon === player.inventory[index]) setActiveWeapon(null);
  };

  const exchangeWeapons = () => {
    if (player.inventory.length < 5) return;
    const inv = [...player.inventory];
    inv.splice(0, 5); // Take first 5
    const legendary = WEAPON_DATA[5]; // Dragon Blade
    const newWeapon: WeaponNFT = {
        itemName: legendary.name,
        description: legendary.desc,
        image: ASSETS.cards[5],
        isUsed: false,
        owner: account || "LocalUser",
        stats: { atk: legendary.atk, def: legendary.def }
    };
    setPlayer(prev => ({ ...prev, inventory: [newWeapon, ...inv] }));
    confetti();
  };

  const startBattle = () => {
    const monsterTemplate = ASSETS.monsters[Math.floor(Math.random() * ASSETS.monsters.length)];
    setCurrentMonster({ ...monsterTemplate, maxHp: monsterTemplate.hp });
    setBattleLogs(["A wild " + monsterTemplate.name + " appeared!"]);
    setView('battle');
  };

  // Auto Battle Logic
  useEffect(() => {
    if (view === 'battle' && currentMonster && player.hp > 0 && currentMonster.hp > 0) {
      const timer = setTimeout(() => {
        setBattleLogs(prev => {
          const weaponBonusAtk = activeWeapon?.stats?.atk || 0;
          const weaponBonusDef = activeWeapon?.stats?.def || 0;
          
          const playerDmg = Math.max(1, (player.atk + weaponBonusAtk) - currentMonster.def);
          const monsterDmg = Math.max(1, currentMonster.atk - (player.def + weaponBonusDef));
          
          const newMonsterHp = Math.max(0, currentMonster.hp - playerDmg);
          const newPlayerHp = Math.max(0, player.hp - monsterDmg);

          setCurrentMonster(m => m ? ({ ...m, hp: newMonsterHp }) : null);
          setPlayer(p => ({ ...p, hp: newPlayerHp }));

          const logs = [...prev];
          logs.push(`You hit ${currentMonster.name} for ${playerDmg} damage!`);
          if (newMonsterHp > 0) {
            logs.push(`${currentMonster.name} hits you for ${monsterDmg} damage!`);
          } else {
            logs.push(`Victory! You captured the ${currentMonster.name} card!`);
            setPlayer(p => ({ 
                ...p, 
                monsterCollection: [...new Set([...p.monsterCollection, currentMonster.name])],
                soulEssence: p.soulEssence + 20 
            }));
            confetti();
          }
          if (newPlayerHp === 0) {
            logs.push("You were defeated...");
          }
          
          return logs.slice(-5); // Keep last 5 logs
        });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [view, currentMonster, player, activeWeapon]);

  return (
    <div className="min-h-screen font-sans selection:bg-fantasy-accent/30 flex flex-col items-center justify-center p-4 relative overflow-hidden" 
         style={{ backgroundImage: `linear-gradient(rgba(0,0,0,0.8), rgba(0,0,0,0.9)), url(${ASSETS.background})`, backgroundSize: 'cover' }}>
      
      {/* Header UI */}
      <header className="fixed top-0 left-0 w-full p-4 flex justify-between items-center bg-black/40 backdrop-blur-md border-b border-fantasy-gold/20 z-50">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full border-2 border-fantasy-gold flex items-center justify-center bg-fantasy-dark shadow-lg shadow-fantasy-gold/20">
            <Sword className="text-fantasy-gold" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-fantasy-gold">Soul Wraith</h1>
            <div className="flex gap-4 text-xs font-medium text-gray-400">
              <span className="flex items-center gap-1"><Sword size={12}/> ATK: {player.atk + (activeWeapon?.stats?.atk || 0)}</span>
              <span className="flex items-center gap-1"><Shield size={12}/> DEF: {player.def + (activeWeapon?.stats?.def || 0)}</span>
              <span className="flex items-center gap-1"><Coins size={12} className="text-yellow-500"/> {player.soulEssence}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {account ? (
            <div className="px-3 py-1.5 rounded-full bg-fantasy-accent/20 border border-fantasy-accent/40 text-xs font-mono">
              {account.slice(0, 6)}...{account.slice(-4)}
            </div>
          ) : (
            <button onClick={connectWallet} className="flex items-center gap-2 px-4 py-2 bg-fantasy-gold text-black font-bold rounded-lg hover:bg-white transition-all transform hover:scale-105 active:scale-95">
              <RefreshCcw size={18} /> Connect Metamask
            </button>
          )}
        </div>
      </header>

      {/* Main View Port */}
      <main className="w-full max-w-4xl mt-20 mb-24 relative">
        <AnimatePresence mode="wait">
          {view === 'town' && (
            <motion.div 
              key="town"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              <div className="p-8 rounded-2xl bg-black/60 border border-fantasy-gold/10 backdrop-blur-xl flex flex-col items-center justify-center text-center space-y-6">
                <Skull className="text-fantasy-accent w-16 h-16 opacity-50" />
                <h2 className="text-3xl font-bold">The Abyss Town</h2>
                <p className="text-gray-400 max-w-xs">Prepare your soul and weapons before descending into the darkness.</p>
                <div className="flex flex-wrap justify-center gap-4">
                  <button onClick={startBattle} className="px-6 py-3 bg-fantasy-accent rounded-xl font-bold flex items-center gap-2 hover:brightness-125 transition-all">
                    <Swords size={20} /> Depart to Battle
                  </button>
                  <button onClick={() => setView('merchant')} className="px-6 py-3 bg-white/5 rounded-xl font-bold flex items-center gap-2 hover:bg-white/10 border border-white/10 transition-all">
                    <ShoppingBag size={20} /> Dark Merchant
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div onClick={() => setView('inventory')} className="p-6 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center cursor-pointer hover:border-fantasy-gold/50 transition-all group">
                    <Sword className="text-fantasy-gold mb-3 group-hover:scale-110 transition-transform" size={40} />
                    <span className="font-bold">Inventory</span>
                    <span className="text-xs text-gray-500">{player.inventory.length} Items</span>
                 </div>
                 <div onClick={() => setView('monster-book')} className="p-6 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center cursor-pointer hover:border-fantasy-accent/50 transition-all group">
                    <Trophy className="text-fantasy-accent mb-3 group-hover:scale-110 transition-transform" size={40} />
                    <span className="font-bold">Bestiary</span>
                    <span className="text-xs text-gray-500">{player.monsterCollection.length} Captured</span>
                 </div>
              </div>
            </motion.div>
          )}

          {view === 'inventory' && (
            <motion.div 
              key="inventory"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-2 mb-4">
                <button onClick={() => setView('town')} className="p-2 hover:bg-white/10 rounded-lg"><RefreshCcw size={20} className="rotate-180"/></button>
                <h2 className="text-2xl font-bold">Soul Arsenal</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {player.inventory.map((w, idx) => (
                  <motion.div 
                    layoutId={`weapon-${idx}`}
                    key={idx}
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer ${activeWeapon === w ? 'border-fantasy-gold bg-fantasy-gold/10' : 'border-white/10 bg-white/5'}`}
                    onClick={() => setActiveWeapon(w)}
                  >
                    <img src={w.image} alt={w.itemName} className="w-full aspect-[3/4] object-cover rounded-lg mb-3 shadow-xl" />
                    <p className="font-bold text-sm truncate">{w.itemName}</p>
                    <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                      <span>ATK: {w.stats.atk}</span>
                      <span>DEF: {w.stats.def}</span>
                    </div>
                  </motion.div>
                ))}
                {player.inventory.length === 0 && (
                   <div className="col-span-full py-20 text-center text-gray-500 italic">No weapons in stock. Visit the merchant to mint some.</div>
                )}
              </div>
            </motion.div>
          )}

          {view === 'battle' && currentMonster && (
             <motion.div key="battle" className="flex flex-col items-center space-y-8 py-10">
                <div className="flex w-full items-center justify-between gap-8 px-4">
                  {/* Player */}
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-32 h-32 rounded-2xl bg-fantasy-accent/20 border-4 border-fantasy-accent flex items-center justify-center overflow-hidden shadow-2xl">
                        <User size={64} className="text-fantasy-accent opacity-80" />
                    </div>
                    <div className="w-full space-y-1">
                        <div className="h-4 bg-gray-800 rounded-full overflow-hidden border border-white/10">
                            <motion.div className="h-full bg-green-500" initial={{ width: "100%" }} animate={{ width: `${(player.hp / player.maxHp) * 100}%` }} transition={{ duration: 0.3 }} />
                        </div>
                        <p className="text-[10px] text-center font-bold">HP: {player.hp} / {player.maxHp}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-center">
                     <span className="text-4xl font-black italic text-fantasy-gold animate-pulse">VS</span>
                  </div>

                  {/* Monster */}
                  <div className="flex flex-col items-center gap-4">
                    <motion.div 
                        animate={{ y: [0, -10, 0] }} 
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="w-32 h-32 rounded-2xl border-4 border-red-900/50 flex items-center justify-center overflow-hidden shadow-2xl bg-red-950/20"
                    >
                        <img src={currentMonster.image} alt={currentMonster.name} className="w-full h-full object-cover" />
                    </motion.div>
                    <div className="w-full space-y-1">
                        <div className="h-4 bg-gray-800 rounded-full overflow-hidden border border-white/10">
                            <motion.div className="h-full bg-red-600" initial={{ width: "100%" }} animate={{ width: `${(currentMonster.hp / currentMonster.maxHp) * 100}%` }} transition={{ duration: 0.3 }} />
                        </div>
                        <p className="text-[10px] text-center font-bold">{currentMonster.name}: {currentMonster.hp} / {currentMonster.maxHp}</p>
                    </div>
                  </div>
                </div>

                {/* Logs */}
                <div className="w-full max-w-md bg-black/40 backdrop-blur-md rounded-xl p-4 border border-white/10 h-32 overflow-hidden text-sm font-mono space-y-1">
                   {battleLogs.map((log, i) => (
                     <div key={i} className="text-gray-300 animate-in fade-in slide-in-from-left-2">&gt; {log}</div>
                   ))}
                </div>

                <div className="flex gap-4">
                  {currentMonster.hp === 0 || player.hp === 0 ? (
                    <button onClick={() => { setView('town'); setPlayer(p => ({ ...p, hp: p.maxHp })); }} className="px-8 py-3 bg-fantasy-gold text-black font-black rounded-xl hover:scale-105 active:scale-95 transition-all">
                      Return to Town
                    </button>
                  ) : (
                    <div className="px-8 py-3 bg-white/5 rounded-xl text-gray-500 font-bold border border-white/10 animate-pulse">
                        Auto-Battling...
                    </div>
                  )}
                </div>
             </motion.div>
          )}

          {view === 'merchant' && (
            <motion.div key="merchant" className="space-y-8">
               <div className="flex items-center gap-2 mb-4">
                <button onClick={() => setView('town')} className="p-2 hover:bg-white/10 rounded-lg"><RefreshCcw size={20} className="rotate-180"/></button>
                <h2 className="text-2xl font-bold">Dark Merchant</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {/* Minting */}
                 <div className="p-6 rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-fantasy-gold/20 flex items-center justify-center text-fantasy-gold">
                        <ShoppingBag size={32} />
                    </div>
                    <h3 className="text-xl font-bold">Soul Minting</h3>
                    <p className="text-xs text-gray-400">Mint a random weapon NFT for 10 Soul Essence or Gas.</p>
                    <button 
                        disabled={isMinting}
                        onClick={mintRandomWeapon} 
                        className="w-full py-3 bg-fantasy-gold text-black font-bold rounded-xl hover:brightness-110 disabled:opacity-50 transition-all"
                    >
                        {isMinting ? 'Forging...' : 'Mint NFT (10 SE)'}
                    </button>
                 </div>

                 {/* Trading / Soul Essence */}
                 <div className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-4">
                    <h3 className="text-lg font-bold flex items-center gap-2"><RefreshCcw size={18} className="text-fantasy-accent"/> Soul Alchemist</h3>
                    <div className="space-y-3">
                        <div className="p-3 bg-black/40 rounded-lg flex justify-between items-center text-xs">
                          <div>
                            <p className="font-bold">Recycle Active Weapon</p>
                            <p className="text-gray-500">Sell for permanent ATK & SE</p>
                          </div>
                          <button 
                            disabled={!activeWeapon}
                            onClick={() => {
                                const idx = player.inventory.indexOf(activeWeapon!);
                                sellWeapon(idx);
                            }}
                            className="px-3 py-1 bg-red-950 text-red-400 border border-red-900 rounded hover:bg-red-900 transition-colors"
                          >
                            Sell
                          </button>
                        </div>

                        <div className="p-3 bg-black/40 rounded-lg flex justify-between items-center text-xs">
                          <div>
                            <p className="font-bold">Five-Fold Exchange</p>
                            <p className="text-gray-500">5 Common &rarr; 1 Legendary</p>
                          </div>
                          <button 
                            disabled={player.inventory.length < 5}
                            onClick={exchangeWeapons}
                            className="px-3 py-1 bg-blue-950 text-blue-400 border border-blue-900 rounded hover:bg-blue-900 transition-colors"
                          >
                            Exchange
                          </button>
                        </div>
                    </div>
                 </div>
              </div>
            </motion.div>
          )}

          {view === 'monster-book' && (
             <motion.div key="monsters" className="space-y-6">
                <div className="flex items-center gap-2 mb-4">
                <button onClick={() => setView('town')} className="p-2 hover:bg-white/10 rounded-lg"><RefreshCcw size={20} className="rotate-180"/></button>
                <h2 className="text-2xl font-bold">The Soul Bestiary</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                {ASSETS.monsters.map((m, i) => {
                  const isCaptured = player.monsterCollection.includes(m.name);
                  return (
                    <div key={i} className={`p-4 rounded-xl border-2 transition-all ${isCaptured ? 'border-fantasy-accent bg-fantasy-accent/10 opacity-100' : 'border-white/5 opacity-30 grayscale'}`}>
                       <img src={m.image} alt={m.name} className="w-full aspect-square object-cover rounded-lg mb-3 shadow-xl" />
                       <p className="font-bold text-sm text-center">{m.name}</p>
                       <p className={`text-[10px] text-center font-bold ${isCaptured ? 'text-fantasy-accent' : 'text-gray-500'}`}>
                         {isCaptured ? 'CAPTURED' : 'LOCKED'}
                       </p>
                    </div>
                  );
                })}
              </div>
             </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Nav Bar Mobile Style */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 p-2 rounded-2xl bg-black/80 backdrop-blur-2xl border border-white/10 shadow-2xl z-50">
        <NavButton active={view === 'town'} onClick={() => setView('town')} icon={<RefreshCcw size={20}/>} label="Home"/>
        <NavButton active={view === 'inventory'} onClick={() => setView('inventory')} icon={<Sword size={20}/>} label="Inv"/>
        <NavButton active={view === 'merchant'} onClick={() => setView('merchant')} icon={<ShoppingBag size={20}/>} label="Shop"/>
        <NavButton active={view === 'monster-book'} onClick={() => setView('monster-book')} icon={<Trophy size={20}/>} label="NFTs"/>
      </nav>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all ${active ? 'bg-fantasy-gold text-black font-bold' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
    >
      {icon}
      <span className="text-[10px] mt-1 uppercase tracking-widest">{label}</span>
    </button>
  );
}
