import {
  LayoutDashboard,
  Users,
  CreditCard,
  Bell,
  Settings,
  ClipboardList,
  Activity,
  Workflow,
  TimerReset,
  UserRound,
  BriefcaseBusiness,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";
import type { Role } from "@/features/auth/types/auth.types";

export type NavigationItem = {
  title: string;
  url: string;
  icon: LucideIcon;
  roles: readonly Role[];
};

export type NavigationGroup = {
  title: string;
  items: NavigationItem[];
};

export const navigationGroups: NavigationGroup[] = [
  {
    title: "Workspace",
    items: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: LayoutDashboard,
        roles: ["ADMIN", "CRO"],
      },
      {
        title: "Students",
        url: "/students",
        icon: Users,
        roles: ["ADMIN", "CRO"],
      },
      { title: "Onboarding", url: "/onboarding", icon: ClipboardList, roles: ["ADMIN", "CRO"] },
      { title: "Parents", url: "/parents", icon: UserRound, roles: ["ADMIN"] },
      { title: "CROs", url: "/cros", icon: BriefcaseBusiness, roles: ["ADMIN"] },
      { title: "My CRO Profile", url: "/cros/me", icon: BriefcaseBusiness, roles: ["CRO"] },
      { title: "My Children", url: "/my-children", icon: Users, roles: ["PARENT"] },
      {
        title: "Payments & Trials",
        url: "/payments",
        icon: CreditCard,
        roles: ["ADMIN", "CRO"],
      },
      {
        title: "Pipeline",
        url: "/pipeline",
        icon: Workflow,
        roles: ["ADMIN", "CRO"],
      },
    ],
  },
  {
    title: "Management",
    items: [
      {
        title: "Notifications",
        url: "/notifications",
        icon: Bell,
        roles: ["ADMIN", "CRO"],
      },
      { title: "My Notifications", url: "/my-notifications", icon: Bell, roles: ["PARENT", "STUDENT"] },
      {
        title: "Automation",
        url: "/settings/automation",
        icon: Settings,
        roles: ["ADMIN"],
      },
      {
        title: "Simulation Clock",
        url: "/settings/simulation",
        icon: TimerReset,
        roles: ["ADMIN"],
      },
      {
        title: "Questions",
        url: "/questions",
        icon: ClipboardList,
        roles: ["ADMIN", "CRO"],
      },
      {
        title: "Engagement",
        url: "/engagement",
        icon: Activity,
        roles: ["ADMIN", "CRO"],
      },
    ],
  },
];
