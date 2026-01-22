import { useState, useEffect, useCallback } from "react";

export interface SidebarMatch {
  match_id: number;
  league_name: string;
  category_name: string;
  category_id: number;
  tournament_id: number;
  flag?: string;
}

export interface SidebarSection {
  title: string;
  items: {
    name: string;
    flag?: string;
    id: number;
    type: 'league' | 'category';
  }[];
  count: number;
}

export const useSidebarData = () => {
  const [sections, setSections] = useState<SidebarSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [liveRes, upcomingRes, leaguesRes] = await Promise.all([
        fetch("https://fx.banda.software/ug/v2/highlights/1?page=1&per_page=10&boosted=0&highlight_market_id=0&tournament_id=0&category_id=0&upcoming=0&today=1&match_live_status=1"),
        fetch("https://fx.banda.software/ug/v2/highlights/1?page=1&per_page=10&boosted=0&highlight_market_id=0&tournament_id=0&category_id=0&upcoming=1&today=0&match_live_status=0"),
        fetch("https://fx.banda.software/ug/v2/highlights/1?page=1&per_page=10&boosted=0&highlight_market_id=0&tournament_id=53&category_id=0&upcoming=0&today=0&match_live_status=0")
      ]);

      const [liveData, upcomingData, leaguesData] = await Promise.all([
        liveRes.json(),
        upcomingRes.json(),
        leaguesRes.json()
      ]);

      const processMatches = (matches: any[], sectionTitle: string) => {
        const uniqueLeagues = new Map();
        matches.forEach((m: any) => {
          if (m.league && !uniqueLeagues.has(m.league)) {
            uniqueLeagues.set(m.league, {
              name: m.league,
              flag: m.category_name === 'England' ? '🏴󠁧󠁢󠁥󠁮󠁧󠁿' : (m.category_name === 'Spain' ? '🇪🇸' : (m.category_name === 'Italy' ? '🇮🇹' : (m.category_name === 'Germany' ? '🇩🇪' : (m.category_name === 'France' ? '🇫🇷' : '⚽')))),
              id: m.tournament_id,
              match_id: m.match_id,
              type: 'league',
              section: sectionTitle,
              category_id: m.category_id
            });
          }
        });
        return Array.from(uniqueLeagues.values());
      };

      const newSections: SidebarSection[] = [
        {
          title: "LIVE",
          count: liveData.data?.length || 0,
          items: processMatches(liveData.data || [], "LIVE")
        },
        {
          title: "UPCOMING",
          count: upcomingData.data?.length || 0,
          items: processMatches(upcomingData.data || [], "UPCOMING")
        },
        {
          title: "LEAGUES",
          count: leaguesData.data?.length || 0,
          items: processMatches(leaguesData.data || [], "LEAGUES")
        }
      ];

      setSections(newSections);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sidebar data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { sections, loading, error };
};
