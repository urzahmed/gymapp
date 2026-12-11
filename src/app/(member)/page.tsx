"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getAttendance, getDietLog, getMe, getPlans } from "@/lib/api";
import { useLoad } from "@/lib/hooks";
import { isAdminRole } from "@/lib/supabase/types";
import HomeTab, { type MemberTab } from "@/components/member/HomeTab";
import AttendanceTab from "@/components/member/AttendanceTab";
import DietTab from "@/components/member/DietTab";
import ProfileTab from "@/components/member/ProfileTab";
import {
  ArrowUpRightIcon,
  BrandLockup,
  CalendarCheckIcon,
  HomeIcon,
  UserIcon,
  UtensilsIcon,
} from "@/components/Icons";

const TABS: { id: MemberTab; label: string; Icon: typeof HomeIcon }[] = [
  { id: "home", label: "Home", Icon: HomeIcon },
  { id: "attendance", label: "Attendance", Icon: CalendarCheckIcon },
  { id: "diet", label: "Diet", Icon: UtensilsIcon },
  { id: "profile", label: "Profile", Icon: UserIcon },
];

export default function MemberAppPage() {
  const me = useLoad(getMe);
  const att = useLoad(getAttendance);
  const plans = useLoad(getPlans);
  const dietLog = useLoad(getDietLog);

  const [tab, setTab] = useState<MemberTab>("home");
  const [desk, setDesk] = useState<string | null>(null);
  const isManager = isAdminRole(me.data?.profile.role);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const deskParam = params.get("desk");
    const tabParam = params.get("tab") as MemberTab | null;

    if (deskParam) {
      setDesk(deskParam);
      setTab("attendance");
    } else if (tabParam && ["home", "attendance", "diet", "profile"].includes(tabParam)) {
      setTab(tabParam);
      window.history.replaceState(null, "", "/");
    }
  }, []);

  function switchTab(next: MemberTab) {
    setTab(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  return (
    <div>
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-[#1E222A] bg-[#0B0D10]/95 px-4 py-3.5 backdrop-blur-md">
        <button type="button" onClick={() => switchTab("home")} className="text-left">
          <BrandLockup />
        </button>
        {isManager && (
          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#262B35] bg-[#13161C] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition-colors hover:bg-hover"
          >
            <span>Manager View</span>
            <ArrowUpRightIcon className="h-3.5 w-3.5 text-lime" />
          </Link>
        )}
      </header>

      <main className="px-4 pt-4 pb-6">
        {tab === "home" && (
          <HomeTab
            me={me.data}
            meError={me.error}
            attendance={att.data}
            plans={plans.data}
            onTab={switchTab}
          />
        )}
        {tab === "attendance" && (
          <AttendanceTab
            attendance={att.data}
            attError={att.error}
            desk={desk}
            onReload={att.reload}
          />
        )}
        {tab === "diet" && (
          <DietTab
            me={me.data}
            meError={me.error}
            plans={plans.data}
            plansError={plans.error}
            dietLog={dietLog.data}
            onReloadMe={me.reload}
            onReloadLog={dietLog.reload}
          />
        )}
        {tab === "profile" && (
          <ProfileTab me={me.data} meError={me.error} onReloadMe={me.reload} />
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto grid max-w-md grid-cols-4 border-t border-[#1E222A] bg-[#0B0D10]/95 backdrop-blur-md">
        {TABS.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => switchTab(id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                active ? "text-lime" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
