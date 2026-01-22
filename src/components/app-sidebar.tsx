import { Zap, Radio, Clock, Calendar } from "lucide-react";
import { useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";

const items = [
  {
    label: "HOME",
    icon: Zap,
    id: "home",
    url: "/"
  },
  {
    label: "BOOSTED",
    icon: Zap,
    id: "boosted",
    url: "/?section=boosted&boosted=1"
  },
  {
    label: "LIVE",
    icon: Radio,
    id: "live",
    url: "/?section=live&match_live_status=1&today=1"
  },
  {
    label: "UPCOMING",
    icon: Clock,
    id: "upcoming",
    url: "/?section=upcoming&upcoming=1"
  },
];

export function AppSidebar() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const currentSection = searchParams.get('section') || 'home';

  const handleSectionClick = (item: typeof items[0]) => {
    setLocation(item.url);
    // Force a popstate event so the hook can pick it up immediately
    window.dispatchEvent(new Event('popstate'));
  };

  return (
    <Sidebar collapsible="none" className="w-full border-r-0 bg-transparent">
      <SidebarContent className="bg-[#1A1D21] py-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {items.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton 
                    onClick={() => handleSectionClick(item)}
                    isActive={currentSection === item.id}
                    className="h-10 w-full justify-start gap-3 px-4 hover:bg-white/5 active:bg-white/10 text-muted-foreground/90 hover:text-white transition-colors"
                  >
                    <item.icon className="h-4 w-4 text-primary" />
                    <span className="text-xs font-bold tracking-wider uppercase">
                      {item.label}
                    </span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
