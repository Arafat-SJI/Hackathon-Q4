import Image from "next/image";

const SIZES = {
  xs: "w-8 h-8",
  sm: "w-9 h-9",
  md: "w-10 h-10",
  lg: "w-14 h-14",
};

/** Patient / staff avatar. Uses the photo when present, initials otherwise. */
export default function Avatar({ person, size = "sm", className = "" }) {
  const dims = SIZES[size];
  if (person.avatar) {
    return (
      <Image
        src={person.avatar}
        alt={person.name}
        width={96}
        height={96}
        className={`${dims} rounded-full object-cover ${size === "lg" ? "border border-light-outline" : ""} ${className}`.trim()}
      />
    );
  }
  return (
    <span
      className={`${dims} shrink-0 rounded-full ${person.avatarTone ?? "bg-primary-light text-on-primary-light"} flex items-center justify-center text-label-md ${className}`.trim()}
      aria-hidden="true"
    >
      {person.initials}
    </span>
  );
}
