import { Unavailable } from "@/components/Unavailable";

export default function CardNotFound() {
  return (
    <Unavailable
      title="This card is gone or the link is wrong."
      copy="Check the link, or make a new card of your own."
      homeLabel="Back to home"
    />
  );
}
