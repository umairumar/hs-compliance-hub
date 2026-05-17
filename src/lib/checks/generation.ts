export type GenerateChecksResult = {
  target_date: string;
  week_start: string;
  daily_created: number;
  weekly_created: number;
  overdue_marked: number;
};

export function formatGenerateResult(result: GenerateChecksResult): string {
  return [
    `Daily checks created: ${result.daily_created}`,
    `Weekly checks created (week of ${result.week_start}): ${result.weekly_created}`,
    `Marked overdue: ${result.overdue_marked}`,
  ].join(" · ");
}

export function ukTodayIso(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
}
