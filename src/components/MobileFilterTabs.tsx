import { useState, useEffect } from "react";
import { Star } from "lucide-react";
import { useLocation } from "wouter";

interface Filter {
  label: string;
  icon?: React.ElementType;
  count: number | null;
  id: string;
}

const filters: Filter[] = [
  { label: "Boosted", count: null, id: "boosted" },
  { label: "Live", count: null, id: "live" },
  { label: "Upcoming", count: null, id: "upcoming" },
  { label: "Favourites", icon: Star, count: null, id: "favourites" },
];

const MobileFilterTabs = () => {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const currentSection = searchParams.get('section') || 'home';
  const [activeFilter, setActiveFilter] = useState(currentSection);

  useEffect(() => {
    setActiveFilter(currentSection);
  }, [currentSection]);

  const handleFilterClick = (id: string) => {
    setActiveFilter(id);
    let url = '/';
    if (id === 'home') {
      url = '/';
    } else if (id === 'live') {
      url = '/?section=live&match_live_status=1&today=1';
    } else if (id === 'upcoming') {
      url = '/?section=upcoming&upcoming=1';
    } else if (id === 'boosted') {
      url = '/?section=boosted&boosted=1';
    } else {
      url = `/?section=${id}`;
    }
    setLocation(url);
    // Force a popstate event so the hook can pick it up immediately
    window.dispatchEvent(new Event('popstate'));
  };

  return (
    <div className="bg-card border-b border-border px-3 py-1.5 md:hidden">
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
        <button
          onClick={() => handleFilterClick('home')}
          className={`flex items-center gap-1.5 text-xxs px-2.5 py-1 rounded whitespace-nowrap transition-all ${
            activeFilter === 'home' 
              ? "bg-secondary text-foreground" 
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/30"
          }`}
        >
          <span>All</span>
        </button>
        
        {filters.map((filter) => {
          const isActive = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              onClick={() => handleFilterClick(filter.id)}
              className={`flex items-center gap-1.5 text-xxs px-2.5 py-1 rounded whitespace-nowrap transition-all ${
                isActive 
                  ? "bg-secondary text-foreground" 
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/30"
              }`}
            >
              {filter.icon && <filter.icon className="w-3 h-3" />}
              <span>{filter.label}</span>
              {filter.count !== null && (
                <span className={`${isActive ? "text-foreground/70" : "text-muted-foreground"}`}>
                  {filter.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MobileFilterTabs;