import Image from "next/image";
import WorkLinks from "@/components/WorkLinks";
import { projects } from "@/lib/data";

const sizes = {
  large: "(max-width: 899px) 100vw, 58vw",
  small: "(max-width: 899px) 100vw, 40vw",
  full: "100vw",
};

export default function Projects() {
  return (
    <section id="projects" className="block">
      <h2 className="display section-title">Projects</h2>
      <div className="projects">
        {projects.map((project) => {
          const size = project.image ? (project.size ?? "full") : "full";
          return (
            <article className={`project project-${size}`} key={project.title}>
              {project.image && (
                <div className="project-image">
                  <Image
                    src={project.image}
                    alt={`${project.title} preview`}
                    fill
                    sizes={sizes[size]}
                  />
                </div>
              )}
              <div className="project-text">
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <p className="muted">{project.tech.join(", ")}</p>
                <WorkLinks {...project} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
