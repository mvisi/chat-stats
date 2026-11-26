"use client";

import { LogIn, LogOut, UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { describePeakHour } from "@/lib/analysis/awards";
import { formatDate, formatInteger, formatPercent, weekdayName } from "@/lib/format";
import { HourStrip } from "../../charts/Bars";
import { Punchcard } from "../../charts/Heatmaps";
import { ColumnChart, hourlyData, TimelineChart, weekdayData, type Granularity } from "../../charts/Timeline";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { PersonLabel, usePersonColor } from "../../ui/people";
import { Segmented } from "../../ui/segmented";
import { SectionTitle, useDashboard } from "../Dashboard";

export default function ActivitySection() {
  const { stats, openPerson } = useDashboard();
  const colorFor = usePersonColor();
  const spanDays = stats.totals.spanDays;
  const [granularity, setGranularity] = useState<Granularity>(spanDays > 540 ? "month" : spanDays > 90 ? "week" : "day");
  const [byPerson, setByPerson] = useState(stats.persons.length > 1);
  const peakHour = stats.hourly.indexOf(Math.max(...stats.hourly));
  const peakDay = stats.weekday.indexOf(Math.max(...stats.weekday));
  const weekendShare = (stats.weekday[0] + stats.weekday[6]) / Math.max(1, stats.totals.messages);
  const events = stats.membership.events.slice().reverse();

  return (
    <div>
      <Card>
        <CardHeader
          title="Messages over time"
          description="Spot the hype cycles, holidays and group trips."
          action={
            <>
              <Segmented
                label="Granularity"
                value={granularity}
                onChange={setGranularity}
                options={[
                  { value: "day", label: "Day" },
                  { value: "week", label: "Week" },
                  { value: "month", label: "Month" },
                ]}
              />
              {stats.persons.length > 1 ? (
                <Segmented
                  label="Series"
                  value={byPerson ? "people" : "total"}
                  onChange={(value) => setByPerson(value === "people")}
                  options={[
                    { value: "total", label: "Total" },
                    { value: "people", label: "By person" },
                  ]}
                />
              ) : null}
            </>
          }
        />
        <CardBody>
          <TimelineChart daily={stats.daily} people={stats.people} granularity={granularity} byPerson={byPerson} />
        </CardBody>
      </Card>

      <div className="mt-5 grid gap-5 sm:mt-6 sm:gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Time of day" description={`Peak hour: ${describePeakHour(peakHour)}`} />
          <CardBody>
            <ColumnChart data={hourlyData(stats.hourly)} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="Day of week"
            description={`${weekdayName(peakDay)}s are busiest · ${formatPercent(weekendShare)} on weekends`}
          />
          <CardBody>
            <ColumnChart data={weekdayData(stats.weekday)} />
          </CardBody>
        </Card>
      </div>

      <Card className="mt-5 sm:mt-6">
        <CardHeader title="Weekly rhythm" description="Every hour of every weekday. Darker tone means busier." />
        <CardBody>
          <Punchcard punchcard={stats.punchcard} />
        </CardBody>
      </Card>

      {stats.persons.length > 1 ? (
        <>
          <SectionTitle title="Body clocks" description="When each person is most active. Darkest bar marks their peak hour." />
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {stats.persons.slice(0, 12).map((person) => (
              <Card key={person.name} className="hover:border-border-strong p-4 transition-colors sm:p-5">
                <button type="button" onClick={() => openPerson(person.name)} className="w-full text-left">
                  <div className="flex items-center justify-between gap-2 text-sm font-medium">
                    <PersonLabel name={person.name} />
                    <span className="text-muted-foreground tabular shrink-0 text-xs">{describePeakHour(person.peakHour)}</span>
                  </div>
                  <HourStrip hourly={person.hourly} color={colorFor(person.name)} className="mt-3.5" />
                  <p className="text-muted-foreground mt-2.5 text-xs">
                    {formatPercent(person.nightShare)} after midnight · {formatPercent(person.morningShare)} before 9am
                  </p>
                </button>
              </Card>
            ))}
          </div>
        </>
      ) : null}

      {events.length > 0 ? (
        <>
          <SectionTitle
            title="Comings and goings"
            description={`${formatInteger(stats.membership.joined + stats.membership.added)} joins · ${formatInteger(stats.membership.left + stats.membership.removed)} departures`}
          />
          <Card>
            <ul className="divide-y">
              {events.slice(0, 30).map((event, index) => {
                const Icon = { joined: LogIn, added: UserPlus, left: LogOut, removed: UserMinus }[event.action as "joined"] ?? LogIn;
                const arriving = event.action === "joined" || event.action === "added";
                return (
                  <li key={`${event.ts}-${index}`} className="flex items-center gap-3 px-4 py-3 text-sm sm:px-6">
                    <span className={arriving ? "text-primary" : "text-destructive"}>
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">{event.subject}</span> {event.action}
                    </span>
                    <span className="text-muted-foreground tabular shrink-0 text-xs">{formatDate(event.ts)}</span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </>
      ) : null}
    </div>
  );
}
