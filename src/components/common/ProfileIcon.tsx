import { cn } from "@/lib/utils";

const ProfileIcon = ({
  profileName,
  className,
}: {
  profileName: string;
  className?: string;
}) => {
  return (
    <div
      className={cn(
        "bg-accent text-accent-foreground flex size-12 items-center justify-center rounded-full text-xl font-bold",
        className,
      )}
    >
      {profileName.charAt(0).toUpperCase()}
    </div>
  );
};

export default ProfileIcon;
