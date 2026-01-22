import { Menu, Bell, Search, PlusCircle, Wallet, LogOut, History, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import AuthModal from "@/components/AuthModal";
import { ref, onValue } from "firebase/database";
import { database } from "@/lib/firebase";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface MobileHeaderProps {
  onMenuClick?: () => void;
}

const MobileHeader = ({ onMenuClick }: MobileHeaderProps) => {
  const navigate = useNavigate();
  const { user, userProfile, logout, loading } = useAuth();
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    const notifRef = ref(database, `notifications/${user.uid}`);
    const unsubscribe = onValue(notifRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const count = Object.values(data).filter((n: any) => !n.read).length;
        setUnreadCount(count);
      } else {
        setUnreadCount(0);
      }
    });

    return () => unsubscribe();
  }, [user]);

  const openAuthModal = (tab: "login" | "register") => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const getInitials = (name: string | null) => {
    if (!name) return "U";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const formatBalance = (balance: number) => {
    return new Intl.NumberFormat('en-UG', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(balance);
  };

  return (
    <>
      <header className="h-11 bg-background border-b border-border flex items-center justify-between px-3 md:hidden">
        {/* Left - Logo */}
        <div className="flex items-center gap-2">
          <Link to="/" className="flex items-center gap-1.5 no-default-hover-elevate">
            <img 
              src="https://i.ibb.co/7tcfdj6S/pngwing-com.png" 
              alt="BETMALI" 
              className="w-5 h-5 object-contain"
            />
            <span className="text-base font-black text-primary tracking-tighter italic uppercase transform -skew-x-12">
              BETMALI
            </span>
          </Link>
        </div>

        {/* Right section */}
        <div className="flex items-center gap-1.5">
          {/* Search */}
          {showSearch ? (
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-secondary border border-border rounded px-2 py-1 text-xs w-24 focus:outline-none focus:border-primary"
              autoFocus
              onBlur={() => {
                if (!searchQuery) setShowSearch(false);
              }}
            />
          ) : (
            <button 
              onClick={() => setShowSearch(true)}
              className="p-1.5 hover:bg-secondary rounded transition-colors"
            >
              <Search className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
          
          <Link to="/notifications" className="relative p-1.5 hover:bg-secondary rounded transition-colors">
            <Bell className="w-4 h-4 text-muted-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[8px] w-3.5 h-3.5 flex items-center justify-center rounded-full font-bold border border-background">
                {unreadCount}
              </span>
            )}
          </Link>
          
          {/* Auth Section */}
          {!loading && (
            <>
              {user && userProfile ? (
                <div className="flex items-center gap-1.5">
                  {/* Balance Display */}
                  <div className="flex items-center gap-1 bg-secondary rounded px-1.5 py-0.5">
                    <Wallet className="w-3 h-3 text-primary" />
                    <span className="text-xs font-medium text-foreground">
                      {formatBalance(userProfile.balance + (userProfile.bonusBalance || 0))}
                    </span>
                  </div>

                  {/* Deposit Button */}
                  <Link
                    to="/deposit"
                    className="flex items-center gap-1 bg-primary text-primary-foreground px-2 py-1 rounded text-xs font-medium"
                  >
                    <PlusCircle className="w-3 h-3" />
                  </Link>

                  {/* User Avatar Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="flex items-center hover:bg-secondary rounded p-0.5 transition-colors">
                        <Avatar className="h-6 w-6">
                          <AvatarFallback className="bg-primary text-primary-foreground text-[10px]">
                            {getInitials(userProfile.displayName)}
                          </AvatarFallback>
                        </Avatar>
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <div className="px-2 py-1.5">
                        <p className="text-sm font-medium truncate">{userProfile.displayName}</p>
                        <p className="text-xs text-muted-foreground">{userProfile.phone}</p>
                      </div>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link to="/my-bets" className="cursor-pointer">
                          <History className="w-4 h-4 mr-2" />
                          My Bets
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/deposit" className="cursor-pointer">
                          <PlusCircle className="w-4 h-4 mr-2" />
                          Deposit
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/withdraw" className="cursor-pointer">
                          <Wallet className="w-4 h-4 mr-2" />
                          Withdraw
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive">
                        <LogOut className="w-4 h-4 mr-2" />
                        Logout
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : (
                <>
                  <button 
                    onClick={() => openAuthModal("login")}
                    className="text-xs text-primary font-medium px-2 py-1"
                  >
                    Login
                  </button>
                  
                  <button 
                    onClick={() => openAuthModal("register")}
                    className="bg-primary text-primary-foreground text-xs font-medium px-2 py-1 rounded"
                  >
                    Register
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </header>

      <AuthModal 
        isOpen={authModalOpen} 
        onClose={() => setAuthModalOpen(false)} 
        defaultTab={authModalTab}
      />
    </>
  );
};

export default MobileHeader;