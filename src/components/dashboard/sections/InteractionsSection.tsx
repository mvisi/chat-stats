"use client";

import { formatInteger, formatPercent } from "@/lib/format";
import { BarList, ReplySpeedBars } from "../../charts/Bars";
import { ReplyMatrix } from "../../charts/Heatmaps";
import { NetworkGraph } from "../../charts/Network";
import { EmptyState } from "../../charts/primitives";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Avatar, PersonLabel, usePersonColor } from "../../ui/people";
import { SectionTitle, useDashboard } from "../Dashboard";

export default function InteractionsSection() {
  const { stats, openPerson } = useDashboard();
  const colorFor = usePersonColor();

  if (stats.persons.length < 2) {
    return <EmptyState className="min-h-64">Interactions need at least two people in the selection.</EmptyState>;
  }

  const totalDuo = stats.duos.reduce((sum, duo) => sum + duo.count, 0);
  const personItems = (value: (name: string) => number, hint?: (name: string) => string) =>
    stats.persons
      .map((person) => ({
        key: person.name,
        label: <PersonLabel name={person.name} />,
        value: value(person.name),
        color: colorFor(person.name),
        hint: hint?.(person.name),
      }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  const find = (name: string) => stats.persons.find((person) => person.name === name)!;

  return (
    <div>
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader title="Who talks to whom" description="Circles sized by messages; lines by replies exchanged." />
          <CardBody>
            <NetworkGraph people={stats.replyMatrix.people} counts={stats.replyMatrix.counts} persons={stats.persons} onSelect={openPerson} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Best duos" description="Pairs with the most back-and-forth." />
          <CardBody>
            {stats.duos.length === 0 ? (
              <EmptyState>No replies between people yet.</EmptyState>
            ) : (
              <ol className="divide-y">
                {stats.duos.slice(0, 8).map((duo, index) => (
                  <li key={`${duo.a}-${duo.b}`} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="text-muted-foreground tabular w-4 font-mono text-xs">{index + 1}</span>
                    <span className="flex -space-x-1.5">
                      <Avatar name={duo.a} size="sm" />
                      <Avatar name={duo.b} size="sm" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm">
                      <span className="font-medium">{duo.a.split(" ")[0]}</span> &amp;{" "}
                      <span className="font-medium">{duo.b.split(" ")[0]}</span>
                    </span>
                    <span className="tabular shrink-0 text-right text-sm">
                      {formatInteger(duo.count)}
                      <span className="text-muted-foreground block text-[11px]">
                        {formatPercent(duo.count / Math.max(1, totalDuo))}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-5 sm:mt-6">
        <CardHeader title="Reply matrix" description="Of everyone a person replies to, who gets their attention." />
        <CardBody>
          <ReplyMatrix people={stats.replyMatrix.people} counts={stats.replyMatrix.counts} />
        </CardBody>
      </Card>

      <Card className="mt-5 sm:mt-6">
        <CardHeader title="Reply speed" description="How quickly each person answers someone else. Fastest first." />
        <CardBody>
          <ReplySpeedBars persons={stats.persons} onSelect={openPerson} />
        </CardBody>
      </Card>

      <SectionTitle title="Conversation dynamics" description="A new conversation starts after 2 hours of silence." />
      <div className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader title="Ice breakers" description="Start conversations" />
          <CardBody>
            <BarList items={personItems((name) => find(name).sessionsStarted)} onSelect={openPerson} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Conversation killers" description="Last word before silence" />
          <CardBody>
            <BarList items={personItems((name) => find(name).sessionsEnded)} onSelect={openPerson} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Class clowns" description="Messages that got a laugh" />
          <CardBody>
            <BarList items={personItems((name) => find(name).laughsCaused)} onSelect={openPerson} empty="Tough crowd. Nobody laughed." />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Double texters" description="Follow-ups nobody answered" />
          <CardBody>
            <BarList items={personItems((name) => find(name).doubleTexts)} onSelect={openPerson} empty="Everyone gets answered here." />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
