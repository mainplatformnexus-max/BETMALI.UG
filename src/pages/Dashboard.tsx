import { 
  User, Wallet, History, Settings, Bell, TrendingUp, Calendar,
  ChevronRight, ArrowLeft, CreditCard, Gift, Shield, HelpCircle, LogOut, Edit, Star, Trophy, Clock, CheckCircle, XCircle, Share2, Copy
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useFirebaseBets } from "@/hooks/useFirebaseBets";
import { useState, useEffect } from "react";
import { ref, onValue } from "firebase/database";
import { database } from "@/lib/firebase";
import { toast } from "@/hooks/use-toast";

const menuItems = [
  { icon: Wallet, label: "Deposit", path: "/deposit", badge: null },
  { icon: CreditCard, label: "Withdraw", path: "/withdraw", badge: null },
  { icon: History, label: "Bet History", path: "/history", badge: null },
  { icon: Star, label: "Favourites", path: "/favourites", badge: null },
  { icon: Gift, label: "Referral Bonus", path: "/bonuses", badge: null },
  { icon: Bell, label: "Notifications", path: "/notifications", badge: null },
  { icon: Shield, label: "Security", path: "/security", badge: null },
  { icon: Settings, label: "Settings", path: "/settings", badge: null },
  { icon: HelpCircle, label: "Help & Support", path: "/support", badge: null },
];

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, userProfile, logout } = useAuth();
  const { pendingBets, wonBets, lostBets } = useFirebaseBets();
  const [filter, setFilter] = useState<"all" | "pending" | "won" | "lost">("all");
  const [referrals, setReferrals] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      const referralsRef = ref(database, `referrals/${user.uid}`);
      const unsubscribe = onValue(referralsRef, (snapshot) => {
        if (snapshot.exists()) {
          setReferrals(Object.values(snapshot.val()));
        }
      });
      return () => unsubscribe();
    }
  }, [user]);

  const copyReferralCode = () => {
    if (user) {
      const referralLink = `${window.location.origin}/register?ref=${user.uid}`;
      navigator.clipboard.writeText(referralLink);
      toast({
        title: "Copied!",
        description: "Your referral link has been copied to clipboard.",
      });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please login to view your account</p>
          <Link to="/" className="text-primary hover:underline">Go to Home</Link>
        </div>
      </div>
    );
  }

  const getStats = () => {
    switch (filter) {
      case "pending": return pendingBets.length;
      case "won": return wonBets.length;
      case "lost": return lostBets.length;
      default: return pendingBets.length + wonBets.length + lostBets.length;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-foreground">
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-medium">Back</span>
          </Link>
          <span className="text-sm font-semibold text-foreground">My Account</span>
          <button className="p-1.5 hover:bg-secondary rounded transition-colors">
            <Edit className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </header>

      <div className="bg-gradient-to-br from-primary/20 to-secondary px-4 py-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <User className="w-8 h-8 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-foreground">{userProfile?.displayName || "User"}</h2>
            <p className="text-xs text-muted-foreground">{userProfile?.email}</p>
            <p className="text-xs text-muted-foreground">{userProfile?.phone}</p>
          </div>
        </div>

        <div className="mt-4 bg-card rounded-xl p-4 border border-border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Available Balance</p>
              <p className="text-2xl font-bold text-foreground">UGX {(userProfile?.balance || 0).toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              <Link to="/deposit" className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-xs font-medium">
                Deposit
              </Link>
              <Link to="/withdraw" className="bg-secondary text-foreground px-4 py-2 rounded-lg text-xs font-medium border border-border">
                Withdraw
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border">
            <div>
              <p className="text-xxs text-muted-foreground">Bonus Balance</p>
              <p className="text-sm font-semibold text-primary">UGX {(userProfile?.bonusBalance || 0).toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 py-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-foreground">Bet Statistics</h3>
          <div className="flex bg-secondary/50 p-1 rounded-lg gap-1">
            <button 
              onClick={() => setFilter("all")}
              className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${filter === "all" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              ALL
            </button>
            <button 
              onClick={() => setFilter("pending")}
              className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${filter === "pending" ? "bg-accent text-accent-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              PENDING
            </button>
            <button 
              onClick={() => setFilter("won")}
              className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${filter === "won" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              WON
            </button>
            <button 
              onClick={() => setFilter("lost")}
              className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${filter === "lost" ? "bg-destructive text-destructive-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              LOST
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-card border border-border rounded-xl p-3 flex flex-col items-center justify-center gap-1">
            <Clock className="w-4 h-4 text-accent" />
            <p className="text-xs font-bold text-foreground">{pendingBets.length}</p>
            <p className="text-[9px] text-muted-foreground uppercase">Pending</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-3 flex flex-col items-center justify-center gap-1">
            <CheckCircle className="w-4 h-4 text-primary" />
            <p className="text-xs font-bold text-foreground">{wonBets.length}</p>
            <p className="text-[9px] text-muted-foreground uppercase">Won</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-3 flex flex-col items-center justify-center gap-1">
            <XCircle className="w-4 h-4 text-destructive" />
            <p className="text-xs font-bold text-foreground">{lostBets.length}</p>
            <p className="text-[9px] text-muted-foreground uppercase">Lost</p>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border overflow-hidden mb-6">
          <div className="p-4 border-b border-border bg-secondary/20">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Share2 className="w-4 h-4 text-primary" />
              Refer & Earn
            </h3>
            <p className="text-[10px] text-muted-foreground mt-1">
              Invite friends and earn UGX 1,000 bonus when they place their first bet!
            </p>
          </div>
          <div className="p-4 space-y-4">
            <div className="bg-secondary/30 rounded-lg p-3 border border-dashed border-border flex items-center justify-between">
              <div className="flex-1 min-w-0 mr-2">
                <p className="text-[9px] font-bold text-muted-foreground uppercase">Your Referral Link</p>
                <p className="text-xs font-mono font-bold mt-1 truncate">{`${window.location.origin}/register?ref=${user?.uid}`}</p>
              </div>
              <button 
                onClick={copyReferralCode}
                className="flex-shrink-0 flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1.5 rounded-md text-[10px] font-bold hover:bg-primary hover:text-primary-foreground transition-all"
              >
                <Copy className="w-3 h-3" />
                COPY
              </button>
            </div>

            {referrals.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Successful Referrals ({referrals.length})</p>
                <div className="max-h-32 overflow-y-auto space-y-1 custom-scrollbar">
                  {referrals.map((ref: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded bg-secondary/10 border border-border">
                      <span className="text-[10px] font-medium">{ref.referredName || "New User"}</span>
                      <span className="text-[9px] text-primary font-bold">+1,000 Bonus</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border overflow-hidden">
          {menuItems.map((item, index) => (
            <Link
              key={item.label}
              to={item.path}
              className={`flex items-center justify-between px-4 py-3 hover:bg-secondary/50 transition-colors ${
                index !== menuItems.length - 1 ? "border-b border-border" : ""
              }`}
            >
              <div className="flex items-center gap-3">
                <item.icon className="w-5 h-5 text-muted-foreground" />
                <span className="text-sm text-foreground">{item.label}</span>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </div>

      <div className="px-4 pb-8">
        <button 
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-3 bg-destructive/10 text-destructive rounded-xl border border-destructive/20 hover:bg-destructive/20 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-sm font-medium">Log Out</span>
        </button>
      </div>
    </div>
  );
};

export default Dashboard;
