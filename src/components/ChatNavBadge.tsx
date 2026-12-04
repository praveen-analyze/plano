import { getUnreadCounts } from "@/lib/chat-unread";
import type { Profile } from "@/lib/types";

export default async function ChatNavBadge({ me }: { me: Profile }) {
  if (me.role === "admin") return null;

  const { total } = await getUnreadCounts(me);
  if (total === 0) return null;

  return (
    <span className="inline-flex min-w-[1.1rem] h-[1.1rem] items-center justify-center rounded-full bg-[var(--ta-warn)] px-1 text-[10px] font-bold tabular-nums text-white leading-none">
      {total > 99 ? "99+" : total}
    </span>
  );
}
