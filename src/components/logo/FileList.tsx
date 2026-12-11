/** Download rows. `basePath` is the route that signs each link. */
export function FileList({
  files,
  basePath,
}: {
  files: readonly { kind: string; label: string; hint: string }[];
  basePath: string;
}) {
  return (
    <ul>
      {files.map((file) => (
        <li
          key={file.kind}
          className="flex items-center justify-between gap-2.5 border-t border-track py-1.5"
        >
          <span className="min-w-0 text-sm">
            {file.label}
            <span className="block text-[13px] text-muted-foreground">
              {file.hint}
            </span>
          </span>
          {/* A plain link: the route answers with a redirect to the file. */}
          <a
            href={`${basePath}/${file.kind}`}
            className="inline-flex min-h-11 flex-none items-center text-sm font-semibold text-green hover:text-green-dark"
          >
            Download<span className="sr-only"> {file.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
