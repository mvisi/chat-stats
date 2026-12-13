"use client";

import { useMemo, useState } from "react";
import type { MediaType } from "@/lib/chat/types";
import { formatCompact, formatInteger, formatPercent } from "@/lib/format";
import { BarList } from "../../charts/Bars";
import { EmptyState, Legend, useHoverTip } from "../../charts/primitives";
import { ColumnChart } from "../../charts/Timeline";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { PersonLabel, usePersonColor } from "../../ui/people";
import { SectionTitle, useDashboard } from "../Dashboard";

const MEDIA_LABELS: Record<MediaType, string> = {
  image: "📷 Photos",
  video: "🎬 Videos",
  audio: "🎙️ Voice & audio",
  sticker: "🃏 Stickers",
  gif: "🎞️ GIFs",
  document: "📄 Documents",
  other: "📎 Media (type not exported)",
};

export default function LanguageSection() {
  const { stats, searchFor, openPerson } = useDashboard();
  const { totals } = stats;
  const counters = [
    { label: "Unique words", value: formatCompact(totals.uniqueWords) },
    { label: "Questions asked", value: formatCompact(totals.questions) },
    { label: "Laughs", value: formatCompact(totals.laughs) },
    { label: "Deleted", value: formatCompact(totals.deleted) },
    { label: "Edited", value: formatCompact(totals.edited) },
    {
      label: "Words / msg",
      value: (totals.words / Math.max(1, totals.textMessages)).toFixed(1),
    },
  ];

  return (
    <div>
      <div className="metrics grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-[var(--border)] sm:grid-cols-3 lg:grid-cols-6">
        {counters.map((counter) => (
          <div
            key={counter.label}
            className="bg-card px-4 py-3.5 sm:px-5 sm:py-4"
          >
            <p className="text-muted-foreground text-xs">{counter.label}</p>
            <p className="tabular mt-1 text-xl font-medium tracking-tight sm:text-2xl">
              {counter.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 sm:mt-6 sm:gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="The chat's vocabulary"
            description="Most used words, with stopwords removed. Tap any word to search."
          />
          <CardBody>
            <WordCloud words={stats.topWords} onSelect={searchFor} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Top words" />
          <CardBody>
            <BarList
              items={stats.topWords
                .slice(0, 10)
                .map((word) => ({
                  key: word.word,
                  label: word.word,
                  value: word.count,
                }))}
              onSelect={searchFor}
            />
          </CardBody>
        </Card>
      </div>

      {stats.persons.length > 1 ? (
        <>
          <SectionTitle
            title="Signature words"
            description="Words each person uses far more than everyone else."
          />
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {stats.persons.slice(0, 12).map((person) => (
              <Card key={person.name} className="p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => openPerson(person.name)}
                  className="text-sm font-medium hover:underline"
                >
                  <PersonLabel name={person.name} />
                </button>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {person.signatureWords.length > 0 ? (
                    person.signatureWords.map((word) => (
                      <button
                        key={word.word}
                        type="button"
                        onClick={() => searchFor(word.word)}
                        className="bg-inset hover:bg-secondary rounded-md border px-2.5 py-1 text-xs transition-colors"
                      >
                        {word.word}
                      </button>
                    ))
                  ) : (
                    <span className="text-muted-foreground text-xs">
                      No distinctive words yet.
                    </span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </>
      ) : null}

      <SectionTitle
        title="Emoji"
        description={`${formatInteger(totals.emojis)} emoji, ${formatInteger(totals.uniqueEmojis)} different ones.`}
      />
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Most used" />
          <CardBody>
            {stats.topEmojis.length === 0 ? (
              <EmptyState>An emoji-free zone. Respect.</EmptyState>
            ) : (
              <ol className="grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3">
                {stats.topEmojis.slice(0, 18).map((emoji, index) => (
                  <li
                    key={emoji.emoji}
                    className="bg-inset relative flex flex-col items-center rounded-lg py-3"
                  >
                    <span className="text-muted-foreground absolute top-1.5 left-2 font-mono text-[10px]">
                      {index + 1}
                    </span>
                    <span className="text-2xl leading-none sm:text-3xl">
                      {emoji.emoji}
                    </span>
                    <span className="tabular text-muted-foreground mt-1.5 text-xs">
                      {formatCompact(emoji.count)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="Who uses what"
            description="Each emoji split by person."
          />
          <CardBody>
            <EmojiBreakdown />
          </CardBody>
        </Card>
      </div>

      <SectionTitle title="Messages & media" />
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Message length"
            description="Words per text message."
          />
          <CardBody>
            <ColumnChart
              data={stats.lengthHistogram.map((bucket) => ({
                label: bucket.label,
                value: bucket.count,
                tooltip: `${bucket.label} words`,
              }))}
              highlightMax={false}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="Media types"
            description={`${formatInteger(totals.media)} attachments`}
          />
          <CardBody>
            <BarList
              items={stats.mediaByType.map((entry) => ({
                key: entry.key,
                label: MEDIA_LABELS[entry.key],
                value: entry.count,
              }))}
              empty="No media in this range."
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="Most shared sites"
            description={`${formatInteger(totals.links)} links`}
          />
          <CardBody>
            <BarList
              items={stats.domains
                .slice(0, 8)
                .map((entry) => ({
                  key: entry.key,
                  label: entry.key,
                  value: entry.count,
                }))}
              empty="No links shared in this range."
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function WordCloud({
  words,
  onSelect,
}: {
  words: { word: string; count: number }[];
  onSelect: (word: string) => void;
}) {
  const shuffled = useMemo(() => {
    return words
      .slice(0, 48)
      .map((word, index) => ({
        ...word,
        order: Math.sin(index * 9301 + 49297),
      }))
      .sort((a, b) => a.order - b.order);
  }, [words]);
  if (words.length === 0)
    return <EmptyState>Not enough text to build a word cloud.</EmptyState>;
  const max = Math.sqrt(words[0].count);
  const min = Math.sqrt(words[Math.min(words.length, 48) - 1].count);

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 py-2 sm:gap-x-4">
      {shuffled.map((word) => {
        const weight =
          max === min ? 1 : (Math.sqrt(word.count) - min) / (max - min);
        return (
          <button
            key={word.word}
            type="button"
            onClick={() => onSelect(word.word)}
            title={`${formatInteger(word.count)} times`}
            className="word hover:text-primary max-w-full truncate leading-tight font-medium tracking-[-0.015em] transition-colors"
            style={{
              fontSize: `clamp(0.8rem, ${0.8 + weight * 1.45}rem, ${0.85 + weight * 1.6}rem)`,
              opacity: 0.68 + weight * 0.32,
              color: weight > 0.55 ? "var(--primary)" : undefined,
              fontWeight: weight > 0.55 ? 750 : 500,
            }}
          >
            {word.word}
          </button>
        );
      })}
    </div>
  );
}

function EmojiBreakdown() {
  const { stats } = useDashboard();
  const colorFor = usePersonColor();
  const {
    attach: tipAttach,
    bind: tipBind,
    hide: tipHide,
    node: tipNode,
  } = useHoverTip();
  const [count, setCount] = useState(8);
  const emojis = stats.topEmojis.slice(0, count);
  if (emojis.length === 0)
    return <EmptyState>No emoji in this range.</EmptyState>;
  const max = emojis[0].count;

  return (
    <div ref={tipAttach} className="relative" onMouseLeave={tipHide}>
      <ul className="space-y-2.5">
        {emojis.map((emoji) => {
          const entries = Object.entries(emoji.by).sort((a, b) => b[1] - a[1]);
          return (
            <li
              key={emoji.emoji}
              className="flex items-center gap-2.5 sm:gap-3"
            >
              <span className="w-7 text-center text-lg sm:w-8 sm:text-xl">
                {emoji.emoji}
              </span>
              <div className="flex h-4 flex-1 overflow-hidden sm:h-5">
                <div
                  className="flex h-full gap-[2px] overflow-hidden rounded-sm"
                  style={{ width: `${(emoji.count / max) * 100}%` }}
                >
                  {entries.map(([name, value]) => (
                    <span
                      key={name}
                      tabIndex={0}
                      className="h-full min-w-[2px]"
                      style={{
                        width: `${(value / emoji.count) * 100}%`,
                        background: colorFor(name),
                      }}
                      {...tipBind(
                        <>
                          <span className="font-medium">{name}</span>{" "}
                          {emoji.emoji}
                          <br />
                          {formatInteger(value)} ·{" "}
                          {formatPercent(value / emoji.count)}
                        </>,
                      )}
                    />
                  ))}
                </div>
              </div>
              <span className="tabular text-muted-foreground w-11 text-right text-xs">
                {formatCompact(emoji.count)}
              </span>
            </li>
          );
        })}
      </ul>
      {stats.topEmojis.length > count ? (
        <button
          type="button"
          onClick={() => setCount((value) => value + 8)}
          className="text-primary mt-3 text-xs font-medium hover:underline"
        >
          Show more
        </button>
      ) : null}
      {stats.people.length > 1 ? (
        <Legend
          className="mt-4"
          items={[
            ...stats.people
              .slice(0, 8)
              .map((name) => ({
                key: name,
                label: name,
                color: colorFor(name),
              })),
            ...(stats.allPeople.length > 8
              ? [
                  {
                    key: "__other",
                    label: "Everyone else",
                    color: "var(--series-other)",
                  },
                ]
              : []),
          ]}
        />
      ) : null}
      {tipNode}
    </div>
  );
}
