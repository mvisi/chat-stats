import { Card, CardDescription, CardHeader, CardTitle } from "../ui/card";

const SectionCard = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => {
  return (
    <Card className="bg-muted/25 gap-0 border-dashed py-4 shadow-none">
      <CardHeader className="gap-1">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-[0.22em] uppercase">
          {title}
        </CardTitle>
        <CardDescription className="text-foreground text-base">
          {description}
        </CardDescription>
      </CardHeader>
    </Card>
  );
};

export default SectionCard;
