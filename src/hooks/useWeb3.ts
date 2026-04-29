import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, ITEM_WEAPON_ABI } from '../constants';

export function useWeb3() {
  const [account, setAccount] = useState<string | null>(null);
  const [contract, setContract] = useState<ethers.Contract | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const connectWallet = useCallback(async () => {
    const ethereum = (window as any).ethereum;
    if (typeof ethereum !== 'undefined') {
      try {
        const provider = new ethers.BrowserProvider(ethereum);
        const accounts = await provider.send("eth_requestAccounts", []);
        const network = await provider.getNetwork();
        
        // Chain ID 31337 is common for local Hardhat
        if (network.chainId !== BigInt(31337)) {
          console.warn("Please connect to Localhost:8545 (Chain 31337)");
          // We don't block here because users might want to see the UI anyway
        }

        const signer = await provider.getSigner();
        const itemContract = new ethers.Contract(CONTRACT_ADDRESS, ITEM_WEAPON_ABI, signer);
        
        setAccount(accounts[0]);
        setContract(itemContract);
        setIsReady(true);
        setError(null);
      } catch (err: any) {
        setError(err.message || "Failed to connect wallet");
      }
    } else {
      setError("Please install Metamask");
    }
  }, []);

  useEffect(() => {
    const ethereum = (window as any).ethereum;
    if (typeof ethereum !== 'undefined') {
      ethereum.on('accountsChanged', (accounts: string[]) => {
        setAccount(accounts[0] || null);
      });
      ethereum.on('chainChanged', () => {
        window.location.reload();
      });
    }
  }, []);

  return { account, contract, error, isReady, connectWallet };
}
