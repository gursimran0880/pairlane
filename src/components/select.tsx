import { Icon } from "./icons";

export function Select({ className = "", ...props }: React.ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select className={`field pr-10 ${className}`} {...props} />
      <Icon name="down" className="pointer-events-none absolute inset-y-0 right-3 my-auto text-mute" />
    </span>
  );
}
