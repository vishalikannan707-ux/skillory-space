import { Card } from "@/components/ui/card";
import { InstagramAutomationNavigation } from "@/components/admin/instagram-automation-navigation";

export const instant = false;

export default function InstagramCommentsPage() {
  return (
    <section>
      <InstagramAutomationNavigation active="comments" />
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">Conversation center</p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
        Comments <span className="editorial-script text-[#B8F36B]">& replies.</span>
      </h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-[#B8C4D9]">
        Review comment conversations associated with individual Reels. This view does not combine Reel-specific rules.
      </p>
      <Card className="mt-8 border-dashed border-white/20 p-8 sm:p-10">
        <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#397BFF]">Reel-linked inbox unavailable</p>
        <h2 className="mt-3 text-xl font-bold text-[#F4F7FC]">No Reel conversations can be shown yet</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#B8C4D9]">
          Existing social records do not identify the Reel or separate public replies from private replies. No sample comments or reply activity are displayed.
        </p>
      </Card>
    </section>
  );
}
