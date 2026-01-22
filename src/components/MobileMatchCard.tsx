import { useState } from "react";
import { useBetslip } from "@/contexts/BetslipContext";
import { MoreVertical, ChevronDown, Loader2 } from "lucide-react";
import { useSportsbook, SportMatch, Market } from "@/hooks/useSportsbook";

interface MobileMatchCardProps {
  match: SportMatch;
}

const MobileMatchCard = ({
  match
}: MobileMatchCardProps) => {
  const { selections, addSelection } = useBetslip();
  const { fetchMatchDetails } = useSportsbook();
  const [isExpanded, setIsExpanded] = useState(false);
  const [details, setDetails] = useState<Market[] | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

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

  const marketsToSearch = details || match.markets || [];
  
  const getBestMarket = (market: Market) => {
    if (!market || !market.outcomes) return market;
    const odds = market.outcomes.map(o => parseFloat(o.odds));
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

  const doubleChanceMarket = marketsToSearch.find(m => 
    m.market_name.toLowerCase().includes("double chance") || 
    m.market_name.toLowerCase().includes("dc") ||
    m.market_name.toLowerCase().includes("doublechance")
  );
  const totalMarket = marketsToSearch.find(m => 
    m.market_name.toLowerCase().includes("total") || 
    m.market_name.toLowerCase().includes("over/under") ||
    m.market_name.toLowerCase().includes("total goals")
  );

  const processedDC = doubleChanceMarket ? getBestMarket(doubleChanceMarket) : null;
  const processedTotal = totalMarket ? getBestMarket(totalMarket) : null;
  const processedMarkets = marketsToSearch.map(getBestMarket);
  const outcomes = match.highlight_market?.outcomes || [];

  return (
    <div className="w-full border-b border-border bg-card overflow-hidden flex flex-col">
      {/* Match Info Row */}
      <div 
        className="flex items-center justify-between px-3 py-2 cursor-pointer w-full min-h-[44px]"
        onClick={toggleExpand}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Time */}
          <div className="w-10 text-center shrink-0">
            <span className="text-xxs text-muted-foreground">
              {new Date(match.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </span>
          </div>
          
          {/* Teams & Score */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                <span className="text-xxs text-foreground truncate font-medium">{match.home_team}</span>
                {match.match_time && (
                  <span className="text-[9px] text-odds-green font-bold animate-pulse shrink-0">{match.match_time}</span>
                )}
              </div>
              <span className="text-xs font-bold min-w-[16px] text-right">
                {match.home_score ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <span className="text-xxs text-foreground truncate flex-1 font-medium">{match.away_team}</span>
              <span className="text-xs font-bold min-w-[16px] text-right">
                {match.away_score ?? 0}
              </span>
            </div>
          </div>
        </div>
        
        {/* Action */}
        <div className="flex items-center gap-2 ml-2 shrink-0">
          <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
          <button className="w-6 h-6 bg-accent rounded flex items-center justify-center">
            <MoreVertical className="w-3 h-3 text-accent-foreground" />
          </button>
        </div>
      </div>
      
      {/* Odds Row - Main Markets */}
      <div className="px-3 pb-2 w-full">
        <div className="flex gap-1.5 items-start w-full">
          {/* 1X2 */}
          <div className="flex-[1.2] min-w-0 shrink-0">
            <div className="text-[7px] text-muted-foreground mb-0.5 text-center uppercase tracking-tight">1 X 2</div>
            <div className="flex gap-0.5">
              {[0, 1, 2].map(idx => (
                <div key={idx} className="flex-1">
                  {outcomes[idx] ? (
                    <OddsButton 
                      value={outcomes[idx].odds} 
                      isSelected={isSelected(`${matchId}-${match.highlight_market?.market_name}-${outcomes[idx].outcome_name}`)}
                      highlight={outcomes[idx].is_best ? "yellow" : outcomes[idx].is_recommended ? "green" : undefined}
                      onClick={() => handleOddClick(match.highlight_market!.market_name, outcomes[idx].outcome_name, outcomes[idx].odds)}
                    />
                  ) : <div className="h-7" />}
                </div>
              ))}
            </div>
          </div>

          {/* Double Chance */}
          <div className="flex-[1.2] min-w-0 shrink-0">
            <div className="text-[7px] text-muted-foreground mb-1 text-center uppercase tracking-tight truncate">Double Chance</div>
            <div className="flex gap-0.5 items-end h-7">
               {[0, 1, 2].map(idx => {
                 const targetOutcome = processedDC?.outcomes.find(o => {
                   const name = o.outcome_name.toLowerCase().replace(/[\s/]/g, '');
                   if (idx === 0) return name === "1x" || name === "homedraw" || name === "1orx" || name === "homeordraw";
                   if (idx === 1) return name === "12" || name === "homeaway" || name === "1or2" || name === "homeoraway";
                   if (idx === 2) return name === "x2" || name === "awaydraw" || name === "xor2" || name === "draworaway";
                   return false;
                 });
                 
                 return (
                  <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full">
                    {targetOutcome ? (
                      <OddsButton 
                        value={targetOutcome.odds}
                        highlight={targetOutcome.is_best ? "yellow" : targetOutcome.is_recommended ? "green" : undefined}
                        isSelected={isSelected(`${matchId}-${processedDC.market_name}-${targetOutcome.outcome_name}`)}
                        onClick={() => handleOddClick(processedDC.market_name, targetOutcome.outcome_name, String(targetOutcome.odds))}
                      />
                    ) : <div className="h-full flex-1 bg-secondary/10 rounded w-full" />}
                  </div>
                 );
               })}
            </div>
          </div>

          {/* Total Goals */}
          <div className="flex-1 min-w-0 shrink-0">
            <div className="text-[7px] text-muted-foreground mb-1 text-center uppercase tracking-tight truncate">Total Goals</div>
            <div className="flex gap-0.5 items-end h-7">
               {processedTotal?.outcomes && Array.isArray(processedTotal.outcomes) && processedTotal.outcomes.length > 0 ? processedTotal.outcomes.slice(0, 2).map((o, idx) => {
                 return (
                  <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full">
                    <OddsButton 
                      value={o.odds}
                      highlight={o.is_best ? "yellow" : o.is_recommended ? "green" : undefined}
                      isSelected={isSelected(`${matchId}-${processedTotal.market_name}-${o.outcome_name}`)}
                      onClick={() => handleOddClick(processedTotal.market_name, o.outcome_name, String(o.odds))}
                    />
                  </div>
                 );
               }) : [1,2].map(i => <div key={i} className="h-full flex-1 bg-secondary/10 rounded flex items-center justify-center text-[8px] text-muted-foreground">O/U</div>)}
            </div>
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="px-2 pb-2 bg-secondary/5 border-t border-border pt-1.5 w-full">
          {loadingDetails ? (
            <div className="flex justify-center p-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-2">
              {processedMarkets && processedMarkets.length > 0 ? (
                processedMarkets.map((market, mIdx) => (
                  <div key={`${market.market_id}-${market.market_name}-${market.specifier}-${mIdx}`} className="bg-card border rounded p-2">
                    <div className="text-[10px] font-bold mb-1.5 border-b border-border/50 pb-0.5 uppercase flex justify-between">
                      <span>{market.market_name}</span>
                      {market.specifier && <span className="text-muted-foreground text-[8px] normal-case font-normal">{market.specifier}</span>}
                    </div>
                    <div className="grid grid-cols-1 xs:grid-cols-2 gap-1">
                      {(market.outcomes || []).map((outcome) => {
                        const isOver = outcome.outcome_name.toLowerCase().includes('over');
                        const isUnder = outcome.outcome_name.toLowerCase().includes('under');
                        const isHandicap = market.market_name.toLowerCase().includes('handicap');
                        return (
                          <div key={outcome.outcome_id} className="flex items-center justify-between gap-2 p-1.5 border rounded bg-secondary/10 h-10">
                            <div className="flex flex-col min-w-0 flex-1">
                              {(isOver || isUnder || isHandicap) && (
                                <span className="text-[7px] text-muted-foreground uppercase leading-none mb-0.5 font-bold">
                                  {isOver ? 'O' : isUnder ? 'U' : ''}{market.specifier || ''}
                                </span>
                              )}
                              <span className="text-[9px] font-medium truncate leading-none">{outcome.outcome_name}</span>
                            </div>
                            <div className="w-16 shrink-0">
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
                <div className="text-center py-2 text-[9px] text-muted-foreground">
                  No additional markets available.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface OddsButtonProps {
  value: string | number;
  highlight?: "green" | "yellow" | "red";
  isSelected?: boolean;
  onClick?: () => void;
}

const OddsButton = ({ value, highlight, isSelected, onClick }: OddsButtonProps) => {
  const numValue = typeof value === 'number' ? value.toFixed(2) : parseFloat(String(value)).toFixed(2);
  
  return (
    <button 
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={`w-full rounded px-1 py-1 text-center transition-all active:scale-95 border ${
        isSelected
          ? "bg-primary text-primary-foreground border-primary"
          : highlight === "green"
            ? "bg-primary/20 border-primary/50" 
            : highlight === "yellow"
              ? "bg-accent/20 border-accent/50"
              : "bg-secondary hover:bg-secondary/80 border-transparent"
      }`}
    >
      <span className={`text-[10px] font-medium ${
        isSelected 
          ? "text-primary-foreground"
          : highlight === "green"
            ? "text-primary" 
            : highlight === "yellow"
              ? "text-accent"
              : "text-foreground"
      }`}>
        {numValue}
      </span>
    </button>
  );
};

export default MobileMatchCard;
