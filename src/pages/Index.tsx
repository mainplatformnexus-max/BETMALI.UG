import Header from "@/components/Header";
import SportsTabs from "@/components/SportsTabs";
import OddsTable from "@/components/OddsTable";
import Footer from "@/components/Footer";
import RecentOrders from "@/components/RecentOrders";
import MobileHeader from "@/components/MobileHeader";
import MobileSportsTabs from "@/components/MobileSportsTabs";
import MobileFilterTabs from "@/components/MobileFilterTabs";
import MobileOddsTable from "@/components/MobileOddsTable";
import MobileBottomNav from "@/components/MobileBottomNav";
import Betslip from "@/components/Betslip";
import DesktopBetslipButton from "@/components/DesktopBetslipButton";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";

const Index = () => {
  return (
    <div className="h-screen flex flex-col bg-[#0F1113] overflow-hidden">
      {/* Desktop Header */}
      <Header />
      
      {/* Mobile Header */}
      <MobileHeader />
      
      {/* Desktop Sports Tabs */}
      <SportsTabs />
      
      {/* Mobile Sports & Filter Tabs */}
      <MobileSportsTabs />
      <MobileFilterTabs />
      
      {/* Main Content Area with Sidebar */}
      <div className="flex flex-1 overflow-hidden w-full">
        <SidebarProvider 
          className="min-h-0" 
          style={{ "--sidebar-width": "240px" } as React.CSSProperties}
        >
          <div className="flex flex-1 overflow-hidden w-full">
            <aside className="hidden md:flex w-[240px] flex-col border-r border-white/5">
              <AppSidebar />
            </aside>
            
            {/* Odds Container */}
            <div className="flex-1 flex flex-col overflow-hidden w-full">
              {/* Desktop Odds Table */}
              <div className="flex-1 overflow-y-auto bg-[#141619]">
                <OddsTable />
                {/* Mobile Odds Table */}
                <MobileOddsTable />
              </div>
            </div>
          </div>
        </SidebarProvider>
      </div>
      
      {/* Footer / Recent Orders Area */}
      <div className="mt-auto">
        <RecentOrders />
        <Footer />
      </div>
      
      {/* Betslip Panel */}
      <Betslip />
      
      {/* Desktop Betslip Button */}
      <DesktopBetslipButton />
      
      {/* Mobile Bottom Navigation - with spacer for fixed nav */}
      <div className="h-14 md:hidden flex-shrink-0"></div>
      <MobileBottomNav />
    </div>
  );
};

export default Index;
