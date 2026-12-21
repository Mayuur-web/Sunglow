import Link from "next/link";

export function Wordmark() {
  return (
    <Link href="/" className="wordmark-link" aria-label="Sunglow home">
      <span className="wordmark">
        sunglow
        <span className="wordmark__dot" aria-hidden="true" />
      </span>
    </Link>
  );
}
