import { Container } from "./Container";
import { LINKS, PROJECTS } from "./content";
import { Eyebrow } from "./Eyebrow";
import { ProjectCard } from "./ProjectCard";
import { WorkFilter } from "./WorkFilter";

export function OurWork() {
  return (
    <Container className="pt-16 pb-20 sm:pt-[100px]">
      <section id="work" aria-labelledby="work-title">
        <WorkFilter
          heading={
            <div className="max-w-[640px]">
              <Eyebrow>Our work</Eyebrow>
              <h2
                id="work-title"
                className="text-[34px] leading-[1.08] font-bold sm:text-[46px]"
              >
                Websites and apps we’ve built for real businesses.
              </h2>
            </div>
          }
          items={PROJECTS.map((project) => ({
            id: project.id,
            categories: project.categories,
            card: <ProjectCard project={project} />,
          }))}
          trailing={
            <a
              href={LINKS.audit}
              className="flex min-h-[300px] flex-col justify-center gap-3 rounded-[22px] border-2 border-dashed border-border-strong p-8 text-ink no-underline transition-[transform,box-shadow] duration-250 ease-out motion-safe:hover:-translate-y-1.5 motion-safe:hover:shadow-[0_24px_50px_-28px_rgba(15,27,20,.45)]"
            >
              <span className="font-heading text-[30px] leading-[1.1] font-bold">
                Your business could be next.
              </span>
              <span className="text-ink-3">
                Get a free mock-up of your new site before you pay anything.
              </span>
              <span className="font-semibold text-green">
                Request a mock-up →
              </span>
            </a>
          }
        />
      </section>
    </Container>
  );
}
