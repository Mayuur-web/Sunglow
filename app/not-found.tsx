import { Unavailable } from "@/components/Unavailable";

export default function NotFound() {
  return (
    <Unavailable
      title="This page is gone or the link is wrong."
      copy="Head back home, or make a new card of your own."
      homeLabel="Back to home"
    />
  );
}
