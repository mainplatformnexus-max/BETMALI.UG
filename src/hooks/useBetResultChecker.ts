import { useEffect, useCallback } from "react";
import { ref, update, get } from "firebase/database";
import { database } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { VirtualResult } from "@/hooks/useVirtualMatches";
import { fetchMatchResult } from "@/lib/betGenius";

interface BetSelection {
  matchId: string;
  market: string;
  selection: string;
  odds: number;
}

interface Bet {
  id: string;
  selections: BetSelection[];
  stake: number;
  totalOdds: number;
  potentialWin: number;
  status: "pending" | "won" | "lost";
  type: "virtual" | "sports";
  createdAt: number;
  matchIds: string[];
}

const checkBetResult = (selections: BetSelection[], results: VirtualResult[]): "won" | "lost" | "pending" => {
  let allWon = true;
  let anyLost = false;
  let allSettled = true;

  for (const selection of selections) {
    const result = results.find((r) => r.matchId === selection.matchId);
    
    if (!result) {
      allSettled = false;
      continue;
    }

    const homeScore = result.homeScore;
    const awayScore = result.awayScore;
    const totalGoals = homeScore + awayScore;
    const fullTimeScore = `${homeScore}:${awayScore}`;

    let selectionWon = false;

    // Check different market types
    if (selection.market === "Full Time Result" || selection.market === "1X2") {
      if (selection.selection === "1" && homeScore > awayScore) selectionWon = true;
      else if (selection.selection === "X" && homeScore === awayScore) selectionWon = true;
      else if (selection.selection === "2" && awayScore > homeScore) selectionWon = true;
    } else if (selection.market === "1st Half Result" || selection.market === "Half Time Result") {
      const htScores = result.halfTimeScore.split(":").map(Number);
      if (selection.selection === "1" && htScores[0] > htScores[1]) selectionWon = true;
      else if (selection.selection === "X" && htScores[0] === htScores[1]) selectionWon = true;
      else if (selection.selection === "2" && htScores[1] > htScores[0]) selectionWon = true;
    } else if (selection.market === "Total Goals" || selection.market.includes("Over/Under")) {
      const parts = selection.selection.split(" ");
      const threshold = parseFloat(parts[1]);
      if (parts[0] === "Over" && totalGoals > threshold) selectionWon = true;
      else if (parts[0] === "Under" && totalGoals < threshold) selectionWon = true;
    } else if (selection.market === "Correct Score") {
      if (selection.selection === fullTimeScore) selectionWon = true;
    } else if (selection.market === "BTTS Full Time" || selection.market === "Both Teams To Score") {
      const bothScored = homeScore > 0 && awayScore > 0;
      if (selection.selection === "Yes" && bothScored) selectionWon = true;
      else if (selection.selection === "No" && !bothScored) selectionWon = true;
    } else if (selection.market === "BTTS 1st Half") {
      const htScores = result.halfTimeScore.split(":").map(Number);
      const bothScoredHT = htScores[0] > 0 && htScores[1] > 0;
      if (selection.selection === "Yes" && bothScoredHT) selectionWon = true;
      else if (selection.selection === "No" && !bothScoredHT) selectionWon = true;
    }

    if (!selectionWon) {
      allWon = false;
      anyLost = true;
    }
  }

  if (!allSettled) return "pending";
  if (anyLost) return "lost";
  if (allWon) return "won";
  return "pending";
};

export const useBetResultChecker = (results: VirtualResult[]) => {
  const { user, updateBalance } = useAuth();

  const checkSportsBets = useCallback(async () => {
    if (!user) return;
    try {
      const betsRef = ref(database, `bets/${user.uid}`);
      const snapshot = await get(betsRef);
      if (!snapshot.exists()) return;
      const bets = snapshot.val();
      const updates: Record<string, any> = {};

      for (const [betId, bet] of Object.entries(bets)) {
        const betData = bet as Bet;
        if (betData.status !== "pending" || betData.type !== "sports") continue;

        let betSettled = true;
        let betWon = true;
        const selectionUpdates: Record<string, any> = {};
        let someSelectionsUpdated = false;

        for (let i = 0; i < betData.selections.length; i++) {
          const selection = betData.selections[i];
          
          const result = await fetchMatchResult(selection.matchId);
          
          const finishedStatuses = ["Finished", "PostMatch", "Ended", "FT", "AET"];
          if (result) {
            console.log(`Checking result for match ${selection.matchId}:`, result);
            const isFinished = finishedStatuses.includes(result.matchStatus) || result.currentPhase === "FT";
            
            if (isFinished) {
              const homeScore = result.homeScore;
              const awayScore = result.awayScore;
              let selectionWon = false;

              // Normalize market names and check results
              const market = (selection.market || "").toUpperCase().trim();
              const pick = (selection.selection || "").toUpperCase().trim();

              console.log(`Processing ${market} with pick ${pick} for scores ${homeScore}:${awayScore}`);

              if (market === "1X2" || market === "FULL TIME RESULT" || market === "1 X 2") {
                if (pick === "1" && homeScore > awayScore) selectionWon = true;
                else if ((pick === "X" || pick === "DRAW") && homeScore === awayScore) selectionWon = true;
                else if (pick === "2" && awayScore > homeScore) selectionWon = true;
              } else if (market === "TOTAL GOALS" || market.includes("OVER/UNDER") || market.includes("GOALS")) {
                const total = homeScore + awayScore;
                
                if (market.includes("BANDS") || market.includes("RANGE")) {
                  // Handle "2 - 3" or "2-3"
                  const rangeMatch = pick.match(/(\d+)\s*[-]\s*(\d+)/);
                  if (rangeMatch) {
                    const min = parseInt(rangeMatch[1]);
                    const max = parseInt(rangeMatch[2]);
                    if (total >= min && total <= max) selectionWon = true;
                  } else if (pick.includes("+")) {
                    const min = parseInt(pick.replace("+", ""));
                    if (total >= min) selectionWon = true;
                  }
                } else {
                  // Standard Over/Under
                  const thresholdMatch = pick.match(/\d+\.?\d*/);
                  if (thresholdMatch) {
                    const threshold = parseFloat(thresholdMatch[0]);
                    if ((pick.includes("OVER") || pick.includes("O")) && total > threshold) selectionWon = true;
                    else if ((pick.includes("UNDER") || pick.includes("U")) && total < threshold) selectionWon = true;
                  }
                }
              } else if (market === "BTTS" || market.includes("BOTH TEAMS TO SCORE")) {
                const bothScored = homeScore > 0 && awayScore > 0;
                if ((pick === "YES" || pick === "Y") && bothScored) selectionWon = true;
                else if ((pick === "NO" || pick === "N") && !bothScored) selectionWon = true;
              } else if (market === "CORRECT SCORE") {
                const scoreStr = `${homeScore}:${awayScore}`;
                const scoreStrAlt = `${homeScore}-${awayScore}`;
                if (pick === scoreStr || pick === scoreStrAlt) selectionWon = true;
              } else {
                console.warn(`Unknown market: ${market} for selection:`, selection);
              }

              const selectionStatus = selectionWon ? "won" : "lost";
              selectionUpdates[`selections/${i}/status`] = selectionStatus;
              selectionUpdates[`selections/${i}/score`] = `${homeScore}:${awayScore}`;
              selectionUpdates[`selections/${i}/matchStatus`] = result.matchStatus || "FT";
              someSelectionsUpdated = true;

              if (!selectionWon) {
                betWon = false;
                updates[`bets/${user.uid}/${betId}/status`] = "lost";
                updates[`bets/${user.uid}/${betId}/settledAt`] = Date.now();
              }
            } else {
              betSettled = false;
            }
          } else {
            betSettled = false;
          }
        }

        if (someSelectionsUpdated) {
          for (const [key, value] of Object.entries(selectionUpdates)) {
            updates[`bets/${user.uid}/${betId}/${key}`] = value;
          }
        }

        if (betSettled && betWon) {
          console.log(`Bet ${betId} WON! Updating status and balance...`);
          updates[`bets/${user.uid}/${betId}/status`] = "won";
          updates[`bets/${user.uid}/${betId}/settledAt`] = Date.now();
          
          try {
            // Winnings are always added to the REAL balance, even if placed with bonus
            await updateBalance(betData.potentialWin);
            console.log(`Balance updated for bet ${betId}: +${betData.potentialWin}`);
          } catch (balanceError) {
            console.error(`Failed to update balance for bet ${betId}:`, balanceError);
          }
        }

        // Apply individual selection updates if any match finished
        if (someSelectionsUpdated) {
          // Flatten selection updates into the main updates object
          for (const [key, value] of Object.entries(selectionUpdates)) {
            updates[`bets/${user.uid}/${betId}/${key}`] = value;
          }
        }
      }

      if (Object.keys(updates).length > 0) {
        console.log("Applying Firebase updates:", updates);
        await update(ref(database), updates);
        console.log("Firebase updates applied successfully.");
      }
    } catch (error) {
      console.error("Error checking sports bets:", error);
    }
  }, [user, updateBalance]);

  const checkAndUpdateBets = useCallback(async () => {
    if (!user || results.length === 0) return;

    try {
      const betsRef = ref(database, `bets/${user.uid}`);
      const snapshot = await get(betsRef);

      if (!snapshot.exists()) return;

      const bets = snapshot.val();
      const updates: Record<string, any> = {};

      for (const [betId, bet] of Object.entries(bets)) {
        const betData = bet as Bet;
        
        if (betData.status !== "pending" || betData.type !== "virtual") continue;

        const hasResults = betData.matchIds.some((matchId) =>
          results.some((r) => r.matchId === matchId)
        );

        if (!hasResults) continue;

        const newStatus = checkBetResult(betData.selections, results);

        if (newStatus !== "pending") {
          updates[`bets/${user.uid}/${betId}/status`] = newStatus;
          updates[`bets/${user.uid}/${betId}/settledAt`] = Date.now();

          if (newStatus === "won") {
            await updateBalance(betData.potentialWin);
          }
        }
      }

      if (Object.keys(updates).length > 0) {
        await update(ref(database), updates);
      }
    } catch (error) {
      console.error("Error checking bet results:", error);
    }
  }, [user, results, updateBalance]);

  useEffect(() => {
    if (results.length > 0) {
      checkAndUpdateBets();
    }
  }, [results, checkAndUpdateBets]);

  useEffect(() => {
    checkSportsBets();
    const interval = setInterval(checkSportsBets, 60000); // Check every minute as requested
    return () => clearInterval(interval);
  }, [checkSportsBets]);

  return { checkAndUpdateBets };
};
