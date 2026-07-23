import { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "../ui/card";

const InfoCard = ({
  topic,
  icon,
  main,
  extra,
}: {
  topic: string;
  icon: ReactNode;
  main: string;
  extra: string;
}) => {
  return (
    <Card className="border-border/70 bg-card/95 flex flex-col gap-3 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 h-full">
      <CardHeader className="text-muted-foreground px-5 pt-5 text-xs font-semibold tracking-[0.18em] uppercase">
        {topic}
      </CardHeader>
      <CardContent className="flex items-start gap-4 px-5 pb-5">
        {icon}
        <div className="min-w-0 flex-1">
          <div className="text-xl font-semibold text-balance">{main}</div>
          <div className="text-muted-foreground mt-1 text-sm leading-6">
            {extra}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default InfoCard;
