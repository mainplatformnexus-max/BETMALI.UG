import { ref, update, get } from "firebase/database";
import { database } from "@/lib/firebase";

export interface MatchResult {
  matchStatus: string;
  currentPhase: string;
  awayScore: number;
  homeScore: number;
  phase: string;
}

export interface PlayByPlayAction {
  type: string;
  teamId: string;
  actionDetails: any;
  gameTime: string;
  clock: string;
}

export async function fetchMatchResult(fixtureId: string): Promise<MatchResult | null> {
  try {
    const url = `https://gsm-widgets.betstream.betgenius.com/widget-data/multisportgametracker?productName=touchvas&region=&country=UG&fixtureId=${fixtureId}&sport=Football&sportId=10&culture[0]=en-US&competitionId=23993&isUsingBetGeniusId=true`;
    console.log(`Fetching match result from: ${url}`);
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`BetGenius API error: ${response.status} ${response.statusText}`);
      return null;
    }
    const json = await response.json();
    console.log(`BetGenius response for ${fixtureId}:`, json);
    const info = json.data?.scoreboardInfo;
    if (!info) {
      console.warn(`No scoreboardInfo for fixture ${fixtureId}`);
      return null;
    }

    return {
      matchStatus: info.matchStatus,
      currentPhase: info.currentPhase,
      awayScore: parseInt(info.awayScore) || 0,
      homeScore: parseInt(info.homeScore) || 0,
      phase: info.phase,
    };
  } catch (error) {
    console.error(`Error fetching result for ${fixtureId}:`, error);
    return null;
  }
}

export async function fetchPlayByPlay(fixtureId: string): Promise<PlayByPlayAction[] | null> {
  try {
    const url = `https://gsm-widgets.betstream.betgenius.com/widget-data/multisportgametracker?productName=touchvas&region=&country=UG&fixtureId=${fixtureId}&activeContent=playByPlay&sport=Football&sportId=10&culture[0]=en-US&competitionId=23993&isUsingBetGeniusId=true&live=false`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const json = await response.json();
    const playByPlay = json.data?.playByPlayInfo;
    if (!playByPlay) return null;

    // Flatten all phases (H1, H2, etc.)
    return Object.values(playByPlay).flat() as PlayByPlayAction[];
  } catch (error) {
    console.error(`Error fetching play-by-play for ${fixtureId}:`, error);
    return null;
  }
}

export async function processSettlement(userId: string, betId: string, bet: any) {
  if (bet.status !== "pending") return;

  const updates: Record<string, any> = {};
  let allResolved = true;
  let betWon = true;

  for (const selection of bet.selections) {
    const result = await fetchMatchResult(selection.matchId);
    const finishedStatuses = ["Finished", "PostMatch", "Ended", "FT", "AET"];
    if (!result || (!finishedStatuses.includes(result.matchStatus) && result.currentPhase !== "FT")) {
      allResolved = false;
      continue;
    }

    let won = false;
    const { homeScore, awayScore } = result;

    const market = (selection.market || "").toUpperCase().trim();
    const pick = (selection.selection || "").toUpperCase().trim();

    if (market === "1X2" || market === "FULL TIME RESULT" || market === "1 X 2") {
      if (pick === "1" && homeScore > awayScore) won = true;
      else if ((pick === "X" || pick === "DRAW") && homeScore === awayScore) won = true;
      else if (pick === "2" && awayScore > homeScore) won = true;
    } else if (market === "TOTAL GOALS" || market.includes("OVER/UNDER") || market.includes("GOALS")) {
      const total = homeScore + awayScore;
      if (market.includes("BANDS")) {
        const rangeMatch = pick.match(/(\d+)\s*-\s*(\d+)/);
        if (rangeMatch) {
          const min = parseInt(rangeMatch[1]);
          const max = parseInt(rangeMatch[2]);
          if (total >= min && total <= max) won = true;
        } else if (pick.includes("+")) {
          const min = parseInt(pick.replace("+", ""));
          if (total >= min) won = true;
        }
      } else {
        const thresholdMatch = pick.match(/\d+\.?\d*/);
        const threshold = thresholdMatch ? parseFloat(thresholdMatch[0]) : 0;
        if (pick.includes("OVER") && total > threshold) won = true;
        else if (pick.includes("UNDER") && total < threshold) won = true;
      }
    } else {
      won = true;
    }

    if (!won) {
      betWon = false;
    }
  }

  if (allResolved) {
    const finalStatus = betWon ? "won" : "lost";
    updates[`bets/${userId}/${betId}/status`] = finalStatus;
    updates[`bets/${userId}/${betId}/settledAt`] = Date.now();
    await update(ref(database), updates);
    
    if (finalStatus === "won") {
      // Logic for balance update would typically be here or handled via Firebase triggers/frontend
      // Since this is a frontend-centric app, we'll let the existing balance update logic handle it
      // when the user sees the 'won' status.
    }
  }
}
