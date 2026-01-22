import { Search, Bell, Smartphone, User, Book, Gamepad2, History, Ticket, PlusCircle, LogOut, Wallet, LayoutDashboard, Download, Gift, X as CloseIcon } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useBetslip } from "@/contexts/BetslipContext";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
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

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { selections, setIsOpen } = useBetslip();
  const { user, userProfile, logout, loading } = useAuth();
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  const [showMobilePrompt, setShowMobilePrompt] = useState(() => {
    return localStorage.getItem('pwa_prompt_dismissed') !== 'true';
  });

  const dismissMobilePrompt = () => {
    setShowMobilePrompt(false);
    localStorage.setItem('pwa_prompt_dismissed', 'true');
  };

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setLoadingNotifications(false);
      return;
    }

    setLoadingNotifications(true);
    const notifRef = ref(database, `notifications/${user.uid}`);
    const unsubscribe = onValue(notifRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const count = Object.values(data).filter((n: any) => !n.read).length;
        setUnreadCount(count);
      } else {
        setUnreadCount(0);
      }
      setLoadingNotifications(false);
    }, (error) => {
      console.error("Error fetching notification count:", error);
      setLoadingNotifications(false);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Persist that app is installable
      localStorage.setItem('pwa_installable', 'true');
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      localStorage.setItem('pwa_installed', 'true');
      localStorage.removeItem('pwa_installable');
      setShowMobilePrompt(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
      localStorage.setItem('pwa_installed', 'true');
      setShowMobilePrompt(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    try {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`User response to install prompt: ${outcome}`);
        if (outcome === 'accepted') {
          setDeferredPrompt(null);
          localStorage.setItem('pwa_installed', 'true');
          setShowMobilePrompt(false);
        }
      } else {
        // Fallback for when the event hasn't fired yet but user clicked the button
        console.log("Install prompt not available yet. Manifest is valid, so providing manual instructions.");
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
        if (isIOS) {
          alert("To Install: Tap the 'Share' icon (square with up arrow), then scroll down and tap 'Add to Home Screen'.");
        } else {
          alert("To Install: Look for the 'Install' icon in your browser's address bar (next to the star icon) or go to the browser menu and select 'Install BETMALI'.");
        }
      }
    } catch (err) {
      console.error("Error during installation:", err);
    }
  };

  const navItems = [
    { icon: Book, label: "SPORTSBOOK", path: "/" },
    { icon: Gamepad2, label: "VIRTUAL", path: "/virtual" },
    { icon: History, label: "MY BETS", path: "/my-bets" },
    { icon: Gift, label: "BONUS", path: "/bonuses", badge: "NEW" },
  ];

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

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
      style: 'currency',
      currency: 'UGX',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(balance);
  };

  return (
    <>
      {/* Hidden on mobile, visible on md and up */}
      <header className="hidden md:flex h-11 bg-header-bg border-b border-border items-center justify-between px-3">
        {/* Left section */}
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2">
            <img 
              src="https://i.ibb.co/7tcfdj6S/pngwing-com.png" 
              alt="BETMALI" 
              className="w-6 h-6 object-contain"
            />
            <span className="text-primary font-black text-xl tracking-tighter italic uppercase transform -skew-x-12">
              BETMALI
            </span>
          </Link>
          
          <button 
            onClick={handleInstallClick}
            className={`flex items-center gap-1 px-3 py-1 rounded text-[10px] font-bold transition-all bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20 ${
              localStorage.getItem('pwa_installed') === 'true' ? "hidden" : "flex"
            }`}
          >
            <Download className="w-3 h-3" />
            INSTALL APP
          </button>
          
          <span className="text-muted-foreground hidden md:inline">›</span>
        </div>

        {/* Center navigation */}
        <nav className="flex items-center gap-6">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-1.5 text-sm transition-colors relative ${
                isActive(item.path)
                  ? "text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <item.icon className="w-4 h-4" /> 
              {item.label}
              {item.badge && (
                <span className="absolute -top-1.5 -right-6 bg-primary text-primary-foreground text-[8px] font-bold px-1 rounded flex items-center h-3 animate-pulse">
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
          
          {/* Betslip Button */}
          <button
            onClick={() => setIsOpen(true)}
            className={`flex items-center gap-1.5 text-sm transition-colors ${
              selections.length > 0 
                ? "text-primary font-medium" 
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Ticket className="w-4 h-4" />
            BETSLIP
            {selections.length > 0 && (
              <span className="bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded-full ml-1">
                {selections.length}
              </span>
            )}
          </button>
        </nav>

        {/* Right section */}
        <div className="flex items-center gap-3">
          {/* Search */}
          {showSearch ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search matches..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-secondary border border-border rounded px-2 py-1 text-xs w-40 focus:outline-none focus:border-primary"
                autoFocus
                onBlur={() => {
                  if (!searchQuery) setShowSearch(false);
                }}
              />
              <button 
                onClick={() => { setShowSearch(false); setSearchQuery(""); }}
                className="p-1.5 hover:bg-secondary rounded transition-colors"
              >
                <Search className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setShowSearch(true)}
              className="p-1.5 hover:bg-secondary rounded transition-colors"
            >
              <Search className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
          
          <Link to="/notifications" className="p-1.5 hover:bg-secondary rounded transition-colors relative">
            <Bell className="w-4 h-4 text-muted-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold">
                {unreadCount}
              </span>
            )}
          </Link>
          
          {/* Auth Section */}
          {!loading && (
            <>
              {user && userProfile ? (
                <div className="flex items-center gap-3">
                  {/* Balance Display */}
                  <div className="flex items-center gap-2 bg-secondary rounded px-2 py-1">
                    <Wallet className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-medium text-foreground">
                      {formatBalance(userProfile.balance + (userProfile.bonusBalance || 0))}
                    </span>
                  </div>

                  {/* Deposit Button */}
                  <Link
                    to="/deposit"
                    className="flex items-center gap-1 bg-primary text-primary-foreground px-3 py-1 rounded text-xs font-medium hover:bg-primary/90 transition-colors"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    DEPOSIT
                  </Link>

                  {/* User Avatar Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="flex items-center gap-2 hover:bg-secondary rounded p-1 transition-colors">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                            {getInitials(userProfile.displayName)}
                          </AvatarFallback>
                        </Avatar>
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <div className="px-2 py-1.5">
                        <p className="text-sm font-medium">{userProfile.displayName}</p>
                        <p className="text-xs text-muted-foreground">{userProfile.phone}</p>
                      </div>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link to="/dashboard" className="cursor-pointer">
                          <LayoutDashboard className="w-4 h-4 mr-2" />
                          Dashboard
                        </Link>
                      </DropdownMenuItem>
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
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    LOGIN
                  </button>
                  <button 
                    onClick={() => openAuthModal("register")}
                    className="bg-primary text-primary-foreground px-3 py-1 rounded text-xs font-medium"
                  >
                    REGISTER
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </header>

      {/* Auth Modal */}
      <AuthModal 
        isOpen={authModalOpen} 
        onClose={() => setAuthModalOpen(false)} 
        defaultTab={authModalTab}
      />

      {/* Mobile Install Prompt Bar */}
      {localStorage.getItem('pwa_installed') !== 'true' && showMobilePrompt && (
        <div className="md:hidden fixed bottom-16 left-0 right-0 z-[100] px-4 animate-in slide-in-from-bottom duration-300">
          <div className="bg-primary text-primary-foreground p-3 rounded-lg shadow-2xl flex items-center justify-between border border-white/20 relative group">
            <button 
              onClick={dismissMobilePrompt}
              className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 shadow-lg hover:scale-110 active:scale-90 transition-all border border-white/20"
            >
              <CloseIcon className="w-3 h-3" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center p-1 shadow-inner">
                <img 
                  src="https://i.ibb.co/7tcfdj6S/pngwing-com.png" 
                  alt="App Icon" 
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-tight">Install BETMALI</p>
                <p className="text-[10px] opacity-90 font-medium">Fast, Secure & Data Saving</p>
              </div>
            </div>
            <button 
              onClick={handleInstallClick}
              className="bg-white text-primary px-4 py-2 rounded-md text-[10px] font-black uppercase shadow-md active:scale-95 transition-transform"
            >
              Install
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
