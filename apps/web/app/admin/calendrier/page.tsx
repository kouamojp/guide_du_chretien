import type { AdminOverview, ScheduleDay } from '@gdc/shared';
import { Schedule } from '@/components/schedule';
import { adminGet } from '@/lib/admin';

export default async function Page() {
  const [days, { contents }] = await Promise.all([
    adminGet<ScheduleDay[]>('/schedule'),
    adminGet<AdminOverview>('/contents'),
  ]);
  return (
    <>
      <h1 className="admin-title">Calendrier</h1>
      <p className="intro">
        Choisissez le contenu d&apos;une date précise, ou laissez l&apos;application prendre celui qui n&apos;a pas été montré depuis
        le plus longtemps. Un jour déjà commencé quelque part dans le monde n&apos;est plus modifiable.
      </p>
      <Schedule
        days={days}
        contents={contents.filter((c) => c.reviewed).map(({ id, theme, reference }) => ({ id, theme, reference }))}
      />
    </>
  );
}
