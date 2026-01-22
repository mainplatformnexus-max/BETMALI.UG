import React, { createContext, useContext, useEffect, ReactNode, useCallback } from "react";
import { ref, onValue, update, get } from "firebase/database";
import { database } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { useVirtualMatches } from "@/hooks/useVirtualMatches";
import { toast } from "@/hooks/use-toast";
import { fetchMatchResult } from "@/lib/betGenius";
import { createNotification } from "@/lib/notifications";

interface BetSettlementContextType {}

const BetSettlementContext = createContext<BetSettlementContextType | undefined>(undefined);

export const BetSettlementProvider = ({ children }: { children: ReactNode }) => {
  const { user, userProfile, updateBalance } = useAuth();
  const { lastResults } = useVirtualMatches();

  const settleBets = useCallback(async () => {
    if (!user) return;

    const betsRef = ref(database, `bets/${user.uid}`);
    const snapshot = await get(betsRef);
    
    if (!snapshot.exists()) return;

    const bets = snapshot.val();
    const updates: Record<string, any> = {};
    let totalWonAmount = 0;

    for (const [betId, bet] of Object.entries(bets)) {
      if ((bet as any).status !== "pending") continue;

      const isVirtual = (bet as any).type === "virtual";
      const selections = (bet as any).selections;
      let someSettled = false;
      let anyLost = false;

      const updatedSelections = await Promise.all(selections.map(async (sel: any) => {
        if (sel.status === "won" || sel.status === "lost") return sel;

        let result: any = null;
        
        if (isVirtual) {
          result = lastResults.find(r => r.matchId === sel.matchId);
        } else {
          const res = await fetchMatchResult(sel.matchId);
          const finishedStatuses = ["Finished", "PostMatch", "Ended", "FT", "AET"];
          if (res && (finishedStatuses.includes(res.matchStatus) || res.currentPhase === "FT")) {
            result = {
              fullTimeScore: `${res.homeScore}:${res.awayScore}`,
              halfTimeScore: null
            };
          }
        }

        if (!result) return sel;

        someSettled = true;
        const [homeScore, awayScore] = result.fullTimeScore.split(":").map(Number);
        let won = false;

        const market = (sel.market || "").toUpperCase().trim();
        const pick = (sel.selection || "").toUpperCase().trim();

        if (market === "1X2" || market === "FULL TIME RESULT" || market === "1 X 2" || market === "THREE WAY") {
          if ((pick === "1" || pick === "HOME") && homeScore > awayScore) won = true;
          else if ((pick === "X" || pick === "DRAW") && homeScore === awayScore) won = true;
          else if ((pick === "2" || pick === "AWAY") && awayScore > homeScore) won = true;
        } else if (market === "TOTAL GOALS" || market.includes("OVER/UNDER") || market.includes("GOALS")) {
          const total = homeScore + awayScore;
          const thresholdMatch = pick.match(/\d+\.?\d*/);
          const threshold = thresholdMatch ? parseFloat(thresholdMatch[0]) : 0;
          if (pick.includes("OVER") && total > threshold) won = true;
          else if (pick.includes("UNDER") && total < threshold) won = true;
        } else if (market === "BTTS" || market.includes("BOTH TEAMS TO SCORE")) {
          const bothScored = homeScore > 0 && awayScore > 0;
          if (pick.includes("YES") && bothScored) won = true;
          else if (pick.includes("NO") && !bothScored) won = true;
        } else {
          // Default to won for unhandled markets to be safe for now, 
          // or we could keep it pending. Let's keep it pending if not handled.
          someSettled = false;
          return sel;
        }

        if (!won) anyLost = true;
        return { ...sel, status: won ? "won" : "lost" };
      }));

      // A bet is lost if ANY selection is lost
      const isBetLost = updatedSelections.some(s => s.status === "lost");
      // A bet is won if ALL selections are won
      const isBetWon = updatedSelections.every(s => s.status === "won");

      if (isBetLost) {
        updates[`${betId}/status`] = "lost";
        updates[`${betId}/settledAt`] = Date.now();
        updates[`${betId}/selections`] = updatedSelections;
      } else if (isBetWon) {
        updates[`${betId}/status`] = "won";
        updates[`${betId}/settledAt`] = Date.now();
        updates[`${betId}/selections`] = updatedSelections;
        totalWonAmount += Number((bet as any).potentialWin || 0);
      } else if (someSettled) {
        updates[`${betId}/selections`] = updatedSelections;
      }
    }

    if (Object.keys(updates).length > 0) {
      await update(betsRef, updates);
      
      // Send notifications for settled bets
      for (const [key, val] of Object.entries(updates)) {
        if (key.endsWith('/status')) {
          const betId = key.split('/')[0];
          const status = val;
          const bet = bets[betId];
          if (status === "won") {
            await createNotification(user.uid, {
              title: "Bet Won! 🎉",
              message: `Your bet (Ticket: ${bet.ticketId}) has won! UGX ${Number(bet.potentialWin).toLocaleString()} added to balance.`,
              type: "bet_won"
            });
          } else if (status === "lost") {
            await createNotification(user.uid, {
              title: "Bet Lost",
              message: `Your bet (Ticket: ${bet.ticketId}) did not win. Better luck next time!`,
              type: "bet_lost"
            });
          }
        }
      }

      if (totalWonAmount > 0) {
        await updateBalance(totalWonAmount);
        toast({
          title: "You Won!",
          description: `UGX ${totalWonAmount.toLocaleString()} added to your balance.`,
        });
      }
    }
  }, [user, lastResults, updateBalance]);

  useEffect(() => {
    const interval = setInterval(settleBets, 5000);
    return () => clearInterval(interval);
  }, [settleBets]);

  return (
    <BetSettlementContext.Provider value={{}}>
      {children}
    </BetSettlementContext.Provider>
  );
};

export const useBetSettlement = () => {
  const context = useContext(BetSettlementContext);
  if (!context) {
    throw new Error("useBetSettlement must be used within a BetSettlementProvider");
  }
  return context;
};
