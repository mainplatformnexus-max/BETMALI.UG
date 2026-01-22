import { X, Trash2, Ticket } from "lucide-react";
import { useState, useEffect } from "react";
import { useVirtualBetslip, VirtualBetSelection } from "@/contexts/VirtualBetslipContext";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const MobileVirtualBetslip = () => {
  const {
    selections,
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
  } = useVirtualBetslip();

  const handlePlaceBet = async () => {
    await placeBet();
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetContent 
        side="bottom" 
        className="h-[85vh] rounded-t-3xl bg-card border-t-0 p-0 overflow-hidden flex flex-col"
      >
        {/* Purple Header */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-white font-bold text-lg">Virtual Betslip</h3>
              <p className="text-white/70 text-xs">
                {selections.length} selection{selections.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
          {selections.length > 0 && (
            <button
              onClick={clearBetslip}
              className="p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
            >
              <Trash2 className="w-4 h-4 text-white" />
            </button>
          )}
        </div>

        {/* Selections */}
        <div className="flex-1 overflow-y-auto p-2 min-h-0 custom-scrollbar-mini">
          {selections.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center mb-2">
                <Ticket className="w-5 h-5 text-purple-500" />
              </div>
              <p className="text-muted-foreground text-[10px]">Your Virtual Betslip is empty</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {selections.map((sel) => (
                <div 
                  key={sel.id} 
                  className="bg-secondary/50 rounded-lg p-2 border border-purple-500/10"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-foreground font-semibold text-[11px] leading-tight">
                        {sel.homeTeam} vs {sel.awayTeam}
                      </p>
                      <p className="text-purple-400 text-[9px] mt-0.5 font-medium uppercase tracking-wider">
                        {sel.market}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="bg-purple-500/20 text-purple-300 px-1 py-0.5 rounded text-[9px] font-bold">
                          {sel.selection}
                        </span>
                        <span className="text-purple-400 font-bold text-[11px]">
                          @ {sel.odds.toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => removeSelection(sel.id)}
                      className="p-1 hover:bg-background rounded-full transition-colors"
                    >
                      <X className="w-3 h-3 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {selections.length > 0 && (
          <div className="border-t border-border p-3 space-y-3 bg-card">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-xs font-medium">Total Odds</span>
              <span className="text-purple-400 font-bold text-base">{totalOdds.toFixed(2)}</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-muted-foreground mb-1 block font-bold uppercase tracking-wider">Stake</label>
                <input
                  type="number"
                  placeholder="UGX"
                  value={stake || ""}
                  onChange={(e) => setStake(parseFloat(e.target.value) || 0)}
                  className="w-full bg-secondary border border-purple-500/20 rounded-xl px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-purple-500"
                />
              </div>
              <div className="text-right">
                <label className="text-[10px] text-muted-foreground mb-1 block font-bold uppercase tracking-wider">To Win</label>
                <p className="text-purple-400 font-bold text-sm h-[38px] flex items-center justify-end">
                  {potentialWinnings.toLocaleString()}
                </p>
              </div>
            </div>
            
            <button
              onClick={handlePlaceBet}
              disabled={stake === 0 || isPlacingBet}
              className="w-full py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl text-xs font-bold hover:from-purple-700 hover:to-purple-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/20"
            >
              {isPlacingBet ? "Placing Bet..." : "PLACE VIRTUAL BET"}
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default MobileVirtualBetslip;
