import { useState, useEffect, useCallback } from "react";

export interface VirtualMatch {
  id: number;
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  time: string;
  kickoffTime: number;
  fullTimeResult: Record<string, number>;
  firstHalfResult: Record<string, number>;
  totalGoals: Record<string, number>;
  correctScore: Array<{ score: string; odds: number }>;
  btts: Record<string, number>;
  bttsFirstHalf: Record<string, number>;
  lastResults?: string[];
}

export interface VirtualResult {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  halfTimeScore: string;
  fullTimeScore: string;
  status: "completed" | "in_progress";
}

interface UseVirtualMatchesReturn {
  matches: VirtualMatch[];
  lastResults: VirtualResult[];
  loading: boolean;
  error: string | null;
  countdown: number;
  refresh: () => void;
}

const PROXY_URL = "https://corsproxy.io/?";
const OFFER_URL = `${PROXY_URL}${encodeURIComponent("https://www.fortebet.ug/api/web/v1/virtual-soccer/offer")}`;
const RESULTS_URL = `${PROXY_URL}${encodeURIComponent("https://www.fortebet.ug/api/web/v1/virtual-soccer/results")}`;
const TIMING_URL = `${PROXY_URL}${encodeURIComponent("https://zweb4ug.com/forteugvideo/api.php/timing")}`;

const parseMarketData = (oddsData: any, type: string): Record<string, number> => {
  const result: Record<string, number> = {};
  if (!oddsData) return result;
  
  // Find all markets of the specified type
  const markets = Object.values(oddsData).filter((m: any) => m.type === type);
  
  markets.forEach((market: any) => {
    if (market?.odds) {
      Object.values(market.odds).forEach((outcome: any) => {
        // Standardize outcome names
        let name = outcome.odds_name;
        if (type === "Goal" || type === "Goal HT") {
          if (name === "Goal-Goal") name = "Yes";
          if (name === "Goal-NoGoal") name = "No";
        }
        
        // Handle potential duplicate names within the same market type (e.g., from multiple U/O lines)
        // If it's U/O, we want to keep the specific threshold name (U1.5, O1.5 etc)
        if (result[name]) {
          // If we have a duplicate name, only overwrite if the new one is different or keep both if they represent different things
          // For now, let's just let the last one win, which is typical for these markets
          result[name] = parseFloat(outcome.odds_val);
        } else {
          result[name] = parseFloat(outcome.odds_val);
        }
      });
    }
  });
  
  return result;
};

const parseCorrectScoreData = (oddsData: any): Array<{ score: string; odds: number }> => {
  if (!oddsData) return [];
  
  const markets = Object.values(oddsData).filter((m: any) => m.type === "Correct score");
  const scoresMap = new Map<string, number>();
  
  markets.forEach((market: any) => {
    if (market?.odds) {
      Object.values(market.odds).forEach((outcome: any) => {
        // Use a map to ensure unique scores and pick the first one encountered (or best one)
        if (!scoresMap.has(outcome.odds_name)) {
          scoresMap.set(outcome.odds_name, parseFloat(outcome.odds_val));
        }
      });
    }
  });
  
  const scores = Array.from(scoresMap.entries()).map(([score, odds]) => ({
    score,
    odds,
  }));
  
  // Sort scores to keep them consistent
  return scores.sort((a, b) => a.score.localeCompare(b.score));
};

export const useVirtualMatches = (): UseVirtualMatchesReturn => {
  const [matches, setMatches] = useState<VirtualMatch[]>([]);
  const [lastResults, setLastResults] = useState<VirtualResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(300);

  const fetchMatches = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // 1. Fetch Timing
      try {
        const timingResponse = await fetch("https://zweb4ug.com/forteugvideo/api.php/timing");
        if (timingResponse.ok) {
          const timingData = await timingResponse.json();
          const secondstonext = timingData?.timing?.records?.[0]?.[3];
          if (typeof secondstonext === 'number') {
            setCountdown(secondstonext);
          }
        }
      } catch (e) {
        console.error("Timing fetch error", e);
      }

      // 2. Fetch Offer
      try {
        const offerResponse = await fetch(OFFER_URL);
        if (offerResponse.ok) {
          const offerData = await offerResponse.json();
          const parsedMatches: VirtualMatch[] = [];
          const matchesArray = offerData?.data?.matches || offerData?.data || [];
          
          if (Array.isArray(matchesArray)) {
            matchesArray.forEach((match: any, index: number) => {
              const odds = match.odds || {};
              parsedMatches.push({
                id: match.item_id || index,
                matchId: String(match.item_id || index),
                homeTeam: match.home || "Home",
                awayTeam: match.away || "Away",
                time: match.item_time ? new Date(match.item_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', hour12: false}) : "00:00",
                kickoffTime: match.item_time ? new Date(match.item_time).getTime() : (Date.now() + 300000),
                fullTimeResult: parseMarketData(odds, "1X2"),
                firstHalfResult: parseMarketData(odds, "1X2HT"),
                totalGoals: parseMarketData(odds, "U/O"),
                correctScore: parseCorrectScoreData(odds),
                btts: parseMarketData(odds, "Goal"),
                bttsFirstHalf: parseMarketData(odds, "Goal HT"),
                lastResults: [],
              });
            });
          }

          if (parsedMatches.length > 0) {
            // Sort matches by kickoff time to ensure the next one is always first
            const sortedMatches = parsedMatches.sort((a, b) => a.kickoffTime - b.kickoffTime);
            setMatches(sortedMatches);
          }
        }
      } catch (e) {
        console.error("Offer fetch error", e);
      }

      // 3. Fetch Results
      try {
        const resultsResponse = await fetch(RESULTS_URL);
        if (resultsResponse.ok) {
          const resultsData = await resultsResponse.json();
          const resultsArray = resultsData?.data || [];
          
          if (Array.isArray(resultsArray)) {
            const parsedResults: VirtualResult[] = resultsArray.map((result: any) => ({
              matchId: String(result.id),
              homeTeam: result.home || "Home",
              awayTeam: result.away || "Away",
              homeScore: result.result_ft?.home ?? 0,
              awayScore: result.result_ft?.away ?? 0,
              halfTimeScore: result.result_ht ? `${result.result_ht.home}:${result.result_ht.away}` : "0:0",
              fullTimeScore: result.result_ft ? `${result.result_ft.home}:${result.result_ft.away}` : "0:0",
              status: "completed",
            }));
            
            if (parsedResults.length > 0) {
              setLastResults(parsedResults);
            }
          }
        }
      } catch (e) {
        console.error("Results fetch error", e);
      }

    } catch (err) {
      console.error("Error in useVirtualMatches:", err);
      setError("Failed to load matches.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchMatches();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [fetchMatches]);

  return {
    matches,
    lastResults,
    loading,
    error,
    countdown,
    refresh: fetchMatches,
  };
};
