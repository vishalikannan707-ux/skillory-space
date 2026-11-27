export type AutomationRule = {
  id: string;
  provider: "instagram" | "youtube" | "both";
  keyword: string;
  resource_url: string | null;
  reply_template: string | null;
  active: boolean;
  approval_required: boolean;
};

export function matchAutomationRule(
  text: string,
  provider: "instagram" | "youtube",
  rules: AutomationRule[],
) {
  const normalizedText = text.toLocaleLowerCase();
  return rules.find((rule) => {
    if (!rule.active || (rule.provider !== provider && rule.provider !== "both")) {
      return false;
    }
    const keyword = rule.keyword.trim().toLocaleLowerCase();
    if (!keyword) return false;
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^\\p{L}\\p{N}_])${escaped}([^\\p{L}\\p{N}_]|$)`, "u").test(
      normalizedText,
    );
  });
}
