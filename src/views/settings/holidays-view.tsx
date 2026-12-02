import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDayLong } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { holidayYearSchema } from "@/models/settings.schema";
import type { Holiday } from "@/models/types";
import { SettingsNav } from "@/views/panel/settings-nav";
import { EmptyState } from "@/views/shared/empty-state";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { HolidayDialog } from "./holiday-dialog";
import { HolidayVisibilityButton } from "./holiday-visibility-button";
import { RowDetail, SettingsList, SettingsRow } from "./settings-list";

/** Año vecino, o un botón apagado si el esquema no lo admite. */
function YearLink({ year, direction }: { year: number; direction: "prev" | "next" }) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  const label = `Ver ${year}`;
  const className = buttonVariants({ variant: "outline", size: "icon" });
  if (!holidayYearSchema.safeParse(year).success) {
    return (
      <span aria-hidden className={cn(className, "pointer-events-none opacity-50")}>
        <Icon />
      </span>
    );
  }
  return (
    <Link href={`/ajustes/feriados?anio=${year}`} aria-label={label} className={className}>
      <Icon aria-hidden />
    </Link>
  );
}

export function HolidaysView({ year, holidays }: { year: number; holidays: Holiday[] }) {
  return (
    <PageContainer>
      <SettingsNav />
      <PageHeader
        title="Feriados"
        description="Se actualizan solos el 1 de cada mes desde la lista oficial. Podés agregar los provinciales a mano y ocultar los que no correspondan."
        action={<HolidayDialog year={year} />}
      />
      <nav aria-label="Año" className="flex items-center gap-3">
        <YearLink year={year - 1} direction="prev" />
        <p aria-live="polite" className="min-w-16 text-center text-[1.5rem] leading-none font-semibold tabular-nums">
          {year}
        </p>
        <YearLink year={year + 1} direction="next" />
      </nav>
      {holidays.length === 0 ? (
        <EmptyState>
          Todavía no hay feriados para {year}. Si es el año que viene, aparecen solos cuando se publiquen.
        </EmptyState>
      ) : (
        <SettingsList>
          {holidays.map((holiday) => (
            <SettingsRow
              key={holiday.id}
              title={holiday.name}
              active={holiday.active}
              inactiveLabel="Oculto"
              actions={
                <>
                  <HolidayVisibilityButton id={holiday.id} name={holiday.name} active={holiday.active} />
                  <HolidayDialog holiday={holiday} year={year} />
                </>
              }
            >
              <RowDetail className="flex flex-wrap items-center gap-x-2">
                <span className="first-letter:uppercase">{formatDayLong(holiday.date)}</span>
                <Badge variant="outline">{holiday.imported ? "Importado" : "Cargado a mano"}</Badge>
              </RowDetail>
            </SettingsRow>
          ))}
        </SettingsList>
      )}
    </PageContainer>
  );
}
