import React from "react";
import { LogOut, Star, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FEATURE_FORECASTING } from "@/lib/featureFlags";
import EditorialDialog from "./EditorialDialog";
import { smoothScrollToTop } from "../utils/useLenisScroll";

export function initials(name = "") {
  const parts = name
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);
  return ((parts[0]?.[0] || "?") + (parts[1]?.[0] || "")).toUpperCase();
}

export default function ProfileDialog({ user, onClose, onLogout }) {
  const go = (view) => {
    window.dispatchEvent(new CustomEvent("wr-signals-action", { detail: { type: "view", view } }));
    onClose();
    smoothScrollToTop();
  };
  return (
    <EditorialDialog title="Your profile" onClose={onClose}>
      <div className="editorial-dialog-body space-y-5">
        <div className="flex items-center gap-4 min-w-0">
          {user.avatar ? (
            <img src={user.avatar} alt="" className="size-12 rounded-[4px] object-cover shrink-0" />
          ) : (
            <span className="size-12 rounded-[4px] bg-primary text-primary-foreground font-display text-base font-semibold grid place-items-center shrink-0">
              {initials(user.name)}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-display text-lg truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>
        </div>
        <div className="grid gap-2">
          {FEATURE_FORECASTING && (
            <Button variant="outline" className="justify-start h-11" onClick={() => go("record")}>
              <Trophy className="size-4" />
              Track record
            </Button>
          )}
          <Button variant="outline" className="justify-start h-11" onClick={() => go("watchlist")}>
            <Star className="size-4" />
            Watchlist
          </Button>
          <Button
            variant="ghost"
            className="justify-start h-11 text-muted-foreground hover:text-foreground"
            onClick={() => {
              onClose();
              onLogout();
            }}
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>
      </div>
    </EditorialDialog>
  );
}
