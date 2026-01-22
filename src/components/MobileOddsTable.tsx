import { ChevronDown, Loader2, Plus } from "lucide-react";
import MobileMatchCard from "./MobileMatchCard";
import { useSportsbook } from "@/hooks/useSportsbook";
import { Button } from "@/components/ui/button";

const MobileOddsTable = () => {
  const { highlights, loading, error, loadMore, hasMore } = useSportsbook();

  if (loading && highlights.length === 0) return (
    <div className="flex justify-center p-8">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (error && highlights.length === 0) return <div className="p-4 text-destructive">Error: {error}</div>;

  return (
    <div className="md:hidden w-full overflow-x-hidden">
      {/* Sections for Mobile */}
      <div className="flex flex-col w-full pb-20">
        <div className="bg-secondary/50 px-3 py-1.5 flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-bold text-foreground">MATCHES</span>
          </div>
          <span className="text-xxs text-muted-foreground">{highlights.length}</span>
        </div>
        
        {highlights.map((match) => (
          <MobileMatchCard key={match.match_id} match={match} />
        ))}

        {hasMore && (
          <div className="p-4 flex justify-center">
            <Button 
              onClick={loadMore} 
              disabled={loading}
              variant="outline"
              className="w-full max-w-xs border-primary/20 hover:bg-primary/5 text-primary gap-2 h-10"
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
    </div>
  );
};

export default MobileOddsTable;
