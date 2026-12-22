type Props = {
  title: string;
  codeUrl?: string;
  demoUrl?: string;
  tabIndex?: number;
};

export default function WorkLinks({
  title,
  codeUrl,
  demoUrl,
  tabIndex,
}: Props) {
  if (!codeUrl && !demoUrl) return null;
  return (
    <p className="work-links">
      {codeUrl && (
        <a
          href={codeUrl}
          tabIndex={tabIndex}
          target="_blank"
          rel="noreferrer"
          aria-label={`View code for ${title}`}
        >
          View code
        </a>
      )}
      {demoUrl && (
        <a
          href={demoUrl}
          tabIndex={tabIndex}
          target="_blank"
          rel="noreferrer"
          aria-label={`Visit site for ${title}`}
        >
          Visit site
        </a>
      )}
    </p>
  );
}
