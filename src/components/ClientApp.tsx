"use client";

import { ReactNode, useState } from "react";
import FileUploader from "./Dropzone";
import HeaderCard from "./charts/HeaderCard";
import parseStats from "@/lib/parseStats";
import { STATS_REGISTRY } from "./StatsRegisty";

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

  const { messages, realParticipants } = data;

  return (
    <div className="mx-auto grid w-2/3 grid-cols-3 gap-4 p-6">
      <HeaderCard
        filename={fileContents.filename}
        messagesLength={messages.length}
        realParticipantsSize={realParticipants.size}
        setFileContents={setFileContents}
      />
      {STATS_REGISTRY.map((stat) => stat.render(data, stat.id))}
      <p className="col-span-3">
        DEBUG INFO: <br />
        SpecialMSG:
        <pre className="bg-muted text-muted-foreground mb-2 font-mono wrap-break-word whitespace-pre-wrap">
          <br />
          {JSON.stringify(
            messages.filter((msg) => msg.type !== "text"),
            null,
            2,
          )}
        </pre>
        Systems:
        <pre className="bg-muted text-muted-foreground mb-2 font-mono wrap-break-word whitespace-pre-wrap">
          {JSON.stringify(
            data.messages.filter((msg) => !msg.author),
            null,
            2,
          )}
        </pre>
        <pre className="bg-muted text-muted-foreground font-mono wrap-break-word whitespace-pre-wrap">
          {fileContents.content}
        </pre>
      </p>
    </div>
  );
};

export default ClientApp;
