import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { Activity, ScheduleSlot, Season } from "@/models/types";
import { SettingsNav } from "@/views/panel/settings-nav";
import { EmptyState } from "@/views/shared/empty-state";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { DeleteSeasonButton } from "./delete-season-button";
import { SeasonDialog } from "./season-dialog";
import { SlotChip } from "./slot-chip";
import { SlotDialog } from "./slot-dialog";

type SeasonWithSlots = Season & { slots: (ScheduleSlot & { activityName: string })[] };

const longDate = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
// Fecha de calendario "YYYY-MM-DD" a mediodía UTC: ningún huso la corre de día.
const formatLongDate = (date: string) => longDate.format(new Date(`${date}T12:00:00Z`));

export function SeasonsView({ seasons, activities }: { seasons: SeasonWithSlots[]; activities: Activity[] }) {
  return (
    <PageContainer>
      <SettingsNav />
      <PageHeader
        title="Temporadas"
        description="Los días que dura cada temporada y los horarios de salida de cada actividad. De acá sale lo que ves en la vista del día."
        action={activities.length > 0 ? <SeasonDialog /> : undefined}
      />
      {activities.length === 0 ? (
        <EmptyState
          action={
            <Link href="/ajustes/actividades" className={buttonVariants({ size: "lg" })}>
              Ir a Actividades
            </Link>
          }
        >
          Antes de armar una temporada hay que cargar las actividades: los horarios se eligen por actividad.
        </EmptyState>
      ) : seasons.length === 0 ? (
        <EmptyState>
          Todavía no cargaste temporadas. Tocá Agregar temporada con sus fechas y después sumá los horarios de cada
          actividad.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-6">
          {seasons.map((season) => (
            <SeasonSection key={season.id} season={season} activities={activities} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}

function SeasonSection({ season, activities }: { season: SeasonWithSlots; activities: Activity[] }) {
  // Las activas siempre (para poder sumarles horarios) y las inactivas solo si ya tenían horarios acá.
  const rows = activities
    .map((activity) => ({
      activity,
      slots: season.slots.filter((s) => s.activityId === activity.id).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    }))
    .filter(({ activity, slots }) => activity.active || slots.length > 0);

  return (
    <section aria-labelledby={`season-${season.id}`} className="glass-flat rounded-2xl">
      <header className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id={`season-${season.id}`} className="text-[1.25rem] leading-snug font-semibold">
            {season.name}
          </h2>
          <p className="text-muted-foreground">
            Del {formatLongDate(season.startsOn)} al {formatLongDate(season.endsOn)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SeasonDialog season={season} />
          <DeleteSeasonButton id={season.id} name={season.name} />
        </div>
      </header>
      <ul className="divide-y divide-border border-t border-border">
        {rows.map(({ activity, slots }) => (
          <li key={activity.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-[1.0625rem] font-semibold">{activity.name}</p>
              {slots.length === 0 && <p className="text-muted-foreground">Sin horarios en esta temporada.</p>}
              {slots.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {slots.map((slot) => (
                    <SlotChip key={slot.id} slot={slot} activityName={activity.name} seasonName={season.name} />
                  ))}
                </ul>
              )}
            </div>
            <SlotDialog
              target={{ seasonId: season.id, seasonName: season.name, activityId: activity.id, activityName: activity.name }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
