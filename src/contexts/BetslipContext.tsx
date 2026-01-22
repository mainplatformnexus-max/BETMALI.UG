import React, { createContext, useContext, useState, ReactNode, useCallback } from "react";
import { ref, push, set, get, query, orderByChild, equalTo } from "firebase/database";
import { database } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { createNotification } from "@/lib/notifications";

export interface BetSelection {
  id: string;
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  market: string;
  selection: string;
  odds: number;
}

export interface Bet {
  id?: string;
  ticketId: string;
  selections: BetSelection[];
  stake: number;
  totalOdds: number;
  potentialWin: number;
  status: "pending" | "won" | "lost";
  type: "sport";
  createdAt: number;
  settledAt?: number;
  matchIds: string[];
}

interface BetslipContextType {
  selections: BetSelection[];
  addSelection: (selection: BetSelection) => void;
  removeSelection: (id: string) => void;
  clearBetslip: () => void;
  stake: number;
  setStake: (stake: number) => void;
  totalOdds: number;
  potentialWinnings: number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  placeBet: () => Promise<boolean>;
  isPlacingBet: boolean;
}

const BetslipContext = createContext<BetslipContextType | undefined>(undefined);

export const BetslipProvider = ({ children }: { children: ReactNode }) => {
  const { user, userProfile, updateBalance } = useAuth();
  const [selections, setSelections] = useState<BetSelection[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [stake, setStake] = useState(0);
  const [isPlacingBet, setIsPlacingBet] = useState(false);

  const addSelection = (selection: BetSelection) => {
    setSelections((prev) => {
      // Check if this exact selection already exists - toggle it off
      const existsExact = prev.find((s) => s.id === selection.id);
      if (existsExact) {
        return prev.filter((s) => s.id !== selection.id);
      }
      
      // Remove any other selection from the same match (only 1 odd per match allowed)
      const filteredPrev = prev.filter((s) => s.matchId !== selection.matchId);
      
      return [...filteredPrev, selection];
    });
  };

  const removeSelection = (id: string) => {
    setSelections((prev) => prev.filter((s) => s.id !== id));
  };

  const clearBetslip = useCallback(() => {
    setSelections([]);
    setStake(0);
  }, []);

  // Calculate combined odds (multiply all odds together for accumulator)
  const totalOdds = selections.reduce((acc, s) => acc * s.odds, 1);
  const potentialWinnings = stake * totalOdds;

  const placeBet = useCallback(async (): Promise<boolean> => {
    if (!user || !userProfile) {
      toast({
        title: "Login Required",
        description: "Please login to place bets",
        variant: "destructive",
      });
      return false;
    }

    if (selections.length === 0) {
      toast({
        title: "No Selections",
        description: "Please add selections to your betslip",
        variant: "destructive",
      });
      return false;
    }

    if (stake <= 0) {
      toast({
        title: "Invalid Stake",
        description: "Please enter a valid stake amount",
        variant: "destructive",
      });
      return false;
    }

    const totalBalance = userProfile.balance + (userProfile.bonusBalance || 0);
    if (stake > totalBalance) {
      toast({
        title: "Insufficient Balance",
        description: "You don't have enough balance. Please deposit more funds.",
        variant: "destructive",
      });
      return false;
    }

    setIsPlacingBet(true);

    try {
      // Determine how to deduct the stake (Bonus first, then Real)
      let bonusDeduction = 0;
      let realDeduction = 0;
      
      const currentBonus = userProfile.bonusBalance || 0;
      if (currentBonus >= stake) {
        bonusDeduction = -stake;
      } else {
        bonusDeduction = -currentBonus;
        realDeduction = -(stake - currentBonus);
      }

      // Create bet object
      const bet: Bet = {
        ticketId: Math.floor(100000 + Math.random() * 900000).toString(),
        selections: selections.map(s => ({
          id: s.id,
          matchId: s.matchId,
          homeTeam: s.homeTeam,
          awayTeam: s.awayTeam,
          market: s.market,
          selection: s.selection,
          odds: s.odds,
        })),
        stake,
        totalOdds,
        potentialWin: potentialWinnings,
        status: "pending",
        type: "sport",
        createdAt: Date.now(),
        matchIds: selections.map(s => s.matchId),
      };

      // Save bet to Firebase
      const betsRef = ref(database, `bets/${user.uid}`);
      const newBetRef = push(betsRef);
      await set(newBetRef, bet);

      // Create notification
      try {
        await createNotification(user.uid, {
          title: "Bet Placed Successfully",
          message: `Your bet of UGX ${stake.toLocaleString()} has been placed. Ticket ID: ${bet.ticketId}`,
          type: "bet_placed"
        });
        console.log("Notification created for bet placement");
      } catch (notifErr) {
        console.error("Failed to create notification:", notifErr);
      }

      // Deduct from balances
      if (bonusDeduction !== 0) await updateBalance(bonusDeduction, true);
      if (realDeduction !== 0) await updateBalance(realDeduction);

      // Handle referral bonus if first bet
      if (userProfile?.referredBy) {
        const betsRef = ref(database, `bets/${user.uid}`);
        const betsSnapshot = await get(betsRef);
        
        // If this is their first bet (snapshot exists only if they have prior bets)
        // But since we just added the bet, we check if there's only 1 child
        if (!betsSnapshot.exists() || Object.keys(betsSnapshot.val()).length <= 1) {
          const referrerRef = ref(database, `users/${userProfile.referredBy}`);
          const referrerSnap = await get(referrerRef);
          
          if (referrerSnap.exists()) {
            const referrerData = referrerSnap.val();
            const currentBonus = referrerData.bonusBalance || 0;
            // Add 1000 bonus to referrer
            await set(ref(database, `users/${userProfile.referredBy}/bonusBalance`), currentBonus + 1000);
            
            // Notify referrer
            await createNotification(userProfile.referredBy, {
              title: "Referral Bonus Received!",
              message: `You received UGX 1,000 because ${userProfile.displayName} placed their first bet!`,
              type: "referred"
            });
          }
        }
      }

      toast({
        title: "Bet Placed Successfully!",
        description: `Stake: UGX ${stake.toLocaleString()} | Potential Win: UGX ${potentialWinnings.toLocaleString()}`,
      });

      clearBetslip();
      setIsOpen(false);
      return true;
    } catch (error) {
      console.error("Error placing bet:", error);
      toast({
        title: "Failed to Place Bet",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsPlacingBet(false);
    }
  }, [user, userProfile, selections, stake, totalOdds, potentialWinnings, updateBalance, clearBetslip]);

  return (
    <BetslipContext.Provider
      value={{
        selections,
        addSelection,
        removeSelection,
        clearBetslip,
        stake,
        setStake,
        totalOdds,
        potentialWinnings,
        isOpen,
        setIsOpen,
        placeBet,
        isPlacingBet,
      }}
    >
      {children}
    </BetslipContext.Provider>
  );
};

export const useBetslip = () => {
  const context = useContext(BetslipContext);
  if (!context) {
    throw new Error("useBetslip must be used within a BetslipProvider");
  }
  return context;
};
