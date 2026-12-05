import Image from "next/image";

import { cn } from "@/lib/utils";

import type { Project } from "./content";

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[22px] border border-border bg-white transition-[transform,box-shadow] duration-250 ease-out motion-safe:animate-fade-up motion-safe:hover:-translate-y-1.5 motion-safe:hover:shadow-[0_24px_50px_-28px_rgba(15,27,20,.45)]">
      <div className={cn("px-[22px] pt-[22px]", project.tint)}>
        <div className="overflow-hidden rounded-t-xl bg-white shadow-[0_-2px_0_rgba(0,0,0,.03)]">
          <div className="flex items-center gap-1.5 border-b border-track px-3 py-2.5">
            <span className="size-[9px] rounded-full bg-[#E4E7E0]" />
            <span className="size-[9px] rounded-full bg-[#E4E7E0]" />
            <span className="size-[9px] rounded-full bg-[#E4E7E0]" />
            <span className="ml-2.5 rounded-md bg-[#F4F6F1] px-2.5 py-[3px] text-xs text-muted-foreground">
              {project.domain}
            </span>
          </div>
          <Image
            src={project.screenshot}
            alt={`${project.name} website`}
            width={1600}
            height={1000}
            sizes="(min-width: 1248px) 380px, (min-width: 768px) 50vw, 100vw"
            unoptimized={project.screenshot.endsWith(".svg")}
            className="h-[210px] w-full object-cover object-top"
          />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 px-6 pt-[22px] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
          <h3 className="text-[23px] font-bold">{project.name}</h3>
          <span className="text-[13px] whitespace-nowrap text-muted-foreground">
            {project.kind}
          </span>
        </div>
        <p className="text-[15px] text-ink-3">{project.body}</p>
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <li
              key={tag}
              className="rounded-full bg-chip px-2.5 py-1 text-[13px] text-ink-2"
            >
              {tag}
            </li>
          ))}
        </ul>
        <a
          href={project.href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto pt-3 font-semibold text-green no-underline hover:text-green-dark"
        >
          Visit site →
          <span className="sr-only"> {project.name} (opens in a new tab)</span>
        </a>
      </div>
    </article>
  );
}
