import React, { useState, useEffect, useRef, useCallback, forwardRef } from "react";
import { Star, ChevronDown, RefreshCw, Loader2, ArrowUp, ArrowDown, BarChart2, X, Plus } from "lucide-react";
import { useBetslip } from "@/contexts/BetslipContext";
import { useSportsbook, SportMatch, Market } from "@/hooks/useSportsbook";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface OddsButtonProps {
  value: number | string;
  highlight?: "green" | "red" | "yellow";
  isSelected?: boolean;
  onClick?: () => void;
}

const OddsButton = ({ value, highlight, isSelected, onClick }: OddsButtonProps) => {
  const numValue = typeof value === 'number' ? value : parseFloat(String(value));
  const prevValueRef = useRef<number>(numValue);
  const [trend, setTrend] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    if (prevValueRef.current !== numValue) {
      if (numValue > prevValueRef.current) {
        setTrend("up");
      } else if (numValue < prevValueRef.current) {
        setTrend("down");
      }
      prevValueRef.current = numValue;
      const timer = setTimeout(() => setTrend(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [numValue]);

  const displayValue = numValue.toFixed(3);
  
  return (
    <button 
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={`min-w-[48px] rounded px-2 py-1 text-center transition-all hover:scale-105 border relative overflow-hidden ${
        isSelected
          ? "bg-primary text-primary-foreground border-primary"
          : trend === "up"
            ? "bg-odds-green/20 border-odds-green animate-in fade-in duration-500"
            : trend === "down"
              ? "bg-destructive/20 border-destructive animate-in fade-in duration-500"
              : highlight === "green"
                ? "bg-primary/20 border-primary/50" 
                : highlight === "yellow"
                  ? "bg-accent/20 border-accent/50"
                  : highlight === "red"
                    ? "bg-destructive/20 border-destructive/50"
                    : "bg-secondary hover:bg-secondary/80 border-transparent"
      }`}
    >
      <div className="flex items-center justify-center gap-1">
        <span className={`text-xxs font-medium ${
          isSelected 
            ? "text-primary-foreground"
            : trend === "up"
              ? "text-odds-green"
              : trend === "down"
                ? "text-destructive"
                : highlight === "green"
                  ? "text-primary" 
                  : highlight === "yellow"
                    ? "text-accent"
                    : highlight === "red"
                      ? "text-destructive"
                      : "text-foreground"
        }`}>
          {displayValue}
        </span>
        {trend === "up" && <ArrowUp className="w-2 h-2 text-odds-green animate-bounce" />}
        {trend === "down" && <ArrowDown className="w-2 h-2 text-destructive animate-bounce" />}
      </div>
    </button>
  );
};

const OddsCell = ({ children }: { children: React.ReactNode }) => (
  <td className="px-1 py-1 text-center">
    {children}
  </td>
);

const MatchRow = forwardRef<HTMLTableRowElement, { match: SportMatch }>(({ match }, ref) => {
  const { selections, addSelection } = useBetslip();
  const { fetchMatchDetails } = useSportsbook();
  const [isExpanded, setIsExpanded] = useState(false);
  const [details, setDetails] = useState<Market[] | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [showStats, setShowStats] = useState(false);
  
  const matchId = `match-${match.match_id}`;

  const isSelected = (selectionId: string) => 
    selections.some((s) => s.id === selectionId);

  const handleOddClick = (marketName: string | undefined, selection: string, oddsValue: string) => {
    if (!marketName) return;
    const selectionId = `${matchId}-${marketName}-${selection}`;
    addSelection({
      id: selectionId,
      matchId: String(match.match_id),
      homeTeam: match.home_team,
      awayTeam: match.away_team,
      market: marketName,
      selection,
      odds: parseFloat(oddsValue),
    });
  };

  const toggleExpand = async () => {
    const newState = !isExpanded;
    setIsExpanded(newState);
    if (newState && !details) {
      setLoadingDetails(true);
      try {
        const data = await fetchMatchDetails(match.match_id);
        if (data && data.markets) {
          setDetails(data.markets);
        }
      } catch (err) {
        console.error("Error fetching match details:", err);
      } finally {
        setLoadingDetails(false);
      }
    }
  };

  const outcomes = match.highlight_market?.outcomes || [];
  
  const marketsToSearch = details || match.markets || [];
  
  // Refined search logic for Double Chance
  const doubleChanceMarket = marketsToSearch.find(m => {
    const name = m.market_name.toLowerCase();
    return name.includes("double chance") || name === "dc" || name.includes("doublechance") || name.includes("1x2 or");
  });

  // Refined search logic for Total Goals
  const totalMarket = marketsToSearch.find(m => {
    const name = m.market_name.toLowerCase();
    return name.includes("total goals") || name.includes("over/under") || (name.includes("total") && (name.includes("goals") || name.includes("points")));
  });

  const getBestMarket = (market: Market) => {
    if (!market || !market.outcomes) return market;
    const odds = market.outcomes.map(o => parseFloat(o.odds)).filter(o => !isNaN(o));
    if (odds.length === 0) return market;
    const maxOdd = Math.max(...odds);
    return {
      ...market,
      outcomes: market.outcomes.map(o => ({
        ...o,
        is_best: parseFloat(o.odds) === maxOdd && maxOdd > 0,
        is_recommended: parseFloat(o.odds) > 1.5 && parseFloat(o.odds) < 3.0
      }))
    };
  };

  const processedDC = doubleChanceMarket ? getBestMarket(doubleChanceMarket) : null;
  const processedTotal = totalMarket ? getBestMarket(totalMarket) : null;
  const processedMarkets = marketsToSearch.map(getBestMarket);

  return (
    <>
      <tr 
        ref={ref}
        className="border-b border-border hover:bg-row-hover transition-colors cursor-pointer h-12"
        onClick={toggleExpand}
      >
        <td className="w-6 px-1">
          <Star className={`w-3 h-3 text-muted-foreground`} />
        </td>
        <td className="px-2 py-1 text-xxs w-16">
          <span className="text-muted-foreground">{new Date(match.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
          <div className="text-muted-foreground text-xxs">{new Date(match.date).toLocaleDateString()}</div>
        </td>
        <td className="px-1 py-1 w-6">
          <div 
            onClick={(e) => {
              e.stopPropagation();
              setShowStats(true);
            }}
            className="hover:text-primary transition-colors flex items-center justify-center cursor-pointer"
          >
            <BarChart2 className="w-4 h-4 text-muted-foreground hover:text-primary" />
          </div>
        </td>
        <td className="px-2 py-1 min-w-[140px]">
          <div className="flex flex-col text-xxs">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="text-foreground">{match.home_team}</span>
              {match.match_time && (
                <span className="text-odds-green font-bold animate-pulse">{match.match_time}</span>
              )}
            </div>
            <span className="text-foreground">{match.away_team}</span>
          </div>
        </td>
        <td className="px-2 py-1 w-8 text-xxs">
          <div className="flex flex-col">
            <span className="text-foreground">{match.home_score ?? 0}</span>
            <span className="text-foreground">{match.away_score ?? 0}</span>
          </div>
        </td>
        <td className="px-2 py-1 w-16 text-xxs text-odds-green text-center">
          <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
        </td>
        <td className="w-px bg-border"></td>
        
        {[0, 1, 2].map(idx => (
          <OddsCell key={idx}>
            {outcomes && outcomes[idx] ? (
              <OddsButton 
                value={outcomes[idx].odds} 
                highlight={outcomes[idx].is_best ? "yellow" : outcomes[idx].is_recommended ? "green" : undefined}
                isSelected={isSelected(`${matchId}-${match.highlight_market?.market_name}-${outcomes[idx].outcome_name}`)}
                onClick={() => handleOddClick(match.highlight_market!.market_name, outcomes[idx].outcome_name, outcomes[idx].odds)}
              />
            ) : <div className="min-w-[48px] h-6" />}
          </OddsCell>
        ))}
        
        <td className="w-px bg-border"></td>
        <OddsCell>
          <div className="flex justify-center h-full">
            <div className="flex gap-1 items-end h-9">
              {[0, 1, 2].map(idx => {
                const targetOutcome = processedDC?.outcomes.find(o => {
                  const name = o.outcome_name.toLowerCase().replace(/[\s/]/g, '');
                  if (idx === 0) return name === "1x" || name === "homedraw" || name === "1orx" || name === "homeordraw";
                  if (idx === 1) return name === "12" || name === "homeaway" || name === "1or2" || name === "homeoraway";
                  if (idx === 2) return name === "x2" || name === "awaydraw" || name === "xor2" || name === "draworaway";
                  return false;
                });
                
                return (
                  <div key={idx} className="min-w-[48px] flex flex-col items-center justify-end">
                    {targetOutcome ? (
                      <OddsButton 
                        value={targetOutcome.odds} 
                        highlight={targetOutcome.is_best ? "yellow" : targetOutcome.is_recommended ? "green" : undefined}
                        isSelected={isSelected(`${matchId}-${doubleChanceMarket.market_name}-${targetOutcome.outcome_name}`)}
                        onClick={() => handleOddClick(doubleChanceMarket.market_name, targetOutcome.outcome_name, String(targetOutcome.odds))}
                      />
                    ) : (
                      <div className="h-8 w-12 bg-secondary/20 rounded animate-pulse flex items-center justify-center">
                        <span className="text-[10px] text-muted-foreground/30">...</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </OddsCell>

        <td className="w-px bg-border"></td>
        <OddsCell>
          <div className="flex justify-center h-full">
            <div className="flex gap-1 items-end h-9">
              {[0, 1].map(idx => {
                const outcome = totalMarket?.outcomes?.[idx];
                return (
                  <div key={idx} className="min-w-[48px] flex flex-col items-center justify-end">
                    {outcome ? (
                      <OddsButton 
                        value={outcome.odds} 
                        highlight={outcome.is_best ? "yellow" : outcome.is_recommended ? "green" : undefined}
                        isSelected={isSelected(`${matchId}-${totalMarket.market_name}-${outcome.outcome_name}`)}
                        onClick={() => handleOddClick(totalMarket.market_name, outcome.outcome_name, String(outcome.odds))}
                      />
                    ) : (
                      <div className="h-8 w-12 bg-secondary/20 rounded animate-pulse flex items-center justify-center">
                        <span className="text-[10px] text-muted-foreground/30">...</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </OddsCell>
      </tr>
      
      <Dialog open={showStats} onOpenChange={setShowStats}>
        <DialogContent 
          className="sm:max-w-[600px] h-[400px] p-0 overflow-hidden bg-background border shadow-lg"
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          <button 
            onClick={() => setShowStats(false)}
            className="absolute top-2 right-2 z-50 p-1.5 bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-full shadow-lg transition-all active:scale-95 flex items-center justify-center border-2 border-white/20"
            aria-label="Close"
          >
            <X className="w-5 h-5 font-bold" />
          </button>
          <div className="w-full h-full bg-background overflow-hidden relative">
            <iframe
              src={`https://gsm-widgets.betstream.betgenius.com/multisportgametracker?productName=touchvas&fixtureId=${match.match_id}`}
              className="w-full h-full border-0 absolute left-0 top-0"
              style={{ 
                width: '100%',
                height: '100%'
              }}
              title="Match Tracker"
            />
          </div>
        </DialogContent>
      </Dialog>

      {isExpanded && (
        <tr>
          <td colSpan={20} className="bg-secondary/10 p-2">
            {loadingDetails ? (
              <div className="flex justify-center p-2">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : (
              <div className="flex flex-col gap-2 max-w-full">
                {processedMarkets && processedMarkets.length > 0 ? (
                  processedMarkets.map((market, mIdx) => (
                    <div key={`${market.market_id}-${market.market_name}-${market.specifier}-${mIdx}`} className="bg-card border rounded p-2">
                      <div className="text-[10px] font-bold mb-1.5 border-b border-border/50 pb-0.5 uppercase flex justify-between">
                        <span>{market.market_name}</span>
                        {market.specifier && <span className="text-muted-foreground normal-case font-normal text-[9px]">{market.specifier}</span>}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {market.outcomes?.map((outcome) => {
                          const isOver = outcome.outcome_name.toLowerCase().includes('over');
                          const isUnder = outcome.outcome_name.toLowerCase().includes('under');
                          const isHandicap = market.market_name.toLowerCase().includes('handicap');
                          return (
                            <div key={outcome.outcome_id} className="flex items-center justify-between gap-1.5 p-1.5 border rounded bg-secondary/10 hover:bg-secondary/20 transition-colors overflow-hidden h-10 min-w-[140px] flex-1 sm:flex-none">
                              <div className="flex flex-col min-w-0 flex-1">
                                {(isOver || isUnder || isHandicap) && (
                                  <span className="text-[7px] text-muted-foreground uppercase leading-none mb-0.5 font-bold">
                                    {isOver ? 'O' : isUnder ? 'U' : ''}{market.specifier || ''}
                                  </span>
                                )}
                                <span className="text-[9px] font-medium truncate leading-none">{outcome.outcome_name}</span>
                              </div>
                              <div className="shrink-0">
                                <OddsButton 
                                  value={outcome.odds}
                                  highlight={outcome.is_best ? "yellow" : outcome.is_recommended ? "green" : undefined}
                                  isSelected={isSelected(`${matchId}-${market.market_name}-${outcome.outcome_name}`)}
                                  onClick={() => handleOddClick(market.market_name, outcome.outcome_name, String(outcome.odds))}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-muted-foreground text-xxs">
                    No additional markets available.
                  </div>
                )}
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
});

MatchRow.displayName = "MatchRow";

const TableHeader = ({ matches }: { matches: SportMatch[] }) => {
  // Find the most common total goals line from the current matches
  let commonTotalLine = "2.5";
  if (matches && matches.length > 0) {
    const lines = matches.map(m => {
      const totalMarket = (m.markets || []).find(market => 
        market.market_name.toLowerCase().includes("total goals") || 
        market.market_name.toLowerCase().includes("over/under")
      );
      return totalMarket?.specifier || "";
    }).filter(line => line !== "");
    
    if (lines.length > 0) {
      const counts = lines.reduce((acc, line) => {
        acc[line] = (acc[line] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      commonTotalLine = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
    }
  }

  return (
    <tr className="bg-table-header text-xxs text-muted-foreground">
      <th className="px-1 py-1 text-left"></th>
      <th className="px-2 py-1 text-left">TIME</th>
      <th className="px-1 py-1"></th>
      <th className="px-2 py-1 text-left">MATCH</th>
      <th className="px-2 py-1">SCORE</th>
      <th className="px-2 py-1 text-center">ALL</th>
      <th className="w-px bg-border"></th>
      <th className="px-2 py-1 text-center" colSpan={3}>1 X 2</th>
      <th className="w-px bg-border"></th>
      <th className="px-2 py-1 text-center">
        <div className="flex flex-col">
          <div className="grid grid-cols-3 gap-0.5 mt-0.5 text-[8px] font-normal">
            <span>1X</span>
            <span>12</span>
            <span>X2</span>
          </div>
        </div>
      </th>
      <th className="w-px bg-border"></th>
      <th className="px-2 py-1 text-center">
        <div className="flex flex-col">
          <div className="grid grid-cols-2 gap-0.5 mt-0.5 text-[8px] font-normal">
            <span>OVER {commonTotalLine}</span>
            <span>UNDER {commonTotalLine}</span>
          </div>
        </div>
      </th>
    </tr>
  );
};

const OddsTable = () => {
  const { highlights, loading, error, loadMore, hasMore } = useSportsbook();
  const observer = useRef<IntersectionObserver>();
  
  const lastMatchElementRef = useCallback((node: HTMLTableRowElement) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        console.log("Intersection observer triggered loadMore");
        loadMore();
      }
    }, { threshold: 0.1 });
    if (node) observer.current.observe(node);
  }, [loading, hasMore, loadMore]);

  if (loading && highlights.length === 0) return (
    <div className="flex justify-center p-12">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (error && highlights.length === 0) return <div className="p-4 text-destructive">Error: {error}</div>;

  return (
    <div className="hidden md:block flex-1 overflow-auto">
      <table className="w-full text-sm border-collapse">
        <thead className="sticky top-0 z-10 bg-background">
          <TableHeader matches={highlights} />
        </thead>
        <tbody>
          {highlights.map((match, index) => {
            if (highlights.length === index + 1) {
              return <MatchRow ref={lastMatchElementRef} key={match.match_id} match={match} />;
            } else {
              return <MatchRow key={match.match_id} match={match} />;
            }
          })}
        </tbody>
      </table>
      {loading && highlights.length > 0 && (
        <div className="flex justify-center p-4">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      )}
      {hasMore && (
        <div className="p-6 flex justify-center border-t border-white/5">
          <Button 
            onClick={loadMore} 
            disabled={loading}
            variant="outline"
            className="px-8 border-primary/20 hover:bg-primary/5 text-primary gap-2 h-10"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {loading ? "Loading..." : "Load More Matches"}
          </Button>
        </div>
      )}
    </div>
  );
};

export default OddsTable;
