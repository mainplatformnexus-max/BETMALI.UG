import { History, CheckCircle, XCircle, Clock, ArrowLeft, Loader2, ChevronDown, ChevronUp, Trash2, X, Info, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import MobileBottomNav from "@/components/MobileBottomNav";
import Betslip from "@/components/Betslip";
import Header from "@/components/Header";
import MobileHeader from "@/components/MobileHeader";
import { useFirebaseBets, Bet } from "@/hooks/useFirebaseBets";
import { useAuth } from "@/contexts/AuthContext";
import { fetchMatchResult, MatchResult } from "@/lib/betGenius";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const getStatusIcon = (status: string) => {
  switch (status) {
    case "won":
      return <CheckCircle className="w-5 h-5 text-primary" />;
    case "lost":
      return <XCircle className="w-5 h-5 text-destructive" />;
    case "pending":
      return <Clock className="w-5 h-5 text-accent" />;
    default:
      return null;
  }
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case "won":
      return <span className="bg-primary/20 text-primary px-2 py-0.5 rounded-full text-[10px] font-bold uppercase">Won</span>;
    case "lost":
      return <span className="bg-destructive/20 text-destructive px-2 py-0.5 rounded-full text-[10px] font-bold uppercase">Lost</span>;
    case "pending":
      return <span className="bg-accent/20 text-accent px-2 py-0.5 rounded-full text-[10px] font-bold uppercase">Pending</span>;
    default:
      return null;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "won":
      return "text-primary";
    case "lost":
      return "text-destructive";
    case "pending":
      return "text-accent";
    default:
      return "text-foreground";
  }
};

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (date.toDateString() === now.toDateString()) {
    return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } else if (date.toDateString() === yesterday.toDateString()) {
    return `Yesterday, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } else {
    return date.toLocaleDateString([], { day: 'numeric', month: 'short' }) + 
      `, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
};

const getMatchStatusDisplay = (status: string, score?: string, minute?: string) => {
  if (status === "PreMatch") return "Not started";
  if (status === "PostMatch") return `Finished ${score || ""}`;
  if (status === "InPlay" || status === "Live") {
    return `${minute || ""}' ${score || ""}`;
  }
  return status;
};

const BetTicketModal = ({ 
  bet, 
  isOpen, 
  onClose, 
  matchResults 
}: { 
  bet: Bet, 
  isOpen: boolean, 
  onClose: () => void,
  matchResults: Record<string, MatchResult>
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] md:max-w-md p-0 border border-border bg-card text-foreground overflow-hidden rounded-xl shadow-2xl">
        <div className="flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="bg-primary px-4 py-3 flex items-center justify-between">
            <div className="flex flex-col">
              <h3 className="text-sm font-bold uppercase tracking-tight text-primary-foreground leading-none">
                {bet.type === "virtual" ? "Virtual Sports" : "Sportsbook"}
              </h3>
              <span className="text-[10px] text-primary-foreground/80 font-medium mt-1">
                COMBO {bet.selections.length} Events | {bet.ticketId}
              </span>
            </div>
            <button onClick={onClose} className="hover:bg-white/10 rounded-full p-1 transition-colors text-primary-foreground">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col overflow-hidden">
            {/* Matches List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
              {bet.selections.map((sel: any, idx: number) => {
                const liveResult = matchResults[sel.matchId];
                const selectionStatus = sel.status || "pending";
                
                return (
                  <div key={idx} className="p-3 rounded-lg border border-border bg-secondary/30 relative overflow-hidden group">
                    {/* Status Indicator Strip */}
                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                      selectionStatus === "won" ? "bg-primary" :
                      selectionStatus === "lost" ? "bg-destructive" :
                      "bg-accent"
                    }`} />
                    
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider">
                          Match {idx + 1}
                        </span>
                        {liveResult && (liveResult.status === "InPlay" || liveResult.status === "Live") && (
                          <span className="text-[9px] font-bold text-accent px-1.5 py-0.5 rounded bg-accent/10 animate-pulse">
                            LIVE
                          </span>
                        )}
                        {liveResult && (liveResult.status === "PostMatch" || liveResult.status === "Finished") && (
                          <span className="text-[9px] font-bold text-muted-foreground px-1.5 py-0.5 rounded bg-secondary">
                            FINISHED
                          </span>
                        )}
                        {(!liveResult || liveResult.status === "PreMatch") && (
                          <span className="text-[9px] font-bold text-muted-foreground px-1.5 py-0.5 rounded bg-secondary">
                            NOT STARTED
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                         {liveResult && (
                          <span className="text-[10px] font-bold text-foreground">
                            {liveResult.homeScore}:{liveResult.awayScore}
                          </span>
                        )}
                        <span className="text-[11px] font-black text-primary">
                          @{sel.odds.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs font-bold uppercase mb-1 truncate">
                      {sel.homeTeam} - {sel.awayTeam}
                    </p>

                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-[10px] text-muted-foreground uppercase">{sel.market}</span>
                        <span className="text-xs font-bold text-foreground">{sel.selection}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(selectionStatus)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Ticket Info Footer */}
            <div className="bg-secondary p-4 border-t border-border">
              <div className="flex items-center justify-between mb-4 bg-card p-2 rounded-lg border border-border">
                <div className="flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-primary" />
                  <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Main Status</span>
                </div>
                {getStatusBadge(bet.status)}
              </div>

              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="flex flex-col items-center p-2 rounded-lg bg-card border border-border">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tighter">Total Odds</span>
                  <span className="text-sm font-black text-foreground">{bet.totalOdds.toFixed(2)}</span>
                </div>
                <div className="flex flex-col items-center p-2 rounded-lg bg-card border border-border">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tighter">Stake</span>
                  <span className="text-sm font-black text-foreground">{bet.stake.toLocaleString()}</span>
                </div>
                <div className="flex flex-col items-center p-2 rounded-lg bg-primary/10 border border-primary/20">
                  <span className="text-[9px] font-bold text-primary uppercase tracking-tighter">Potential</span>
                  <span className="text-sm font-black text-primary">{bet.potentialWin.toLocaleString()}</span>
                </div>
              </div>

              <button 
                onClick={onClose}
                className="w-full bg-primary text-primary-foreground font-black py-3 rounded-lg text-xs uppercase tracking-widest shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                Close Ticket
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const BetCard = ({ bet, onDelete }: { bet: Bet, onDelete?: (id: string) => void }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [matchResults, setMatchResults] = useState<Record<string, MatchResult>>({});
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this ticket?")) {
      setIsDeleting(true);
      try {
        await onDelete?.(bet.id);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  useEffect(() => {
    if (isModalOpen) {
      const fetchResults = async () => {
        const results: Record<string, MatchResult> = {};
        for (const sel of bet.selections) {
          const res = await fetchMatchResult(sel.matchId);
          if (res) {
            results[sel.matchId] = res;
          }
        }
        setMatchResults(results);
      };
      
      fetchResults();
      const interval = setInterval(fetchResults, 5000);
      return () => clearInterval(interval);
    }
  }, [isModalOpen, bet.selections]);

  const matchDisplay = bet.selections.length > 1 
    ? `${bet.selections[0].homeTeam} vs ${bet.selections[0].awayTeam} + ${bet.selections.length - 1} more`
    : `${bet.selections[0]?.homeTeam || 'Unknown'} vs ${bet.selections[0]?.awayTeam || 'Unknown'}`;
  
  const selectionDisplay = bet.selections.length > 1
    ? `${bet.selections.length} Selections`
    : `${bet.selections[0]?.market || 'Market'}: ${bet.selections[0]?.selection || 'Selection'}`;

  return (
    <>
      <div className={`bg-card border border-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow ${isDeleting ? 'opacity-50 grayscale' : ''}`}>
        <div 
          className="p-4 cursor-pointer" 
          onClick={() => setIsModalOpen(true)}
        >
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] bg-secondary text-muted-foreground px-2 py-0.5 rounded-md font-bold">
                  TICKET: {bet.ticketId || 'N/A'}
                </span>
                <p className="text-[10px] text-muted-foreground">{formatDate(bet.createdAt)}</p>
              </div>
              <p className="text-sm font-semibold text-foreground">{matchDisplay}</p>
              <p className="text-xs text-muted-foreground">{selectionDisplay}</p>
              <div className="flex gap-2 mt-2">
                {bet.type === "virtual" && (
                  <span className="inline-block text-[10px] bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full font-bold">
                    Virtual
                  </span>
                )}
                {getStatusBadge(bet.status)}
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-2">
                {bet.status !== "pending" && onDelete && (
                  <button 
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="p-1 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <div className="flex flex-col items-end">
                  {getStatusIcon(bet.status)}
                  <span className={`text-[9px] font-black uppercase mt-0.5 ${getStatusColor(bet.status)}`}>
                    {bet.status}
                  </span>
                </div>
              </div>
              <span className="text-[10px] text-primary font-bold bg-primary/10 px-1.5 py-0.5 rounded border border-primary/20 hover:bg-primary hover:text-primary-foreground transition-all">VIEW TICKET</span>
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-border mt-2">
            <div className="text-xs text-muted-foreground">
              Stake: <span className="text-foreground font-semibold">UGX {bet.stake.toLocaleString()}</span>
            </div>
            <div className="text-xs">
              <span className="text-muted-foreground">Odds: </span>
              <span className="text-foreground font-bold">
                {bet.totalOdds.toFixed(2)}
              </span>
            </div>
            <div className={`text-xs font-bold ${getStatusColor(bet.status)}`}>
              {bet.status === "pending" 
                ? `To Win: UGX ${bet.potentialWin.toLocaleString()}`
                : bet.status === "won" 
                  ? `+UGX ${bet.potentialWin.toLocaleString()}` 
                  : `-UGX ${bet.stake.toLocaleString()}`}
            </div>
          </div>
        </div>
      </div>

      <BetTicketModal 
        bet={bet} 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        matchResults={matchResults}
      />
    </>
  );
};

const MyBetsPage = () => {
  const { user } = useAuth();
  const { pendingBets, settledBets, loading, error, deleteBet } = useFirebaseBets();
  const { toast } = useToast();

  const handleDeleteBet = async (id: string) => {
    try {
      await deleteBet(id);
      toast({
        title: "Ticket deleted",
        description: "The bet ticket has been removed from your history.",
      });
    } catch (err) {
      toast({
        title: "Delete failed",
        description: "Could not delete the ticket. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <Header />
      <MobileHeader />
      
      {/* Mobile Back Header */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-border">
        <Link to="/" className="flex items-center gap-2 text-foreground">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <span className="text-sm font-semibold text-foreground">My Bets</span>
        <div className="w-5" />
      </div>
      
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-4">
          {!user ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-muted-foreground mb-4">Please login to view your bets</p>
              <Link to="/" className="text-primary hover:underline">Go to Home</Link>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="text-center py-16 text-destructive">{error}</div>
          ) : (
            <>
              {/* Pending Bets */}
              {pendingBets.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="w-5 h-5 text-accent" />
                    <h2 className="text-sm font-semibold text-foreground">Pending ({pendingBets.length})</h2>
                  </div>
                  <div className="space-y-3">
                    {pendingBets.map((bet) => (
                      <BetCard key={bet.id} bet={bet} />
                    ))}
                  </div>
                </div>
              )}

              {/* Settled Bets */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <History className="w-5 h-5 text-muted-foreground" />
                  <h2 className="text-sm font-semibold text-foreground">Settled ({settledBets.length})</h2>
                </div>
                {settledBets.length === 0 && pendingBets.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No bets yet. Place your first bet!
                  </div>
                ) : settledBets.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No settled bets yet
                  </div>
                ) : (
                  <div className="space-y-3">
                    {settledBets.map((bet) => (
                      <BetCard key={bet.id} bet={bet} onDelete={handleDeleteBet} />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <Betslip />
      <div className="h-14 md:hidden flex-shrink-0"></div>
      <MobileBottomNav />
    </div>
  );
};

export default MyBetsPage;
