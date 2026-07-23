"use client";

import { ReactNode, useState } from "react";
import FileUploader from "./Dropzone";
import HeaderCard from "./charts/HeaderCard";
import parseStats from "@/lib/parseStats";
import { STATS_CATEGORIES } from "./StatsRegisty";
import SectionCard from "./charts/SectionCard";

export interface FileContentsType {
  content: string;
  filename: string;
}

const ClientApp = ({ header }: { header: ReactNode }) => {
  const [fileContents, setFileContents] = useState<FileContentsType | null>(
    null,
  );

  if (!fileContents) {
    return (
      <>
        {header}
        <FileUploader setFileContents={setFileContents} />
      </>
    );
  }

  const data = parseStats(fileContents);

  const {
    activeDayCount,
    firstMessageAt,
    lastMessageAt,
    realParticipants,
    totalRealMessages,
  } = data;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 pt-6 pb-12 sm:px-6">
      <HeaderCard
        filename={fileContents.filename}
        totalRealMessages={totalRealMessages}
        realParticipantsSize={realParticipants.size}
        activeDayCount={activeDayCount}
        firstMessageAt={firstMessageAt}
        lastMessageAt={lastMessageAt}
        setFileContents={setFileContents}
      />
      {STATS_CATEGORIES.map((category) => (
        <section key={category.id} className="space-y-4">
          <SectionCard
            title={category.title}
            description={category.description}
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
            {category.stats.map((stat) => (
              <div key={stat.id} className={stat.className || "col-span-1"}>
                {stat.render(data, stat.id)}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default ClientApp;
