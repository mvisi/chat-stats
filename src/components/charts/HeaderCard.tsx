import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { CalendarRange, FileText, X } from "lucide-react";
import { Button } from "../ui/button";
import { FileContentsType } from "../ClientApp";

const HeaderCard = ({
  filename,
  totalRealMessages,
  realParticipantsSize,
  activeDayCount,
  firstMessageAt,
  lastMessageAt,
  setFileContents,
}: {
  filename: string;
  totalRealMessages: number;
  realParticipantsSize: number;
  activeDayCount: number;
  firstMessageAt: Date | null;
  lastMessageAt: Date | null;
  setFileContents: (contents: FileContentsType | null) => void;
}) => {
  return (
    <Card className="border-border/70 bg-card/95">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-2xl">
          <FileText className="text-primary" />
          {filename}
        </CardTitle>
        <CardDescription>
          {formatInteger(totalRealMessages)} real messages /{" "}
          {realParticipantsSize} participants / {formatInteger(activeDayCount)}{" "}
          active days
        </CardDescription>
        {firstMessageAt && lastMessageAt ? (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <CalendarRange className="size-4" />
            <span>{formatDateRange(firstMessageAt, lastMessageAt)}</span>
          </div>
        ) : null}
        <CardAction>
          <Button variant="destructive" onClick={() => setFileContents(null)}>
            <X />
            Close
          </Button>
        </CardAction>
      </CardHeader>
    </Card>
  );
};

export default HeaderCard;

function formatInteger(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDateRange(start: Date, end: Date) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return `${formatter.format(start)} to ${formatter.format(end)}`;
}
