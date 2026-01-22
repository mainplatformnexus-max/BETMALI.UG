import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";

const PROXY_URL = "https://corsproxy.io/?";

export interface Outcome {
  outcome_name: string;
  odds: string;
  outcome_id: string;
  is_best?: boolean;
  is_recommended?: boolean;
}

export interface Market {
  market_id: number;
  market_name: string;
  outcomes: Outcome[];
  specifier?: string;
}

export interface SportMatch {
  match_id: number;
  home_team: string;
  away_team: string;
  date: string;
  tournament: string;
  home_score?: number;
  away_score?: number;
  match_status?: string;
  match_time?: string;
  highlight_market?: Market;
  markets?: Market[];
}

export interface MatchDetail extends SportMatch {
  markets: Market[];
}

export const useSportsbook = () => {
  const [highlights, setHighlights] = useState<SportMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [location] = useLocation();
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchHighlights = useCallback(async (isSilent = false, pageNum = 1) => {
    try {
      if (!isSilent && pageNum === 1) setLoading(true);
      
      const searchParams = new URLSearchParams(window.location.search);
      const section = searchParams.get('section');
      const boosted = searchParams.get('boosted');
      const upcoming = searchParams.get('upcoming');
      const today = searchParams.get('today');
      const matchLiveStatus = searchParams.get('match_live_status');
      const tournamentId = searchParams.get('tournament');
      const categoryId = searchParams.get('category_id');
      
      let baseUrl = `${PROXY_URL}${encodeURIComponent("https://fx.banda.software/ug/v2/highlights/1")}`;
      const params = new URLSearchParams({
        page: pageNum.toString(),
        per_page: '50',
        boosted: boosted || '0',
        highlight_market_id: '0',
        tournament_id: tournamentId || '0',
        category_id: categoryId || '0',
        upcoming: upcoming || '0',
        today: today || '0',
        match_live_status: matchLiveStatus || '0'
      });
      
      if (!section && !boosted && !upcoming && !today && !matchLiveStatus) {
        params.set('boosted', '1');
        params.set('upcoming', '0');
        params.set('today', '0');
      }

      const finalUrl = `${baseUrl}&${params.toString()}`;
      const response = await fetch(finalUrl);
      if (!response.ok) {
        console.error("Fetch failed with status:", response.status);
        throw new Error(`Failed to fetch highlights: ${response.status}`);
      }
      const data = await response.json();
      
      const rawMatches = data.data || [];
      if (rawMatches.length < 50) setHasMore(false);
      else setHasMore(true);
      
      const processedMatches = rawMatches.map((match: any) => {
        const fixtureStatus = match.fixture_status || {};
        match.home_score = parseInt(fixtureStatus.home_score) || match.home_score || 0;
        match.away_score = parseInt(fixtureStatus.away_score) || match.away_score || 0;
        match.match_status = fixtureStatus.match_status || match.match_status || '';
        match.match_time = fixtureStatus.event_time ? `${fixtureStatus.event_time}'` : '';

        const initialMarkets = [];
        if (match.highlight_market) initialMarkets.push(match.highlight_market);
        if (match.main_markets && Array.isArray(match.main_markets)) initialMarkets.push(...match.main_markets);
        match.markets = initialMarkets;
        return match;
      });

      setHighlights(prev => {
        if (pageNum === 1) {
          // If we already have matches, update them but preserve existing detailed markets
          if (prev.length > 0) {
            return prev.map(existing => {
              const update = processedMatches.find((m: any) => m.match_id === existing.match_id);
              if (update) {
                // Determine if we need to update markets
                let updatedMarkets = existing.markets || [];
                if (update.markets && update.markets.length > 0) {
                  const marketMap = new Map();
                  // Pre-populate with update's summary markets
                  update.markets.forEach((m: any) => marketMap.set(m.market_id, m));
                  // Overwrite with existing detailed markets if they match
                  if (existing.markets) {
                    existing.markets.forEach((m: any) => marketMap.set(m.market_id, m));
                  }
                  updatedMarkets = Array.from(marketMap.values());
                }

                return {
                  ...existing,
                  ...update,
                  markets: updatedMarkets
                };
              }
              return existing;
            });
          }
          return processedMatches;
        }
        const existingIds = new Set(prev.map(m => m.match_id));
        const newUnique = processedMatches.filter((m: any) => !existingIds.has(m.match_id));
        return [...prev, ...newUnique];
      });

      // Fetch all match details in parallel for maximum speed
      const detailPromises = processedMatches.map(async (match: any) => {
        try {
          if (!match.match_id) return null;
          const targetUrl = encodeURIComponent(`https://fx.banda.software/ug/v2/match/${match.match_id}`);
          const detailRes = await fetch(`${PROXY_URL}${targetUrl}`);
          if (!detailRes.ok) return null;
          const detailData = await detailRes.json();
          return {
            match_id: match.match_id,
            markets: detailData.markets || detailData.data?.markets || []
          };
        } catch (e) {
          return null;
        }
      });

      Promise.all(detailPromises).then(results => {
        const validResults = results.filter((r): r is { match_id: number; markets: any[] } => r !== null);
        if (validResults.length === 0) return;

        setHighlights(prev => {
          const updated = [...prev];
          let hasChanges = false;
          
          validResults.forEach(result => {
            const index = updated.findIndex(m => m.match_id === result.match_id);
            if (index !== -1) {
              const existingMarkets = updated[index].markets || [];
              const marketMap = new Map();
              
              // Key comparison for markets (ignoring odd values) to detect changes
              const existingMarketsStr = JSON.stringify(existingMarkets);
              
              [...existingMarkets, ...result.markets].forEach(m => {
                if (m && m.market_id) marketMap.set(m.market_id, m);
              });
              
              const mergedMarkets = Array.from(marketMap.values());
              if (JSON.stringify(mergedMarkets) !== existingMarketsStr) {
                updated[index] = {
                  ...updated[index],
                  markets: mergedMarkets
                };
                hasChanges = true;
              }
            }
          });
          
          return hasChanges ? updated : prev;
        });
      });
    } catch (err) {
      if (!isSilent) setError(err instanceof Error ? err.message : "Failed to load matches");
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [location, setHighlights]);

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchHighlights(true, nextPage);
    }
  }, [loading, hasMore, page, fetchHighlights]);

  const fetchMatchDetails = async (matchId: number): Promise<MatchDetail | null> => {
    try {
      const PROXY_URL = "https://corsproxy.io/?";
      const targetUrl = encodeURIComponent(`https://fx.banda.software/ug/v2/match/${matchId}`);
      const response = await fetch(`${PROXY_URL}${targetUrl}`);
      if (!response.ok) throw new Error("Failed to fetch match details");
      const data = await response.json();
      
      const markets = data.markets || data.data?.markets || [];
      return { 
        match_id: matchId,
        home_team: data.home_team || "",
        away_team: data.away_team || "",
        date: data.date || "",
        tournament: data.tournament || "",
        markets: markets 
      };
    } catch (err) {
      return null;
    }
  };

  useEffect(() => {
    const handleUrlChange = () => {
      setPage(1);
      setHasMore(true);
      setHighlights([]);
      fetchHighlights(false, 1);
    };

    window.addEventListener('popstate', handleUrlChange);
    handleUrlChange();

    // Auto-refresh every 30 seconds silently
    const interval = setInterval(() => {
      fetchHighlights(true, 1);
    }, 30000);

    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      clearInterval(interval);
    };
  }, [fetchHighlights]);

  return { highlights, loading, error, fetchMatchDetails, refresh: fetchHighlights, loadMore, hasMore };
};
